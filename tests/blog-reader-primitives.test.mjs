import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import ts from 'typescript'

const moduleCache = new Map()

function loadTsModule(url, stubs = {}) {
  const key = `${url.href}:${Object.keys(stubs).sort().join(',')}`
  if (moduleCache.has(key)) return moduleCache.get(key)
  const source = readFileSync(url, 'utf8')
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText
  const exportsObj = {}
  moduleCache.set(key, exportsObj)
  const context = vm.createContext({
    exports: exportsObj,
    module: { exports: exportsObj },
    require: (specifier) => {
      if (Object.prototype.hasOwnProperty.call(stubs, specifier)) {
        return stubs[specifier]
      }
      if (specifier.startsWith('.')) {
        const candidates = [
          new URL(specifier, url),
          new URL(`${specifier}.ts`, url),
          new URL(`${specifier}.tsx`, url),
        ]
        for (const candidate of candidates) {
          if (existsSync(candidate)) {
            return loadTsModule(candidate, stubs)
          }
        }
      }
      throw new Error(`Unsupported import in reader primitives test: ${specifier}`)
    },
  })
  vm.runInContext(compiled, context)
  return context.module.exports
}

const reactStub = {
  useState: (v) => [typeof v === 'function' ? v() : v, () => {}],
  useEffect: () => {},
  useRef: (v) => ({ current: v }),
  useCallback: (fn) => fn,
  useMemo: (fn) => fn(),
  Fragment: Symbol.for('react.fragment'),
}

const jsxRuntimeStub = {
  jsx: (type, props) => ({ type, props }),
  jsxs: (type, props) => ({ type, props }),
  Fragment: Symbol.for('react.fragment'),
}

const commonStubs = {
  react: reactStub,
  'react/jsx-runtime': jsxRuntimeStub,
  'react-dom': { createPortal: (node) => node },
  'react-router': { Link: (props) => props },
  '../Lightbox': { default: () => null },
}

test('getGlossaryEntry guards against Object.prototype keys', () => {
  const glossary = loadTsModule(new URL('../src/lib/blogGlossary.ts', import.meta.url))
  assert.equal(glossary.getGlossaryEntry('toString'), undefined)
  assert.equal(glossary.getGlossaryEntry('constructor'), undefined)
  assert.equal(glossary.getGlossaryEntry('valueOf'), undefined)
  assert.equal(glossary.getGlossaryEntry('__proto__'), undefined)
  assert.equal(glossary.getGlossaryEntry('hasOwnProperty'), undefined)
  assert.equal(glossary.getGlossaryEntry('prefix-kv-cache')?.term, 'Prefix KV-Cache')
})

test('bp.tsx exports buildSectionId and computePopoverPosition with stable bounds', () => {
  const bp = loadTsModule(new URL('../src/components/blog/bp.tsx', import.meta.url), commonStubs)

  assert.equal(typeof bp.BpTable, 'function')
  assert.equal(typeof bp.BpSection, 'function')
  assert.equal(typeof bp.BpQuote, 'function')
  assert.equal(typeof bp.BpCode, 'function')
  assert.equal(typeof bp.BpFlow, 'function')
  assert.equal(typeof bp.BpFigure, 'function')
  assert.equal(typeof bp.BpTerm, 'function')
  assert.equal(typeof bp.BpTakeaways, 'function')
  assert.equal(typeof bp.BpDeepDive, 'function')
  assert.equal(typeof bp.BpBoundary, 'function')

  assert.equal(bp.buildSectionId('custom-anchor', '01', '标题'), 'custom-anchor')
  assert.equal(bp.buildSectionId(undefined, '01', '反直觉事故'), 'sec-01')
  assert.equal(bp.buildSectionId(undefined, '02.', '评测尺子'), 'sec-02')
  assert.equal(bp.buildSectionId(undefined, undefined, 'Alpha Beta Gamma'), 'sec-Alpha-Beta-Gamma')
  assert.ok(bp.buildSectionId(undefined, '一', '回退标题').startsWith('sec-'))
  assert.notEqual(bp.buildSectionId(undefined, '一', '回退标题'), 'sec-')

  const rightClamped = bp.computePopoverPosition(
    { left: 1320, right: 1410, top: 300, bottom: 322 },
    1440,
    900,
  )
  assert.equal(rightClamped.placement, 'below')
  assert.ok(rightClamped.left >= 12)
  assert.ok(rightClamped.left + rightClamped.width <= 1440 - 12)

  const leftClamped = bp.computePopoverPosition(
    { left: 2, right: 80, top: 200, bottom: 222 },
    1440,
    900,
  )
  assert.equal(leftClamped.left, 12)

  const nearBottom = bp.computePopoverPosition(
    { left: 500, right: 620, top: 820, bottom: 842 },
    1440,
    900,
  )
  assert.equal(nearBottom.placement, 'above')
  assert.ok(nearBottom.bottom >= 12)
})

