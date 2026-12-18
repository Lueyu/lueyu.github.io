import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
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
  assert.equal(aidr.overviewReady, false)
  assert.equal(aidr.overviewSlug, undefined)
  assert.equal(aidr.projectPagePath, '/projects/aidr')

  assert.equal(squabble.subsystems.length, 4)
  assert.equal(squabble.tone, 'green')
  assert.equal(squabble.overviewReady, false)
  assert.equal(squabble.overviewSlug, undefined)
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
    '/projects/aidr',
    '/projects/squabble',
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

  // 3. Legacy post (no keyTakeaways) still renders single .ed-tldr and localizes badge in EN
  const modLegacyPost = loadTs(
    new URL('../src/pages/BlogPostPage.tsx', import.meta.url),
    createPageStubs({ slug: 'interviewbuddy-rag-v3-ablation-and-production-architecture' }),
  )
  const treeLegacyPost = modLegacyPost.default()
  assert.equal(findNodes(treeLegacyPost, (n) => hasClass(n, 'ed-tldr')).length, 1)
  assert.doesNotMatch(extractText(treeLegacyPost), rawEnumRegex)

  const modLegacyEn = loadTs(
    new URL('../src/pages/BlogPostPage.tsx', import.meta.url),
    createPageStubs({ slug: 'interviewbuddy-rag-v3-ablation-and-production-architecture', locale: 'en' }),
  )
  const treeLegacyEn = modLegacyEn.default()
  const tldrEn = findNodes(treeLegacyEn, (n) => hasClass(n, 'ed-tldr'))
  assert.equal(tldrEn.length, 1)
  assert.match(extractText(tldrEn[0]), /TL;DR · Summary/)
  assert.doesNotMatch(extractText(treeLegacyEn), rawEnumRegex)

  // 4. First post in AIDR falls back cleanly to /projects/aidr on left; last post falls back to /blog on right
  const modAidrFirst = loadTs(
    new URL('../src/pages/BlogPostPage.tsx', import.meta.url),
    createPageStubs({ slug: 'zero-backdoors-aidr-on-kubernetes' }),
  )
  const aidrFirstCards = findNodes(modAidrFirst.default(), (n) => hasClass(n, 'br-series-card'))
  assert.equal(aidrFirstCards.length, 2)
  assert.equal(aidrFirstCards[0].props.to, '/projects/aidr')
  assert.equal(aidrFirstCards[1].props.to, '/blog/aidr-trace-dataset-11-rules-and-small-model-eval')

  const modAidrLast = loadTs(
    new URL('../src/pages/BlogPostPage.tsx', import.meta.url),
    createPageStubs({ slug: 'aidr-trace-dataset-11-rules-and-small-model-eval' }),
  )
  const aidrLastCards = findNodes(modAidrLast.default(), (n) => hasClass(n, 'br-series-card'))
  assert.equal(aidrLastCards.length, 2)
  assert.equal(aidrLastCards[0].props.to, '/blog/zero-backdoors-aidr-on-kubernetes')
  assert.equal(aidrLastCards[1].props.to, '/blog')

  // 5. Last post in InterviewBuddy links back to overviewSlug on right
  const modIbLast = loadTs(
    new URL('../src/pages/BlogPostPage.tsx', import.meta.url),
    createPageStubs({ slug: 'careerpilot-agent-workspace' }),
  )
  const ibLastCards = findNodes(modIbLast.default(), (n) => hasClass(n, 'br-series-card'))
  assert.equal(ibLastCards.length, 2)
  assert.equal(ibLastCards[1].props.to, '/blog/interviewbuddy-system-overview')
})

