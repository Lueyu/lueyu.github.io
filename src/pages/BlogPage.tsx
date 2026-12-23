import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import {
  BLOG_POSTS,
  BLOG_TOPIC_GROUPS,
  getBlogPost,
  getBlogPostKindLabel,
  getBlogTopicCounts,
  getBlogTopicGroup,
  getSubsystemLabel,
  isEvolvedPost,
  type BlogPostMeta,
  type BlogTopicGroup,
} from '../lib/blogPosts'
import {
  BLOG_PROJECT_BLUEPRINTS,
  BLOG_PROJECT_ORDER,
  getBlogProjectBlueprint,
  type BlogProjectBlueprint,
  type BlogProjectGroup,
} from '../lib/blogProjects'
import { useLocale } from '../lib/locale'
import { getSiteCopy } from '../lib/siteCopy'
import '../content-pages.css'

type ScopeMode = 'all' | 'mainline'

const EN_PROJECT_BADGE: Record<BlogProjectGroup, string> = {
  InterviewBuddy: 'Flagship',
  AIDR: 'Security & Infra',
  Squabble: 'Multi-Agent Research',
  TripCompanion: 'Full-Stack Lab',
}

const EN_PROJECT_ONE_LINER: Record<BlogProjectGroup, string> = {
  InterviewBuddy:
    'Production AI interview prep Agent combining hybrid RAG, prefix-cached context compaction, and bounded ReAct orchestration.',
  AIDR: 'AI data resilience platform deriving Agent blast radius from live tool call graphs, plus an 11-rule trajectory safety benchmark.',
  Squabble:
    'Self-hosted multi-Agent investment research workbench compiling bull/bear debate into traceable reports with bilingual earnings RAG.',
  TripCompanion:
    'Client-encrypted offline PWA travel companion paired with a zero-token doorbell local single-authority Agent and dual-source rail routing.',
}

const SUCCESSOR_SHORT_LABELS: Record<string, { zh: string; en: string }> = {
  'interviewbuddy-rag-v3-ablation-and-production-architecture': {
    zh: 'RAG v3',
    en: 'RAG v3',
  },
  'interviewbuddy-context-cache-and-async-compaction': {
    zh: '四区前缀缓存与异步压缩',
    en: '4-Zone Prefix Cache',
  },
  'careerpilot-hybrid-routing-and-semantic-workflow': {
    zh: '三级混合路由与状态机',
    en: 'Hybrid Routing & State Machine',
  },
  'careerpilot-product-redesign': {
    zh: '新版 Agent 工作台',
    en: 'Agent Workbench Redesign',
  },
}

function cleanSubsystemLabel(label: string): string {
  return label.replace(/^\d+\.\s*/, '')
}

function getProjectBadgeLabel(bp: BlogProjectBlueprint, count: number, en: boolean): string {
  if (en) {
    return `${EN_PROJECT_BADGE[bp.group]} · ${count} posts`
  }
  return `${bp.badgeLabel} · ${count} 篇`
}

function getProjectCtaLabel(bp: BlogProjectBlueprint, en: boolean): string {
  if (!en) return bp.overviewCta
  if (bp.overviewReady && bp.overviewSlug) {
    return 'Read system overview →'
  }
  return 'Explore project architecture →'
}

function getSuccessorShortLabel(successor: BlogPostMeta, en: boolean): string {
  const mapped = SUCCESSOR_SHORT_LABELS[successor.slug]
  if (mapped) return en ? mapped.en : mapped.zh
  return cleanSubsystemLabel(getSubsystemLabel(successor))
}

function getMainlineTier(post: BlogPostMeta): number {
  if (post.kind === 'overview') return 0
  if (post.pinned || post.featured) return 1
  return 2
}

