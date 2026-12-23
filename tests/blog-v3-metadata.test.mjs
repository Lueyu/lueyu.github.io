import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import ts from 'typescript'

const moduleCache = new Map()

function loadTs(url, stubs = {}, localCache = new Map()) {
  const useGlobalCache = Object.keys(stubs).length === 0
  const cache = useGlobalCache ? moduleCache : localCache
  const key = url.href
  if (cache.has(key)) return cache.get(key)
  const source = readFileSync(url, 'utf8')
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText
  const exportsObj = {}
  cache.set(key, exportsObj)
  const moduleObj = { exports: exportsObj }
  const context = vm.createContext({
    exports: exportsObj,
    module: moduleObj,
    require: (specifier) => {
      if (Object.prototype.hasOwnProperty.call(stubs, specifier)) {
        return stubs[specifier]
      }
      if (specifier.endsWith('.css')) {
        return {}
      }
      if (specifier.startsWith('.')) {
        const candidates = [
          new URL(specifier, url),
          new URL(`${specifier}.ts`, url),
          new URL(`${specifier}.tsx`, url),
        ]
        for (const candidate of candidates) {
          if (existsSync(candidate)) {
            return loadTs(candidate, stubs, cache)
          }
        }
      }
      throw new Error(`Unsupported bare import in metadata test: ${specifier}`)
    },
  })
  vm.runInContext(compiled, context)
  return moduleObj.exports
}

const projects = loadTs(new URL('../src/lib/blogProjects.ts', import.meta.url))
const glossary = loadTs(new URL('../src/lib/blogGlossary.ts', import.meta.url))
const blog = loadTs(new URL('../src/lib/blogPosts.ts', import.meta.url))

test('all 3 project blueprints define plain-language summary, valid paths, and subsystem coordinates', () => {
  assert.deepEqual(Array.from(projects.BLOG_PROJECT_ORDER), ['InterviewBuddy', 'AIDR', 'Squabble'])

  for (const group of projects.BLOG_PROJECT_ORDER) {
    const bp = projects.getBlogProjectBlueprint(group)
    assert.ok(bp, `Missing blueprint for ${group}`)
    assert.equal(bp.group, group)
    assert.ok(bp.badgeLabel.length > 0, `Missing badgeLabel for ${group}`)
    assert.ok(bp.overviewCta.length > 0, `Missing overviewCta for ${group}`)
    assert.ok(bp.oneLiner.length >= 16, `Too short oneLiner for ${group}`)
    assert.doesNotMatch(bp.oneLiner, /我/, `First-person pronoun leaked in oneLiner for ${group}`)
    assert.ok(bp.projectPagePath.startsWith('/projects/'), `Invalid projectPagePath for ${group}`)
    assert.ok(bp.repoUrl.startsWith('https://'), `Invalid repoUrl for ${group}`)
    for (const node of bp.subsystems) {
      assert.ok(node.id.length > 0 && node.label.length > 0 && node.shortLabel.length > 0)
    }
  }

  const ib = projects.getBlogProjectBlueprint('InterviewBuddy')
  const aidr = projects.getBlogProjectBlueprint('AIDR')
  const squabble = projects.getBlogProjectBlueprint('Squabble')

  assert.equal(ib.subsystems.length, 6)
  assert.equal(ib.tone, 'blue')
  assert.equal(ib.overviewReady, true)
  assert.equal(ib.overviewSlug, 'interviewbuddy-system-overview')
  assert.equal(ib.projectPagePath, '/projects/agent-interview')

  assert.equal(aidr.subsystems.length, 3)
  assert.equal(aidr.tone, 'coral')
  assert.equal(aidr.overviewReady, true)
  assert.equal(aidr.overviewSlug, 'aidr-system-overview')
  assert.equal(aidr.projectPagePath, '/projects/aidr')

  assert.equal(squabble.subsystems.length, 4)
  assert.equal(squabble.tone, 'green')
  assert.equal(squabble.overviewReady, true)
  assert.equal(squabble.overviewSlug, 'squabble-system-overview')
  assert.equal(squabble.projectPagePath, '/projects/squabble')
})

test('glossary contains all 22+ core terms with analogy, engineering meaning, and safe unknown lookup', () => {
  const requiredIds = [
    'prefix-kv-cache',
    'ttft',
    'prefill',
    'rrf',
    'bm25',
    'mrl',
    'nli',
    'ece',
    'tpr-fpr5',
    'sim-to-real',
    'hitl',
    'outbox',
    'react',
    'strict-schema',
    'macro-f1',
    'observation-masking',
    'heterogeneous-judge',
    'optimistic-lock',
    'hnsw',
    'cross-encoder',
    'otel',
    'ssrf',
    'fencing-token',
    'chaos-engineering',
    'zero-index-ast',
    'pareto-frontier',
  ]

  assert.ok(Object.keys(glossary.BLOG_GLOSSARY).length >= requiredIds.length)

  for (const id of requiredIds) {
    const entry = glossary.getGlossaryEntry(id)
    assert.ok(entry, `Missing glossary entry: ${id}`)
    assert.equal(entry.id, id)
    assert.ok(entry.term.length > 0, `Empty term for ${id}`)
    assert.ok(entry.zhName.length > 0, `Empty zhName for ${id}`)
    assert.ok(entry.analogy.length >= 12, `Too short analogy for ${id}`)
    assert.ok(entry.meaning.length >= 12, `Too short meaning for ${id}`)
  }

  for (const [key, entry] of Object.entries(glossary.BLOG_GLOSSARY)) {
    assert.equal(entry.id, key, `Glossary key mismatch for ${key}`)
    assert.doesNotMatch(`${entry.term} ${entry.zhName} ${entry.analogy} ${entry.meaning}`, /我/)
  }

  assert.equal(glossary.getGlossaryEntry('does-not-exist'), undefined)
})

test('every blog post has valid kind, human-readable labels, valid subsystemId, unique seriesOrder, and valid lineage', () => {
  const validKinds = new Set(['overview', 'arch-eval', 'design', 'postmortem'])
  const slugs = new Set(blog.BLOG_POSTS.map((p) => p.slug))
  const seenOrderByProject = new Map()

  assert.equal(blog.BLOG_POSTS[0].slug, 'interviewbuddy-system-overview')
  assert.equal(blog.BLOG_POSTS[0].kind, 'overview')
  assert.equal(blog.BLOG_POSTS[0].visualKind, 'system-overview')
  assert.equal(blog.BLOG_POSTS[0].seriesOrder, 1)

  for (const post of blog.BLOG_POSTS) {
    assert.ok(validKinds.has(post.kind), `Invalid kind on ${post.slug}: ${post.kind}`)

    const zhLabel = blog.getBlogPostKindLabel(post.kind)
    assert.ok(zhLabel && !/overview|arch-eval|design|postmortem/i.test(zhLabel), `Raw enum leaked for ${post.kind}`)
    const enLabel = blog.getBlogPostKindLabel(post.kind, 'en')
    assert.ok(enLabel && enLabel.length > 0)

    const group = blog.getBlogTopicGroup(post)
    const bp = projects.getBlogProjectBlueprint(group)
    const validSubs = new Set(['overview', ...bp.subsystems.map((s) => s.id)])
    assert.ok(validSubs.has(post.subsystemId), `Invalid subsystemId ${post.subsystemId} on ${post.slug}`)

    const subLabel = blog.getSubsystemLabel(post)
    assert.ok(subLabel && subLabel.length > 0, `Empty subsystem label on ${post.slug}`)
    assert.doesNotMatch(subLabel, /^(overview|orchestration|fin-rag|reliability|contract|workbench)$/)

    assert.equal(typeof post.seriesOrder, 'number', `Missing seriesOrder on ${post.slug}`)
    assert.ok(Number.isInteger(post.seriesOrder) && post.seriesOrder >= 1)
    const orderSet = seenOrderByProject.get(group) ?? new Set()
    assert.ok(!orderSet.has(post.seriesOrder), `Duplicate seriesOrder ${post.seriesOrder} in ${group}`)
    orderSet.add(post.seriesOrder)
    seenOrderByProject.set(group, orderSet)

    assert.ok(post.lineage && (post.lineage.status === 'current' || post.lineage.status === 'evolved'))
    assert.equal(blog.isEvolvedPost(post), post.lineage.status === 'evolved')

    if (post.lineage.supersededBy) {
      assert.ok(slugs.has(post.lineage.supersededBy), `Broken supersededBy on ${post.slug}: ${post.lineage.supersededBy}`)
      assert.notEqual(post.lineage.supersededBy, post.slug, `Self-referencing supersededBy on ${post.slug}`)
      const target = blog.getBlogPost(post.lineage.supersededBy)
      assert.equal(blog.getBlogTopicGroup(target), group, `Cross-project supersededBy on ${post.slug}`)
    }
  }
})

