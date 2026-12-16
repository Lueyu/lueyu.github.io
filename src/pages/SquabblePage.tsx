import { useState } from 'react'
import Lightbox from '../components/Lightbox'
import SquabbleSystemMap from './SquabbleSystemMap'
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
  SquabbleHeroSchematic,
  triggerAgentQuestion,
  type PipelineStep,
} from '../components/DetailPrimitives'
import { useLocale } from '../lib/locale'
import '../editorial-detail.css'

const metrics = [
  { value: '03', label: '覆盖美 / 港 / A 股' },
  { value: '14', label: '结构化研报章节' },
  { value: '95.8%', label: '财报资料 Top-20 召回' },
  { value: '00', label: '自托管零遥测埋点' },
]

const pipelineSteps: PipelineStep[] = [
  { num: '01', title: 'HOLDINGS 取数', desc: '多币种持仓、行情与财报证据拉取' },
  { num: '02', title: '多空辩论', desc: 'Bull / Bear 角色围绕持仓交叉交锋' },
  { num: '03', title: '批评者审查', desc: '移除无证据论点，保留反方原话' },
  { num: '04', title: '确定性风控闸', desc: '单笔上限与日亏损熔断硬门校验' },
  { num: '05', title: '投委会审批', desc: 'Council 校验修订号与价格区间' },
  { num: '06', title: '人工拍板执行', desc: '仅按用户确认策略触发模拟成交', accent: true },
]

const screenshots = [
  {
    num: '01',
    route: 'squabble.app/dashboard',
    image: '/images/squabble/dashboard.webp',
    title: '持仓总览',
    description: '美/港/A 股持仓、现金、盈亏与净值曲线一屏掌握，内置多币种折算。',
  },
  {
    num: '02',
    route: 'squabble.app/today',
    image: '/images/squabble/daily-analysis.webp',
    title: '今日研究与讨论',
    description: '研究团队每日讨论：公开步骤与工具结果可展开，按日期与来源归档。',
  },
  {
    num: '03',
    route: 'squabble.app/reports',
    image: '/images/squabble/deep-report.webp',
    title: '14 节深度研报',
    description: '多空辩论、批评者审视与风控硬门沉淀为 14 节报告，输掉的论点原文保留。',
  },
  {
    num: '04',
    route: 'squabble.app/paper',
    image: '/images/squabble/paper-trading.webp',
    title: 'AI 模拟盘',
    description: '策略经人工确认后自动模拟成交，支持 MCP 代理下单与多渠道通知。',
  },
]

const memoryPractices = [
  '版本化论点（VERSIONED）：论点、依据、反证与失效条件随时间按版本演进，触发过的失效条件永久留档。',
  '可证伪边界（FALSIFIABLE）：每条核心论点必须绑定可核验的数据依据与明确失效条件，关键证据缺口强制 Watch/Low。',
  '发送可审计（AUDITABLE）：每轮研究实际向模型发送了哪些记忆、省略了什么及原因，全程可复查。',
  '权限分离（SEPARATED）：Agent 审核通过与你的个人确认分开落库，未知来源永远不会变成已核验事实。',
]

const technologies = [
  'TypeScript',
  'React 19',
  'NestJS',
  'PostgreSQL',
  'Drizzle ORM',
  'Electron',
  'Docker',
  'MCP Server',
  'Financial RAG',
  'Multi-Agent Council',
  'ECharts',
]

