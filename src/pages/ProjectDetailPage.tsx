import { Navigate, useParams } from 'react-router'
import {
  CareerPilotHeroSchematic,
  DetailAgentCard,
  DetailCallout,
  DetailConvoNote,
  DetailFooter,
  DetailMetrics,
  DetailNextCard,
  DetailPipelineCard,
  DetailStack,
  DetailTopMeta,
  triggerAgentQuestion,
  type PipelineStep,
} from '../components/DetailPrimitives'
import { useLocale } from '../lib/locale'
import '../editorial-detail.css'

type ProjectDetailData = {
  id: string
  badge: string
  alias?: string
  yearTag: string
  title: string
  subtitle: string
  githubUrl: string
  liveUrl?: string
  liveLabel?: string
  visualCaption: string
  visualTag: string
  convoQuestion: string
  convoAnswer: string
  metrics: Array<{ value: string; label: string }>
  pipelineKicker: string
  pipelineTitle: string
  pipelineSteps: PipelineStep[]
  sections: Array<{
    num: string
    title: string
    body: string
    bullets?: string[]
  }>
  callout: {
    title: string
    body: string
    tone?: 'sage' | 'coral'
  }
  stack: string[]
  note: string
  agentHeading: string
  agentChips: Array<{ label: string; prompt: string }>
  agentPlaceholder: string
  askHeroPrompt: string
  next: { to: string; title: string }
}

const PROJECTS: Record<string, ProjectDetailData> = {
  'agent-interview': {
    id: 'agent-interview',
    badge: '主打项目',
    alias: '原 Agent Interview',
    yearTag: '2025 — 2026 · ACTIVE',
    title: 'CareerPilot',
    subtitle: '把零散技术面经做成可检索、可追问、可复盘的对话式 AI 面试工作台。',
    githubUrl: 'https://github.com/Lueyu/agent-interview',
    liveUrl: 'https://agent-interview.icu',
    liveLabel: '在线题库 ↗',
    visualCaption: '双档 Auto 路由 · 对话式工作台 · 离线评测证据锚点',
    visualTag: 'FAST / DEEP AUTO-ROUTING',
    convoQuestion: '为什么要把面经系统重写成对话式工作台？',
    convoAnswer:
      '早期版本把题库、个人笔记和模拟面试拆在三个独立页面里，复习时不停切 Tab。重构后把三件事收进同一条对话流——平时像和靠谱同事聊技术，需要深挖时又能秒出 161 道真实高频考点的原题依据、追问路径与离线评测锚点。',
    metrics: [
      { value: '161', label: '真实考点题卡' },
      { value: '08', label: '核心知识主题' },
      { value: '19/24', label: '跨岗位盲测路由' },
      { value: '78%', label: '代码行 Recall@8' },
    ],
    pipelineKicker: 'ARCHITECTURE · 核心链路',
    pipelineTitle: '六步工程闭环，把零散面经变成可验证资产',
    pipelineSteps: [
      { num: '01', title: '原始采集', desc: '多源面经去重与元数据归档' },
      { num: '02', title: '规格校验', desc: 'Schema 门禁拦截残缺条目' },
      { num: '03', title: '五模块题卡', desc: '电梯稿·类比·拆解·追问·自测' },
      { num: '04', title: '双闸门发布', desc: '构建校验与隐私泄漏扫描' },
      { num: '05', title: '双档 Auto 路由', desc: '按复杂度自动切 Flash/Strong' },
      { num: '06', title: '证据锚点复盘', desc: '回答逐条回溯题卡源码锚点', accent: true },
    ],
    sections: [
      {
        num: '01',
        title: '面经是消耗品，题库才是可演进的工程资产',
        body: '同一道高频题在不同面经里的质量参差不齐，收藏夹很快失效。CareerPilot 把每道真实高频考点按同一套 SPEC 拆成五个标准模块，让任何一页都能独立理解，也能在追问时串成有深度的完整回答。',
        bullets: [
          '30 秒电梯稿与通俗类比：先给结论与关键取舍，再建立直觉模型。',
          '详细拆解与面试官追问：覆盖底层原理、工程边界与下一层高频深挖路径。',
          '术语卡 + 自测题：压成可即时回忆与判分的知识单元，避免「看懂了但说不出」。',
        ],
      },
      {
        num: '02',
        title: 'Agent 维护管道与双闸门自动发布',
        body: '题库不是手工堆砌出来的。每日面经采集管道挑选尚未覆盖的真实考点按 SPEC 生成题卡；上线前必须零错误通过结构校验与隐私泄漏扫描两道闸门，支持构建 → 加密打包 → 上传 → 线上校验自动回滚。',
        bullets: [
          '结构化题卡校验：保证数据完整性、自测题格式与索引稳定编号。',
          '离线评测基线：每次改 Prompt 或检索切块策略，自动回归 24 组跨岗位盲测与代码行 Recall@8（从 54.5% 提升至 78.0%）。',
        ],
      },
      {
        num: '03',
        title: '让训练系统跟着薄弱主题动态进化',
        body: '系统将 8 大主题的自测正确率、失分记录与自评三源合流成个人掌握度账本，对薄弱主题加权出题，并把推理模型的 thinking 作为流式可见信号呈现，消除长时间空白等待的焦虑感。',
      },
    ],
    callout: {
      title: '工程取舍 · 双档 Auto 路由（Flash / Strong）',
      body: '不把「深度推理」强加给每个问题。轻量意图分类器将概念速查路由至快答链路，将系统设计与项目深挖路由至多路检索 + 流式思考折叠卡，跨岗位 24 题盲测选档准确率从 12/24 提升到 19/24。',
      tone: 'sage',
    },
    stack: ['Python', 'TypeScript', 'React', 'Hybrid RAG', 'Auto-Routing', 'SSE Streaming', 'AES-256-GCM', 'Aliyun OSS'],
    note: '开源项目（Lueyu/agent-interview）。题库由 Agent 管道维护并自动发布至 agent-interview.icu。',
    agentHeading: '对 CareerPilot 的路由、RAG 评测或源码细节感兴趣？继续问我的 Agent',
    agentChips: [
      { label: '翻一下双档 Auto 路由源码', prompt: '带我看一下 CareerPilot 双档 Auto 路由和评测的关键工程实现' },
      { label: '这个项目和 AI Agent 岗位怎么匹配？', prompt: '如果我要招 AI Agent 工程师，CareerPilot 能体现 Lueyu 哪些核心竞争力？' },
    ],
    agentPlaceholder: '比如：带我看一下离线评测 Recall@8 是怎么做的…',
    askHeroPrompt: '请详细介绍 CareerPilot 的核心架构、双档 Auto 路由和工程亮点，并带我看看关键源码设计',
    next: { to: '/projects/aidr', title: 'AIDR · AI 数据保护平台' },
  },
}

