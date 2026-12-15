import { Link, Navigate, useParams } from 'react-router'
import { BLOG_POSTS, getBlogPost } from '../lib/blogPosts'
import { useLocale } from '../lib/locale'
import {
  DetailCompactAgentBar,
  DetailFooter,
  DetailNextCard,
  DetailTopMeta,
} from '../components/DetailPrimitives'
import BlogBadges from '../components/BlogBadges'
import SquabbleDebateToSilence from '../components/blog/SquabbleDebateToSilence'
import RebuildingSquabbleDaily from '../components/blog/RebuildingSquabbleDaily'
import ZeroBackdoorsAidrK8s from '../components/blog/ZeroBackdoorsAidrK8s'
import CareerPilotStreamingPolish from '../components/blog/CareerPilotStreamingPolish'
import CareerPilotAutoRouting from '../components/blog/CareerPilotAutoRouting'
import CareerPilotAgentWorkspace from '../components/blog/CareerPilotAgentWorkspace'
import CareerPilotProductRedesign from '../components/blog/CareerPilotProductRedesign'
import CareerPilotWhyNoLangchain from '../components/blog/CareerPilotWhyNoLangchain'
import CareerPilotHybridRagV2 from '../components/blog/CareerPilotHybridRagV2'
import CareerPilotBoundedReactHitl from '../components/blog/CareerPilotBoundedReactHitl'
import CareerPilotHybridRoutingWorkflow from '../components/blog/CareerPilotHybridRoutingWorkflow'
import CareerPilotThreeTierMemory from '../components/blog/CareerPilotThreeTierMemory'
import CareerPilotLlmJudgeCalibration from '../components/blog/CareerPilotLlmJudgeCalibration'
import CareerPilotTokenEconomics from '../components/blog/CareerPilotTokenEconomics'
import CareerPilotOtelObservability from '../components/blog/CareerPilotOtelObservability'
import CareerPilotReliabilitySecurity from '../components/blog/CareerPilotReliabilitySecurity'
import CareerPilotRsiFlywheel from '../components/blog/CareerPilotRsiFlywheel'
import CareerPilotChat19Postmortem from '../components/blog/CareerPilotChat19Postmortem'
import InterviewBuddyRagV3 from '../components/blog/InterviewBuddyRagV3'
import AidrTraceDatasetEval from '../components/blog/AidrTraceDatasetEval'
import SquabbleFinancialRag from '../components/blog/SquabbleFinancialRag'
import '../editorial-detail.css'

const POST_BODIES: Record<string, React.ComponentType> = {
  'interviewbuddy-rag-v3-ablation-and-production-architecture': InterviewBuddyRagV3,
  'aidr-trace-dataset-11-rules-and-small-model-eval': AidrTraceDatasetEval,
  'careerpilot-chat19-harness-postmortem': CareerPilotChat19Postmortem,
  'careerpilot-otel-genai-observability-and-dev-lens': CareerPilotOtelObservability,
  'careerpilot-token-economics-prefix-cache-ttft': CareerPilotTokenEconomics,
  'careerpilot-three-tier-memory-and-long-context': CareerPilotThreeTierMemory,
  'careerpilot-hybrid-routing-and-semantic-workflow': CareerPilotHybridRoutingWorkflow,
  'careerpilot-bounded-react-hitl-trajectory': CareerPilotBoundedReactHitl,
  'careerpilot-rsi-self-improvement-flywheel': CareerPilotRsiFlywheel,
  'careerpilot-why-no-langchain-agent-harness': CareerPilotWhyNoLangchain,
  'careerpilot-industrial-hybrid-rag-v2': CareerPilotHybridRagV2,
  'careerpilot-reliability-outbox-and-security-defense': CareerPilotReliabilitySecurity,
  'careerpilot-llm-as-a-judge-calibration': CareerPilotLlmJudgeCalibration,
  'careerpilot-product-redesign': CareerPilotProductRedesign,
  'careerpilot-agent-workspace': CareerPilotAgentWorkspace,
  'careerpilot-auto-routing': CareerPilotAutoRouting,
  'squabble-financial-rag': SquabbleFinancialRag,
  'careerpilot-streaming-polish': CareerPilotStreamingPolish,
  'squabble-from-debate-to-silence': SquabbleDebateToSilence,
  'rebuilding-squabble-for-daily-use': RebuildingSquabbleDaily,
  'zero-backdoors-aidr-on-kubernetes': ZeroBackdoorsAidrK8s,
}

