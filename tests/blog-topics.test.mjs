import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import ts from 'typescript'

function loadTypeScript(url) {
  const source = readFileSync(url, 'utf8')
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText
  const context = vm.createContext({
    exports: {},
    require: (path) => loadTypeScript(new URL(`${path}.ts`, url)),
  })
  vm.runInContext(compiled, context)
  return context.exports
}

const blog = loadTypeScript(new URL('../src/lib/blogPosts.ts', import.meta.url))
const profile = loadTypeScript(new URL('../src/lib/siteProfile.ts', import.meta.url))
const copy = loadTypeScript(new URL('../src/lib/siteCopy.ts', import.meta.url))

test('InterviewBuddy is the #1 flagship featured project ahead of AIDR and Squabble', () => {
  assert.equal(profile.FEATURED_PROJECTS[0].title, 'InterviewBuddy')
  assert.equal(profile.FEATURED_PROJECTS[0].slug, 'agent-interview')
  assert.equal(profile.FEATURED_PROJECTS[1].slug, 'aidr')
  assert.equal(profile.FEATURED_PROJECTS[2].slug, 'squabble')
})

test('open-eBackup / OceanProtect company infrastructure project lives in WORK_PROJECTS, never in homepage copy', () => {
  assert.equal(profile.WORK_PROJECTS.length, 1)
  const work = profile.WORK_PROJECTS[0]
  assert.match(work.title, /OceanProtect/i)
  assert.match(work.title, /open-eBackup/i)
  assert.ok(work.links.some((l) => l.href === 'https://gitcode.com/eBackup/open-eBackup'))
  assert.ok(work.links.some((l) => l.href === 'https://e.huawei.com/cn/products/storage/oceanprotect'))

  for (const locale of ['zh-CN', 'en']) {
    const c = copy.SITE_COPY[locale]
    const homeSurfaceCopy = JSON.stringify({
      hero: c.hero,
      turns: c.turns,
      timeline: c.timeline,
      projectsBySlug: c.projectsBySlug,
      agent: c.agent,
      footer: c.footer,
    })
    assert.doesNotMatch(homeSurfaceCopy, /open-eBackup|OceanProtect/i)
  }
  const appSource = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')
  assert.doesNotMatch(appSource, /open-eBackup|OceanProtect|WORK_PROJECTS/i)
})

test('blog topic grouping and counts accurately partition all posts', () => {
  const counts = blog.getBlogTopicCounts()
  const total = counts.reduce((sum, item) => sum + item.count, 0)
  assert.equal(total, blog.BLOG_POSTS.length)
  assert.deepEqual(
    Array.from(counts, (c) => [c.group, c.count]),
    [
      ['InterviewBuddy', 21],
      ['Squabble', 4],
      ['AIDR', 3],
      ['TripCompanion', 1],
    ],
  )
  const pinned = blog.BLOG_POSTS.filter((p) => p.pinned)
  assert.equal(pinned.length, 1)
  assert.equal(pinned[0].slug, 'interviewbuddy-rag-v3-ablation-and-production-architecture')
  assert.equal(pinned[0].featured, true)
})

test('blog year grouping sorts descending and formats short dates cleanly', () => {
  const grouped = blog.getPostsByYear(blog.BLOG_POSTS)
  assert.equal(grouped[0].year, '2026')
  assert.equal(grouped[0].posts.length, blog.BLOG_POSTS.length)
  assert.equal(blog.formatShortMonthDay('2026-11-06'), '11月6日')
  assert.equal(blog.formatShortMonthDay('2026-11-27'), '11月27日')
})
