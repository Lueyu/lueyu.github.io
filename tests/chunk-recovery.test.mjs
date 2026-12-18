import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import ts from 'typescript'

function loadBoundary() {
  const url = new URL('../src/components/RouteErrorBoundary.tsx', import.meta.url)
  const source = readFileSync(url, 'utf8')
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText
  const exportsObj = {}
  const moduleObj = { exports: exportsObj }
  const context = vm.createContext({
    exports: exportsObj,
    module: moduleObj,
    require: (spec) => {
      if (spec === 'react/jsx-runtime') return { jsx: () => null, jsxs: () => null }
      if (spec === 'react-router') return { isRouteErrorResponse: () => false, Link: 'a', useRouteError: () => null }
      if (spec === '../lib/locale') return { useLocale: () => 'zh-CN' }
      if (spec === '../lib/siteCopy') return { getSiteCopy: () => ({ error: {} }) }
      throw new Error(`Unexpected import: ${spec}`)
    },
  })
  vm.runInContext(compiled, context)
  return moduleObj.exports
}

const boundary = loadBoundary()

test('isChunkLoadError recognizes Vite CSS preload Error, dynamic import TypeError, Safari Load failed, and ignores app bugs', () => {
  assert.equal(
    boundary.isChunkLoadError(new Error('Unable to preload CSS for /assets/AgentPanel-Bnsn6-5y.css')),
    true,
  )
  assert.equal(
    boundary.isChunkLoadError(
      new TypeError('Failed to fetch dynamically imported module: https://lueyu.me/assets/AgentPanel-old.js'),
    ),
    true,
  )
  assert.equal(boundary.isChunkLoadError(new TypeError('Load failed')), true)
  const named = new Error('Loading chunk 42 failed')
  named.name = 'ChunkLoadError'
  assert.equal(boundary.isChunkLoadError(named), true)

  assert.equal(boundary.isChunkLoadError(new TypeError("Cannot read properties of undefined (reading 'foo')")), false)
  assert.equal(boundary.isChunkLoadError(new Error('Unexpected application state')), false)
  assert.equal(boundary.isChunkLoadError(null), false)
})

test('SiteRoutes isolates AgentPanel/PageLens overlays and sw.js blocks text/html asset cache poisoning', () => {
  const routesSrc = readFileSync(new URL('../src/SiteRoutes.tsx', import.meta.url), 'utf8')
  const mainSrc = readFileSync(new URL('../src/main.tsx', import.meta.url), 'utf8')
  const swSrc = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8')

  assert.match(routesSrc, /OverlayErrorBoundary/)
  assert.match(routesSrc, /vite:preloadError/)
  assert.match(mainSrc, /127\.0\.0\.1/)
  assert.match(mainSrc, /unregister/)
  assert.match(swSrc, /lueyu-site-v13/)
  assert.match(swSrc, /!contentType\.includes\(["']text\/html["']\)/)
})