test('computeKvCacheSim models prefix invalidation, new 4-zone steady state, and old turn-13 sliding-window cliff accurately', () => {
  const labMod = loadTs(
    new URL('../src/components/blog/labs/KVCacheLab.tsx', import.meta.url),
    createPageStubs(),
  )
  assert.equal(typeof labMod.computeKvCacheSim, 'function')
  assert.equal(typeof labMod.default, 'function')

  const { computeKvCacheSim } = labMod

  // 1. Mutating Zone 1 always invalidates all 4 zones from Token 0 onward (0% hit, 1.00x price)
  for (const mode of ['new', 'old']) {
    for (const turn of [1, 8, 13, 20, 30]) {
      const sim = computeKvCacheSim(mode, turn, true)
      assert.equal(sim.hitRatePct, 0, `Expected 0% hit when zone1Mutated (${mode}, turn ${turn})`)
      assert.equal(sim.effectiveUnitPrice, 1, `Expected 1.00x unit price when zone1Mutated (${mode}, turn ${turn})`)
      assert.equal(sim.zones.length, 4)
      assert.ok(
        sim.zones.every((z) => z.status === 'fresh'),
        `Expected all 4 zones invalidated when zone1Mutated (${mode}, turn ${turn})`,
      )
    }
  }

  // 2. New 4-zone async compaction: cold start at turn 1, steady >= 82% hit & +0 ms blocking at turns 20 & 30
  const newT1 = computeKvCacheSim('new', 1, false)
  assert.equal(newT1.hitRatePct, 0)
  assert.equal(newT1.syncBlockingMs, 0)
  assert.ok(newT1.zones.every((z) => z.status === 'fresh'))

  for (const turn of [20, 30]) {
    const sim = computeKvCacheSim('new', turn, false)
    assert.equal(sim.syncBlockingMs, 0, `New mode must keep +0 ms sync blocking at turn ${turn}`)
    assert.ok(sim.hitRatePct >= 82, `New mode hit rate should be >= 82% at turn ${turn}, got ${sim.hitRatePct}`)
    assert.equal(sim.zones[0].status, 'cached')
    assert.equal(sim.zones[1].status, 'cached')
    assert.equal(sim.zones[2].status, 'cached')
    assert.equal(sim.zones[3].status, 'fresh')
    assert.ok(sim.effectiveUnitPrice <= 0.27)
  }

  const newT20 = computeKvCacheSim('new', 20, false)
  const newT30 = computeKvCacheSim('new', 30, false)
  assert.equal(newT20.hitRatePct, 85.6)
  assert.equal(newT20.effectiveUnitPrice, 0.23)
  assert.ok(Math.abs(newT30.cumulativeBillCny - 0.051) < 0.001, `Expected new turn-30 bill ~0.051, got ${newT30.cumulativeBillCny}`)

  // 3. Old fixed-window sync compaction: turn 13+ cliff (<= 31% hit, zones 2-4 invalidated) & sync spike on turn % 3 === 0
  for (const turn of [13, 15, 20, 21, 30]) {
    const sim = computeKvCacheSim('old', turn, false)
    assert.equal(sim.isCliff, true, `Old mode should be in sliding-window cliff at turn ${turn}`)
    assert.ok(sim.hitRatePct <= 31, `Old mode hit rate should collapse <= 31% at turn ${turn}, got ${sim.hitRatePct}`)
    assert.equal(sim.zones[0].status, 'cached')
    assert.equal(sim.zones[1].status, 'fresh')
    assert.equal(sim.zones[2].status, 'fresh')
    assert.equal(sim.zones[3].status, 'fresh')
  }

  for (const turn of [3, 6, 9, 12, 15, 18, 21, 24, 27, 30]) {
    const sim = computeKvCacheSim('old', turn, false)
    assert.equal(sim.isSyncCompactionTurn, true)
    assert.ok(sim.syncBlockingMs > 0, `Expected non-zero sync blocking on old compaction turn ${turn}`)
  }
  assert.equal(computeKvCacheSim('old', 14, false).syncBlockingMs, 0)

  const oldT20 = computeKvCacheSim('old', 20, false)
  const oldT30 = computeKvCacheSim('old', 30, false)
  assert.ok(Math.abs(oldT20.cumulativeBillCny - 0.1376) < 0.001, `Expected old turn-20 bill ~0.1376, got ${oldT20.cumulativeBillCny}`)
  assert.ok(Math.abs(oldT30.cumulativeBillCny - 0.2651) < 0.001, `Expected old turn-30 bill ~0.2651, got ${oldT30.cumulativeBillCny}`)

  // 4. Component renders cleanly with all 4 zones and zero first-person pronouns
  const tree = labMod.default()
  assert.equal(findNodes(tree, (n) => hasClass(n, 'br-lab-card')).length, 1)
  assert.equal(findNodes(tree, (n) => hasClass(n, 'br-lab-zone')).length, 4)
  assert.doesNotMatch(extractText(tree), /我/)
})

test('InterviewBuddyContextCache.tsx complies with Blog v3 editorial, glossary, progressive disclosure, and lab standards', () => {
  const src = readFileSync(
    new URL('../src/components/blog/InterviewBuddyContextCache.tsx', import.meta.url),
    'utf8',
  )
  const labSrc = readFileSync(
    new URL('../src/components/blog/labs/KVCacheLab.tsx', import.meta.url),
    'utf8',
  )

  const forbiddenInternalCodes = /\b(?:B2|B9|B10|K4-\d+|PR\s*#\d+|ADR\s*\d+)\b|routing-b10-live|b9-workflow-signals/i
  const rawInternalEnums = /\b(?:negative_taboo|superseded_decision|arch-eval|fin-rag)\b/

  assert.doesNotMatch(src, /我/, 'InterviewBuddyContextCache.tsx must contain zero first-person pronouns')
  assert.doesNotMatch(labSrc, /我/, 'KVCacheLab.tsx must contain zero first-person pronouns')
  assert.doesNotMatch(src, /bp-summary/, 'InterviewBuddyContextCache.tsx must remove legacy .bp-summary double summary')
  assert.doesNotMatch(src, forbiddenInternalCodes, 'Internal ticket/code leaked in InterviewBuddyContextCache.tsx')
  assert.doesNotMatch(src, rawInternalEnums, 'Raw internal enum string leaked in InterviewBuddyContextCache.tsx')

  assert.match(src, /<BpTakeaways\b/)
  assert.match(src, /<KVCacheLab\s*\/>/)
  assert.match(src, /<BpDeepDive\b/)
  assert.match(src, /<BpBoundary\b/)

  for (const termId of [
    'prefix-kv-cache',
    'ttft',
    'prefill',
    'react',
    'observation-masking',
    'heterogeneous-judge',
  ]) {
    assert.match(
      src,
      new RegExp(`<BpTerm\\s+id=["']${termId}["']`),
      `Missing <BpTerm id="${termId}" /> in InterviewBuddyContextCache.tsx`,
    )
  }
})
