import {
  lazy,
  Suspense,
  useState,
  type ComponentType,
  type LazyExoticComponent,
} from 'react'
import { Link, Navigate, useParams } from 'react-router'
import {
  getBlogPost,
  getBlogPostKindLabel,
  getBlogTopicGroup,
  getSeriesNeighbors,
  getSubsystemLabel,
  type BlogPostMeta,
} from '../lib/blogPosts'
import { getBlogProjectBlueprint } from '../lib/blogProjects'
import { useLocale } from '../lib/locale'
import { DetailCompactAgentBar, DetailFooter } from '../components/DetailPrimitives'
import BlogToc from '../components/blog/BlogToc'
import ProjectContextStrip from '../components/blog/ProjectContextStrip'
import '../editorial-detail.css'
import '../blog-reader.css'

const POST_BODIES: Record<string, LazyExoticComponent<ComponentType>> = {
  'interviewbuddy-system-overview': lazy(() => import('../components/blog/InterviewBuddySystemOverview')),
  'aidr-system-overview': lazy(() => import('../components/blog/AidrSystemOverview')),
  'squabble-system-overview': lazy(() => import('../components/blog/SquabbleSystemOverview')),
  'trip-companion-encrypted-pwa-and-local-agent-architecture': lazy(() => import('../components/blog/TripCompanionArchitecture')),
  'interviewbuddy-long-term-memory-ablation-and-multihop': lazy(() => import('../components/blog/InterviewBuddyMemoryMultihop')),
  'interviewbuddy-edge-crosslang-agent-and-chaos-self-healing': lazy(() => import('../components/blog/InterviewBuddyEdgeChaos')),
  'interviewbuddy-transparent-timeline-and-parallel-react': lazy(() => import('../components/blog/InterviewBuddyTransparentTimeline')),
  'interviewbuddy-context-cache-and-async-compaction': lazy(() => import('../components/blog/InterviewBuddyContextCache')),
  'interviewbuddy-rag-v3-ablation-and-production-architecture': lazy(() => import('../components/blog/InterviewBuddyRagV3')),
  'aidr-trace-dataset-11-rules-and-small-model-eval': lazy(() => import('../components/blog/AidrTraceDatasetEval')),
  'careerpilot-chat19-harness-postmortem': lazy(() => import('../components/blog/CareerPilotChat19Postmortem')),
  'careerpilot-otel-genai-observability-and-dev-lens': lazy(() => import('../components/blog/CareerPilotOtelObservability')),
  'careerpilot-token-economics-prefix-cache-ttft': lazy(() => import('../components/blog/CareerPilotTokenEconomics')),
  'careerpilot-three-tier-memory-and-long-context': lazy(() => import('../components/blog/CareerPilotThreeTierMemory')),
  'careerpilot-hybrid-routing-and-semantic-workflow': lazy(() => import('../components/blog/CareerPilotHybridRoutingWorkflow')),
  'careerpilot-bounded-react-hitl-trajectory': lazy(() => import('../components/blog/CareerPilotBoundedReactHitl')),
  'careerpilot-rsi-self-improvement-flywheel': lazy(() => import('../components/blog/CareerPilotRsiFlywheel')),
  'careerpilot-why-no-langchain-agent-harness': lazy(() => import('../components/blog/CareerPilotWhyNoLangchain')),
  'careerpilot-industrial-hybrid-rag-v2': lazy(() => import('../components/blog/CareerPilotHybridRagV2')),
  'careerpilot-reliability-outbox-and-security-defense': lazy(() => import('../components/blog/CareerPilotReliabilitySecurity')),
  'careerpilot-llm-as-a-judge-calibration': lazy(() => import('../components/blog/CareerPilotLlmJudgeCalibration')),
  'careerpilot-product-redesign': lazy(() => import('../components/blog/CareerPilotProductRedesign')),
  'careerpilot-agent-workspace': lazy(() => import('../components/blog/CareerPilotAgentWorkspace')),
  'careerpilot-auto-routing': lazy(() => import('../components/blog/CareerPilotAutoRouting')),
  'squabble-financial-rag': lazy(() => import('../components/blog/SquabbleFinancialRag')),
  'careerpilot-streaming-polish': lazy(() => import('../components/blog/CareerPilotStreamingPolish')),
  'squabble-from-debate-to-silence': lazy(() => import('../components/blog/SquabbleDebateToSilence')),
  'rebuilding-squabble-for-daily-use': lazy(() => import('../components/blog/RebuildingSquabbleDaily')),
  'zero-backdoors-aidr-on-kubernetes': lazy(() => import('../components/blog/ZeroBackdoorsAidrK8s')),
}