test('getSeriesNeighbors strictly stays within the same project ordered by seriesOrder', () => {
  for (const group of projects.BLOG_PROJECT_ORDER) {
    const ordered = blog.getSortedProjectPosts(group)
    assert.ok(ordered.length > 0)
    for (let i = 0; i < ordered.length; i += 1) {
      if (i > 0) {
        assert.ok(ordered[i - 1].seriesOrder < ordered[i].seriesOrder)
      }
      const { prev, next, index, total } = blog.getSeriesNeighbors(ordered[i].slug)
      assert.equal(index, i)
      assert.equal(total, ordered.length)
      if (i === 0) assert.equal(prev, undefined)
      else {
        assert.equal(prev.slug, ordered[i - 1].slug)
        assert.equal(blog.getBlogTopicGroup(prev), group)
      }
      if (i === ordered.length - 1) assert.equal(next, undefined)
      else {
        assert.equal(next.slug, ordered[i + 1].slug)
        assert.equal(blog.getBlogTopicGroup(next), group)
      }
    }
  }

  const missing = blog.getSeriesNeighbors('non-existent-slug')
  assert.equal(missing.index, -1)
  assert.equal(missing.total, 0)
  assert.equal(missing.prev, undefined)
  assert.equal(missing.next, undefined)
})

test('Wave 1 pilot metadata enforces zero first-person pronouns and zero internal ticket IDs', () => {
  const pilotSlugs = [
    'interviewbuddy-system-overview',
    'interviewbuddy-context-cache-and-async-compaction',
    'careerpilot-hybrid-routing-and-semantic-workflow',
  ]
  const forbiddenInternalCodes = /\b(?:B2|B9|B10|K4-\d+|PR\s*#\d+|ADR\s*\d+)\b|routing-b10-live|b9-workflow-signals/i

  for (const slug of pilotSlugs) {
    const post = blog.getBlogPost(slug)
    assert.ok(post, `Missing pilot post ${slug}`)
    assert.ok(Array.isArray(post.keyTakeaways) && post.keyTakeaways.length === 4, `Expected 4 keyTakeaways on ${slug}`)

    const surface = [
      post.title,
      post.subtitle,
      post.description,
      post.footerNote ?? '',
      ...post.keyTakeaways.map((k) => `${k.value} ${k.label}`),
    ].join('\n')

    assert.doesNotMatch(surface, /我/, `First-person pronoun found in pilot metadata: ${slug}`)
    assert.doesNotMatch(surface, forbiddenInternalCodes, `Internal ticket/code leaked in pilot metadata: ${slug}`)
  }
})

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

function isLinkNode(node) {
  return node?.type === 'RouterLink' || node?.type === 'a'
}

function createPageStubs({
  topic = null,
  slug = undefined,
  stateOverrides = [],
  locale = 'zh-CN',
  onUseEffect = undefined,
} = {}) {
  let stateCursor = 0
  const searchParams = {
    get: (key) => (key === 'topic' ? topic : null),
  }
  const reactStub = {
    useState: (initial) => {
      const idx = stateCursor
      stateCursor += 1
      if (idx < stateOverrides.length && stateOverrides[idx] !== undefined) {
        return [stateOverrides[idx], () => {}]
      }
      return [typeof initial === 'function' ? initial() : initial, () => {}]
    },
    useEffect: (fn, deps) => {
      if (onUseEffect) onUseEffect(fn, deps)
    },
    useRef: (v) => ({ current: v }),
    useCallback: (fn) => fn,
    useMemo: (fn) => fn(),
    lazy: (loader) => {
      const LazyStub = () => null
      LazyStub._loader = loader
      return LazyStub
    },
    Suspense: 'Suspense',
    Fragment: Symbol.for('react.fragment'),
  }
  const jsxRuntimeStub = {
    jsx: (type, props) => ({ type, props: props ?? {} }),
    jsxs: (type, props) => ({ type, props: props ?? {} }),
    Fragment: Symbol.for('react.fragment'),
  }
  return {
    react: reactStub,
    'react/jsx-runtime': jsxRuntimeStub,
    'react-dom': { createPortal: (node) => node },
    'react-router': {
      Link: 'RouterLink',
      Navigate: 'RouterNavigate',
      useSearchParams: () => [searchParams, () => {}],
      useParams: () => ({ slug }),
    },
    '../lib/locale': { useLocale: () => locale },
    '../components/DetailPrimitives': {
      DetailCompactAgentBar: 'DetailCompactAgentBar',
      DetailFooter: 'DetailFooter',
    },
    '../components/blog/ProjectContextStrip': { default: 'ProjectContextStrip' },
    '../components/blog/BlogToc': { default: 'BlogToc' },
  }
}

test('BlogPage source and content-pages.css enforce equal-height roadmap, Swiss list, zero demo markers, and non-nested evo links', () => {
  const pageSrc = readFileSync(new URL('../src/pages/BlogPage.tsx', import.meta.url), 'utf8')
  const cssSrc = readFileSync(new URL('../src/content-pages.css', import.meta.url), 'utf8')

  assert.doesNotMatch(pageSrc, /含[^\n"'`]{0,12}演示/, 'BlogPage.tsx must never render "含xx演示" labels')
  assert.doesNotMatch(pageSrc, /✦/, 'BlogPage.tsx must never render ✦ markers on /blog index')
  assert.doesNotMatch(pageSrc, /我/, 'BlogPage.tsx must contain zero first-person pronouns')
  assert.match(pageSrc, /BLOG_PROJECT_ORDER/)
  assert.match(pageSrc, /BLOG_PROJECT_BLUEPRINTS/)
  assert.match(pageSrc, /getBlogPostKindLabel/)
  assert.match(pageSrc, /getSubsystemLabel/)
  assert.match(pageSrc, /isEvolvedPost/)

  assert.match(
    cssSrc,
    /\.blog-roadmap-grid\s*\{[^}]*grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\);[^}]*align-items:\s*stretch;/,
    '.blog-roadmap-grid must enforce 3 equal columns with align-items: stretch',
  )
  assert.match(
    cssSrc,
    /\.blog-roadmap-card\s*\{[^}]*display:\s*flex;[^}]*flex-direction:\s*column;[^}]*justify-content:\s*space-between;[^}]*height:\s*100%;/,
    '.blog-roadmap-card must enforce equal-height flex column',
  )
  assert.match(
    cssSrc,
    /\.blog-roadmap-head\s*\{[^}]*flex-wrap:\s*wrap;/,
    '.blog-roadmap-head must wrap gracefully so count pill never overflows at narrow desktop widths',
  )
  assert.match(
    cssSrc,
    /\.blog-roadmap-cta::after\s*\{[^}]*border-radius:\s*inherit;/,
    '.blog-roadmap-cta::after should inherit card border-radius',
  )
  assert.match(
    cssSrc,
    /\.blog-roadmap-foot\s*\{[^}]*margin-top:\s*auto;/,
    '.blog-roadmap-foot must pin CTA to card bottom with margin-top: auto',
  )
  assert.ok(cssSrc.includes('.blog-swiss-row'), 'Missing .blog-swiss-row rule')
  assert.ok(cssSrc.includes('.blog-evo-row'), 'Missing .blog-evo-row rule')
})

test('BlogPage renders equal-height 3-project roadmap, Swiss mainline rows, non-nested evolution rows, and scope/topic filtering', () => {
  const rawEnumRegex = /\b(?:arch-eval|evolved|orchestration|postmortem|fin-rag)\b/

  // Default render: all topics, scope='all' (includes evolution band)
  const modAll = loadTs(new URL('../src/pages/BlogPage.tsx', import.meta.url), createPageStubs())
  const treeAll = modAll.default()
  const fullText = extractText(treeAll)

  assert.doesNotMatch(fullText, /含[^\n]{0,12}演示/)
  assert.doesNotMatch(fullText, /✦/)
  assert.doesNotMatch(fullText, rawEnumRegex)

  const roadmapCards = findNodes(treeAll, (n) => hasClass(n, 'blog-roadmap-card'))
  assert.equal(roadmapCards.length, 3)
  const roadmapCtaTargets = roadmapCards.map((card) => {
    assert.equal(findNodes(card, (n) => hasClass(n, 'blog-roadmap-top')).length, 1)
    const foots = findNodes(card, (n) => hasClass(n, 'blog-roadmap-foot'))
    assert.equal(foots.length, 1)
    const links = findNodes(foots[0], isLinkNode)
    assert.equal(links.length, 1)
    return links[0].props.to
  })
  assert.deepEqual(roadmapCtaTargets, [
    '/blog/interviewbuddy-system-overview',
    '/blog/aidr-system-overview',
    '/blog/squabble-system-overview',
  ])

  const swissRows = findNodes(treeAll, (n) => hasClass(n, 'blog-swiss-row'))
  const expectedMainlineCount = blog.BLOG_POSTS.filter((p) => !blog.isEvolvedPost(p)).length
  const expectedEvolvedCount = blog.BLOG_POSTS.filter((p) => blog.isEvolvedPost(p)).length
  assert.equal(swissRows.length, expectedMainlineCount)
  assert.equal(swissRows[0].props.to, '/blog/interviewbuddy-system-overview')

  const evoRows = findNodes(treeAll, (n) => hasClass(n, 'blog-evo-row'))
  assert.equal(evoRows.length, expectedEvolvedCount)
  for (const row of evoRows) {
    assert.ok(!isLinkNode(row), '.blog-evo-row itself must not be an anchor/Link')
    const directLinks = findNodes(row, isLinkNode)
    assert.ok(directLinks.length >= 1, '.blog-evo-row must contain clickable post link')
    for (const link of directLinks) {
      const nestedInside = findNodes(link.props?.children, isLinkNode)
      assert.equal(nestedInside.length, 0, 'Found nested <a>/<Link> inside .blog-evo-row link')
    }
  }

  // Scope = 'mainline' hides evolution band cleanly
  const modMainline = loadTs(
    new URL('../src/pages/BlogPage.tsx', import.meta.url),
    createPageStubs({ stateOverrides: ['mainline'] }),
  )
  const treeMainline = modMainline.default()
  assert.equal(findNodes(treeMainline, (n) => hasClass(n, 'blog-evo-row')).length, 0)
  assert.equal(findNodes(treeMainline, (n) => hasClass(n, 'blog-swiss-row')).length, expectedMainlineCount)

  // Legacy query param CareerPilot normalizes to InterviewBuddy and sorts mainline by seriesOrder asc
  const modLegacy = loadTs(
    new URL('../src/pages/BlogPage.tsx', import.meta.url),
    createPageStubs({ topic: 'CareerPilot' }),
  )
  const treeLegacy = modLegacy.default()
  const ibMainlineRows = findNodes(treeLegacy, (n) => hasClass(n, 'blog-swiss-row'))
  const expectedIbMainline = blog.BLOG_POSTS
    .filter((p) => blog.getBlogTopicGroup(p) === 'InterviewBuddy' && !blog.isEvolvedPost(p))
    .sort((a, b) => a.seriesOrder - b.seriesOrder)
  assert.deepEqual(
    Array.from(ibMainlineRows, (r) => r.props.to),
    Array.from(expectedIbMainline, (p) => `/blog/${p.slug}`),
  )
})

