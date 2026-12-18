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
  jsx: (type, props) => ({ type, props: props ?? {} }),
  jsxs: (type, props) => ({ type, props: props ?? {} }),
  Fragment: Symbol.for('react.fragment'),
}

const commonStubs = {
  react: reactStub,
  'react/jsx-runtime': jsxRuntimeStub,
  'react-dom': { createPortal: (node) => node },
  'react-router': { Link: 'RouterLink' },
  '../Lightbox': { default: () => null },
}

function findNodes(tree, predicate, acc = []) {
  if (tree == null || typeof tree === 'boolean' || typeof tree === 'string' || typeof tree === 'number') {
    return acc
  }
  if (Array.isArray(tree)) {
    for (const item of tree) findNodes(item, predicate, acc)
    return acc
  }
  if (typeof tree === 'object' && 'type' in tree) {
    if (predicate(tree)) acc.push(tree)
    findNodes(tree.props?.children, predicate, acc)
  }
  return acc
}

function extractText(tree) {
  if (tree == null || typeof tree === 'boolean') return ''
  if (typeof tree === 'string' || typeof tree === 'number') return String(tree)
  if (Array.isArray(tree)) return tree.map(extractText).join('')
  if (typeof tree === 'object' && 'props' in tree) return extractText(tree.props?.children)
  return ''
}

function hasClass(node, className) {
  const value = node?.props?.className
  if (typeof value !== 'string') return false
  return value.split(/\s+/).includes(className)
}

