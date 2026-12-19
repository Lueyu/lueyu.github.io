import { Navigate, useParams } from 'react-router'
import {
  InterviewBuddyHeroSchematic,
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
    yearTag: '2025 — 2026 · ACTIVE',
    title: 'InterviewBuddy',
    subtitle: '把零散技术面经、个人资料库与模拟面试收敛进同一条可检索、可追问、可复盘的 AI 面试工作台。',
    githubUrl: 'https://github.com/Lueyu/InterviewBuddy',
    liveUrl: 'https://interview-buddy.com/',
    liveLabel: '在线体验 ↗',
    visualCaption: 'RAG v3 混合检索 · 单库零图库多跳记忆 · 四语言端侧取证 · 5 项混沌看门狗自愈',
    visualTag: 'RAG V3 · MEMORY · EDGE CHAOS',
    convoQuestion: '为什么要把面经系统重写成对话式工作台？',
    convoAnswer:
      '早期版本把题库、个人笔记和模拟面试拆在三个独立页面里，复习时不停切 Tab。重构后全部收敛进单库 PG 驱动的四层无环 Agent 工作台——平时像和靠谱同事聊技术，需要深挖时借 RAG v3（97.5% 召回 / 0.54s 精排）、零图库多跳长期记忆（LongMemEval-S 81.0% / BLIND 100%）与零源码上云的四语言端侧取证（28/28 全过、182/182 引用磁盘强校验）给出可核验的原题与源码证据。',
    metrics: [
      { value: '97.5%', label: 'RAG v3 Recall@5 · 0.54s' },
      { value: '81.0%', label: 'LongMemEval-S · BLIND 100%' },
      { value: '28 / 28', label: '四语言端侧取证 · 0 伪造' },
      { value: '5 / 5', label: '混沌看门狗自动回滚' },
    ],
    pipelineKicker: 'ARCHITECTURE · 核心链路',
    pipelineTitle: '六步生产闭环，从混合检索到零图库多跳与混沌自愈',
    pipelineSteps: [
      { num: '01', title: '混合检索 RAG v3', desc: '父子切块 + 加权 RRF 97.5% 召回' },
      { num: '02', title: '单库多跳记忆', desc: '3,888 组剪枝 · LongMemEval-S 81%' },
      { num: '03', title: '三级混合路由', desc: '108 题 97.22% · 否定句 0 误通关' },
      { num: '04', title: '四语言端侧取证', desc: '零源码上云 · 182/182 磁盘核验' },
      { num: '05', title: '透明思考与 HITL', desc: '两波并行只读 + 双锁审批写账本' },
      { num: '06', title: '混沌看门狗自愈', desc: 'Fencing Token + 5/5 自动回滚', accent: true },
    ],
    sections: [
      {
        num: '01',
        title: '单库 PG 承载 RAG v3 与零图库多跳长期记忆',
        body: '面对 2vCPU / 2GB 单机云端约束，InterviewBuddy 刻意拒绝堆砌外部图库与重型中间件，把知识检索、长期记忆与前缀缓存全部收口在单库 PostgreSQL 16 + pgvector 上，并以严格离线盲测驱动每一步剪枝：',
        bullets: [
          'RAG v3 混合检索与忠实生成：100 题零水分盲测 Recall@5 达 97.5%（口语改写 95.0%）、远程精排 P50 压至 0.54s、异构 NLI 裁判 Faithfulness 与拒答双双 100%。',
          '零 ORM 长期记忆与 3,888 组 DEV 消融剪枝：不引入 Neo4j 等外部图库，凭单库 PG 置信度门控与按需多跳将 LongMemEval-S 旗舰 QA 从 71.0% 推至 81.0%、多跳推理费用直降 50.8%，BLIND 盲测与越界拒答 100.0%。',
          '四区前缀缓存与异步单次压缩：20/30 轮长对话约束达成率 100%、热前缀缓存命中 85.6%、边界阻塞 +0ms、30 轮总账单直降 77.7%。',
        ],
      },
      {
        num: '02',
        title: '零源码上云的四语言端侧取证与 5 项商用混沌自愈',
        body: '涉及个人私有代码深挖时，系统严守“零源码上云 + 离线 Fail-Closed”红线：所有仓库探测在本地守护进程经 Edge WSS 单通道按需完成，并在真实链路注入 5 项混沌故障验证线上自愈韧性。',
        bullets: [
          '四语言零索引 AST 骨架探测：覆盖 Python / TypeScript / Go / Rust 真实开源仓，修齐跨语言骨架与收尾超时倒挂后，旗舰盲测从 17/28 跃升至 28/28，182/182 条代码引用逐行通过磁盘强校验、零幻觉伪造。',
          '5 项商用混沌演练与看门狗 5/5 自动止损：首项演练即抓出云端沙箱策略 403 真缺陷；完整验证 WSS 断流 + 409 陈旧栅栏令牌拦截、进程强杀 Outbox 单次付费、限流突刺与异构门禁劣化下 Watchdog 5/5 自动回滚。',
        ],
      },
      {
        num: '03',
        title: '全仓 ≤550 行零豁免架构门禁与公网商用加固',
        body: '把“能跑的原型”打磨成可长期演进的生产系统，靠的不是堆框架而是自动化硬门禁：161 题五模块题卡与作答证据账本物理隔离参考答案与本人真实掌握度，工程底座同步完成商用级收口。',
        bullets: [
          '架构与数据库下推：全服务端与 CLI 100% 模块拆入 ≤550 行架构红线（历史豁免归零），延迟分位统计下推 PostgreSQL 原生 percentile_disc，消除 2C2G 内存尖峰。',
          '公网安全与真机常驻门禁：落地严格 CSP 响应头与 DOMPurify 富文本清洗，并建立真实 Chromium 流式思考与 HITL 审批端到端常驻门禁，杜绝跳步骤伪验收。',
        ],
      },
    ],
    callout: {
      title: '顶层架构红线 · 大模型做语义感知，确定性代码守状态、权限与账本',
      body: '弃用 LangChain 等重型黑盒框架，自建四层单向无环原生 Agent Harness：三级混合路由在 108 题盲测达 97.22% 且对抗否定 0 误通关；读写物理隔离 + 双锁 HITL 审批保证 0 越权写库；离线 RSI 飞轮以 ¥0.35 异构门禁将线上 TTFT P95 从 35.1s 压至 1.39s。',
      tone: 'sage',
    },
    stack: ['Python', 'TypeScript', 'React', 'PostgreSQL 16 + pgvector', 'RAG v3', 'Zero-Graph Memory', 'Edge WSS & AST', 'Chaos & Watchdog', 'OpenTelemetry', 'Aliyun ECS'],
    note: '开源项目（Lueyu/InterviewBuddy），生产部署于 interview-buddy.com；RAG v3、单库多跳长期记忆、四语言端侧取证与混沌自愈实证详见博客专题。',
    agentHeading: '对 InterviewBuddy 的 RAG v3、零图库多跳记忆、端侧取证或混沌自愈感兴趣？继续问我的 Agent',
    agentChips: [
      { label: '拆解零图库多跳记忆与 3,888 组消融', prompt: '带我看一下 InterviewBuddy 是怎么用单库 PG 实现 LongMemEval-S 81% 与多跳省 50.8% 费用的' },
      { label: '这个项目和 AI Agent 岗位怎么匹配？', prompt: '如果我要招 AI Agent 工程师，InterviewBuddy 能体现 Lueyu 哪些核心竞争力？' },
    ],
    agentPlaceholder: '比如：聊聊四语言零索引端侧取证、Fencing Token 或 RAG v3 消融…',
    askHeroPrompt: '请详细介绍 InterviewBuddy 的核心架构、RAG v3、单库零图库多跳记忆、四语言端侧取证与混沌看门狗自愈，并带我看看关键工程取舍',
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
                  '请用对比评测表卡和双档 Auto 路由架构图卡，直观帮我讲解 InterviewBuddy 的改版收益与核心工程设计。',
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
            <InterviewBuddyHeroSchematic />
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
          left="© 2026 Lueyu · InterviewBuddy"
          secondaryTo="/projects"
          secondaryLabel={locale === 'en' ? 'All projects' : '全部项目'}
        />
      </div>
    </main>
  )
}