const PROJECT_LABELS: Record<string, string> = {
  'agent-interview': 'InterviewBuddy',
  aidr: 'AIDR',
  squabble: 'Squabble',
}

export default function BlogPostPage() {
  const { slug } = useParams()
  const locale = useLocale()
  const post = slug ? getBlogPost(slug) : undefined
  const Body = post ? POST_BODIES[post.slug] : undefined

  if (!post || !Body) {
    return <Navigate to="/blog" replace />
  }

  const currentIdx = BLOG_POSTS.findIndex((item) => item.slug === post.slug)
  const postNumber = String((currentIdx >= 0 ? currentIdx : 0) + 1).padStart(2, '0')
  const nextPost = BLOG_POSTS[(currentIdx + 1) % BLOG_POSTS.length]
  const resolvedProjectSlug =
    post.projectSlug ??
    (post.slug.startsWith('careerpilot') || post.slug.startsWith('interviewbuddy')
      ? 'agent-interview'
      : post.slug.includes('aidr')
        ? 'aidr'
        : post.slug.includes('squabble')
          ? 'squabble'
          : undefined)
  const projectLabel = resolvedProjectSlug ? PROJECT_LABELS[resolvedProjectSlug] ?? '项目主页' : undefined

  return (
    <main id="project-content" tabIndex={-1} className="ed-page ed-page-blog">
      <article className="ed-stack">
        <header className="ed-hero">
          <DetailTopMeta
            backTo="/blog"
            backLabel={locale === 'en' ? '← All writing' : '← 全部文章'}
            badge={post.topic}
            rightTag={`POST #${postNumber}`}
          />
          {(post.pinned || post.featured || post.isNew || post.flagshipNote) && (
            <div className="ed-flagship-bar">
              <BlogBadges
                pinned={post.pinned}
                featured={post.featured}
                isNew={post.isNew}
                locale={locale}
              />
              {post.flagshipNote && <span className="ed-flagship-note">{post.flagshipNote}</span>}
            </div>
          )}
          <h1 className="ed-title">{post.title}</h1>
          <p className="ed-subtitle">{post.subtitle}</p>
          <div className="ed-meta-strip">
            <span className="ed-meta-info">
              <span>{post.dateLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{post.readingTime}</span>
              <span aria-hidden="true">·</span>
              <span>Lueyu</span>
            </span>
            <div className="ed-meta-links">
              {resolvedProjectSlug && (
                <Link className="ed-meta-link ed-meta-link-accent" to={`/projects/${resolvedProjectSlug}`}>
                  {locale === 'en' ? `Project: ${projectLabel} ↗` : `关联项目：${projectLabel} ↗`}
                </Link>
              )}
              {post.repo && (
                <a className="ed-meta-link" href={post.repo} target="_blank" rel="noopener noreferrer">
                  GitHub ↗
                </a>
              )}
            </div>
          </div>
        </header>

        <section className="ed-tldr" aria-label="核心摘要">
          <div className="ed-tldr-head">
            <span className="ed-badge">TL;DR · 核心结论</span>
            <span className="ed-tldr-hint">
              {locale === 'en' ? '30-second takeaway' : '30 秒读完这篇复盘'}
            </span>
          </div>
          <p>{post.description}</p>
        </section>

        <Body />

        <section className="ed-stack-section" aria-label="文章标签与边界说明">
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
            locale === 'en'
              ? 'Want to trace this writeup back to the actual repository code?'
              : '想对照这篇复盘直接翻真实仓库源码或追问工程取舍？'
          }
          buttonText={locale === 'en' ? '✦ Ask Agent →' : '✦ 问 Agent 源码 →'}
          prompt={`关于博客文章《${post.title}》，请结合对应项目仓库的真实代码，帮我总结最核心的工程亮点与架构取舍。`}
        />

        {nextPost && (
          <DetailNextCard
            kicker="NEXT ARTICLE"
            title={nextPost.title}
            to={`/blog/${nextPost.slug}`}
          />
        )}

        <DetailFooter
          left="© 2026 Lueyu · Engineering Notes"
          secondaryTo="/blog"
          secondaryLabel={locale === 'en' ? 'All writing' : '全部文章'}
        />
      </article>
    </main>
  )
}