test('BlogToc exports computeScrollProgress with clamping and safe zero-height handling', () => {
  const toc = loadTsModule(new URL('../src/components/blog/BlogToc.tsx', import.meta.url), commonStubs)
  assert.equal(typeof toc.default, 'function')
  assert.equal(typeof toc.computeScrollProgress, 'function')

  assert.equal(toc.computeScrollProgress(0, 800, 900), 0)
  assert.equal(toc.computeScrollProgress(0, 2000, 1000), 0)
  assert.equal(toc.computeScrollProgress(500, 2000, 1000), 50)
  assert.equal(toc.computeScrollProgress(1000, 2000, 1000), 100)
  assert.equal(toc.computeScrollProgress(-40, 2000, 1000), 0)
  assert.equal(toc.computeScrollProgress(1400, 2000, 1000), 100)
})

test('ProjectContextStrip, BlogToc, bp.tsx, and blog-reader.css satisfy Blog v3 editorial & overlay contracts', () => {
  const bpSrc = readFileSync(new URL('../src/components/blog/bp.tsx', import.meta.url), 'utf8')
  const stripSrc = readFileSync(new URL('../src/components/blog/ProjectContextStrip.tsx', import.meta.url), 'utf8')
  const tocSrc = readFileSync(new URL('../src/components/blog/BlogToc.tsx', import.meta.url), 'utf8')
  const cssSrc = readFileSync(new URL('../src/blog-reader.css', import.meta.url), 'utf8')

  assert.match(bpSrc, /createPortal\(/)
  assert.match(bpSrc, /document\.body/)
  assert.match(bpSrc, /data-toc-title/)
  assert.match(bpSrc, /data-toc-number/)
  assert.doesNotMatch(bpSrc, /我/)

  assert.match(stripSrc, /getBlogTopicGroup/)
  assert.match(stripSrc, /getBlogProjectBlueprint/)
  assert.match(stripSrc, /overviewSlug/)
  assert.match(stripSrc, /supersededBy/)
  assert.doesNotMatch(stripSrc, /我/)

  assert.match(tocSrc, /MutationObserver/)
  assert.match(tocSrc, /IntersectionObserver/)
  assert.match(tocSrc, /createPortal\(/)
  assert.doesNotMatch(tocSrc, /我/)

  for (const selector of [
    '.br-progress-track',
    '.br-progress-fill',
    '.br-reader-shell',
    '.has-no-toc',
    '.rag3-breakout',
    '.br-toc-rail',
    '.br-mobile-toc-bar',
    '.br-mobile-toc-drawer',
    '.br-context-strip',
    '.br-subsystem-row',
    '.br-evolution-banner',
    '.bp-term-trigger',
    '.bp-term-popover',
    '.bp-term-sheet',
    '.bp-takeaways',
    '.bp-deep-dive',
    '.bp-boundary',
    '.br-series-nav',
    '.br-lab-card',
  ]) {
    assert.ok(cssSrc.includes(selector), `Missing required CSS selector in src/blog-reader.css: ${selector}`)
  }

  assert.match(cssSrc, /overflow-x:\s*clip/)
  assert.match(cssSrc, /\.bp-term-popover[\s\S]*?background:\s*var\(--surface\)/)
  assert.match(cssSrc, /\.bp-term-sheet\s*\{[\s\S]*?background:\s*var\(--surface\)/)
  assert.match(cssSrc, /\.br-mobile-toc-drawer\s*\{[\s\S]*?background:\s*var\(--surface\)/)
  assert.doesNotMatch(cssSrc, /backdrop-filter/)
})