function cleanSubsystemLabel(post: BlogPostMeta): string {
  return getSubsystemLabel(post).replace(/^\d+\.\s*/, '')
}

function BlogBodySkeleton() {
  return (
    <div className="bp-body-skeleton" aria-busy="true" aria-label="正在加载文章正文">
      <div className="bp-skel-line is-wide" />
      <div className="bp-skel-line" />
      <div className="bp-skel-line is-short" />
      <div className="bp-skel-block" />
      <div className="bp-skel-line" />
      <div className="bp-skel-line is-short" />
    </div>
  )
}

export default function BlogPostPage() {
  const { slug } = useParams()
  const locale = useLocale()
  const isEn = locale === 'en'
  const [tocSectionCount, setTocSectionCount] = useState(0)

  const post = slug ? getBlogPost(slug) : undefined
  const Body = post ? POST_BODIES[post.slug] : undefined

  if (!post || !Body) {
    return <Navigate to="/blog" replace />
  }

  const group = getBlogTopicGroup(post)
  const blueprint = getBlogProjectBlueprint(group)
  const { prev, next } = getSeriesNeighbors(post.slug)
  const hasV3Takeaways = Boolean(post.keyTakeaways && post.keyTakeaways.length > 0)
  const hasOverviewFallback = Boolean(
    blueprint.overviewReady && blueprint.overviewSlug && post.slug !== blueprint.overviewSlug,
  )
  const nextFallbackTo = hasOverviewFallback ? `/blog/${blueprint.overviewSlug}` : '/blog'
  const prevFallbackTo = blueprint.projectPagePath || '/blog'

  return (
    <main id="project-content" tabIndex={-1} className="ed-page ed-page-blog">
      <div className={`br-reader-shell${tocSectionCount === 0 ? ' has-no-toc' : ''}`}>
        <BlogToc
          post={post}
          containerSelector="#blog-article-body"
          locale={locale}
          onSectionsChange={setTocSectionCount}
        />

        <article className="br-article-column ed-stack">
          <div className="br-hero-top">
            <div className="br-hero-top-left">
              <Link className="ed-back-pill" to="/blog">
                {isEn ? '← All writing' : '← 全部文章'}
              </Link>
              <span className={`br-archetype-pill is-${post.kind}`}>
                {getBlogPostKindLabel(post.kind, locale)}
              </span>
              <span className="br-hero-crumb">
                {`${group} · ${cleanSubsystemLabel(post)}`}
              </span>
            </div>

            <div className="br-hero-right">
              <span className="tabular">{post.dateLabel}</span>
              {post.repo && (
                <>
                  <span aria-hidden="true">·</span>
                  <a href={post.repo} target="_blank" rel="noopener noreferrer">
                    GitHub ↗
                  </a>
                </>
              )}
              {blueprint.projectPagePath && (
                <>
                  <span aria-hidden="true">·</span>
                  <Link to={blueprint.projectPagePath}>
                    {isEn ? 'Project ↗' : '项目主页 ↗'}
                  </Link>
                </>
              )}
            </div>
          </div>

          <header className="ed-hero">
            <h1 className="ed-title">{post.title}</h1>
            <p className="ed-subtitle">{post.subtitle}</p>
          </header>

          <ProjectContextStrip post={post} locale={locale} />

          {!hasV3Takeaways && (
            <section className="ed-tldr" aria-label={isEn ? 'Key summary' : '核心摘要'}>
              <div className="ed-tldr-head">
                <span className="ed-badge">
                  {isEn ? 'TL;DR · Summary' : 'TL;DR · 核心结论'}
                </span>
                <span className="ed-tldr-hint">
                  {isEn ? '30-second takeaway' : '30 秒读完这篇复盘'}
                </span>
              </div>
              <p>{post.description}</p>
            </section>
          )}

          <div id="blog-article-body">
            <Suspense fallback={<BlogBodySkeleton />}>
              <Body />
            </Suspense>
          </div>

          <section className="ed-stack-section" aria-label={isEn ? 'Tags and scope notes' : '文章标签与边界说明'}>
            <div className="ed-pills">
              {post.tags.map((tag) => (
                <span className="ed-pill" key={tag}>
                  #{tag}
                </span>
              ))}
            </div>
            <p className="ed-note">
              {post.footerNote ?? '工程复盘记录，所有实现细节均可在对应开源仓库中核验。'}
            </p>
          </section>

          <DetailCompactAgentBar
            label={
              isEn
                ? 'Want to trace this writeup back to the actual repository code?'
                : '想对照这篇复盘直接翻真实仓库源码或追问工程取舍？'
            }
            buttonText={isEn ? 'Ask Agent →' : '问 Agent 源码 →'}
            prompt={`关于博客文章《${post.title}》，请结合对应项目仓库的真实代码，总结最核心的工程亮点与架构取舍。`}
          />

          <nav className="br-series-nav" aria-label={isEn ? 'Project reading series' : '同项目系列导航'}>
            {prev ? (
              <Link className="br-series-card" to={`/blog/${prev.slug}`}>
                <span className="br-series-kicker">
                  {isEn
                    ? `← Previous · ${cleanSubsystemLabel(prev)}`
                    : `← 同项目上一篇 · ${cleanSubsystemLabel(prev)}`}
                </span>
                <span className="br-series-title">{prev.title}</span>
              </Link>
            ) : (
              <Link className="br-series-card" to={prevFallbackTo}>
                <span className="br-series-kicker">
                  {blueprint.projectPagePath
                    ? isEn
                      ? `← ${blueprint.displayName} Project`
                      : `← 返回 ${blueprint.displayName} 项目主页`
                    : isEn
                      ? '← All Engineering Notes'
                      : '← 返回全部工程博客'}
                </span>
                <span className="br-series-title">
                  {blueprint.projectPagePath
                    ? isEn
                      ? `Explore ${blueprint.displayName} architecture & highlights`
                      : `查看 ${blueprint.displayName} 架构档案与核心亮点`
                    : isEn
                      ? 'Browse all project roadmaps and deep dives'
                      : '浏览全部项目路线图与专题复盘'}
                </span>
              </Link>
            )}

            {next ? (
              <Link className="br-series-card is-next" to={`/blog/${next.slug}`}>
                <span className="br-series-kicker">
                  {isEn
                    ? `Next · ${cleanSubsystemLabel(next)} →`
                    : `同项目下一篇 · ${cleanSubsystemLabel(next)} →`}
                </span>
                <span className="br-series-title">{next.title}</span>
              </Link>
            ) : (
              <Link className="br-series-card is-next" to={nextFallbackTo}>
                <span className="br-series-kicker">
                  {hasOverviewFallback
                    ? isEn
                      ? 'Back to Overview →'
                      : '回到项目全景导读 →'
                    : isEn
                      ? 'All Engineering Notes →'
                      : '返回全部工程博客 →'}
                </span>
                <span className="br-series-title">
                  {hasOverviewFallback
                    ? isEn
                      ? `${blueprint.displayName} System Overview & Reading Map`
                      : `《${blueprint.displayName} 全景导读》与按需阅读地图`
                    : isEn
                      ? 'Browse all project roadmaps and deep dives'
                      : '浏览全部项目路线图与专题复盘'}
                </span>
              </Link>
            )}
          </nav>

          <DetailFooter
            left="© 2026 Lueyu · Engineering Notes"
            secondaryTo="/blog"
            secondaryLabel={isEn ? 'All writing' : '全部文章'}
          />
        </article>
      </div>
    </main>
  )
}