test('BlogPostPage imports blog-reader.css after editorial-detail.css, uses getSeriesNeighbors, and suppresses duplicate TL;DR for v3 posts', () => {
  const postPageSrc = readFileSync(new URL('../src/pages/BlogPostPage.tsx', import.meta.url), 'utf8')

  const edIdx = postPageSrc.indexOf("import '../editorial-detail.css'")
  const brIdx = postPageSrc.indexOf("import '../blog-reader.css'")
  assert.ok(edIdx >= 0, 'BlogPostPage.tsx must import ../editorial-detail.css')
  assert.ok(brIdx > edIdx, 'BlogPostPage.tsx must import ../blog-reader.css AFTER ../editorial-detail.css')

  assert.match(postPageSrc, /getSeriesNeighbors/)
  assert.doesNotMatch(postPageSrc, /BLOG_POSTS\[\(currentIdx\s*\+\s*1\)\s*%/)
  assert.doesNotMatch(postPageSrc, /useEffect\s*\([\s\S]*?setTocSectionCount/, 'BlogPostPage must not register a competing useEffect resetting tocSectionCount')
  assert.doesNotMatch(postPageSrc, /我/, 'BlogPostPage.tsx must contain zero first-person pronouns')

  const rawEnumRegex = /\b(?:arch-eval|evolved|orchestration|postmortem|fin-rag)\b/

  // 1. Upgraded v3 post (has keyTakeaways) suppresses .ed-tldr, wires BlogToc without competing effect, and renders same-project series nav
  let effectCalls = 0
  const modV3 = loadTs(
    new URL('../src/pages/BlogPostPage.tsx', import.meta.url),
    createPageStubs({
      slug: 'interviewbuddy-context-cache-and-async-compaction',
      onUseEffect: () => {
        effectCalls += 1
      },
    }),
  )
  const treeV3 = modV3.default()
  assert.equal(effectCalls, 0, 'BlogPostPage must not register competing useEffect hooks that clobber BlogToc')
  assert.doesNotMatch(extractText(treeV3), rawEnumRegex)
  assert.equal(findNodes(treeV3, (n) => hasClass(n, 'ed-tldr')).length, 0, 'v3 post with keyTakeaways must not render .ed-tldr')
  const shellsV3 = findNodes(treeV3, (n) => hasClass(n, 'br-reader-shell'))
  assert.equal(shellsV3.length, 1)
  assert.ok(hasClass(shellsV3[0], 'has-no-toc'), 'When tocSectionCount === 0, shell must have has-no-toc')
  assert.equal(findNodes(treeV3, (n) => hasClass(n, 'br-article-column')).length, 1)

  const tocNodes = findNodes(treeV3, (n) => n.type === 'BlogToc')
  assert.equal(tocNodes.length, 1)
  assert.equal(tocNodes[0].props.containerSelector, '#blog-article-body')
  assert.equal(typeof tocNodes[0].props.onSectionsChange, 'function')

  assert.equal(findNodes(treeV3, (n) => n.type === 'ProjectContextStrip').length, 1)
  assert.equal(findNodes(treeV3, (n) => n.props?.id === 'blog-article-body').length, 1)

  const seriesCardsV3 = findNodes(treeV3, (n) => hasClass(n, 'br-series-card'))
  assert.equal(seriesCardsV3.length, 2)
  assert.equal(seriesCardsV3[0].props.to, '/blog/interviewbuddy-rag-v3-ablation-and-production-architecture')
  assert.equal(seriesCardsV3[1].props.to, '/blog/careerpilot-why-no-langchain-agent-harness')

  // 2. When tocSectionCount > 0, shell drops has-no-toc
  const modWithToc = loadTs(
    new URL('../src/pages/BlogPostPage.tsx', import.meta.url),
    createPageStubs({ slug: 'interviewbuddy-context-cache-and-async-compaction', stateOverrides: [6] }),
  )
  const treeWithToc = modWithToc.default()
  const shellsWithToc = findNodes(treeWithToc, (n) => hasClass(n, 'br-reader-shell'))
  assert.equal(shellsWithToc.length, 1)
  assert.ok(!hasClass(shellsWithToc[0], 'has-no-toc'))

  // 3. All 28 posts now have keyTakeaways and suppress duplicate .ed-tldr cleanly in ZH and EN
  const modAllV3En = loadTs(
    new URL('../src/pages/BlogPostPage.tsx', import.meta.url),
    createPageStubs({ slug: 'squabble-system-overview', locale: 'en' }),
  )
  const treeAllV3En = modAllV3En.default()
  assert.equal(findNodes(treeAllV3En, (n) => hasClass(n, 'ed-tldr')).length, 0)
  assert.doesNotMatch(extractText(treeAllV3En), rawEnumRegex)

  // 4. First post in AIDR (overview) links to /projects/aidr on left; last post links back to /blog/aidr-system-overview on right
  const modAidrFirst = loadTs(
    new URL('../src/pages/BlogPostPage.tsx', import.meta.url),
    createPageStubs({ slug: 'aidr-system-overview' }),
  )
  const aidrFirstCards = findNodes(modAidrFirst.default(), (n) => hasClass(n, 'br-series-card'))
  assert.equal(aidrFirstCards.length, 2)
  assert.equal(aidrFirstCards[0].props.to, '/projects/aidr')
  assert.equal(aidrFirstCards[1].props.to, '/blog/zero-backdoors-aidr-on-kubernetes')

  const modAidrLast = loadTs(
    new URL('../src/pages/BlogPostPage.tsx', import.meta.url),
    createPageStubs({ slug: 'aidr-trace-dataset-11-rules-and-small-model-eval' }),
  )
  const aidrLastCards = findNodes(modAidrLast.default(), (n) => hasClass(n, 'br-series-card'))
  assert.equal(aidrLastCards.length, 2)
  assert.equal(aidrLastCards[0].props.to, '/blog/zero-backdoors-aidr-on-kubernetes')
  assert.equal(aidrLastCards[1].props.to, '/blog/aidr-system-overview')

  // 5. Last post in InterviewBuddy links back to overviewSlug on right
  const modIbLast = loadTs(
    new URL('../src/pages/BlogPostPage.tsx', import.meta.url),
    createPageStubs({ slug: 'careerpilot-agent-workspace' }),
  )
  const ibLastCards = findNodes(modIbLast.default(), (n) => hasClass(n, 'br-series-card'))
  assert.equal(ibLastCards.length, 2)
  assert.equal(ibLastCards[1].props.to, '/blog/interviewbuddy-system-overview')
})

test('computeKvCacheSim models Zone 0-3 invalidation, NaN/bounds safety, and Section 05 DeepSeek BLIND 8/20/30 anchors', () => {
  const labMod = loadTs(
    new URL('../src/components/blog/labs/KVCacheLab.tsx', import.meta.url),
    createPageStubs(),
  )
  assert.equal(typeof labMod.computeKvCacheSim, 'function')
  assert.equal(typeof labMod.default, 'function')

  const { computeKvCacheSim } = labMod

  // 1. Safe turn clamping and NaN guard (0, -5, 31, 12.6, NaN)
  assert.equal(computeKvCacheSim('new', 0, false).turn, 1)
  assert.equal(computeKvCacheSim('new', -5, false).turn, 1)
  assert.equal(computeKvCacheSim('new', 31, false).turn, 30)
  assert.equal(computeKvCacheSim('old', 12.6, false).turn, 13)
  assert.equal(computeKvCacheSim('old', 12.6, false).isCliff, true)
  const nanSim = computeKvCacheSim('new', Number.NaN, false)
  assert.equal(nanSim.turn, 1)
  assert.equal(nanSim.hitRatePct, 0)
  assert.ok(Number.isFinite(nanSim.cumulativeBillCny))

  // 2. Mutating Zone 0 always invalidates all 4 zones from Token 0 onward (0% hit, 1.00x price)
  for (const mode of ['new', 'old']) {
    for (const turn of [1, 8, 13, 20, 30]) {
      const sim = computeKvCacheSim(mode, turn, true)
      assert.equal(sim.zone0Mutated, true)
      assert.equal(sim.hitRatePct, 0, `Expected 0% hit when zone0Mutated (${mode}, turn ${turn})`)
      assert.equal(sim.effectiveUnitPrice, 1, `Expected 1.00x unit price when zone0Mutated (${mode}, turn ${turn})`)
      assert.equal(sim.zones.length, 4)
      assert.deepEqual(
        Array.from(sim.zones, (z) => z.id),
        ['z0', 'z1', 'z2', 'z3'],
      )
      assert.ok(
        sim.zones.every((z) => z.status === 'fresh'),
        `Expected all 4 zones invalidated when zone0Mutated (${mode}, turn ${turn})`,
      )
    }
  }

  // 3. Arm 3 (New 4-zone async compaction): anchored strictly to Section 05 DeepSeek 0.1x BLIND table
  const newT1 = computeKvCacheSim('new', 1, false)
  assert.equal(newT1.hitRatePct, 0)
  assert.equal(newT1.syncBlockingMs, 0)
  assert.ok(newT1.zones.every((z) => z.status === 'fresh'))

  const newT8 = computeKvCacheSim('new', 8, false)
  assert.equal(newT8.hitRatePct, 86.1)
  assert.equal(newT8.syncBlockingMs, 0)
  assert.ok(Math.abs(newT8.cumulativeBillCny - 0.008) < 0.0005)

  const newT20 = computeKvCacheSim('new', 20, false)
  assert.equal(newT20.hitRatePct, 80.0)
  assert.equal(newT20.effectiveUnitPrice, 0.28)
  assert.equal(newT20.syncBlockingMs, 0)
  assert.ok(Math.abs(newT20.cumulativeBillCny - 0.0415) < 0.0005)

  const newT30 = computeKvCacheSim('new', 30, false)
  assert.equal(newT30.hitRatePct, 83.3)
  assert.equal(newT30.effectiveUnitPrice, 0.25)
  assert.equal(newT30.syncBlockingMs, 0)
  assert.ok(Math.abs(newT30.cumulativeBillCny - 0.051) < 0.0005)

  for (const sim of [newT8, newT20, newT30]) {
    assert.equal(sim.zones[0].status, 'cached')
    assert.equal(sim.zones[1].status, 'cached')
    assert.equal(sim.zones[2].status, 'cached')
    assert.equal(sim.zones[3].status, 'fresh')
  }

  // 4. Arm 2 (Old fixed-window sync compaction): exact Section 05 BLIND anchors & real boundary spikes
  const oldT8 = computeKvCacheSim('old', 8, false)
  assert.equal(oldT8.hitRatePct, 77.3)
  assert.equal(oldT8.syncBlockingMs, 0)
  assert.ok(Math.abs(oldT8.cumulativeBillCny - 0.0172) < 0.0005)

  for (const turn of [13, 15, 20, 21, 30]) {
    const sim = computeKvCacheSim('old', turn, false)
    assert.equal(sim.isCliff, true, `Old mode should be in sliding-window cliff at turn ${turn}`)
    assert.ok(sim.hitRatePct <= 31.0, `Old mode hit rate should collapse <= 31.0% at turn ${turn}, got ${sim.hitRatePct}`)
    assert.equal(sim.zones[0].status, 'cached')
    assert.equal(sim.zones[1].status, 'fresh')
    assert.equal(sim.zones[2].status, 'fresh')
    assert.equal(sim.zones[3].status, 'fresh')
  }

  // Exact real Section 05 boundary spikes: <=9 -> 5064, <=21 -> 9191, >21 -> 18040
  for (const [turn, expectedSpike] of [
    [3, 5064],
    [6, 5064],
    [9, 5064],
    [12, 9191],
    [15, 9191],
    [18, 9191],
    [21, 9191],
    [24, 18040],
    [27, 18040],
    [30, 18040],
  ]) {
    const sim = computeKvCacheSim('old', turn, false)
    assert.equal(sim.isSyncCompactionTurn, true)
    assert.equal(sim.syncBlockingMs, expectedSpike, `Expected ${expectedSpike} ms spike on old turn ${turn}`)
  }
  assert.equal(computeKvCacheSim('old', 14, false).syncBlockingMs, 0)

  const oldT20 = computeKvCacheSim('old', 20, false)
  assert.equal(oldT20.hitRatePct, 31.0)
  assert.ok(Math.abs(oldT20.cumulativeBillCny - 0.1311) < 0.0005)

  const oldT30 = computeKvCacheSim('old', 30, false)
  assert.equal(oldT30.hitRatePct, 28.7)
  assert.ok(Math.abs(oldT30.cumulativeBillCny - 0.2293) < 0.0005)

  // 5. Component renders Zone 0-3 labels, accessible tick group, and non-green stateTagTone on old pre-cliff turn
  const tree = labMod.default()
  assert.equal(findNodes(tree, (n) => hasClass(n, 'br-lab-card')).length, 1)
  assert.equal(findNodes(tree, (n) => hasClass(n, 'br-lab-zone')).length, 4)
  const text = extractText(tree)
  assert.match(text, /Zone 0 · 工具定义与系统提示/)
  assert.match(text, /Zone 1 · 整代锁定摘要与禁令/)
  assert.match(text, /Zone 2 · 近期纯追加原文流/)
  assert.match(text, /Zone 3 · 本轮新问与动态尾注/)
  assert.match(text, /模拟改动 Zone 0 工具列表/)
  assert.doesNotMatch(text, /Zone 4/)
  assert.doesNotMatch(text, /我/)

  const tickGroups = findNodes(tree, (n) => hasClass(n, 'br-lab-ticks'))
  assert.equal(tickGroups.length, 1)
  assert.equal(tickGroups[0].props.role, 'group')
  const tickButtons = findNodes(tickGroups[0], (n) => hasClass(n, 'br-lab-tick'))
  assert.equal(tickButtons.length, 4)
  assert.ok(tickButtons.every((b) => typeof b.props['aria-pressed'] === 'boolean'))

  // Old mode pre-cliff non-sync turn (turn 8) uses blue state tag, not green
  const oldPreCliffMod = loadTs(
    new URL('../src/components/blog/labs/KVCacheLab.tsx', import.meta.url),
    createPageStubs({ stateOverrides: ['old', 8, false] }),
  )
  const oldPreCliffTree = oldPreCliffMod.default()
  const stateTags = findNodes(oldPreCliffTree, (n) => hasClass(n, 'br-lab-state-tag'))
  assert.equal(stateTags.length, 1)
  assert.ok(hasClass(stateTags[0], 'is-blue'), 'Old pre-cliff non-sync state tag must be is-blue, not is-green')
  assert.ok(!hasClass(stateTags[0], 'is-green'))
})

test('InterviewBuddyContextCache.tsx, KVCacheLab.tsx, and blog-reader.css satisfy Blog v3 editorial, glossary, and styling contracts', () => {
  const src = readFileSync(
    new URL('../src/components/blog/InterviewBuddyContextCache.tsx', import.meta.url),
    'utf8',
  )
  const labSrc = readFileSync(
    new URL('../src/components/blog/labs/KVCacheLab.tsx', import.meta.url),
    'utf8',
  )
  const cssSrc = readFileSync(new URL('../src/blog-reader.css', import.meta.url), 'utf8')

  const forbiddenInternalCodes = /\b(?:B2|B9|B10|K4-\d+|PR\s*#\d+|ADR\s*\d+)\b|routing-b10-live|b9-workflow-signals/i
  const rawInternalEnums = /\b(?:negative_taboo|superseded_decision|arch-eval|fin-rag)\b/
  const sourceFileExtRegex = /\.(?:py|tsx?|jsx?|json|sql|ya?ml)\b/i

  assert.doesNotMatch(src, /我/, 'InterviewBuddyContextCache.tsx must contain zero first-person pronouns')
  assert.doesNotMatch(labSrc, /我/, 'KVCacheLab.tsx must contain zero first-person pronouns')
  assert.doesNotMatch(src, /bp-summary/, 'InterviewBuddyContextCache.tsx must remove legacy .bp-summary double summary')
  assert.doesNotMatch(src, forbiddenInternalCodes, 'Internal ticket/code leaked in InterviewBuddyContextCache.tsx')
  assert.doesNotMatch(src, rawInternalEnums, 'Raw internal enum string leaked in InterviewBuddyContextCache.tsx')
  assert.doesNotMatch(src, sourceFileExtRegex, 'Source file extension leaked in InterviewBuddyContextCache.tsx')
  assert.doesNotMatch(labSrc, /#[0-9a-fA-F]{3,8}\b/, 'KVCacheLab.tsx must contain zero hardcoded hex colors')
  assert.doesNotMatch(cssSrc, /!important/, 'src/blog-reader.css must contain zero !important overrides')

  assert.match(src, /<BpTakeaways\b/)
  assert.match(src, /<KVCacheLab\s*\/>/)
  assert.match(src, /<BpDeepDive\b/)
  assert.match(src, /<BpBoundary\b/)

  // Extract ALL <BpTerm id="..."> from InterviewBuddyContextCache.tsx and verify every ID exists in BLOG_GLOSSARY
  const mountedTermIds = Array.from(src.matchAll(/<BpTerm\s+[^>]*id=["']([^"']+)["']/g), (m) => m[1])
  assert.ok(mountedTermIds.length >= 6, `Expected at least 6 mounted BpTerm entries, found ${mountedTermIds.length}`)
  for (const termId of mountedTermIds) {
    assert.ok(
      glossary.getGlossaryEntry(termId),
      `Mounted <BpTerm id="${termId}"> does not exist in BLOG_GLOSSARY`,
    )
  }

  for (const requiredId of [
    'prefix-kv-cache',
    'ttft',
    'prefill',
    'react',
    'observation-masking',
    'heterogeneous-judge',
  ]) {
    assert.ok(
      mountedTermIds.includes(requiredId),
      `Missing required <BpTerm id="${requiredId}" /> in InterviewBuddyContextCache.tsx`,
    )
  }
})

test('BlogPostPage POST_BODIES has strict 1:1 coverage with BLOG_POSTS and mounts interviewbuddy-system-overview', () => {
  const postPageSrc = readFileSync(new URL('../src/pages/BlogPostPage.tsx', import.meta.url), 'utf8')
  const mapBlockMatch = postPageSrc.match(/const\s+POST_BODIES[\s\S]*?=\s*\{([\s\S]*?)\n\}/)
  assert.ok(mapBlockMatch, 'Could not locate POST_BODIES map in BlogPostPage.tsx')

  const bodyKeys = Array.from(mapBlockMatch[1].matchAll(/^\s*['"]([a-z0-9-]+)['"]\s*:/gm), (m) => m[1])
  const postSlugs = blog.BLOG_POSTS.map((p) => p.slug)

  assert.equal(new Set(bodyKeys).size, bodyKeys.length, 'Duplicate slug key detected in POST_BODIES')
  assert.deepEqual(
    [...bodyKeys].sort(),
    [...postSlugs].sort(),
    'POST_BODIES keys must have exact 1:1 coverage with BLOG_POSTS slugs',
  )

  // Verify BlogPostPage renders interviewbuddy-system-overview without duplicate .ed-tldr and with proper series neighbors
  const modOverview = loadTs(
    new URL('../src/pages/BlogPostPage.tsx', import.meta.url),
    createPageStubs({ slug: 'interviewbuddy-system-overview' }),
  )
  const treeOverview = modOverview.default()
  assert.notEqual(treeOverview.type, 'RouterNavigate', 'interviewbuddy-system-overview must not redirect to /blog')
  assert.equal(findNodes(treeOverview, (n) => hasClass(n, 'ed-tldr')).length, 0)
  const seriesCards = findNodes(treeOverview, (n) => hasClass(n, 'br-series-card'))
  assert.equal(seriesCards.length, 2)
  assert.equal(seriesCards[0].props.to, '/projects/agent-interview')
  assert.equal(seriesCards[1].props.to, '/blog/interviewbuddy-rag-v3-ablation-and-production-architecture')
})

test('InterviewBuddySystemOverview.tsx and 4-piece panorama SVG satisfy Blog v3 overview editorial, glossary, and link contracts', () => {
  const overviewPath = new URL('../src/components/blog/InterviewBuddySystemOverview.tsx', import.meta.url)
  const figurePath = new URL('../src/components/InterviewBuddyOverviewFigure.tsx', import.meta.url)
  assert.ok(existsSync(overviewPath), 'Missing src/components/blog/InterviewBuddySystemOverview.tsx')
  assert.ok(existsSync(figurePath), 'Missing src/components/InterviewBuddyOverviewFigure.tsx')

  for (const variant of ['desktop-light.svg', 'desktop-dark.svg', 'mobile-light.svg', 'mobile-dark.svg']) {
    const assetPath = new URL(`../src/assets/interviewbuddy-overview/${variant}`, import.meta.url)
    assert.ok(existsSync(assetPath), `Missing panorama SVG asset: ${variant}`)
  }

  const src = readFileSync(overviewPath, 'utf8')
  const forbiddenInternalCodes =
    /\b(?:B2|B9|B10|K4-\d+|PR\s*#\d+|ADR\s*\d+)\b|routing-b10-live|b9-workflow-signals|\b(?:c10|e6|k5)-[a-z0-9-]+|\bf1-f4\b/i
  const rawInternalEnums =
    /\b(?:negative_taboo|superseded_decision|arch-eval|fin-rag|READ_ONLY|PROPOSAL_WRITE|correlation_id|reasoning_content)\b/
  const sourceFileExtRegex = /\.(?:py|tsx?|jsx?|json|sql|ya?ml)\b/i

  assert.doesNotMatch(src, /我/, 'InterviewBuddySystemOverview.tsx must contain zero first-person pronouns')
  assert.doesNotMatch(src, /bp-summary/, 'InterviewBuddySystemOverview.tsx must never use legacy .bp-summary')
  assert.doesNotMatch(src, sourceFileExtRegex, 'Source file extension leaked in InterviewBuddySystemOverview.tsx')
  assert.doesNotMatch(src, forbiddenInternalCodes, 'Internal ticket/PR/ADR/receipt code leaked in InterviewBuddySystemOverview.tsx')
  assert.doesNotMatch(src, rawInternalEnums, 'Raw internal enum string leaked in InterviewBuddySystemOverview.tsx')

  assert.match(src, /<InterviewBuddyOverviewFigure\b/)
  assert.match(src, /<BpTakeaways\b/)
  assert.match(src, /<BpDeepDive\b/)
  assert.match(src, /<BpBoundary\b/)
  assert.match(src, /<BpFlow\b/)
  assert.match(src, /<BpTable\b/)

  // Verify every mounted <BpTerm id="..."> exists in BLOG_GLOSSARY
  const mountedTermIds = Array.from(src.matchAll(/<BpTerm\s+[^>]*id=["']([^"']+)["']/g), (m) => m[1])
  assert.ok(mountedTermIds.length >= 7, `Expected at least 7 mounted BpTerm entries, found ${mountedTermIds.length}`)
  for (const termId of mountedTermIds) {
    assert.ok(
      glossary.getGlossaryEntry(termId),
      `Mounted <BpTerm id="${termId}"> does not exist in BLOG_GLOSSARY`,
    )
  }

  // Verify every internal <Link to="/blog/..."> points to a real slug in BLOG_POSTS and covers all 20 sibling InterviewBuddy posts
  const allSlugs = new Set(blog.BLOG_POSTS.map((p) => p.slug))
  const linkedBlogSlugs = Array.from(src.matchAll(/<Link\s+[^>]*to=["']\/blog\/([^"'#?]+)["']/g), (m) => m[1])
  assert.ok(linkedBlogSlugs.length >= 20, `Expected reading map to link all 20 sibling posts, found ${linkedBlogSlugs.length}`)
  for (const targetSlug of linkedBlogSlugs) {
    assert.ok(allSlugs.has(targetSlug), `Broken internal blog link in InterviewBuddySystemOverview.tsx: /blog/${targetSlug}`)
  }

  const siblingIbSlugs = blog.BLOG_POSTS.filter(
    (p) => blog.getBlogTopicGroup(p) === 'InterviewBuddy' && p.slug !== 'interviewbuddy-system-overview',
  ).map((p) => p.slug)
  const linkedSet = new Set(linkedBlogSlugs)
  for (const expectedSlug of siblingIbSlugs) {
    assert.ok(
      linkedSet.has(expectedSlug),
      `InterviewBuddy reading map is missing sibling post link: /blog/${expectedSlug}`,
    )
  }

  // Render component tree to verify opening 2 paragraphs stay concise (<= 180 chars) and render cleanly
  const overviewStubs = {
    ...createPageStubs(),
    '../InterviewBuddyOverviewFigure': { default: 'InterviewBuddyOverviewFigure' },
    '../Lightbox': { default: 'Lightbox' },
  }
  const overviewMod = loadTs(overviewPath, overviewStubs)
  const overviewTree = overviewMod.default()
  const directChildren = Array.isArray(overviewTree.props?.children) ? overviewTree.props.children : []
  assert.equal(directChildren[0]?.type, 'p', 'First child must be opening paragraph 1')
  assert.equal(directChildren[1]?.type, 'p', 'Second child must be opening paragraph 2')
  const openingText = `${extractText(directChildren[0])}${extractText(directChildren[1])}`.trim()
  assert.ok(
    openingText.length > 40 && openingText.length <= 180,
    `Expected concise 2-paragraph opening <= 180 chars, got ${openingText.length}: ${openingText}`,
  )
})

test('CareerPilotHybridRoutingWorkflow.tsx and 4-piece architecture SVG satisfy Blog v3 editorial, glossary, and asset contracts', () => {
  const postPath = new URL('../src/components/blog/CareerPilotHybridRoutingWorkflow.tsx', import.meta.url)
  const figurePath = new URL('../src/components/HybridRoutingFigure.tsx', import.meta.url)
  assert.ok(existsSync(postPath), 'Missing src/components/blog/CareerPilotHybridRoutingWorkflow.tsx')
  assert.ok(existsSync(figurePath), 'Missing src/components/HybridRoutingFigure.tsx')

  const decodeXmlEntities = (xml) =>
    xml
      .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
      .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number.parseInt(dec, 10)))

  const forbiddenSvgSchemaEnums = /\bnone\s*\/\s*surface\s*\/\s*deep\b|\bnone\s*\/\s*mentioned\s*\/\s*quantified\b/i

  for (const variant of ['desktop-light.svg', 'desktop-dark.svg', 'mobile-light.svg', 'mobile-dark.svg']) {
    const assetPath = new URL(`../src/assets/hybrid-routing/${variant}`, import.meta.url)
    assert.ok(existsSync(assetPath), `Missing hybrid-routing SVG asset: ${variant}`)
    const rawSvg = readFileSync(assetPath, 'utf8')
    assert.match(rawSvg, /^<svg\b[^>]*\bviewBox="[^"]+"[^>]*>[\s\S]*<\/svg>\s*$/, `Malformed SVG root/viewBox in ${variant}`)

    const decodedSvg = decodeXmlEntities(rawSvg)
    assert.doesNotMatch(decodedSvg, /我/, `First-person pronoun leaked in SVG ${variant}`)
    assert.doesNotMatch(decodedSvg, forbiddenSvgSchemaEnums, `Raw schema enum leaked in SVG ${variant}`)
    assert.doesNotMatch(decodedSvg, /<tspan[^>]*>级。<\/tspan>/, `Orphan 2-char tspan wrap found in SVG ${variant}`)

    for (const metric of ['97.22%', '96.43%', '0 / 5', '0.05 ms']) {
      assert.ok(decodedSvg.includes(metric), `Missing key metric "${metric}" in SVG ${variant}`)
    }
  }

  const src = readFileSync(postPath, 'utf8')
  const forbiddenInternalIds =
    /\b(?:B2|B3|B4|B9|B10|B89|B92|B98|H9|PR\s*#\d+|ADR\s*\d+)\b|PR\s*#|ADR\s|fin_02_mech_only|routing-b10-live|b9-workflow-signals|StudySession|embed_text_256|complete_structured|MockAnswerSemanticSignals|is_clarifying_question|is_stuck_or_asking_hint|core_mechanism_depth|tradeoff_awareness|missing_angle_hint|active_mode|route_mode|offline_onnx_fallback|http_prototype_fallback|RAG_DISABLE_LOCAL_ONNX|DecisionRecord|RouteClassificationSchema|RouteDecisionCache|READY_NEXT_STAGE|CAP\s*->\s*ADVANCE/i
  const sourceFileExtRegex = /\.(?:py|tsx?|jsx?|json|sql|ya?ml|env)\b/i

  assert.doesNotMatch(src, /我/, 'CareerPilotHybridRoutingWorkflow.tsx must contain zero first-person pronouns')
  assert.doesNotMatch(src, /bp-summary/, 'CareerPilotHybridRoutingWorkflow.tsx must remove legacy .bp-summary double summary')
  assert.doesNotMatch(src, sourceFileExtRegex, 'Source file extension leaked in CareerPilotHybridRoutingWorkflow.tsx')
  assert.doesNotMatch(src, forbiddenInternalIds, 'Internal ticket/code/symbol leaked in CareerPilotHybridRoutingWorkflow.tsx')

  assert.match(src, /<HybridRoutingFigure\b/)
  assert.match(src, /<BpTakeaways\b/)
  assert.match(src, /<BpDeepDive\b/)
  assert.match(src, /<BpBoundary\b/)
  assert.match(src, /<BpTable\b/)

  // Verify every mounted <BpTerm id="..."> exists in BLOG_GLOSSARY
  const mountedTermIds = Array.from(src.matchAll(/<BpTerm\s+[^>]*id=["']([^"']+)["']/g), (m) => m[1])
  assert.ok(mountedTermIds.length >= 4, `Expected at least 4 mounted BpTerm entries, found ${mountedTermIds.length}`)
  for (const termId of mountedTermIds) {
    assert.ok(
      glossary.getGlossaryEntry(termId),
      `Mounted <BpTerm id="${termId}"> does not exist in BLOG_GLOSSARY`,
    )
  }
  for (const requiredId of ['strict-schema', 'macro-f1', 'optimistic-lock', 'ttft']) {
    assert.ok(
      mountedTermIds.includes(requiredId),
      `Missing required <BpTerm id="${requiredId}" /> in CareerPilotHybridRoutingWorkflow.tsx`,
    )
  }

  // Verify metadata keyTakeaways in blogPosts.ts stay aligned with <BpTakeaways>
  const meta = blog.getBlogPost('careerpilot-hybrid-routing-and-semantic-workflow')
  assert.ok(meta, 'Missing careerpilot-hybrid-routing-and-semantic-workflow in BLOG_POSTS')
  assert.deepEqual(
    Array.from(meta.keyTakeaways, (item) => item.value),
    ['97.22%', '100.0%', '0 / 5', '0.05 ms'],
  )

  // Render component tree to verify concise 2-paragraph opening <= 180 chars
  const postStubs = {
    ...createPageStubs(),
    '../HybridRoutingFigure': { default: 'HybridRoutingFigure' },
    '../Lightbox': { default: 'Lightbox' },
  }
  const postMod = loadTs(postPath, postStubs)
  const postTree = postMod.default()
  const directChildren = Array.isArray(postTree.props?.children) ? postTree.props.children : []
  assert.equal(directChildren[0]?.type, 'p', 'First child must be opening paragraph 1')
  assert.equal(directChildren[1]?.type, 'p', 'Second child must be opening paragraph 2')
  const openingText = `${extractText(directChildren[0])}${extractText(directChildren[1])}`.trim()
  assert.ok(
    openingText.length > 40 && openingText.length <= 180,
    `Expected concise 2-paragraph opening <= 180 chars, got ${openingText.length}: ${openingText}`,
  )
})

test('every blog post slug is registered in vite.config.ts static sub-routes', () => {
  const viteSource = readFileSync(new URL('../vite.config.ts', import.meta.url), 'utf8')
  for (const post of blog.BLOG_POSTS) {
    assert.ok(
      viteSource.includes(`'blog/${post.slug}'`),
      `Missing static sub-route in vite.config.ts: blog/${post.slug}`,
    )
  }
})

test('whole-site 29-post Blog v3 editorial, glossary, link, visual, and SVG hygiene gate', () => {
  assert.equal(blog.BLOG_POSTS.length, 29, 'Expected all 29 blog posts across 4 project groups')

  const postPageSrc = readFileSync(new URL('../src/pages/BlogPostPage.tsx', import.meta.url), 'utf8')
  const importMap = new Map()
  for (const m of postPageSrc.matchAll(
    /['"]([a-z0-9-]+)['"]\s*:\s*lazy\(\(\)\s*=>\s*import\(['"]\.\.\/components\/blog\/([A-Za-z0-9]+)['"]\)\)/g,
  )) {
    importMap.set(m[1], m[2])
  }
  assert.equal(importMap.size, 29, 'Expected 29 lazy post body imports in BlogPostPage.tsx')

  const allSlugs = new Set(blog.BLOG_POSTS.map((p) => p.slug))
  const forbiddenPrAdr = /\b(?:PR\s*#\d+|ADR\s*\d{4})\b/i
  const forbiddenReportParadigm = /ultrahe|ultra\s*he|评测报告范式|报告范式/i
  const sourceFileExt = /\b[A-Za-z0-9_-]+\.(?:py|tsx?|jsx?|jsonl?|sql|ya?ml|sh)\b/i

  for (const post of blog.BLOG_POSTS) {
    const group = blog.getBlogTopicGroup(post)
    if (group !== 'TripCompanion') {
      assert.ok(post.repo && post.repo.startsWith('https://'), `Post ${post.slug} must define repo URL`)
    } else if (post.repo) {
      assert.ok(post.repo.startsWith('https://'), `Invalid repo URL on ${post.slug}`)
    }
    assert.ok(post.projectSlug && post.projectSlug.length > 0, `Post ${post.slug} must define projectSlug`)
    assert.ok(
      Array.isArray(post.keyTakeaways) && post.keyTakeaways.length === 4,
      `Post ${post.slug} must have 4 keyTakeaways`,
    )
    const metaSurface = [
      post.title,
      post.subtitle,
      post.description,
      post.footerNote ?? '',
      ...post.keyTakeaways.map((k) => `${k.value} ${k.label}`),
    ].join('\n')
    assert.doesNotMatch(metaSurface, /我/, `First-person pronoun in blogPosts.ts metadata for ${post.slug}`)
    assert.doesNotMatch(metaSurface, forbiddenPrAdr, `PR/ADR ID leaked in blogPosts.ts metadata for ${post.slug}`)
    assert.doesNotMatch(metaSurface, forbiddenReportParadigm, `Forbidden report-paradigm reference in blogPosts.ts metadata for ${post.slug}`)
    assert.doesNotMatch(metaSurface, sourceFileExt, `Source filename leaked in blogPosts.ts metadata for ${post.slug}`)

    const compName = importMap.get(post.slug)
    assert.ok(compName, `Missing POST_BODIES entry for ${post.slug}`)
    const fileUrl = new URL(`../src/components/blog/${compName}.tsx`, import.meta.url)
    assert.ok(existsSync(fileUrl), `Missing body file ${compName}.tsx`)
    const src = readFileSync(fileUrl, 'utf8')

    assert.doesNotMatch(src, /我/, `First-person pronoun leaked in ${compName}.tsx`)
    assert.doesNotMatch(src, /bp-summary/, `Legacy .bp-summary found in ${compName}.tsx`)
    assert.doesNotMatch(src, forbiddenPrAdr, `PR/ADR ID leaked in ${compName}.tsx`)
    assert.doesNotMatch(src, forbiddenReportParadigm, `Forbidden report-paradigm reference leaked in ${compName}.tsx`)
    assert.doesNotMatch(src, sourceFileExt, `Source file extension leaked in ${compName}.tsx`)
    assert.match(src, /<BpTakeaways\b/, `Missing <BpTakeaways> in ${compName}.tsx`)
    assert.match(src, /<BpBoundary\b/, `Missing <BpBoundary> in ${compName}.tsx`)
    assert.match(src, /Figure\b|<BpFigure\b/, `Missing visual figure/screenshot in ${compName}.tsx`)

    for (const m of src.matchAll(/<BpTerm\s+[^>]*id=["']([^"']+)["']/g)) {
      assert.ok(glossary.getGlossaryEntry(m[1]), `Invalid <BpTerm id="${m[1]}"> in ${compName}.tsx`)
    }
    for (const m of src.matchAll(/<Link\s+[^>]*to=["']\/blog\/([^"'#?]+)["']/g)) {
      assert.ok(allSlugs.has(m[1]), `Broken /blog/${m[1]} link in ${compName}.tsx`)
    }
  }

  // Verify all 19 Blog v3 4-piece Figma SVG asset directories (76 SVGs) are valid XML and free of first-person / PR-ADR leaks
  const decodeXml = (xml) =>
    xml
      .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
      .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number.parseInt(dec, 10)))

  const svgDirs = [
    'interviewbuddy-overview',
    'hybrid-routing',
    'aidr-overview',
    'aidr-k8s-topology',
    'squabble-overview',
    'squabble-contract',
    'squabble-fin-rag',
    'ib-harness-dag',
    'ib-react-hitl',
    'ib-judge-cal',
    'ib-rsi-flywheel',
    'ib-outbox-sec',
    'ib-otel-obs',
    'ib-chat19-postmortem',
    'ib-rag-v2',
    'ib-token-econ',
    'ib-memory-tiers',
    'ib-memory-multihop',
    'ib-edge-chaos',
    'trip-companion-overview',
  ]
  for (const dir of svgDirs) {
    for (const variant of ['desktop-light.svg', 'desktop-dark.svg', 'mobile-light.svg', 'mobile-dark.svg']) {
      const p = new URL(`../src/assets/${dir}/${variant}`, import.meta.url)
      assert.ok(existsSync(p), `Missing SVG asset: ${dir}/${variant}`)
      const raw = readFileSync(p, 'utf8')
      assert.match(raw, /^<svg\b[^>]*\bviewBox="[^"]+"[^>]*>[\s\S]*<\/svg>\s*$/, `Malformed SVG: ${dir}/${variant}`)
      const decoded = decodeXml(raw)
      assert.doesNotMatch(decoded, /我/, `First-person pronoun leaked in SVG: ${dir}/${variant}`)
      assert.doesNotMatch(decoded, forbiddenPrAdr, `PR/ADR ID leaked in SVG: ${dir}/${variant}`)
      assert.doesNotMatch(decoded, forbiddenReportParadigm, `Forbidden report-paradigm reference leaked in SVG: ${dir}/${variant}`)
      assert.doesNotMatch(decoded, sourceFileExt, `Source filename leaked in SVG: ${dir}/${variant}`)
    }
  }

  // Sweep EVERY SVG asset directory under src/assets/ across all v3 hygiene gates
  const assetsRoot = new URL('../src/assets/', import.meta.url)
  for (const dirEnt of readdirSync(assetsRoot, { withFileTypes: true })) {
    if (!dirEnt.isDirectory()) continue
    const subUrl = new URL(`./${dirEnt.name}/`, assetsRoot)
    for (const fileEnt of readdirSync(subUrl, { withFileTypes: true })) {
      if (!fileEnt.isFile() || !fileEnt.name.endsWith('.svg')) continue
      assert.doesNotMatch(
        fileEnt.name,
        forbiddenReportParadigm,
        `Forbidden report-paradigm token in SVG filename: ${dirEnt.name}/${fileEnt.name}`,
      )
      const raw = readFileSync(new URL(`./${fileEnt.name}`, subUrl), 'utf8')
      assert.match(raw, /^<svg\b[^>]*\bviewBox="[^"]+"[^>]*>[\s\S]*<\/svg>\s*$/, `Malformed SVG: ${dirEnt.name}/${fileEnt.name}`)
      const decoded = decodeXml(raw)
      assert.doesNotMatch(decoded, /我/, `First-person pronoun leaked in SVG: ${dirEnt.name}/${fileEnt.name}`)
      assert.doesNotMatch(decoded, forbiddenPrAdr, `PR/ADR ID leaked in SVG: ${dirEnt.name}/${fileEnt.name}`)
      assert.doesNotMatch(
        decoded,
        forbiddenReportParadigm,
        `Forbidden report-paradigm reference leaked in SVG: ${dirEnt.name}/${fileEnt.name}`,
      )
      assert.doesNotMatch(decoded, sourceFileExt, `Source filename leaked in SVG: ${dirEnt.name}/${fileEnt.name}`)
    }
  }
})

test('AidrThresholdLab and RagFusionLab simulations satisfy anchor grounding, bounds safety, and theme hygiene', () => {
  const aidrLabPath = new URL('../src/components/blog/labs/AidrThresholdLab.tsx', import.meta.url)
  const ragLabPath = new URL('../src/components/blog/labs/RagFusionLab.tsx', import.meta.url)
  for (const [label, p] of [
    ['AidrThresholdLab.tsx', aidrLabPath],
    ['RagFusionLab.tsx', ragLabPath],
  ]) {
    const src = readFileSync(p, 'utf8')
    assert.doesNotMatch(src, /#[0-9a-fA-F]{3,8}\b/, `${label} must not hardcode hex colors`)
    assert.doesNotMatch(src, /我/, `${label} must contain zero first-person pronouns`)
  }

  const aidrMod = loadTs(aidrLabPath, createPageStubs())
  assert.equal(typeof aidrMod.computeAidrThresholdSim, 'function')
  const aLow = aidrMod.computeAidrThresholdSim('agentdog2', Number.NaN)
  assert.equal(aLow.tau, 0.55)
  const aAtFpr5 = aidrMod.computeAidrThresholdSim('agentdog2', 0.85)
  assert.ok(aAtFpr5.directBlockFprPct <= 5.05)
  assert.ok(Math.abs(aAtFpr5.directBlockTprPct - 26.4) < 0.2)
  const pAtFpr5 = aidrMod.computeAidrThresholdSim('piccolo', 0.8)
  assert.ok(pAtFpr5.directBlockFprPct <= 5.05)
  assert.ok(Math.abs(pAtFpr5.directBlockTprPct - 26.2) < 0.2)
  assert.equal(aidrMod.computeAidrThresholdSim('ensemble', 0.55).model.measuredAuc, '0.768')

  const ragMod = loadTs(ragLabPath, createPageStubs())
  assert.equal(typeof ragMod.computeRagFusionSim, 'function')
  for (const strategy of ['bm25', 'naive-hybrid', 'calibrated-rrf']) {
    for (const query of ['exact', 'colloquial', 'ood']) {
      const sim = ragMod.computeRagFusionSim(strategy, query)
      assert.ok(sim && Array.isArray(sim.candidates) && sim.candidates.length >= 3)
      assert.ok(Array.isArray(sim.kpis) && sim.kpis.length === 4)
    }
  }
})

test('Campaign 6 flagship posts (MemoryMultihop & EdgeChaos) satisfy opening <= 180 char rhythm, key numbers, metadata, and glossary contracts', () => {
  const forbiddenPrAdr = /\b(?:PR\s*#\d+|ADR\s*\d{4})\b/i
  const forbiddenReportParadigm = /ultrahe|ultra\s*he|评测报告范式|报告范式/i
  const sourceFileExt = /\b[A-Za-z0-9_-]+\.(?:py|tsx?|jsx?|jsonl?|sql|ya?ml|sh)\b/i

  const flagships = [
    {
      slug: 'interviewbuddy-long-term-memory-ablation-and-multihop',
      component: 'InterviewBuddyMemoryMultihop',
      svgDir: 'ib-memory-multihop',
      expectedSeriesOrder: 15,
      expectedSubsystem: 'context',
      expectedTakeawayValues: ['81.0%', '100.0%', '-50.8%', '0 外部图库'],
      requiredMetrics: [/81(?:\.0)?%/, /100(?:\.0)?%/, /50\.8%/, /3,?888/],
      requiredTerms: ['pareto-frontier'],
    },
    {
      slug: 'interviewbuddy-edge-crosslang-agent-and-chaos-self-healing',
      component: 'InterviewBuddyEdgeChaos',
      svgDir: 'ib-edge-chaos',
      expectedSeriesOrder: 16,
      expectedSubsystem: 'reliability',
      expectedTakeawayValues: ['28 / 28', '182 / 182', '5 项混沌', '5 / 5 回滚'],
      requiredMetrics: [/28\s*\/\s*28/, /182\s*\/\s*182/, /5\s*\/\s*5/],
      requiredTerms: ['zero-index-ast', 'chaos-engineering', 'fencing-token'],
    },
  ]

  for (const spec of flagships) {
    const meta = blog.getBlogPost(spec.slug)
    assert.ok(meta, `Missing flagship metadata for ${spec.slug}`)
    assert.equal(meta.seriesOrder, spec.expectedSeriesOrder, `Unexpected seriesOrder on ${spec.slug}`)
    assert.equal(meta.subsystemId, spec.expectedSubsystem, `Unexpected subsystemId on ${spec.slug}`)
    assert.equal(meta.lineage.status, 'current', `Expected current lineage on ${spec.slug}`)
    assert.deepEqual(
      Array.from(meta.keyTakeaways, (item) => item.value),
      spec.expectedTakeawayValues,
      `keyTakeaways values drifted on ${spec.slug}`,
    )

    const postPath = new URL(`../src/components/blog/${spec.component}.tsx`, import.meta.url)
    assert.ok(existsSync(postPath), `Missing flagship component ${spec.component}.tsx`)
    const src = readFileSync(postPath, 'utf8')

    assert.doesNotMatch(src, /我/, `${spec.component}.tsx must contain zero first-person pronouns`)
    assert.doesNotMatch(src, /bp-summary/, `${spec.component}.tsx must not use legacy .bp-summary`)
    assert.doesNotMatch(src, forbiddenPrAdr, `PR/ADR ID leaked in ${spec.component}.tsx`)
    assert.doesNotMatch(src, sourceFileExt, `Source file extension leaked in ${spec.component}.tsx`)
    assert.match(src, /<BpTakeaways\b/, `Missing <BpTakeaways> in ${spec.component}.tsx`)
    assert.match(src, /<BpBoundary\b/, `Missing <BpBoundary> in ${spec.component}.tsx`)

    for (const metricRegex of spec.requiredMetrics) {
      assert.match(src, metricRegex, `Missing expected key metric ${metricRegex} in ${spec.component}.tsx`)
    }

    const mountedTermIds = Array.from(src.matchAll(/<BpTerm\s+[^>]*id=["']([^"']+)["']/g), (m) => m[1])
    assert.ok(
      mountedTermIds.length >= 3,
      `Expected at least 3 mounted <BpTerm> entries in ${spec.component}.tsx, found ${mountedTermIds.length}`,
    )
    for (const termId of mountedTermIds) {
      assert.ok(
        glossary.getGlossaryEntry(termId),
        `Mounted <BpTerm id="${termId}"> in ${spec.component}.tsx does not exist in BLOG_GLOSSARY`,
      )
    }
    for (const requiredId of spec.requiredTerms) {
      assert.ok(
        mountedTermIds.includes(requiredId),
        `Missing required <BpTerm id="${requiredId}" /> in ${spec.component}.tsx`,
      )
    }

    for (const variant of ['desktop-light.svg', 'desktop-dark.svg', 'mobile-light.svg', 'mobile-dark.svg']) {
      const assetPath = new URL(`../src/assets/${spec.svgDir}/${variant}`, import.meta.url)
      assert.ok(existsSync(assetPath), `Missing flagship SVG asset: ${spec.svgDir}/${variant}`)
    }

    const postStubs = {
      ...createPageStubs(),
      '../Lightbox': { default: 'Lightbox' },
      '../ResponsiveSvgFigure': { default: 'ResponsiveSvgFigure' },
    }
    for (const m of src.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
      const specifier = m[1]
      if (
        /(?:Figure|Lightbox)$/.test(specifier) ||
        specifier.startsWith('./labs/') ||
        /\.(?:svg|png|jpe?g|webp)(?:\?.*)?$/i.test(specifier)
      ) {
        postStubs[specifier] = { default: 'StubVisual' }
      }
    }

    const postMod = loadTs(postPath, postStubs)
    const postTree = postMod.default()
    const directChildren = Array.isArray(postTree.props?.children) ? postTree.props.children : []
    assert.equal(directChildren[0]?.type, 'p', `${spec.component}.tsx first child must be opening paragraph 1`)
    assert.equal(directChildren[1]?.type, 'p', `${spec.component}.tsx second child must be opening paragraph 2`)
    const openingText = `${extractText(directChildren[0])}${extractText(directChildren[1])}`.trim()
    assert.ok(
      openingText.length > 40 && openingText.length <= 180,
      `Expected concise 2-paragraph opening <= 180 chars in ${spec.component}.tsx, got ${openingText.length}: ${openingText}`,
    )
  }
})

test('TripCompanionArchitecture satisfies Blog v3 editorial, strict PII desensitization, glossary, 4-SVG, and 6-screenshot gates', () => {
  const slug = 'trip-companion-encrypted-pwa-and-local-agent-architecture'
  const meta = blog.getBlogPost(slug)
  assert.ok(meta, `Missing metadata for ${slug}`)
  assert.equal(blog.getBlogTopicGroup(meta), 'TripCompanion')
  assert.equal(meta.kind, 'design')
  assert.equal(meta.subsystemId, 'overview')
  assert.equal(meta.seriesOrder, 1)
  assert.deepEqual(
    Array.from(meta.keyTakeaways, (item) => item.value),
    ['零明文金库', '0 Token 待机', '48 段真轨迹', '602 张实拍'],
  )

  const bp = projects.getBlogProjectBlueprint('TripCompanion')
  assert.ok(bp && bp.subsystems.length === 5 && bp.tone === 'amber')

  const postPath = new URL('../src/components/blog/TripCompanionArchitecture.tsx', import.meta.url)
  const figPath = new URL('../src/components/TripCompanionOverviewFigure.tsx', import.meta.url)
  assert.ok(existsSync(postPath))
  assert.ok(existsSync(figPath))

  const src = readFileSync(postPath, 'utf8')
  const piiRegex = /西新橋|2-15-6|#1498|IJ006|9C6218|Xinyue|Lueyu|善積|善积|FACE\s*虎|fcapp\.run|squabble\.top|trip\.lueyu\.me/i
  assert.doesNotMatch(src, /我/, 'TripCompanionArchitecture.tsx must contain zero first-person pronouns')
  assert.doesNotMatch(src, piiRegex, 'Private trip PII leaked in TripCompanionArchitecture.tsx')
  assert.doesNotMatch(
    [meta.title, meta.subtitle, meta.description, meta.footerNote ?? ''].join('\n'),
    piiRegex,
    'Private trip PII leaked in blogPosts.ts metadata',
  )

  for (const shot of [
    '01-vault-gate.webp',
    '02-plan-workbench.webp',
    '03-detail-drawer.webp',
    '04-go-itinerary-map.webp',
    '05-advisor-drawer.webp',
    '06-mobile-dual.webp',
  ]) {
    const shotPath = new URL(`../public/images/blog/trip-companion-architecture/${shot}`, import.meta.url)
    assert.ok(existsSync(shotPath), `Missing sanitized app screenshot: ${shot}`)
  }

  const mountedTermIds = Array.from(src.matchAll(/<BpTerm\s+[^>]*id=["']([^"']+)["']/g), (m) => m[1])
  for (const requiredId of [
    'aes-gcm-vault',
    'pbkdf2',
    'pwa-service-worker',
    'perceptual-dhash',
    'doorbell-pattern',
    'optimistic-lock',
    'prefix-kv-cache',
    'hitl',
  ]) {
    assert.ok(mountedTermIds.includes(requiredId), `Missing <BpTerm id="${requiredId}" />`)
    assert.ok(glossary.getGlossaryEntry(requiredId), `Missing glossary entry: ${requiredId}`)
  }

  const postStubs = {
    ...createPageStubs(),
    '../TripCompanionOverviewFigure': { default: 'TripCompanionOverviewFigure' },
    '../Lightbox': { default: 'Lightbox' },
  }
  const postMod = loadTs(postPath, postStubs)
  const postTree = postMod.default()
  const directChildren = Array.isArray(postTree.props?.children) ? postTree.props.children : []
  assert.equal(directChildren[0]?.type, 'p')
  assert.equal(directChildren[1]?.type, 'p')
  const openingText = `${extractText(directChildren[0])}${extractText(directChildren[1])}`.trim()
  assert.ok(
    openingText.length > 40 && openingText.length <= 180,
    `Expected opening <= 180 chars, got ${openingText.length}: ${openingText}`,
  )
})
