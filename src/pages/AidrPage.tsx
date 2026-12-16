import { useEffect, useState } from 'react'
import AidrPixelMap from '../components/AidrPixelMap'
import Lightbox from '../components/Lightbox'
import {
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

const liveStats = [
  { value: '13', label: '自动发现 Agent' },
  { value: '22', label: '纳管工具资产' },
  { value: '122', label: '真实 OTel 轨迹' },
  { value: '2113', label: '观测 Span 总数' },
]

const pipelineSteps: PipelineStep[] = [
  { num: '01', title: 'INGEST 摄取', desc: '连接器持续上报平台与工具快照' },
  { num: '02', title: 'UPSERT 入库', desc: '发现服务幂等写入持久化资产图' },
  { num: '03', title: 'BIPARTITE 图', desc: 'Agent 与数据资源构成二部依赖图' },
  { num: '04', title: 'BFS 连通分量', desc: '按工具调用边自动计算爆炸半径' },
  { num: '05', title: 'STABLE HASH', desc: '成员不变组 ID 稳定，变更原子切换' },
  { num: '06', title: 'ATOMIC RESTORE', desc: '数据与 Agent 上下文一起原子回滚', accent: true },
]

const shots = [
  ['/images/aidr/02-discovery.webp', '发现面 · Discovery', '13 个 Agent 自动发现、资产元数据与 OTel 工作台'],
  ['/images/aidr/03-protection-groups.webp', '保护组 · Protection Groups', '按爆炸半径自动收敛的三个保护组与备份策略'],
  ['/images/aidr/04-analysis.webp', '行为分析 · Analysis', '122 条真实轨迹、2113 个 Span 与风险等级判定'],
  ['/images/aidr/05-restore.webp', '原子恢复 · Restore', '恢复点时间线、一致性快照与爆炸半径确认'],
  ['/images/aidr/07-detection-policy.webp', '检测策略 · Policy', '可插拔规则链把工具调用实时映射为风险等级'],
  ['/images/aidr/06-system.webp', '系统面板 · System', '五个核心领域服务的健康度、部署环境与资源用量'],
]

const riskSteps = [
  { kicker: '01 · TOOL CALL', title: '捕获调用 Span', desc: '通过 OpenTelemetry 采集工具名、参数与输出轨迹。' },
  { kicker: '02 · RULE CHAIN', title: '可插拔规则链', desc: '识别破坏性写操作、高频异常、错误率与数据量漂移。' },
  { kicker: '03 · VERDICT', title: '异步判定作业', desc: '按需检测返回 202 + jobId，三级 fallback 杜绝无名轨迹。' },
  { kicker: '04 · RISK LEVEL', title: '实时回写标红', desc: 'LOW / MEDIUM / HIGH 风险等级写回 ClickHouse 与前端。' },
]

const edgeAnswers = [
  '保护单位升级：从静止的存储对象，升级为「Agent 的整个数据世界」——恢复一个 Agent，等于把业务数据与上下文记忆一并拉回一致状态。',
  '依赖自动推导：工具调用图是依赖关系的唯一真相源，Agent 开始使用新工具后 60 秒内保护边界自动扩容，不靠会过时的人工 CMDB 登记。',
  '观测 × 保护一体：分析页看到的行为异常，就是保护页要兜底的爆炸半径；全栈 16 容器 / 14 Pod 单命令跑进 Kubernetes（含昇腾 vLLM 推理），无外部后门依赖。',
]

const technologies = [
  'Java 21',
  'Spring Boot 3.2',
  'React 18',
  'TypeScript',
  'PostgreSQL',
  'ClickHouse',
  'Redis',
  'Kafka KRaft',
  'OpenTelemetry',
  'Langfuse',
  'restic',
  'Kubernetes (kind)',
  'vLLM · Ascend',
  'Playwright E2E',
  'JWT RS256',
]

export default function AidrPage() {
  const [zoom, setZoom] = useState<{ src: string; caption: string } | null>(null)
  const [archExpanded, setArchExpanded] = useState(false)
  const locale = useLocale()

  useEffect(() => {
    if (!archExpanded) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setArchExpanded(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [archExpanded])

  return (
    <main id="project-content" tabIndex={-1} className="ed-page ed-page-project">
      <div className="ed-stack">
        <header className="ed-hero">
          <DetailTopMeta
            backTo="/projects"
            backLabel={locale === 'en' ? '← All projects' : '← 全部项目'}
            badge="核心项目 · 02"
            alias="Deep Contributor"
            rightTag="2025 — 2026 · K8S / OTEL"
          />
          <h1 className="ed-title">AIDR</h1>
          <p className="ed-subtitle">
            面向 AI Agent 时代的数据保护平台——按工具调用图自动计算爆炸半径，把 Agent 与业务数据作为同一个原子单元保护和恢复。
          </p>
          <div className="ed-actions">
            <button
              type="button"
              className="ed-btn-primary"
              onClick={() =>
                triggerAgentQuestion('请帮我翻一下 AIDR 的真实仓库代码，并用源码证据卡讲解一处核心实现（如保护组计算或 OTel 轨迹归属）')
              }
            >
              ✦ {locale === 'en' ? 'Ask Agent about AIDR' : '问 Agent 源码与 K8s 实践'}
            </button>
            <button
              type="button"
              className="ed-btn-secondary"
              onClick={() =>
                triggerAgentQuestion(
                  '请用演进时间线卡拆解 AIDR 的 4 个生产静默失败（PR #47-#50），并配合核心指标卡展示 K8s 零后门迁移成果。',
                )
              }
            >
              ✦ {locale === 'en' ? 'PR debugging timeline' : 'PR 排障时间线与指标'}
            </button>
            <a
              className="ed-btn-secondary"
              href="https://github.com/rainbow0432-dev/aidr-server"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub 仓库 ↗
            </a>
            <a className="ed-btn-secondary ed-btn-ghost" href="#ad-system">
              原理架构图 ↓
            </a>
            <a className="ed-btn-secondary ed-btn-ghost" href="#ad-shots">
              实机截图 ↓
            </a>
          </div>
        </header>

        <DetailConvoNote
          question="传统数据库备份已经很成熟了，为什么 Agent 时代还需要 AIDR？"
          answer="生产里的 AI Agent 同时读写业务数据库和自己的记忆上下文（memory / checkpoint）。如果出事故只恢复数据库，Agent 会带着错乱的记忆继续执行；只回滚记忆，业务数据又对不上。AIDR 从 OpenTelemetry 轨迹里自动画出工具调用图，把一个 Agent 连同它碰过的所有资源收进「保护组」，实现数据与上下文一起原子恢复。"
        />

        <DetailMetrics items={liveStats} />

        {/* Full-Scale Wide Breakout: Preserved Original Animated AIDR Architecture Diagram */}
        <section className="ed-card ed-wide-breakout" id="ad-system">
          <div className="ed-card-head-row">
            <div className="ed-card-head">
              <p className="ed-card-kicker">ARCHITECTURE MAP · 原理架构全景</p>
              <h2 className="ed-card-title">观察、保护、恢复：16 容器 × 5 层服务 × 3 条动态数据流</h2>
              <p className="ed-card-sub">
                保留原版高精度交互架构图（随日/夜模式自动切换深浅版本，并保留实时数据流动画）；已全栈迁入零后门单节点 Kubernetes 集群。
              </p>
            </div>
            <button
              type="button"
              className="ed-btn-secondary ed-btn-ghost"
              onClick={() => setArchExpanded(true)}
            >
              {locale === 'en' ? 'Fullscreen ⤢' : '全屏放大查看 ⤢'}
            </button>
          </div>
          <div className="ed-diagram-wrap">
            <AidrPixelMap />
          </div>
        </section>

        <DetailPipelineCard
          kicker="THE MECHANISM · 核心闭环"
          title="六步从真实调用图自动收敛为保护组"
          steps={pipelineSteps}
        />

        {/* Live Running Screenshots */}
        <section className="ed-card" id="ad-shots">
          <div className="ed-card-head">
            <p className="ed-card-kicker">LIVE SCREENS · 真实运行实例</p>
            <h2 className="ed-card-title">零 Mock 实机界面截图</h2>
            <p className="ed-card-sub">
              全部截取自本机真实运行的 AIDR 实例——接入真实 Dify 集群、真实 opencode 轨迹与真实 restic 备份仓库（点击可放大）。
            </p>
          </div>
          <div className="ed-shots-grid">
            {shots.map(([src, title, caption]) => (
              <figure className="ed-shot-card" key={src}>
                <button
                  type="button"
                  className="ed-shot-btn"
                  onClick={() => setZoom({ src, caption: title })}
                  aria-label={`放大查看 ${title} 截图`}
                  title="点击放大"
                >
                  <img src={src} alt={`${title}界面截图`} loading="lazy"  decoding="async" />
                </button>
                <figcaption className="ed-shot-cap">
                  <strong>{title}</strong>
                  <span>{caption}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className="ed-chapter">
          <div className="ed-chapter-head">
            <span className="ed-chapter-num">01</span>
            <h2>Agent 的每一步工具调用都可观测、可定级</h2>
          </div>
          <p>
            OpenTelemetry 贯穿全链路：运行时把每笔工具调用导出为 OTLP 轨迹进入 ClickHouse，分析服务通过可插拔规则链实时计算风险等级；轨迹归属引入三级 fallback，任何平台的 Agent 都不会落入无名桶。
          </p>
          <div className="ed-mini-grid-2">
            {riskSteps.map((step) => (
              <div className="ed-mini-card" key={step.kicker}>
                <span className="ed-mini-card-kicker">{step.kicker}</span>
                <strong>{step.title}</strong>
                <p>{step.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="ed-chapter" id="ad-hardening">
          <div className="ed-chapter-head" id="ad-edge">
            <span className="ed-chapter-num">02</span>
            <h2>三个传统备份给不出的答案</h2>
          </div>
          <p>AIDR 的竞争力不在更快的落盘速度，而在保护单位与观测方式的根本转变：</p>
          <ul className="ed-bullets">
            {edgeAnswers.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <DetailCallout
          title="生产级加固 · PR #47–#55 真实排障与 K8s 零后门迁移"
          body="在接手生产化过程中，逐一定位并修复了 4 个隐藏静默失败（OTLP 事件丢弃、评分表 DDL 双违规、轨迹归属缺 fallback、保护组未生效），每个修复配独立分支与防回归单测；并将 16 容器 / 14 Pod 全栈迁入 kind K8s 集群，在 compose 完全停止状态下通过全部 357 项 E2E 用例。"
          tone="sage"
        />

        <DetailStack
          items={technologies}
          note="开源项目（rainbow0432-dev/aidr-server）。本页聚焦平台核心架构、实机观测链路与生产化实践。"
        />

        <DetailAgentCard
          heading="想了解 AIDR 的 4 个静默失败修复或 K8s 零后门架构？直接问我的 Agent"
          chips={[
            { label: '讲讲 4 个生产静默失败是怎么修的', prompt: '展开讲讲 Lueyu 在 AIDR 里定位并修复的 4 个生产静默失败（PR #47-#50）' },
            { label: '翻一下 AIDR 的真实仓库代码', prompt: '翻一下 AIDR 的真实仓库代码，挑一个有工程深度的实现带我看看' },
          ]}
          placeholder="比如：AIDR 的爆炸半径连通分量和 K8s 迁移是怎么做的？"
        />

        <DetailNextCard kicker="NEXT PROJECT" title="Squabble · 开源多智能体投研工作台" to="/projects/squabble" />

        <DetailFooter
          left="© 2026 Lueyu · AIDR"
          secondaryTo="/projects"
          secondaryLabel={locale === 'en' ? 'All projects' : '全部项目'}
        />
      </div>

      {archExpanded && (
        <div
          className="ed-arch-modal"
          role="dialog"
          aria-modal="true"
          aria-label="AIDR 原理架构图全屏视图"
          onClick={() => setArchExpanded(false)}
        >
          <button
            type="button"
            className="ed-arch-modal-close"
            onClick={() => setArchExpanded(false)}
            aria-label="关闭全屏架构图"
          >
            ×
          </button>
          <div className="ed-arch-modal-inner" onClick={(e) => e.stopPropagation()}>
            <AidrPixelMap />
          </div>
        </div>
      )}

      {zoom && (
        <Lightbox
          src={zoom.src}
          alt={zoom.caption}
          caption={zoom.caption}
          onClose={() => setZoom(null)}
        />
      )}
    </main>
  )
}