function orderMainlinePosts(
  posts: readonly BlogPostMeta[],
  activeTopic: 'all' | BlogTopicGroup,
): BlogPostMeta[] {
  if (activeTopic !== 'all') {
    return [...posts].sort((a, b) => a.seriesOrder - b.seriesOrder)
  }
  return [...posts].sort((a, b) => {
    const tierDiff = getMainlineTier(a) - getMainlineTier(b)
    if (tierDiff !== 0) return tierDiff
    const dateDiff = b.date.localeCompare(a.date)
    if (dateDiff !== 0) return dateDiff
    const pinnedDiff = (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)
    if (pinnedDiff !== 0) return pinnedDiff
    const orderDiff = a.seriesOrder - b.seriesOrder
    if (orderDiff !== 0) return orderDiff
    const projectDiff =
      BLOG_PROJECT_ORDER.indexOf(getBlogTopicGroup(a)) -
      BLOG_PROJECT_ORDER.indexOf(getBlogTopicGroup(b))
    if (projectDiff !== 0) return projectDiff
    return a.slug.localeCompare(b.slug)
  })
}

function orderEvolvedPosts(
  posts: readonly BlogPostMeta[],
  activeTopic: 'all' | BlogTopicGroup,
): BlogPostMeta[] {
  if (activeTopic !== 'all') {
    return [...posts].sort((a, b) => a.seriesOrder - b.seriesOrder)
  }
  return [...posts].sort(
    (a, b) => b.date.localeCompare(a.date) || a.seriesOrder - b.seriesOrder || a.slug.localeCompare(b.slug),
  )
}