test('blogGlossary guards against Object.prototype keys and enforces key/pronoun integrity', () => {
  const glossary = loadTsModule(new URL('../src/lib/blogGlossary.ts', import.meta.url))
  const glossarySrc = readFileSync(new URL('../src/lib/blogGlossary.ts', import.meta.url), 'utf8')

  assert.equal(glossary.getGlossaryEntry('toString'), undefined)
  assert.equal(glossary.getGlossaryEntry('constructor'), undefined)
  assert.equal(glossary.getGlossaryEntry('valueOf'), undefined)
  assert.equal(glossary.getGlossaryEntry('__proto__'), undefined)
  assert.equal(glossary.getGlossaryEntry('hasOwnProperty'), undefined)
  assert.equal(glossary.getGlossaryEntry('prefix-kv-cache')?.term, 'Prefix KV-Cache')

  for (const [key, entry] of Object.entries(glossary.BLOG_GLOSSARY)) {
    assert.equal(entry.id, key, `Glossary key mismatch for ${key}`)
    assert.ok(entry.term.length > 0 && entry.zhName.length > 0)
    assert.ok(entry.analogy.length > 0 && entry.meaning.length > 0)
    assert.doesNotMatch(`${entry.term} ${entry.zhName} ${entry.analogy} ${entry.meaning}`, /我/)
  }
  assert.doesNotMatch(glossarySrc, /我/)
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

test('BpTerm, BpSection, and BpTakeaways render expected semantic elements and fallbacks', () => {
  const bp = loadTsModule(new URL('../src/components/blog/bp.tsx', import.meta.url), commonStubs)

  const unknownTermTree = bp.BpTerm({ id: 'unknown-term', children: '未收录术语' })
  assert.equal(unknownTermTree.type, 'span')
  assert.equal(extractText(unknownTermTree), '未收录术语')

  const protoTermTree = bp.BpTerm({ id: 'toString' })
  assert.equal(protoTermTree.type, 'span')
  assert.equal(extractText(protoTermTree), 'toString')

  const knownTermTree = bp.BpTerm({ id: 'prefix-kv-cache' })
  const buttons = findNodes(knownTermTree, (n) => n.type === 'button' && hasClass(n, 'bp-term-trigger'))
  assert.equal(buttons.length, 1)
  assert.equal(buttons[0].props['aria-expanded'], false)
  assert.equal(extractText(buttons[0]), 'Prefix KV-Cache')

  const secTree = bp.BpSection({ number: '01', title: '反直觉事故', children: '正文' })
  assert.equal(secTree.type, 'section')
  assert.equal(secTree.props.id, 'sec-01')
  assert.equal(secTree.props['data-toc-title'], '反直觉事故')
  assert.equal(secTree.props['data-toc-number'], '01')

  const customSecTree = bp.BpSection({ id: 'custom-sec', title: '自定义章节', children: '正文' })
  assert.equal(customSecTree.props.id, 'custom-sec')
  assert.equal(customSecTree.props['data-toc-number'], '')

  const makeItems = (n) =>
    Array.from({ length: n }, (_, i) => ({ value: `${i + 1}`, label: `指标${i + 1}`, tone: 'blue' }))
  for (const [count, expectedCols] of [
    [2, '2'],
    [3, '3'],
    [4, '4'],
  ]) {
    const tkTree = bp.BpTakeaways({ items: makeItems(count) })
    const grids = findNodes(tkTree, (n) => hasClass(n, 'bp-takeaways-grid'))
    assert.equal(grids.length, 1)
    assert.equal(grids[0].props['data-cols'], expectedCols)
  }
})

test('ProjectContextStrip renders overview self-link suppression, subsystem highlight, and safe evolution banner without raw enums', () => {
  const blog = loadTsModule(new URL('../src/lib/blogPosts.ts', import.meta.url), commonStubs)
  const ProjectContextStrip = loadTsModule(
    new URL('../src/components/blog/ProjectContextStrip.tsx', import.meta.url),
    commonStubs,
  ).default

  const rawEnumRegex = /\b(?:arch-eval|evolved|orchestration|postmortem|fin-rag)\b/

  // 1. Overview post hides self-link and highlights all subsystems as overview
  const overviewPost = blog.getBlogPost('interviewbuddy-system-overview')
  const overviewTree = ProjectContextStrip({ post: overviewPost })
  assert.equal(findNodes(overviewTree, (n) => hasClass(n, 'br-context-cta')).length, 0)
  assert.equal(findNodes(overviewTree, (n) => hasClass(n, 'br-evolution-banner')).length, 0)
  const overviewChips = findNodes(overviewTree, (n) => hasClass(n, 'is-overview'))
  assert.equal(overviewChips.length, 6)
  assert.doesNotMatch(extractText(overviewTree), rawEnumRegex)

  // 2. Current subsystem post links to overview and highlights matching subsystem
  const contextPost = blog.getBlogPost('interviewbuddy-context-cache-and-async-compaction')
  const contextTree = ProjectContextStrip({ post: contextPost })
  const ctaLinks = findNodes(contextTree, (n) => n.type === 'RouterLink' && hasClass(n, 'br-context-cta'))
  assert.equal(ctaLinks.length, 1)
  assert.equal(ctaLinks[0].props.to, '/blog/interviewbuddy-system-overview')
  const activeChips = findNodes(contextTree, (n) => hasClass(n, 'is-active'))
  assert.equal(activeChips.length, 1)
  assert.match(extractText(activeChips[0]), /本文坐标/)
  assert.equal(findNodes(contextTree, (n) => hasClass(n, 'br-evolution-banner')).length, 0)
  assert.doesNotMatch(extractText(contextTree), rawEnumRegex)

  // 3. Evolved post renders evolution banner with valid link to supersededBy
  const evolvedPost = blog.getBlogPost('careerpilot-industrial-hybrid-rag-v2')
  const evolvedTree = ProjectContextStrip({ post: evolvedPost })
  const banners = findNodes(evolvedTree, (n) => hasClass(n, 'br-evolution-banner'))
  assert.equal(banners.length, 1)
  const evoLinks = findNodes(banners[0], (n) => n.type === 'RouterLink' && hasClass(n, 'br-evolution-link'))
  assert.equal(evoLinks.length, 1)
  assert.equal(evoLinks[0].props.to, '/blog/interviewbuddy-rag-v3-ablation-and-production-architecture')
  assert.doesNotMatch(extractText(evolvedTree), rawEnumRegex)

  // 4. Evolved post with missing/unresolved supersededBy still shows note without dead link
  const orphanEvolved = {
    ...evolvedPost,
    lineage: { status: 'evolved', supersededBy: 'non-existent-slug', note: '历史演进记录。' },
  }
  const orphanTree = ProjectContextStrip({ post: orphanEvolved })
  const orphanBanners = findNodes(orphanTree, (n) => hasClass(n, 'br-evolution-banner'))
  assert.equal(orphanBanners.length, 1)
  assert.equal(findNodes(orphanBanners[0], (n) => n.type === 'RouterLink').length, 0)
})

test('BlogToc exports computeScrollProgress and renders only progress hairline when sections are empty', () => {
  const blog = loadTsModule(new URL('../src/lib/blogPosts.ts', import.meta.url), commonStubs)
  const toc = loadTsModule(new URL('../src/components/blog/BlogToc.tsx', import.meta.url), commonStubs)
  assert.equal(typeof toc.default, 'function')
  assert.equal(typeof toc.computeScrollProgress, 'function')

  assert.equal(toc.computeScrollProgress(0, 800, 900), 0)
  assert.equal(toc.computeScrollProgress(0, 2000, 1000), 0)
  assert.equal(toc.computeScrollProgress(500, 2000, 1000), 50)
  assert.equal(toc.computeScrollProgress(1000, 2000, 1000), 100)
  assert.equal(toc.computeScrollProgress(-40, 2000, 1000), 0)
  assert.equal(toc.computeScrollProgress(1400, 2000, 1000), 100)

  const post = blog.getBlogPost('interviewbuddy-context-cache-and-async-compaction')
  const emptyTree = toc.default({ post })
  assert.ok(hasClass(emptyTree, 'br-progress-track'))
  assert.equal(findNodes(emptyTree, (n) => hasClass(n, 'br-toc-rail')).length, 0)
  assert.equal(findNodes(emptyTree, (n) => hasClass(n, 'br-mobile-toc-bar')).length, 0)
})

test('ProjectContextStrip, BlogToc, bp.tsx, and blog-reader.css satisfy Blog v3 editorial, sticky, and overlay contracts', () => {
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
  assert.match(tocSrc, /useRef<string \| null>\(null\)/)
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
  assert.match(cssSrc, /@media\s*\(max-width:\s*1119px\)[\s\S]*?display:\s*block;[\s\S]*?max-width:\s*760px;/)
  assert.match(cssSrc, /@media\s*\(max-width:\s*600px\)[\s\S]*?padding-top:\s*64px;[\s\S]*?top:\s*58px;/)
  assert.match(cssSrc, /\.br-reader-shell:not\(\.has-no-toc\):has\(\.br-toc-rail\)\s+\.rag3-figure\.rag3-breakout/)
  assert.match(cssSrc, /max-width:\s*none;/)
  assert.doesNotMatch(cssSrc, /backdrop-filter/)
  assert.doesNotMatch(cssSrc, /!important/)
})