export default function SquabblePage() {
  const [zoom, setZoom] = useState<{ src: string; caption: string } | null>(null)
  const locale = useLocale()

  return (
    <main id="project-content" tabIndex={-1} className="ed-page ed-page-project">
      <div className="ed-stack">
        <header className="ed-hero">
          <DetailTopMeta
            backTo="/projects"
            backLabel={locale === 'en' ? '← All projects' : '← 全部项目'}
            badge="开源项目 · 03"
            alias="Independent Project"
            rightTag="2025 — 2026 · MIT"
          />
          <h1 className="ed-title">Squabble 吵股</h1>
          <p className="ed-subtitle">
            自托管开源投资研究工作台——让多头、空头与批评者替你辩论，风控规则作为硬门把关，你来拍板。
          </p>
          <div className="ed-actions">
            <button
              type="button"
              className="ed-btn-primary"
              onClick={() =>
                triggerAgentQuestion('请帮我翻一下 Squabble 的真实仓库代码，用源码证据卡讲解多智能体辩论、研究记忆版本化或风控硬门实现')
              }
            >
              ✦ {locale === 'en' ? 'Ask Agent about Squabble' : '问 Agent 源码与架构'}
            </button>
            <button
              type="button"
              className="ed-btn-secondary"
              onClick={() =>
                triggerAgentQuestion(
                  '请用架构链路图卡和核心指标卡，直观展示 Squabble 的多空辩论、批评者审查、确定性风控硬门与财报 RAG 评测成果。',
                )
              }
            >
              ✦ {locale === 'en' ? 'Debate & risk-gate map' : '多空风控链路图'}
            </button>
            <a
              className="ed-btn-secondary"
              href="https://github.com/Lueyu/squabble"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub 仓库 ↗
            </a>
            <a className="ed-btn-secondary ed-btn-ghost" href="#dp-system">
              双引擎架构图 ↓
            </a>
          </div>
        </header>

        <figure className="ed-visual-card" style={{ margin: 0 }}>
          <div className="ed-visual-stage">
            <SquabbleHeroSchematic />
          </div>
          <figcaption className="ed-visual-caption">
            <span>多空辩论 × 批评者审查 · 确定性风控硬门 · 14 节版本化研报与人工拍板</span>
            <span className="ed-visual-caption-tag">MODELS ADVISE · HUMANS DECIDE</span>
          </figcaption>
        </figure>

        <DetailConvoNote
          question="为什么不直接让大模型给个买卖建议，而要设计一套「吵架 + 风控硬门」的工作台？"
          answer="单次对话的 AI 投研很容易顺着提问者的偏见找理由。Squabble 把多头、空头与批评者拆成独立视角交锋，输掉的论点也原文保留进 14 节研报；生成与执行彻底分离——模型只负责辩论和提案，确定性规则守住风控红线，模拟盘也只执行你亲手点过确认的策略。"
        />

        <DetailMetrics items={metrics} />

        <DetailPipelineCard
          kicker="WORKFLOW · 投研与模拟盘闭环"
          title="从持仓取数到人工拍板的六步契约"
          steps={pipelineSteps}
        />

        {/* Real Workbench Screenshots */}
        <section className="ed-card">
          <div className="ed-card-head">
            <p className="ed-card-kicker">PRODUCT SHOWCASE · 产品实机截图</p>
            <h2 className="ed-card-title">真实工作台界面一览</h2>
            <p className="ed-card-sub">覆盖多币种持仓总览、每日研究讨论、14 节深度研报与 AI 模拟盘执行（点击图片可放大）。</p>
          </div>
          <div className="ed-shots-grid">
            {screenshots.map((screen) => (
              <figure className="ed-shot-card" key={screen.num}>
                <button
                  type="button"
                  className="ed-shot-btn"
                  onClick={() => setZoom({ src: screen.image, caption: screen.title })}
                  aria-label={`放大查看 ${screen.title} 截图`}
                  title="点击放大"
                >
                  <img src={screen.image} alt={`${screen.title}工作台截图`} loading="lazy"  decoding="async" />
                </button>
                <figcaption className="ed-shot-cap">
                  <div className="ed-shot-cap-top">
                    <strong>{screen.title}</strong>
                    <small>{screen.route}</small>
                  </div>
                  <span>{screen.description}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* Full Restored Original Squabble Dual-Engine System Map in Wide Breakout Card */}
        <div className="ed-card ed-wide-breakout ed-wide-1040 ed-squabble-map-card">
          <SquabbleSystemMap />
        </div>

        <section className="ed-chapter" id="dp-engineering">
          <div className="ed-chapter-head">
            <span className="ed-chapter-num">01</span>
            <h2>论点有版本，研究记忆全程可审计</h2>
          </div>
          <p>
            研究记忆不是一坨黑盒向量。Squabble 定义了显式协议（THESIS → EVIDENCE → COUNTER → INVALID_IF → ARCHIVE），让每一次判断的前提与推翻过程都留痕可查。
          </p>
          <ul className="ed-bullets">
            {memoryPractices.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <DetailCallout
          title="设计原则 · Models Advise, Humans Decide"
          body="生成与执行边界不可逾越：多空辩论与投委会（Council）负责把信息差与反证摊开在桌面，确定性风控负责拦截单笔超限与日亏损熔断，自动执行仅发生在模拟盘且严格沿用人工确认授权机制。全项目沉淀 1010 项后端与 443 项前端自动化测试。"
          tone="sage"
        />

        <DetailStack
          items={technologies}
          note="开源项目（Lueyu/squabble），MIT 协议。研究输出不构成投资建议；模拟盘结果不代表真实收益。"
        />

        <DetailAgentCard
          heading="想看 Squabble 的 Multi-Agent 运行时、研究记忆或财报 RAG 源码？继续问我的 Agent"
          chips={[
            { label: '翻一下 Squabble 的运行时/检查点代码', prompt: '翻一下 Squabble 的真实仓库代码，挑一个最有工程深度的实现带我看看' },
            { label: '财报资料库 RAG 评测怎么做到 95.8% 召回的？', prompt: '介绍一下 Squabble 财报资料库 RAG 的检索、盲重排和离线评测设计' },
          ]}
          placeholder="比如：Squabble 的 MCP Server 和风控硬门是怎么实现的？"
        />

        <DetailNextCard kicker="NEXT PROJECT" title="InterviewBuddy · AI 面试准备系统" to="/projects/agent-interview" />

        <DetailFooter
          left="© 2026 Lueyu · Squabble"
          secondaryTo="/projects"
          secondaryLabel={locale === 'en' ? 'All projects' : '全部项目'}
        />
      </div>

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