export default function BlogPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [scope, setScope] = useState<ScopeMode>('all')
  const locale = useLocale()
  const en = locale === 'en'
  const copy = getSiteCopy(locale)

  const rawTopic = searchParams.get('topic')
  const normalizedTopic = rawTopic === 'CareerPilot' ? 'InterviewBuddy' : rawTopic
  const activeTopic: 'all' | BlogTopicGroup =
    normalizedTopic && (BLOG_TOPIC_GROUPS as readonly string[]).includes(normalizedTopic)
      ? (normalizedTopic as BlogTopicGroup)
      : 'all'

  const topicCounts = useMemo(() => getBlogTopicCounts(), [])
  const countByGroup = useMemo(() => {
    const map = new Map<BlogProjectGroup, number>()
    for (const item of topicCounts) {
      map.set(item.group, item.count)
    }
    return map
  }, [topicCounts])

  const filteredPosts = useMemo(
    () =>
      activeTopic === 'all'
        ? BLOG_POSTS
        : BLOG_POSTS.filter((post) => getBlogTopicGroup(post) === activeTopic),
    [activeTopic],
  )

  const mainlinePosts = useMemo(
    () => orderMainlinePosts(filteredPosts.filter((post) => !isEvolvedPost(post)), activeTopic),
    [filteredPosts, activeTopic],
  )

  const evolvedPosts = useMemo(
    () => orderEvolvedPosts(filteredPosts.filter((post) => isEvolvedPost(post)), activeTopic),
    [filteredPosts, activeTopic],
  )

  function selectTopic(topic: 'all' | BlogTopicGroup) {
    if (topic === 'all') {
      setSearchParams({}, { replace: true })
    } else {
      setSearchParams({ topic }, { replace: true })
    }
  }

  return (
    <main id="project-content" tabIndex={-1} className="content-page modern-subpage blog-page">
      <header className="blog-index-head">
        <p className="page-kicker blog-index-kicker tabular">
          {en
            ? `ENGINEERING NOTES · ${BLOG_POSTS.length} DEEP DIVES`
            : `ENGINEERING NOTES · ${BLOG_POSTS.length} 篇深度复盘`}
        </p>
        <h1>{en ? 'Engineering Notes & Evolution' : '工程博客与系统演进手记'}</h1>
        <p className="page-lead blog-index-lead">
          {en
            ? 'Organized by system overviews, architecture evaluations, design rationales, and production postmortems—start from any project roadmap to build a mental model in 3 minutes.'
            : '按项目全景、核心架构评测、功能设计与生产复盘组织——陌生读者可从任一项目导读 3 分钟建立全局地图。'}
        </p>
      </header>

      <section className="blog-roadmap-section" aria-labelledby="blog-roadmap-heading">
        <div className="blog-section-head">
          <h2 id="blog-roadmap-heading" className="blog-section-title">
            {en ? 'Start Here · Three Project Roadmaps' : '从这里读起 · 三大项目全景路线图'}
          </h2>
          <span className="blog-section-hint">
            {en ? 'Start with the overview, then dive into subsystems' : '先读全景导读，再按子系统深潜'}
          </span>
        </div>

        <div className="blog-roadmap-grid">
          {BLOG_PROJECT_ORDER.map((group) => {
            const bp = BLOG_PROJECT_BLUEPRINTS[group]
            const count = countByGroup.get(group) ?? 0
            const ctaTo =
              bp.overviewReady && bp.overviewSlug
                ? `/blog/${bp.overviewSlug}`
                : bp.projectPagePath

            return (
              <article key={group} className="blog-roadmap-card" data-tone={bp.tone}>
                <div className="blog-roadmap-top">
                  <div className="blog-roadmap-head">
                    <div className="blog-roadmap-brand">
                      <span className="blog-roadmap-bar" aria-hidden="true" />
                      <h3 className="blog-roadmap-name">{bp.displayName}</h3>
                    </div>
                    <span className="blog-roadmap-pill tabular">
                      {getProjectBadgeLabel(bp, count, en)}
                    </span>
                  </div>

                  <p className="blog-roadmap-desc">
                    {en ? EN_PROJECT_ONE_LINER[group] : bp.oneLiner}
                  </p>

                  <div
                    className="blog-roadmap-subsystems"
                    aria-label={en ? `${bp.displayName} subsystems` : `${bp.displayName} 核心子系统`}
                  >
                    {bp.subsystems.map((node) => (
                      <span key={node.id} className="blog-roadmap-subpill">
                        {cleanSubsystemLabel(node.label)}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="blog-roadmap-foot">
                  <Link className="blog-roadmap-cta" to={ctaTo}>
                    {getProjectCtaLabel(bp, en)}
                  </Link>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <div className="blog-controls-row">
        <div
          className="blog-topic-filters"
          role="group"
          aria-label={en ? 'Filter by project' : '按项目筛选'}
        >
          <button
            type="button"
            className={`filter-pill ${activeTopic === 'all' ? 'is-active' : ''}`}
            aria-pressed={activeTopic === 'all'}
            onClick={() => selectTopic('all')}
          >
            <span>{copy.blogPage.allFilter}</span>
            <span className="tabular filter-pill-count">{BLOG_POSTS.length}</span>
          </button>
          {topicCounts.map(({ group, count }) => (
            <button
              key={group}
              type="button"
              className={`filter-pill ${activeTopic === group ? 'is-active' : ''}`}
              aria-pressed={activeTopic === group}
              onClick={() => selectTopic(group)}
            >
              <span>{group}</span>
              <span className="tabular filter-pill-count">{count}</span>
            </button>
          ))}
        </div>

        <div
          className="blog-scope-group"
          role="group"
          aria-label={en ? 'Filter by architecture lineage' : '按架构演进范围筛选'}
        >
          <span className="blog-scope-label">{en ? 'Scope:' : '显示范围：'}</span>
          <button
            type="button"
            className={`filter-pill blog-scope-pill ${scope === 'mainline' ? 'is-active' : ''}`}
            aria-pressed={scope === 'mainline'}
            onClick={() => setScope('mainline')}
          >
            <span>{en ? 'Mainline only' : '仅主力架构'}</span>
            <span className="tabular filter-pill-count">{mainlinePosts.length}</span>
          </button>
          <button
            type="button"
            className={`filter-pill blog-scope-pill ${scope === 'all' ? 'is-active' : ''}`}
            aria-pressed={scope === 'all'}
            onClick={() => setScope('all')}
          >
            <span>{en ? 'Include evolution' : '含历史演进'}</span>
            <span className="tabular filter-pill-count">{filteredPosts.length}</span>
          </button>
        </div>
      </div>

      <section className="blog-list-section" aria-labelledby="blog-mainline-heading">
        <div className="blog-section-head">
          <h2 id="blog-mainline-heading" className="blog-section-title">
            {en ? 'Mainline Architecture & Deep Dives' : '主力架构与专题实录'}
          </h2>
          <span className="blog-section-hint">
            {activeTopic === 'all'
              ? en
                ? 'Ordered by reading path · overview first, then subsystems'
                : '按推荐阅读顺序排列 · 先全景后子系统'
              : en
                ? `${activeTopic} reading order · overview to subsystems`
                : `${activeTopic} 推荐阅读序 · 先全景后子系统`}
          </span>
        </div>

        <div className="blog-swiss-list">
          {mainlinePosts.map((post) => {
            const group = getBlogTopicGroup(post)
            const bp = getBlogProjectBlueprint(group)
            const subsystem = cleanSubsystemLabel(getSubsystemLabel(post))

            return (
              <Link key={post.slug} to={`/blog/${post.slug}`} className="blog-swiss-row">
                <div className="blog-swiss-left">
                  <span className={`blog-swiss-project is-${bp.tone}`}>
                    <i aria-hidden="true" />
                    <span>{group}</span>
                  </span>
                  <span className="blog-swiss-sep" aria-hidden="true">·</span>
                  <span className="blog-swiss-subsystem">{subsystem}</span>
                </div>

                <div className="blog-swiss-center">
                  <h3 className="blog-swiss-title">{post.title}</h3>
                  <p className="blog-swiss-sub">{post.subtitle}</p>
                </div>

                <span className={`blog-kind-pill is-${post.kind}`}>
                  {getBlogPostKindLabel(post.kind, locale)}
                </span>

                <span className="blog-swiss-meta tabular">
                  {post.readingTime} · {post.dateLabel}
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      {scope === 'all' && evolvedPosts.length > 0 && (
        <section className="blog-evo-section" aria-labelledby="blog-evo-heading">
          <div className="blog-evo-head">
            <h2 id="blog-evo-heading" className="blog-evo-heading">
              {en
                ? `Evolution Lineage · ${evolvedPosts.length} Historical Iterations (Superseded by Current Mainline)`
                : `演进谱系 · ${evolvedPosts.length} 篇历史迭代记录（已由新版主力架构承接）`}
            </h2>
            <span className="blog-section-hint">
              {en ? 'Full iteration trail with direct successor links' : '保留完整踩坑过程，直达对应新版'}
            </span>
          </div>

          <div className="blog-evo-list">
            {evolvedPosts.map((post) => {
              const successor = post.lineage.supersededBy
                ? getBlogPost(post.lineage.supersededBy)
                : undefined
              const successorShort = successor
                ? getSuccessorShortLabel(successor, en)
                : undefined

              return (
                <div key={post.slug} className="blog-evo-row">
                  <div className="blog-evo-main">
                    <span className="blog-evo-badge">{en ? 'Archive' : '演进史'}</span>
                    <Link className="blog-evo-title" to={`/blog/${post.slug}`}>
                      {post.title}
                    </Link>
                  </div>
                  {successor && successorShort && (
                    <Link
                      className="blog-evo-successor"
                      to={`/blog/${successor.slug}`}
                      title={successor.title}
                    >
                      {en
                        ? `Superseded by ${successorShort} →`
                        : `后续已升级至 ${successorShort} →`}
                    </Link>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      )}

      <Link className="page-back" to="/">{copy.blogPage.backHome}</Link>
    </main>
  )
}