export default function ProjectDetailPage() {
  const { projectId } = useParams()
  const locale = useLocale()
  const project =
    projectId && Object.prototype.hasOwnProperty.call(PROJECTS, projectId)
      ? PROJECTS[projectId]
      : undefined

  if (!project) {
    return <Navigate to="/404" replace />
  }

  return (
    <main id="project-content" tabIndex={-1} className="ed-page ed-page-project">
      <div className="ed-stack">
        <header className="ed-hero">
          <DetailTopMeta
            backTo="/projects"
            backLabel={locale === 'en' ? '← All projects' : '← 全部项目'}
            badge={project.badge}
            alias={project.alias}
            rightTag={project.yearTag}
          />
          <h1 className="ed-title">{project.title}</h1>
          <p className="ed-subtitle">{project.subtitle}</p>
          <div className="ed-actions">
            <button
              type="button"
              className="ed-btn-primary"
              onClick={() => triggerAgentQuestion(project.askHeroPrompt)}
            >
              ✦ {locale === 'en' ? 'Ask Agent about code' : '问 Agent 源码与架构'}
            </button>
            <button
              type="button"
              className="ed-btn-secondary"
              onClick={() =>
                triggerAgentQuestion(
                  '请用对比评测表卡和双档 Auto 路由架构图卡，直观帮我讲解 CareerPilot 的改版收益与核心工程设计。',
                )
              }
            >
              ✦ {locale === 'en' ? 'Visual eval & routing' : '评测对比与路由图'}
            </button>
            <a className="ed-btn-secondary" href={project.githubUrl} target="_blank" rel="noopener noreferrer">
              GitHub 仓库 ↗
            </a>
            {project.liveUrl && (
              <a
                className="ed-btn-secondary ed-btn-ghost"
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {project.liveLabel ?? '在线体验 ↗'}
              </a>
            )}
          </div>
        </header>

        <figure className="ed-visual-card" style={{ margin: 0 }}>
          <div className="ed-visual-stage">
            <CareerPilotHeroSchematic />
          </div>
          <figcaption className="ed-visual-caption">
            <span>{project.visualCaption}</span>
            <span className="ed-visual-caption-tag">{project.visualTag}</span>
          </figcaption>
        </figure>

        <DetailConvoNote question={project.convoQuestion} answer={project.convoAnswer} />

        <DetailMetrics items={project.metrics} />

        <DetailPipelineCard
          kicker={project.pipelineKicker}
          title={project.pipelineTitle}
          steps={project.pipelineSteps}
        />

        {project.sections.map((section) => (
          <section className="ed-chapter" key={section.num}>
            <div className="ed-chapter-head">
              <span className="ed-chapter-num">{section.num}</span>
              <h2>{section.title}</h2>
            </div>
            <p>{section.body}</p>
            {section.bullets && (
              <ul className="ed-bullets">
                {section.bullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            )}
          </section>
        ))}

        <DetailCallout
          title={project.callout.title}
          body={project.callout.body}
          tone={project.callout.tone}
        />

        <DetailStack items={project.stack} note={project.note} />

        <DetailAgentCard
          heading={project.agentHeading}
          chips={project.agentChips}
          placeholder={project.agentPlaceholder}
        />

        <DetailNextCard kicker="NEXT PROJECT" title={project.next.title} to={project.next.to} />

        <DetailFooter
          left="© 2026 Lueyu · CareerPilot"
          secondaryTo="/projects"
          secondaryLabel={locale === 'en' ? 'All projects' : '全部项目'}
        />
      </div>
    </main>
  )
}
