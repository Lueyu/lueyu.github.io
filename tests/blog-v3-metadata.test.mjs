import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import ts from 'typescript'

const moduleCache = new Map()

function loadTs(url) {
  const key = url.href
  if (moduleCache.has(key)) return moduleCache.get(key)
  const source = readFileSync(url, 'utf8')
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText
  const exportsObj = {}
  moduleCache.set(key, exportsObj)
  const context = vm.createContext({
    exports: exportsObj,
    require: (specifier) => {
      if (specifier.startsWith('.')) {
        const resolved = specifier.endsWith('.ts')
          ? new URL(specifier, url)
          : new URL(`${specifier}.ts`, url)
        return loadTs(resolved)
      }
      throw new Error(`Unsupported bare import in metadata test: ${specifier}`)
    },
  })
  vm.runInContext(compiled, context)
  return exportsObj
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
