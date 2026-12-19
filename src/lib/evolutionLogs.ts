import type { Locale } from './locale'

export type EvolutionDomain = 'routing' | 'rag' | 'react' | 'platform'
export type EvolutionVerdict = 'KEEP' | 'FIX' | 'BASE' | 'DISCARDED'

export interface EvolutionMetric {
  label: string
  labelEn: string
  before: string
  after: string
  /** 0..1 visual progress/improvement fill ratio for the subtle metric bar */
  barRatio: number
  tone: 'green' | 'coral' | 'blue'
}

export interface EvolutionCallout {
  kind: 'snippet' | 'trial-error' | 'receipt-list'
  label: string
  labelEn: string
  lines: string[]
  linesEn: string[]
}

export interface EvolutionEntry {
  id: string
  date: string
  dateLabel: string
  dateLabelEn: string
  domain: EvolutionDomain
  verdict: EvolutionVerdict
  tierLabel: string
  tierLabelEn: string
  prNumber?: string
  commitSha: string
  repoUrl?: string
  gateCost?: string
  title: string
  titleEn: string
  /** 2-3 metrics shown in the scannable Before -> After ribbon */
  metrics: EvolutionMetric[]
  /** Natural, varied-cadence narrative paragraphs (no rigid cookie-cutter template) */
  story: string[]
  storyEn: string[]
  /** Optional entry-specific micro-artifact (code diff, mid-run plot twist, or timing ledger) */
  callout?: EvolutionCallout
  /** Expanded diff & verification receipt */
  filesChanged: Array<{ path: string; note: string; noteEn: string }>
  gateReceipt: string
  gateReceiptEn: string
  rollbackNote: string
  rollbackNoteEn: string
}

export interface EvolutionHeroStat {
  label: string
  labelEn: string
  value: string
  delta: string
  deltaEn: string
  tone: 'green' | 'blue' | 'coral'
}

export const EVOLUTION_RELEASE_META = {
  releaseSha: '0da66641',
  baselineSha: '321ffb6',
  watchdogInterval: '2m',
  judgeModel: 'qwen4-max',
  totalGateSpendCny: '¥0.53',
  dailyCapCny: '¥200',
} as const

export const EVOLUTION_HERO_STATS: EvolutionHeroStat[] = [
  {
    label: '首字延迟 TTFT P95',
    labelEn: 'TTFT P95 Latency',
    value: '35.1s → 1.39s',
    delta: '-96.0% · 达标率 0→100%',
    deltaEn: '-96.0% · SLA 0→100%',
    tone: 'green',
  },
  {
    label: '长期记忆多跳 QA',
    labelEn: 'LongMemEval-S QA',
    value: '71.0% → 81.0%',
    delta: '多跳费用 -50.8% · 0 外部图库',
    deltaEn: 'Multi-hop -50.8% cost · 0 graph DB',
    tone: 'green',
  },
  {
    label: '四语言端侧取证盲测',
    labelEn: '4-Lang Edge Blind',
    value: '17/28 → 28/28',
    delta: '182/182 引用磁盘校验零伪造',
    deltaEn: '182/182 disk-verified citations',
    tone: 'green',
  },
  {
    label: '全栈真机 E2E 与架构门禁',
    labelEn: 'Full-Stack E2E & Gates',
    value: '67 / 67 真点击流',
    delta: '双赛道隔离 · 全仓 ≤550L · Lint/Knip=0',
    deltaEn: 'Dual-track isolation · ≤550L · Lint/Knip=0',
    tone: 'blue',
  },
]

export const EVOLUTION_FLYWHEEL_STEPS: Array<{
  code: string
  title: string
  titleEn: string
  hint: string
  hintEn: string
}> = [
  {
    code: '01 · PULL',
    title: '拉脱敏遥测',
    titleEn: 'Pull Traces',
    hint: '生产 ECS 零阻塞落盘，本地增量拉取',
    hintEn: 'Async ECS logs, pulled locally',
  },
  {
    code: '02 · TRIAGE',
    title: '分域 + 冷却锁',
    titleEn: 'Triage & Cooldown',
    hint: '按路由/检索/工具聚类，连败自动冷却',
    hintEn: 'Cluster by domain, skip cooled ones',
  },
  {
    code: '03 · PATCH',
    title: '单变量隔离改',
    titleEn: 'Single-Var Branch',
    hint: '每个分支只动一个域，方便归因和回滚',
    hintEn: 'One domain per branch for clean diff',
  },
  {
    code: '04 · GATE',
    title: '真模型 + 盲测',
    titleEn: 'Real-LLM Gate',
    hint: '拒掉假绿模拟，异构裁判 + SHA-256 盲测集',
    hintEn: 'No mocks; cross-family judge + blind set',
  },
  {
    code: '05 · WATCHDOG',
    title: '上线 + 2m 回滚',
    titleEn: 'Ship & Watchdog',
    hint: '独立系统任务每 2 分钟巡检，破线自动还原',
    hintEn: 'External 2m probe, auto-rollback on breach',
  },
]

export const EVOLUTION_ENTRIES: EvolutionEntry[] = [
  {
    id: '20261220-dual-career-isolation-and-67flow-fullstack-e2e',
    date: '2026-12-20',
    dateLabel: '2026.12.20',
    dateLabelEn: 'Dec 20, 2026',
    domain: 'platform',
    verdict: 'KEEP',
    tierLabel: 'Tier 2 · 双赛道硬隔离 + 零门槛引导 + 67 流全栈 E2E',
    tierLabelEn: 'Tier 2 · Dual-Career Isolation, Zero-Jargon Onboarding & 67-Flow E2E',
    prNumber: '#387/#389/#390/#391/#392',
    commitSha: '0da66641',
    repoUrl: 'https://github.com/Lueyu/InterviewBuddy',
    gateCost: '¥0.00',
    title: '把 AI 工程与管理咨询两条求职赛道打磨到互不串味：单账号单方向锁、6 视口实测与 67 条零 Mock 全栈真点击流',
    titleEn: 'Polishing AI Engineering and Management Consulting into airtight tracks: 1-account career lock, 6-viewport polish & 67 zero-mock full-stack flows',
    metrics: [
      {
        label: '全栈零 Mock 真点击流',
        labelEn: 'Zero-Mock Full-Stack Flows',
        before: '0 条跨赛道 E2E',
        after: '13 旅程 · 67 / 67',
        barRatio: 1,
        tone: 'green',
      },
      {
        label: '6 视口 114 场景响应式巡检',
        labelEn: '6-Viewport 114-Scene Audit',
        before: '32 处咨询端技术泄漏',
        after: '0 溢出 · 0 遮挡 · 0 泄漏',
        barRatio: 1,
        tone: 'green',
      },
      {
        label: '真机 E2E 实捉并根治缺陷',
        labelEn: 'Live Bugs Caught & Fixed',
        before: '单测盲区遗漏',
        after: '20 / 20 闭环清零',
        barRatio: 0.96,
        tone: 'blue',
      },
    ],
    story: [
      '同时服务「AI 工程」与「管理咨询（MBB / 战略 BA）」两类求职者，最怕做成界面堆满开关的缝合怪——咨询候选人一进门看见本地电脑守护进程、GitHub 同步、PowerShell 命令或代码排错题，信任感瞬间崩塌。这次把隔离做成前后端同源的声明式能力契约：单账号在注册或引导第一步绑定唯一求职方向，落地后跨赛道切换严格返回 409 并引导新建账号，所有 REST、Edge WSS RPC（默认拒绝白名单）、PolicyEngine 与考卷出题链在服务端对非授权能力一律 403 拒止，前端由单一能力模块统一驱动，彻底杜绝冷启动竞态偷发设备探测请求。',
      '面向非技术求职者，把原本 5 步重表单引导收敛为 3 步零黑话上手流程，并在 320×568 到 1440×900 六档视口（浅/深双色 × 114 组场景）上逐帧测量横向溢出、5 点点击命中与长草稿输入框占比，把横屏与小屏桌面 15 行长草稿输入框压回 33% 以内，确保正文对话与发送按钮始终可读可点。',
      '真正筛出隐藏隐患的是零 Mock 全栈 Chromium E2E（独立 PG18 + 真实 FastAPI + 真实构建产物 + H5 CSP）。67 条真点击流跑下来，一口气揪出并根治了 20 个单测从未暴露的真实问题——包括咨询 AI 实时出题后台仍硬编码 AI 工程上下文导致卷面出现 RRF/ReAct 题、咨询新手包混入代码排错题、引导第 3 步示例题漏出模板占位符、备战档案页头漏出英文赛道标识以及桌面端咨询注册页左侧仍挂着 PowerShell 安装盒。全部修净并经多轮双独立只读复审后，已原子发布至生产 ECS。',
    ],
    storyEn: [
      'Serving both AI Engineering and Management Consulting candidates inside one product breaks trust the moment a non-technical consulting user hits GitHub connectors, PowerShell installers, or code-debugging questions. Isolation is now enforced from a single declarative capability contract on both sides: each account locks to one career track (409 on cross-track switch with a one-click opposite-track new-account flow), while REST routes, a default-deny Edge WSS RPC allowlist, PolicyEngine, and exam generation fail closed with 403—and a single hydration-aware frontend module guarantees zero unsolicited device or sandbox probes.',
      'Onboarding was condensed from a heavy 5-step technical form into a calm 3-step plain-language flow, paired with 6-viewport measurements across 114 light/dark scenes (320×568 through 1440×900) checking overflow, 5-point hit-testing, and long-draft composer ratios (bounding 15-line drafts under 33% viewport height).',
      'Running 13 real user journeys (67 zero-mock click flows on isolated PG18 + real FastAPI + built dist + H5 CSP) exposed and closed 20 real bugs invisible to unit tests—including live-exam background tasks hardcoding AI Engineering grounding inside consulting exams, starter packs emitting code-debugging items, raw template tokens in onboarding previews, and PowerShell showcase leaks on consulting signup. After multi-round dual independent reviews, the integrated release shipped cleanly to production ECS.',
    ],
    callout: {
      kind: 'trial-error',
      label: '零 Mock 全栈 E2E 捉出的真实单测盲区',
      labelEn: 'Real blind spots caught only by zero-mock E2E',
      lines: [
        '单测全绿时：咨询 AI 实时出题后台仍带工程上下文，真浏览器开卷直接出出 RRF/ReAct 题',
        '视觉实拍 80+ 帧截屏：当场捉出 /twin 英文赛道标识、{{blank_0}} 占位符与咨询注册页 PowerShell 展板',
        '根治复验：13 旅程 · 67/67 真点击流 · 0 Console/Page/CSP 报错 · 0 越权探测请求',
      ],
      linesEn: [
        'With unit tests green: consulting live-exam background tasks still grounded on AI Engineering, generating RRF/ReAct items in Chromium',
        'Inspecting 80+ live PNGs caught raw Track slugs, {{blank_0}} preview tokens, and PowerShell chrome on consulting signup',
        'Post-fix verification: 13 journeys · 67/67 real flows · 0 console/page/CSP errors · 0 unauthorized probes',
      ],
    },
    filesChanged: [
      {
        path: 'server/app/ai/packs/binding.py & api/v1/ + domains/assessment/',
        note: '双赛道声明式能力契约、单账号绑定锁（409/422）、默认拒绝 RPC/PolicyEngine（403）与实时考卷赛道接地',
        noteEn: 'Declarative dual-track capability contract, 1-account binding lock (409/422), default-deny RPC/PolicyEngine (403), and live-exam grounding',
      },
      {
        path: 'web/src/interview/packCapabilities.ts & onboarding/ + auth/ + exam/',
        note: '水合感知能力模块、3 步零黑话引导、双赛道注册展板适配与 6 视口 114 场景响应式精修',
        noteEn: 'Hydration-aware capability module, 3-step plain-language onboarding, adaptive signup showcase, and 6-viewport 114-scene polish',
      },
      {
        path: 'web/tests/e2e/journeys/01..13*.mjs & helpers/measureUiProbe.mjs',
        note: '13 旅程 67 流零 Mock 全栈 Chromium E2E 矩阵与 5 点命中/溢出/零探测自动化门禁',
        noteEn: '13-journey 67-flow zero-mock full-stack Chromium E2E matrix with 5-point hit, overflow, and zero-probe gates',
      },
    ],
    gateReceipt:
      '生产发布 0da66641 已上线 ECS（54.1 MB pg_dump 预备 · 严格 TLS + H5 CSP + 双赛道 /packs active_new 实验）；本地 13/13 旅程 67/67 真流全绿 · 前端 635/635 · 后端 3,097+ 全量 5/5 CI 绿',
    gateReceiptEn:
      'Production release 0da66641 live on ECS (54.1 MB pre-upgrade pg_dump · strict TLS + H5 CSP + dual active_new /packs verified); 13/13 journeys 67/67 real flows · 635/635 frontend · 3,097+ backend 5/5 CI green',
    rollbackNote:
      '零 DDL 升级且已留存升级前全量 pg_dump 与产物快照，2 分钟外部 Watchdog 监控异常可一键秒级回滚。',
    rollbackNoteEn:
      'Zero-DDL upgrade with atomic pre-upgrade pg_dump and artifact snapshots; 2m external Watchdog auto-rolls back on health breach.',
  },
  {
    id: '20261220-sota-4layer-rsi-flywheel-and-live-gate',
    date: '2026-12-20',
    dateLabel: '2026.12.20',
    dateLabelEn: 'Dec 20, 2026',
    domain: 'platform',
    verdict: 'KEEP',
    tierLabel: 'Tier 2 · 4 层每日 RSI 飞轮、异构真模型门禁与全仓静态清零',
    tierLabelEn: 'Tier 2 · SOTA 4-Layer Daily RSI Flywheel, Real-LLM Gate & Zero Static Debt',
    prNumber: '#383/#384/#385/#386/#388',
    commitSha: 'f3a9f920',
    repoUrl: 'https://github.com/Lueyu/InterviewBuddy',
    gateCost: '¥0.18',
    title: '把 RSI 自进化重铸为 4 层每日自动飞轮：真机拉 95 条 ECS 信号、¥0.18 异构双模型诚实拒稿与全仓静态债清零',
    titleEn: 'Rebuilding RSI into a 4-layer daily flywheel: 95 live ECS signals, ¥0.18 cross-family gate honest rejection & zero static debt',
    metrics: [
      {
        label: '全仓 Python 行数与静态债',
        labelEn: 'Repo Size & Static Debt',
        before: '2,443L 单体 · 249 Knip · 525 Ruff',
        after: '100% ≤550L · Lint/Knip/Ruff=0',
        barRatio: 1,
        tone: 'green',
      },
      {
        label: '真机 ECS 信号分诊 + 防泄漏',
        labelEn: 'Live ECS Triage & Firewall',
        before: '手工散跑脚本',
        after: '95 信号→30 可执行 · 41 攻击 0 绕过',
        barRatio: 0.96,
        tone: 'green',
      },
      {
        label: '异构真模型配对 A/B 实测成本',
        labelEn: 'Cross-Family Live A/B Cost',
        before: '零在线实测回执',
        after: '46 次真实调用 · 仅 ¥0.1805',
        barRatio: 0.94,
        tone: 'blue',
      },
    ],
    story: [
      '旧版 RSI 脚本滚成 2,443 行单体，且只停留在手工触发阶段。这次将其彻底拆解为 12 个 ≤531 行的干净模块，搭建起 4 层每日自动闭环：SignalEnvelope 统一收口 4 路信号，TriageEngine 自动区分 Track A 确定性修复与 Track B AI 质量盲测人工闸门，rollout 层直接对齐外部 2 分钟 Watchdog 熔断，同时接通每日 03:00 定时工作流与前端 4 阶段可视化看板。',
      '飞轮搭完立即在真实生产 ECS 上做端到端真刀真枪校验：增量拉回近 14 天 95 条脱敏信号（0 密钥/IP/PII 泄漏），筛出 30 条高价值可执行信号；随后用 deepseek-v4-flash（被测）+ qwen4-max（异构裁判）跑了 46 次真实公网配对 A/B 调用（68,723 tokens，0 降级，总花费仅 ¥0.1805），系统诚实抓出并驳回了一笔 +31.2% 成本回退的候选改动。同时在 Windows 实测中补上了 UTF-16LE 重定向绕过等 41 项盲测集防泄题加固。',
      '同步完成了全仓架构清债：退役 7 个旧聊天兼容薄壳、补齐 codekit 零豁免 ≤550L 棘轮、修复 10 项 Agent Harness 深层隐患并关闭 4 项商用 P2（观测 TTL 清理、连通性探活、原子快照与依赖锁契约），把 Ruff 525 项、ESLint 24 项、Knip 249 项一次性压到 0。',
    ],
    storyEn: [
      'The legacy 2,443-line monolithic RSI script was modularized into 12 clean modules (all <=531L) forming a 4-layer daily flywheel: unified 4-track SignalEnvelope ingestion, Track A/B TriageEngine separation, rollout parity with the 2m Watchdog, a daily 03:00 cron workflow, and a 4-stage frontend overview panel.',
      'End-to-end live verification pulled 95 redacted 14-day signals from production ECS (0 secret/IP/PII leaks -> 30 actionable signals) and ran 46 real cross-family HTTPS calls (deepseek-v4-flash target + qwen4-max judge, 68,723 tokens, 0 degraded, ¥0.1805 total)—honestly rejecting a +31.2% cost regression while hardening the blind holdout firewall against 41 adversarial bypasses including UTF-16LE encoding.',
      'In parallel, 7 legacy chat shims were retired, zero-exemption <=550L ratchets now cover 100% of Python packages, 10 Agent Harness bugs and 4 commercial P2 items were closed, and static debt dropped to zero (525 Ruff, 24 ESLint, 249 Knip -> 0).',
    ],
    callout: {
      kind: 'receipt-list',
      label: '真实异构 LLM 门禁实跑回执（¥0.1805）',
      labelEn: 'Live cross-family LLM gate receipt (¥0.1805)',
      lines: [
        'ECS 14 天信号拉取：95 条入库 → 30 条可执行 / 65 条噪音过滤（0 敏感信息泄漏）',
        '真实异构配对门禁：46 次公网调用 · 68,723 tokens · degraded=0 · 诚实驳回 +31.2% 成本回退',
        '盲测防火墙压测：41 组对抗样本（含 UTF-16LE / N-gram 变体）100% 拦截，与全仓 473 文件重合度 0.0000',
      ],
      linesEn: [
        '14-day live ECS pull: 95 signals -> 30 actionable / 65 filtered noise (0 secret/IP/PII leaks)',
        'Cross-family paired A/B gate: 46 real HTTPS calls · 68,723 tokens · 0 degraded · rejected +31.2% cost regression',
        'Blind firewall stress test: 41 adversarial vectors (incl. UTF-16LE) blocked 100%; repo 5-gram overlap 0.0000',
      ],
    },
    filesChanged: [
      {
        path: 'scripts/rsi/ & server/app/ai/rsi/flywheel_stages.py',
        note: '4 层每日 RSI 飞轮模块化重构、盲测防火墙 41 项加固与前端 4 阶段看板契约',
        noteEn: '4-layer daily RSI flywheel modularization, 41-vector blind firewall hardening, and 4-stage overview API',
      },
      {
        path: 'server/app/ai/harness/ & packages/codekit/ & web/src/',
        note: '退役 7 个旧壳、全仓 ≤550L 零豁免、10 项 Harness 修复与 Ruff/ESLint/Knip 全面清零',
        noteEn: 'Retired 7 legacy shims, 100% <=550L zero-exemption ratchet, 10 Harness fixes, and zero Ruff/ESLint/Knip debt',
      },
    ],
    gateReceipt:
      '真实 ECS 14 天拉取 + deepseek-v4-flash/qwen4-max 46 次实测（¥0.1805）· 盲测防火墙 41/41 拦截 · 全仓 Python ≤550L · Ruff/ESLint/Knip 全 0',
    gateReceiptEn:
      'Live 14-day ECS pull + 46 real deepseek-v4-flash/qwen4-max calls (¥0.1805) · 41/41 blind firewall blocks · 100% Python <=550L · Ruff/ESLint/Knip = 0',
    rollbackNote:
      '每日飞轮默认只落盘提案与盲测报告，AI 质量类改动受人工合并闸门与外部 Watchdog 双重守护。',
    rollbackNoteEn:
      'Daily flywheel emits proposals and holdout reports by default; Track B AI changes stay behind human merge + Watchdog gates.',
  },
  {
    id: '20261219-memory-ablation-and-zero-graph-multihop',
    date: '2026-12-19',
    dateLabel: '2026.12.19',
    dateLabelEn: 'Dec 19, 2026',
    domain: 'rag',
    verdict: 'KEEP',
    tierLabel: 'Tier 2 · 长期记忆解耦与零图库多跳',
    tierLabelEn: 'Tier 2 · Decoupled Memory & Zero-Graph Multi-Hop',
    prNumber: '#370/#371/#374',
    commitSha: '339f4f9e',
    repoUrl: 'https://github.com/Lueyu/InterviewBuddy',
    gateCost: '¥8.50',
    title: '不碰 Neo4j 照样把 LongMemEval-S 顶上 81%：零 ORM 解耦、3,888 组消融剪枝与多跳省一半费用',
    titleEn: 'Hitting 81% on LongMemEval-S with zero graph DB: ORM decoupling, 3,888-combo pruning & 50.8% cheaper multi-hop',
    metrics: [
      {
        label: 'LongMemEval-S 旗舰 QA',
        labelEn: 'LongMemEval-S Flagship QA',
        before: '71.0%',
        after: '81.0%',
        barRatio: 0.92,
        tone: 'green',
      },
      {
        label: '多跳旗舰推理费用',
        labelEn: 'Multi-Hop Reasoning Cost',
        before: '1.00× 基线',
        after: '-50.8%',
        barRatio: 0.88,
        tone: 'green',
      },
      {
        label: 'BLIND & 越界拒答',
        labelEn: 'BLIND & Abstention',
        before: '0 外部图库',
        after: '100.0%',
        barRatio: 1,
        tone: 'blue',
      },
    ],
    story: [
      '长期记忆做到多跳推理时，最容易顺手往架构里塞一套外部知识图谱或 Neo4j，结果在 2C2G 单机上还没提准，先背上一整套同步与内存运维债。动手前先给记忆内核做了一次外科手术：把长期记忆存储与业务 ORM 彻底解耦，收敛成纯单库 PostgreSQL 16 + pgvector 契约，不给任何外部图库留口子。',
      '真正推翻拍脑袋直觉的是那轮 3,888 组 DEV 网格消融。原本以为多叠几路启发式权重和复杂重排特征能稳涨召回，拉出帕累托前沿一看，好几组重特征不仅白吃延迟，还在跨会话噪音里互相打架。按 DEV 前沿果断剪枝之后，再叠上单库置信度门控——简单单跳直接稳拿，只有证据置信度落入灰区时才触发按需多跳深挖。',
      '锁死参数去跑真模型基准时，结果比预期更干净：LongMemEval-S 旗舰 QA 从 71.0% 一口气逆转到 81.0%，同时因为砍掉了无谓的全量深挖，多跳旗舰推理费用直降 50.8%；隔离 BLIND 盲测与越界拒答集双双交出 100.0%，全程依然是那一台单库 PG。',
    ],
    storyEn: [
      'When long-term memory reaches multi-hop reasoning, the reflex is to bolt on Neo4j or a separate knowledge graph—instantly piling sync and RAM overhead onto a 2vCPU/2GB box. Instead, we first decoupled the memory engine completely from business ORM models into a clean, single-database PostgreSQL 16 + pgvector core with zero external graph stores.',
      'What really overturned intuition was running a 3,888-combination DEV ablation grid. Several hand-tuned scoring features we assumed were helping turned out to fight each other on cross-session noise while burning latency. Pruning down to the Pareto frontier and layering confidence gating kept easy single-hop lookups cheap while escalating only ambiguous multi-hop queries.',
      'Locked and evaluated on real LLMs, LongMemEval-S flagship QA climbed from 71.0% to 81.0% while multi-hop inference spend dropped 50.8%. Both the isolated BLIND holdout and out-of-bounds abstention suites hit 100.0%—still running on the exact same single Postgres instance.',
    ],
    callout: {
      kind: 'trial-error',
      label: '消融剪枝反直觉发现',
      labelEn: 'Ablation plot twist',
      lines: [
        '直觉假设：堆叠外部图库 + 多路手工加权 → 运维翻倍，2C2G 吃紧且多跳开销飙升',
        '3,888 组 DEV 消融后：单库 PG 剪掉冗余特征 + 置信度门控 → LongMemEval-S 71% → 81%，费用 -50.8%',
      ],
      linesEn: [
        'Intuition: add a graph DB + stack ranking weights -> heavy 2C2G tax and ballooning multi-hop bills',
        'After 3,888-combo DEV ablation: pruned single-PG + confidence gating -> LongMemEval-S 71% -> 81%, cost -50.8%',
      ],
    },
    filesChanged: [
      {
        path: 'server/app/ai/memory/long_term/',
        note: '长期记忆存储层与业务 ORM 彻底解耦，落地单库 PG 证据检索与置信度门控多跳编排',
        noteEn: 'Decoupled long-term memory storage from business ORM with single-PG retrieval and confidence-gated multi-hop',
      },
      {
        path: 'server/acceptance/ & server/tests/',
        note: '补齐 3,888 组 DEV 帕累托剪枝验证、LongMemEval-S 旗舰评测与 BLIND/拒答回归门禁',
        noteEn: 'Added 3,888-combo DEV Pareto ablation harness, LongMemEval-S benchmark, and BLIND/abstention gates',
      },
    ],
    gateReceipt:
      '真实隔离 PG16 + 公网真模型实测：LongMemEval-S 旗舰 QA 71.0% → 81.0% · 多跳推理费用 -50.8% · BLIND 盲测 & 越界拒答 100.0% · 外部图库依赖 = 0',
    gateReceiptEn:
      'Isolated PG16 + real-LLM verified: LongMemEval-S flagship QA 71.0% -> 81.0% · multi-hop cost -50.8% · BLIND & abstention 100.0% · external graph DBs = 0',
    rollbackNote:
      '单库 Schema 保持向后兼容，置信度门控与多跳开关可按配置秒级回切至基线策略。',
    rollbackNoteEn:
      'Backward-compatible single-PG schema; confidence gating and multi-hop escalation toggle cleanly back to baseline.',
  },
  {
    id: '20261219-edge-crosslang-agent-and-chaos-watchdog',
    date: '2026-12-19',
    dateLabel: '2026.12.19',
    dateLabelEn: 'Dec 19, 2026',
    domain: 'react',
    verdict: 'KEEP',
    tierLabel: 'Tier 2 · 四语言端侧取证 + 商用混沌自愈',
    tierLabelEn: 'Tier 2 · 4-Lang Edge Agent & Chaos Self-Healing',
    prNumber: '#372/#373',
    commitSha: '16e191cc',
    repoUrl: 'https://github.com/Lueyu/InterviewBuddy',
    gateCost: '¥6.54',
    title: '端侧四语言取证从 17/28 追到 28/28 零伪造，外加 5 项混沌注入把看门狗 5/5 逼回滚',
    titleEn: '4-language zero-index Edge forensics from 17/28 to 28/28 (zero fabricated citations) + 5/5 Watchdog chaos rollbacks',
    metrics: [
      {
        label: '四语言旗舰盲测',
        labelEn: '4-Lang Flagship Blind',
        before: '17 / 28',
        after: '28 / 28',
        barRatio: 1,
        tone: 'green',
      },
      {
        label: '引用磁盘强校验',
        labelEn: 'Disk-Verified Citations',
        before: '严防行号编造',
        after: '182 / 182',
        barRatio: 1,
        tone: 'blue',
      },
      {
        label: '混沌注入自动回滚',
        labelEn: 'Chaos Auto-Rollback',
        before: '5 项真故障',
        after: '5 / 5 止损',
        barRatio: 1,
        tone: 'coral',
      },
    ],
    story: [
      '坚持“源码绝不上云”之后，本地守护进程经 Edge WSS 单通道承接所有跨语言按需探测。但拿 Python / TypeScript / Go（hashicorp/raft）/ Rust（tokio-rs/mini-redis）四语言真实开源仓 28 题一压，旗舰初轮只过 17/28（8 次降级）——顺着失败轨迹扒出 3 个硬缺陷：Python 解析前先脱敏把含 token 形参的文件毁成 0 符号、Go Receiver 与 Rust trait/impl 骨架漏提、以及快路径 15s 收尾超时与外层 85s RPC 预算倒挂误杀旗舰长推理。',
      '根治跨语言 AST 骨架提取（四语言零符号文件 4→0）并按 105s < 135s < 165s 对齐内外预算与 24k 观测上限后，重新跑满 28 道旗舰盲测：28/28（100%）一次全过、0 降级，回吐的 182 条源码引用全部通过磁盘逐行强校验，零伪造、零偏移。',
      '紧接着没有停在“正常路径全绿”，而是往整条生产链路灌入 5 项商用混沌故障——第一项就顺手抓出一条真在云端潜伏的策略 403 Bug（沙箱校验可选 None 字段误触发云端策略拦截）。补齐修复后，WSS 断线 + 409 陈旧栅栏令牌拦断、评分 Worker 崩溃 Outbox 单次付费恢复、2C2G 限流突刺、上游故障精准透传、配置漂移审计与 Watchdog 5/5 真实隔离库自动止损回滚全部绿过。',
    ],
    storyEn: [
      'Keeping user source code strictly off the cloud means the local daemon handles all code forensics over a single Edge WSS channel. Stress-testing 28 tasks across real Python, TypeScript, Go (hashicorp/raft), and Rust (tokio-rs/mini-redis) repositories initially scored 17/28 (8 degraded) on the flagship tier—uncovering three real bugs: Python redacting before AST parsing turned token-named params into zero symbols, Go receivers and Rust traits/impls were missed, and a 15s finalize cap inverted against an 85s outer RPC timeout.',
      'After fixing multi-language skeletons (zero-symbol files 4 -> 0) and aligning nested budgets (105s < 135s < 165s) with a 24k observation cap, the flagship blind suite jumped to 28/28 (100%, 0 degraded), with all 182/182 file-and-line citations passing strict byte-for-byte disk verification.',
      'Injecting five commercial chaos drills next immediately exposed a real cloud source-policy 403 bug where optional None schema fields blocked sandbox verification. Once patched, WSS disconnect + 409 stale Fencing Token rejection, worker-crash Outbox single-billing recovery, 2C2G burst throttling, upstream fault propagation, config drift audit, and 5/5 isolated-PG Watchdog auto-rollbacks all passed end-to-end.',
    ],
    callout: {
      kind: 'receipt-list',
      label: '4 项真缺陷捕获与 5 项混沌演练清单',
      labelEn: '4 real bugs caught & 5 chaos drills ledger',
      lines: [
        '• 端侧取证闭环：修 Python 解析前脱敏 / Go+Rust+TS 骨架 / 预算倒挂，旗舰 17/28 → 28/28（182/182 磁盘强校验，0 降级）',
        '• 5 项混沌与自愈：首测即抓云端沙箱策略 403 真 Bug；验证断流+409 栅栏令牌 · 强杀单次付费 · 限流 · 上游透传 · Watchdog 5/5 回滚',
      ],
      linesEn: [
        '• Cross-lang edge forensics: fixed Python redact-before-parse, Go/Rust/TS skeletons & timeout inversion; flagship 17/28 -> 28/28 (182/182 disk verified)',
        '• 5 chaos drills + Watchdog: caught real cloud sandbox 403 policy bug; verified WSS drop + 409 fencing token, zero double-pay, burst 429, fault propagation & 5/5 Watchdog rollbacks',
      ],
    },
    filesChanged: [
      {
        path: 'cli/ & server/app/domains/device/',
        note: '完善四语言零索引 AST 骨架探测、Edge WSS 同步 RPC 韧性与云端策略 403 缺陷根治',
        noteEn: 'Hardened 4-language zero-index AST probing, Edge WSS RPC resilience, and fixed cloud policy 403 defect',
      },
      {
        path: 'server/app/ai/rsi/watchdog.py & server/tests/',
        note: '落地单调栅栏令牌防陈旧写回、5 项商用混沌演练套件与 Watchdog 5/5 异构门禁回滚验证',
        noteEn: 'Verified Fencing Token stale-write guards, 5-scenario chaos suite, and 5/5 Watchdog auto-rollback drills',
      },
    ],
    gateReceipt:
      '四语言旗舰盲测 28/28 · 182/182 引用磁盘逐行强校验（0 伪造）· 5 项混沌故障注入全通 · Watchdog 异构门禁 5/5 自动止损回滚',
    gateReceiptEn:
      '4-language flagship blind 28/28 · 182/182 citations verified against disk (0 fabrications) · 5 chaos drills passed · Watchdog heterogeneous gate 5/5 auto-rollback',
    rollbackNote:
      '端侧严格保持零源码上云与离线 Fail-Closed；生产发布受 2 分钟外部 Watchdog 守护，破线自动回切上一版目录。',
    rollbackNoteEn:
      'Edge keeps strict zero-cloud-source and offline fail-closed guarantees; production deploys remain guarded by 2m external Watchdog auto-rollback.',
  },
  {
    id: '20261219-repo-550l-hardening-and-chromium-e2e',
    date: '2026-12-19',
    dateLabel: '2026.12.19',
    dateLabelEn: 'Dec 19, 2026',
    domain: 'platform',
    verdict: 'FIX',
    tierLabel: 'Tier 2 · 全仓工程化清零与商用安全加固',
    tierLabelEn: 'Tier 2 · Repo-Wide ≤550L & Commercial Hardening',
    prNumber: '#375/#376/#377',
    commitSha: '4a379206',
    repoUrl: 'https://github.com/Lueyu/InterviewBuddy',
    gateCost: '¥0.00',
    title: '把最后一批豁免巨石全部拆进 550 行内：PG 分位下推、严格 CSP 与真机 Chromium 常驻门禁',
    titleEn: 'Zero exemptions left on the 550-line ceiling: PG percentile_disc pushdown, strict CSP + DOMPurify & live Chromium E2E',
    metrics: [
      {
        label: '全仓模块 ≤ 550 行',
        labelEn: 'Modules ≤ 550 Lines',
        before: '遗留豁免项',
        after: '100% 零豁免',
        barRatio: 1,
        tone: 'green',
      },
      {
        label: '分位聚合下推 PG',
        labelEn: 'PG Percentile Pushdown',
        before: '全量拉回排序',
        after: 'percentile_disc',
        barRatio: 0.9,
        tone: 'blue',
      },
      {
        label: '前端安全与真机验收',
        labelEn: 'Web Security & E2E',
        before: '静态单测为主',
        after: 'CSP+DOMPurify+Chromium',
        barRatio: 1,
        tone: 'green',
      },
    ],
    story: [
      '跑完核心能力冲刺后，最怕的是代码库一边涨功能一边默默积累结构债。趁周末做了一次全仓工程化大扫除：把服务端和 CLI 里残余的超大文件豁免清单彻底清零，所有受管模块 100% 拆回 550 行以内并锁进架构边界测试，以后再有人往单文件里塞逻辑会直接红门禁。',
      '性能与安全一起收口：遥测看板里的 P50/P95 分位统计不再把大段历史记录拖进 Python 内存做全量排序，而是直接下推成 PostgreSQL 原生 percentile_disc 聚合，在 2C2G 单机上把内存尖峰压平；前端渲染链路全面补齐严格 CSP 策略与 DOMPurify 富文本清洗，防住外部面经与 Markdown 夹带的 XSS 注入。',
      '最后把验收底线又抬高了一格：新增真实 Chromium 浏览器流式输出与 HITL 审批端到端常驻门禁——不再拿接口直调跳步骤凑数，每次回归都用真浏览器走完发问、实时思考流、工具卡片展开、写提案人工确认与刷新持久化整条真人路径。',
    ],
    storyEn: [
      'After intense feature sprints, structural debt creeps in fast if exemptions linger. We ran a repo-wide engineering cleanup: retiring every legacy oversized-file exemption across both server and CLI so 100% of governed modules sit cleanly under the 550-line architecture boundary gate.',
      'Performance and public-web security tightened in the same sweep: telemetry P50/P95 calculations moved out of Python in-memory sorts straight into PostgreSQL native percentile_disc pushdowns to keep 2C2G RAM flat, while the frontend added strict Content-Security-Policy headers and DOMPurify sanitization against untrusted Markdown/interview notes.',
      'To close the verification loop, we promoted real Chromium E2E tests covering live SSE streaming and human-in-the-loop write approvals into a standing gate—verifying the real user click path from prompt submission through streaming timeline, HITL approval, and reload persistence with zero API shortcuts.',
    ],
    callout: {
      kind: 'snippet',
      label: '商用加固四项硬门禁',
      labelEn: 'Four commercial hardening gates',
      lines: [
        '+ Architecture Gate : 100% Server & CLI 模块 <= 550 行（历史豁免表清空归零）',
        '+ Postgres Pushdown : 分位指标下推原生 percentile_disc，消除应用层大数组排序尖峰',
        '+ Public Web Defense: 严格 CSP 响应头 + DOMPurify 渲染清洗，阻断不可信面经 XSS',
        '+ Live Browser Gate : 真实 Chromium 流式思考与 HITL 写审批全路径 E2E 常驻守门',
      ],
      linesEn: [
        '+ Architecture Gate : 100% Server & CLI modules <= 550 lines (zero exemptions remaining)',
        '+ Postgres Pushdown : native percentile_disc aggregation replacing app-layer full sorts',
        '+ Public Web Defense: strict CSP headers + DOMPurify sanitization against untrusted notes',
        '+ Live Browser Gate : standing real-Chromium streaming & HITL approval E2E verification',
      ],
    },
    filesChanged: [
      {
        path: 'server/ & cli/ & server/tests/test_architecture_boundaries.py',
        note: '全服务端与 CLI 模块 100% 拆入 ≤550 行红线并清空豁免清单',
        noteEn: 'Refactored 100% of server and CLI modules under 550 lines with zero boundary exemptions',
      },
      {
        path: 'server/app/domains/ & server/app/observatory/',
        note: '分位延迟统计下推 PostgreSQL 原生 percentile_disc，压低 2C2G 内存占用',
        noteEn: 'Pushed latency percentiles into native PostgreSQL percentile_disc queries for flat 2C2G memory',
      },
      {
        path: 'web/ & deploy/',
        note: '落地严格 CSP 头、DOMPurify 清洗与真实 Chromium 流式/HITL 端到端常驻门禁',
        noteEn: 'Shipped strict CSP headers, DOMPurify sanitization, and standing real-Chromium streaming & HITL E2E gates',
      },
    ],
    gateReceipt:
      '架构边界测试全仓 100% ≤550 行零豁免通过 · PG 原生 percentile_disc 回归全绿 · 严格 CSP + DOMPurify 拦截验证通过 · 真实 Chromium 流式与 HITL E2E 全通',
    gateReceiptEn:
      'Architecture boundary gate 100% <=550L with zero exemptions · native PG percentile_disc regressions green · strict CSP + DOMPurify verified · real Chromium streaming & HITL E2E green',
    rollbackNote:
      '结构拆分保持对外接口契约 100% 兼容，CSP 与清洗白名单可按部署头配置独立微调。',
    rollbackNoteEn:
      'Modular splits preserve 100% external API compatibility; CSP headers remain independently configurable per deploy.',
  },
  {
    id: '20261209-bugfix-five-prod-errors',
    date: '2026-12-09',
    dateLabel: '2026.12.09',
    dateLabelEn: 'Dec 9, 2026',
    domain: 'platform',
    verdict: 'FIX',
    tierLabel: 'Tier 2 · 线上报错隔离修复',
    tierLabelEn: 'Tier 2 · Production Bugfix Track',
    prNumber: 'PR #201–#205, #208 → #207',
    commitSha: 'a620c12',
    gateCost: '¥0',
    title: '顺着线上 37 簇报错扒底：端掉空字节炸库、推理耗尽截断等 5 个暗坑',
    titleEn: 'Digging through 37 production error clusters: five real bugs and one CI catch',
    metrics: [
      {
        label: '隔离修复线上故障',
        labelEn: 'Isolated Prod Bugs',
        before: '5 clusters',
        after: '0 (5/5 KEEP)',
        barRatio: 1,
        tone: 'green',
      },
      {
        label: '红转绿定向复现',
        labelEn: 'Red → Green Repro',
        before: '0 / 15 pass',
        after: '15 / 15 pass',
        barRatio: 1,
        tone: 'green',
      },
      {
        label: '发布门禁全量回归',
        labelEn: 'Release CI Suite',
        before: '1 billing fail',
        after: '4/4 checks green',
        barRatio: 1,
        tone: 'blue',
      },
    ],
    story: [
      '从生产 ECS 拉回 37 簇脱敏报错时，乍看一大半标着历史版本或外部探测，差点当噪音一笔带过。顺着 59 条观测轨迹和最新线上提交 e15a687 逐条核对代码，才揪出 5 个还在埋雷的真故障：非开发者进设置页被 403 刷屏、仓库扫描塞进空字节把 PostgreSQL 写崩、播客脚本绕过 v5 模型注册表、推理模型把 4,000 token 额度全拿去思考导致空响应误报、以及评分失败后观测轨迹永远卡死在 RUNNING。',
      '按一指纹一分支拆成 PR #201 到 #205 逐个拆雷，每个补丁都在真实隔离库或前端 Vitest 里先跑红再转绿。最意外的一笔发生在仓库自选题库（PR #202）：原始文件里混进的 \\x00 空字节一路透传进 JSON 轨迹，不仅触发 asyncpg 的 UntranslatableCharacterError，还把整段带 [SQL: ...] 的底层异常原样塞给了任务报错栏；顺手把扫描与轨迹写入统一洗掉空字节，并收口用户可见错误文案。播客和评分两条链路则分别补齐 v5 注册表回退、Markdown 代码块剥离和失败态终态回写。',
      '以为五个单分支全绿就能直接发版，合进 release PR #207 跑完整 GitHub CI 时反而被反杀了一刀：PR #204 为了防止 deepseek-v4-pro 在 10,860 字隐藏思考后耗尽 4,000 token 上限，把全局预留额度抬到了 8,192，结果打挂了一项私有模型计费测试——普通会话的准入预扣被顺带从 ¥0.032 顶到 ¥0.0655，撞穿了 ¥0.05 预算用例。立刻用 PR #208 把 8,192 扩额收窄到显式声明 reasoning 能力或触发 OUTPUT_TRUNCATED 重试的场景，默认预留回到 4,000；全量 CI 一次全绿，46.9 秒原子滚动上云，8.14 MB 数据库备份与 2 分钟 Watchdog 巡检同步落稳。',
    ],
    storyEn: [
      'Pulling 37 redacted error clusters from production ECS looked mostly like stale releases and external probes at first glance. Cross-checking 59 observatory traces and live commit e15a687 against the codebase turned up five genuine bugs still lurking in production: non-developer users hitting 403s on the settings diagnostics card, NUL bytes crashing PostgreSQL inserts during curation, podcast scripts bypassing the v5 model registry, reasoning-heavy models exhausting a 4,000-token cap into misclassified empty responses, and failed scoring runs leaving traces stuck in RUNNING forever.',
      'Each fingerprint went onto its own branch (PR #201–#205) under a deterministic red-to-green gate on real isolated PostgreSQL and Vitest. The sneakiest failure was in autonomous curation (PR #202): raw \\x00 bytes from scanned files flowed straight into JSON decision traces, raising asyncpg UntranslatableCharacterError and leaking raw [SQL: ...] payloads into background task error details. Sanitizing text/JSON payloads and formatting safe user errors closed both the crash and the leak, while PR #203 and #205 fixed v5 model fallback, Markdown JSON fence stripping, and non-success trace finalization.',
      'Full release CI on PR #207 caught one subtle regression before merge: bumping the global output reserve from 4,000 to 8,192 in PR #204 fixed deepseek-v4-pro exhausting its cap on 10,860 reasoning chars, but also lifted standard billing admission reserves from ¥0.032 to ¥0.0655—failing a ¥0.05 private-model billing test. Follow-up PR #208 scoped the 8,192 expansion strictly to reasoning-declared configs and OUTPUT_TRUNCATED retries while restoring the 4,000 default. All required CI checks turned green, and origin/master a620c12 deployed atomically to ECS in 46.9s with an 8.14 MB pg_dump backup and Watchdog active.',
    ],
    filesChanged: [
      {
        path: 'web/src/interview/InterviewSettings.tsx',
        note: '按后端开发者/Owner 权限门槛控 /observatory/traces 与 /ops/health，补充 restricted 态（PR #201）',
        noteEn: 'Aligned /observatory/traces and /ops/health gating with backend tier rules and added restricted state (PR #201)',
      },
      {
        path: 'server/app/domains/{project/ephemeral_scanner,bank/autonomous_curation}.py',
        note: '清洗文本与 JSON 中的 \\x00 空字节并脱敏任务异常，杜绝 SQL 原文外泄（PR #202）',
        noteEn: 'Stripped \\x00 NUL bytes from scanned text/JSON traces and sanitized task errors to stop SQL leaks (PR #202)',
      },
      {
        path: 'server/app/domains/podcast/{content,jobs}.py',
        note: '接入 v5 Model Registry 回退、剥离 Markdown JSON 围栏并保留可读报错（PR #203）',
        noteEn: 'Added tenant-safe v5 model registry fallback, stripped Markdown JSON fences, and preserved vetted errors (PR #203)',
      },
      {
        path: 'server/app/domains/project/{autopilot/model_client,jobs}.py',
        note: '推理耗尽空响应归类为 OUTPUT_TRUNCATED、按需扩额至 8,192 并补齐 span 结束时间（PR #204 + #208）',
        noteEn: 'Classified reasoning-exhausted empty output as OUTPUT_TRUNCATED, scoped 8,192 reserve, and set span finished_at (PR #204 + #208)',
      },
      {
        path: 'server/app/domains/assessment/worker/executor.py',
        note: '失败/取消/待复核评分统一收口 _finalize_non_success_trace，消除永久 RUNNING 轨迹（PR #205）',
        noteEn: 'Finalized non-success scoring traces via _finalize_non_success_trace across all failure/cancel paths (PR #205)',
      },
    ],
    gateReceipt:
      '5 份单指纹 bugfix-gate 全部 KEEP（15/15 红转绿复现 + 225 项定向回归）· Release PR #207 4/4 GitHub CI 必检全绿 · ECS a620c12 46.9s 原子上线（8.14 MB pg_dump + 公网/TLS/Watchdog 全检通过）· 门禁实花 ¥0',
    gateReceiptEn:
      '5 single-fingerprint bugfix-gates KEEP (15/15 red-to-green repro + 225 targeted regressions) · Release PR #207 4/4 required CI checks green · ECS a620c12 atomic deploy in 46.9s (8.14 MB pg_dump + public/TLS/Watchdog verified) · Gate spend ¥0',
    rollbackNote:
      '五个修复按独立 PR（#201–#205, #208）合入，可逐条 git revert；ECS 本地已留存 pre-a620c12 完整目录与 8.14 MB 数据库快照，Watchdog 异常自动回滚。',
    rollbackNoteEn:
      'Each fix landed in an isolated PR (#201–#205, #208) for surgical git revert; ECS retains the pre-a620c12 backup directory and 8.14 MB pg_dump snapshot with automatic Watchdog rollback.',
  },
  {
    id: '20261205-routing-flash-thinking',
    date: '2026-12-05',
    dateLabel: '2026.12.05',
    dateLabelEn: 'Dec 5, 2026',
    domain: 'routing',
    verdict: 'KEEP',
    tierLabel: 'Tier 2 · 默认路由策略',
    tierLabelEn: 'Tier 2 · Default Routing',
    prNumber: 'PR #150',
    commitSha: '67eb487',
    gateCost: '¥0.088',
    title: '快模型怎么拖了 35 秒才吐出第一个字？',
    titleEn: 'Why did a "fast" flash model stall 35 seconds before the first token?',
    metrics: [
      {
        label: 'TTFT P50',
        labelEn: 'TTFT P50',
        before: '35,014 ms',
        after: '1,125 ms',
        barRatio: 0.97,
        tone: 'green',
      },
      {
        label: '≤ 2s 达标率',
        labelEn: 'TTFT ≤ 2s SLA',
        before: '0%',
        after: '100%',
        barRatio: 1,
        tone: 'green',
      },
      {
        label: '隐藏思考字符',
        labelEn: 'Hidden CoT Chars',
        before: '46,706',
        after: '0',
        barRatio: 0.95,
        tone: 'coral',
      },
    ],
    story: [
      '线上抓下来的一条 trace 挺离谱：明明走的是负责快速响应和工具决策的 deepseek-v4-flash，光决定调不调工具就卡了 37.1 秒。整段 14 天遥测里，study-chat-prompts-v4 的 P95 首字延迟被硬生生拖到 25 秒，还出了两次 first_content_timeout。',
      '顺着配置一路翻到发请求的地方才破案。ECS 的 .env 没填 STUDY_FLASH_THINKING，代码里的默认值是空字符串，routing_policy.profile("flash") 看到空串就干脆不发 thinking 字段。问题在于这类混合推理模型一见调用方没声明，默认就给自己开深度思考——本地复现时，有一道普通答疑悄悄吐了 10,963 字隐藏推理，屏幕上一个字没出就超时了。',
      '改法没走弯路，也没去动超时阈值或强行砍掉深度档：只把 flash 档默认值收口成 "disabled"，并透传给灰区意图分类器和 1.8 秒超时的 Pre-RAG 查询改写器，让 dialect.py 按不同模型厂商各自映射。深度档 strong 原封不动，碰到复杂追问照样完整思考。过全量真模型门禁时还有点意外——首字掉到 1.1 秒之外，异构裁判 qwen4-max 给的质量分从 0.25 涨到 0.58，盲测均分也抬了 0.67，单轮花费顺带掉了 27.2%。',
    ],
    storyEn: [
      'One production trace jumped out immediately: deepseek-v4-flash—the fast model meant for lightweight tutoring and tool routing—spent 37.1 seconds just deciding whether to call a tool. Over 14 days, P95 TTFT drifted to 25 seconds with two first_content_timeout failures.',
      'Tracing the request payload exposed a quiet default trap. ECS did not set STUDY_FLASH_THINKING, and the fallback default was an empty string, so routing_policy omitted the thinking field altogether. Hybrid-reasoning models treat an omitted flag as "think hard"—replaying locally, a single turn burned 10,963 hidden reasoning characters before timing out with zero visible text.',
      'Instead of tightening timeouts or crippling the strong tier, I changed only the flash default to "disabled" and forwarded it to the intent classifier and the 1.8s query rewriter, leaving strong-tier reasoning untouched. On the real-LLM gate, P50 TTFT dropped to 1.1s, qwen4-max quality climbed from 0.25 to 0.58, blind holdout moved 2.33 → 3.00, and per-turn cost fell 27.2%.',
    ],
    callout: {
      kind: 'snippet',
      label: '网关请求差异（flash 档）',
      labelEn: 'Gateway payload diff (flash tier)',
      lines: [
        '- study_flash_thinking = ""         # 省略 thinking 字段 → 混合模型默认长思考（最高 10,963 字）',
        '+ study_flash_thinking = "disabled" # 经 dialect.py 映射各厂商关思考；strong 档不受影响',
      ],
      linesEn: [
        '- study_flash_thinking = ""         # omitted thinking param -> silent CoT up to 10,963 chars',
        '+ study_flash_thinking = "disabled" # mapped per vendor via dialect.py; strong tier untouched',
      ],
    },
    filesChanged: [
      {
        path: 'server/app/config.py',
        note: 'study_flash_thinking 默认值 "" → "disabled"，保留环境变量覆写入口',
        noteEn: 'Changed study_flash_thinking default from "" to "disabled" (env-overridable)',
      },
      {
        path: 'server/app/domains/study/chat/turn_loader.py',
        note: 'Tier-2a 意图分类 _load_flash_cfg() 透传开关，防止轻量分类卡思考',
        noteEn: 'Forwarded flash thinking switch into Tier-2a intent classifier _load_flash_cfg()',
      },
      {
        path: 'server/app/ai/rag/query_rewriter.py',
        note: '1.8s 超时的 Pre-RAG 指代改写同步透传，避免思考超时退化',
        noteEn: 'Forwarded switch into 1.8s-capped Pre-RAG query rewriter',
      },
      {
        path: 'server/tests/test_study_routing.py',
        note: '新增回归用例，锁死默认 flash 关思考且 strong 档不变',
        noteEn: 'Added regression test locking disabled flash default while preserving strong reasoning',
      },
    ],
    gateReceipt:
      'real_llm_only=true（deepseek-v4-flash + qwen4-max 异构裁判）· TTFT P95 35,056ms → 1,386ms（0.0396x）· ok_rate 12.5% → 100% · Blind 均分 2.33 → 3.00 · 104 项单测全绿 · 实花 ¥0.0875',
    gateReceiptEn:
      'real_llm_only=true (deepseek-v4-flash + qwen4-max judge) · TTFT P95 35,056ms → 1,386ms (0.0396x) · ok_rate 12.5% → 100% · Blind avg 2.33 → 3.00 · 104 unit tests passed · Spend ¥0.0875',
    rollbackNote:
      'Tier 2 进入 24h Watchdog 巡检；也可直接在 .env 设 STUDY_FLASH_THINKING=enabled 秒级回退。',
    rollbackNoteEn:
      'Guarded by 24h Watchdog soak; instant env rollback via STUDY_FLASH_THINKING=enabled.',
  },
  {
    id: '20261205-rag-batch-sync-and-memory-fastpath',
    date: '2026-12-05',
    dateLabel: '2026.12.05',
    dateLabelEn: 'Dec 5, 2026',
    domain: 'rag',
    verdict: 'KEEP',
    tierLabel: 'Tier 2 · 索引批处理 + 记忆快路径',
    tierLabelEn: 'Tier 2 · Batch Indexing & Fast-Path',
    prNumber: 'PR #152',
    commitSha: '270df43',
    gateCost: '¥0.039',
    title: '243 道题库一直在 8 秒死循环里回滚',
    titleEn: '243 questions stuck in an eternal 8-second timeout-and-rollback loop',
    metrics: [
      {
        label: 'search_bank 8s 成功率',
        labelEn: 'search_bank Success',
        before: '0%',
        after: '100%',
        barRatio: 1,
        tone: 'green',
      },
      {
        label: 'memory_context P95',
        labelEn: 'memory_context P95',
        before: '3,962 ms',
        after: '198 ms',
        barRatio: 0.95,
        tone: 'green',
      },
      {
        label: 'qwen4-max 事实依据',
        labelEn: 'Groundedness (qwen4-max)',
        before: '0.367',
        after: '0.567',
        barRatio: 0.72,
        tone: 'blue',
      },
    ],
    story: [
      '看 ECS 遥测时最扎眼的数字是 tool.search_bank：失败率 100%，每次都齐刷刷卡死在 8.08 秒，顺带把 RAG 空召回率推到 75%。连进生产数据库一看就乐了——questions 表里明明躺着 243 道题，但 knowledge_documents 和 search_chunks 全是 0。',
      '根源是个挺典型的热路径死循环：服务启动时从来没人预热过题库索引。每次用户一提问触发搜题，热路径发现索引数 0 != 243，就想趁着 8 秒工具超时窗口，把 243 道题一条条跑 ONNX 向量化再插两千多次 SQL。结果永远跑不到第 8 秒就被 asyncio.timeout(8.0) 强杀、事务回滚——下一轮再来，表里还是 0，继续超时。',
      '排查同一条链路时还顺手揪出第二个空转：rag.memory_context 在每轮首字前固定吃掉 1 秒多，可库里明明只有 1 条活跃记忆。1 条记录根本不存在重排顺序变化，代码却仍在主事件循环里同步加载 278MB 的 bge-reranker-base 重排模型。最后把两件事合在一轮 RAG 域里动刀：题库改为批量向量化 + 缓存 pgvector 列探测（486 次元数据查询压成 2 次）+ 服务启动 3 秒后后台预热；单记忆走零重排快路径，多记忆用 asyncio.to_thread 移出主循环。上线 ECS 后实测，后台无阻塞建完 173 道可索引题目，热路径 search_bank P50 从 8 秒超时掉到 918ms。',
    ],
    storyEn: [
      'The loudest red flag in ECS telemetry was tool.search_bank: a clean 100% failure rate, every single call dying right at 8.08 seconds and pushing empty RAG retrieval to 75%. Querying Postgres explained it in two seconds: 243 rows in questions, zero rows in knowledge_documents and search_chunks.',
      'Nobody warmed the bank index on startup. Whenever a user triggered search_bank, the hot path saw 0 != 243 and tried to serialize 243 ONNX embedding calls plus ~2,900 SQL round-trips inside an 8-second tool timeout. Every time, asyncio.timeout(8.0) killed it and rolled back the transaction—leaving 0 rows for the next turn to fail all over again.',
      'Right next to it sat a second wasted second: rag.memory_context burned ~1.05s before the first token even when Postgres held only one active memory item, synchronously running the 278MB bge-reranker-base Cross-Encoder on the event loop to "rerank" a list of length 1. I batched mirrored indexing into a single vectorized embed call, cached pgvector column checks (486 queries → 2), added a non-blocking 3s post-boot warmup, and gave single-memory turns a zero-rerank fast path while offloading multi-memory ranking via asyncio.to_thread. On live ECS, 173 indexable questions warmed in the background with zero startup block.',
    ],
    callout: {
      kind: 'receipt-list',
      label: '时间账对比（243 题隔离库实测）',
      labelEn: 'Latency ledger (243-question pgvector bench)',
      lines: [
        '• 题库同步入库：单条串行 > 8,000 ms 被杀回滚  →  批量向量化 + 后台预热 6.88 s 一次落库',
        '• search_bank P50：8,003 ms (TIMEOUT)  →  918 ms（-88.5%，RAG 非空率 0% → 100%）',
        '• memory_context：P50 85.9 ms → 14.3 ms · P95 3,962 ms → 198 ms（-95.0%）',
      ],
      linesEn: [
        '• Bank index sync: serial > 8,000 ms timeout rollback  ->  batched background warmup in 6.88 s',
        '• search_bank P50: 8,003 ms (TIMEOUT)  ->  918 ms (-88.5%, non-empty RAG 0% -> 100%)',
        '• memory_context: P50 85.9 ms -> 14.3 ms · P95 3,962 ms -> 198 ms (-95.0%)',
      ],
    },
    filesChanged: [
      {
        path: 'server/app/ai/rag/knowledge_indexer/{store,jobs,__init__}.py',
        note: '缓存 pgvector 列探测（486 → 2 次）+ 新增批量向量化入库与 BM25 合并更新',
        noteEn: 'Cached pgvector column probe (486 → 2) and added batched embedding + BM25 upsert',
      },
      {
        path: 'server/app/ai/rag/indexer.py & knowledge_v2.py',
        note: 'sync_workspace_library_chunks 切批量路径；空库直接跳过 dense embedding',
        noteEn: 'Switched library sync to batch path; short-circuited dense query embedding on empty corpus',
      },
      {
        path: 'server/app/main.py',
        note: '生产服务启动 3s 后拉起非阻塞 _warm_library_indexes()（pytest/测试库自动跳过）',
        noteEn: 'Added non-blocking 3s post-boot _warm_library_indexes() (skipped under pytest/test DB)',
      },
      {
        path: 'server/app/ai/memory/long_term/{ranking,budget_assembler}.py',
        note: '单记忆跳过重嵌入与 ONNX 重排；多记忆卸载到 asyncio.to_thread',
        noteEn: 'Added single-memory fast path and offloaded multi-memory ranking to asyncio.to_thread',
      },
    ],
    gateReceipt:
      'real_llm_only=true（243 题 PGvector + deepseek-v4-flash + qwen4-max）· 组合 P95 12,006ms → 3,916ms（-67.4%）· Groundedness 0.367 → 0.567 · Blind 持平（0.333 / 3.5）· 27 项定向测试通过 · 实花 ¥0.0394',
    gateReceiptEn:
      'real_llm_only=true (243-Q pgvector + deepseek-v4-flash + qwen4-max) · Combined P95 12,006ms → 3,916ms (-67.4%) · Groundedness 0.367 → 0.567 · Blind unchanged (0.333 / 3.5) · 27 targeted tests passed · Spend ¥0.0394',
    rollbackNote:
      '多记忆语义重排精度由 test_a6_memory_ranking.py 锁定；上线异常由 ECS Watchdog 目录还原。',
    rollbackNoteEn:
      'Multi-memory ranking accuracy locked by test_a6_memory_ranking.py; Tier 2 directory rollback guarded by Watchdog.',
  },
  {
    id: '20261205-react-gate-unbound-project-tools',
    date: '2026-12-05',
    dateLabel: '2026.12.05',
    dateLabelEn: 'Dec 5, 2026',
    domain: 'react',
    verdict: 'KEEP',
    tierLabel: 'Tier 2 · 工具与提示词一致性门控',
    tierLabelEn: 'Tier 2 · Schema & Prompt Gating',
    prNumber: 'PR #151',
    commitSha: '21a7c04',
    gateCost: '¥0.064',
    title: '删掉工具定义还不够：Prompt 里的一句话让它硬调了 5 次 search_code',
    titleEn: 'Dropping the tool schema wasn’t enough: one prompt line caused 5 hallucinated search_code calls',
    metrics: [
      {
        label: '无项目误调代码工具',
        labelEn: 'Invalid Project Calls',
        before: '10 次',
        after: '0 次',
        barRatio: 1,
        tone: 'green',
      },
      {
        label: 'qwen4-max 工具效率',
        labelEn: 'Tool Efficiency (qwen4-max)',
        before: '0.250',
        after: '0.817',
        barRatio: 0.82,
        tone: 'green',
      },
      {
        label: '每轮输入 Token',
        labelEn: 'Avg Prompt Tokens',
        before: '8,699',
        after: '8,327',
        barRatio: 0.65,
        tone: 'blue',
      },
    ],
    story: [
      '这一轮我自己先翻了一次小车。起因很直观：线上没有绑定代码仓库的普通伴学会话里，tool.search_code 报错率高达 100%（全返 project_not_bound），最惨一条 Trace 在第 2 轮白调一次代码检索，滚雪球烧完 33,720 tokens、硬扛了 47.3 秒撞上预算墙。',
      '第一版改动我图省事，只按 has_bound_project 从 OpenAI tools JSON Schema 里把 search_code 和 read_file_lines 摘掉了，心想“工具列表里没声明，模型总不会调了吧”。结果真模型门禁一跑直接打脸——模型还是硬生生幻觉发起了 5 次 search_code。翻回 prompt 源码才看见，_AGENT_REACT_GUIDANCE_ZH 里白纸黑字写着让它查项目实现时优先调用 search_code。',
      '后面补齐了同步门控：无绑定项目时把 Schema 和系统引导词一起裁干净，并明确告知当前没有绑仓库、不要调用代码工具。顺带守了一条底线——不在多轮 ReAct 过程中动态增删工具（那样会打穿 KV-Cache 前缀），而是按会话级静态决定。再跑全量门禁，10 次无效调用直接清零，每轮还稳定少烧 372 个输入 Token，5-gram 盲测防泄漏重叠度也是干净的 0.000。',
    ],
    storyEn: [
      'I stepped on a rake on my first try here. In production study sessions with no code repo bound, tool.search_code failed 100% of the time with project_not_bound—the worst trace wasted turn 2 on a doomed lookup, snowballed to 33,720 tokens over 47.3 seconds, and hit the token budget ceiling.',
      'My first patch only stripped search_code and read_file_lines from the OpenAI tools JSON Schema when has_bound_project was false. Running the real-LLM eval exposed the flaw immediately: the model still hallucinated 5 search_code calls because _AGENT_REACT_GUIDANCE_ZH in the system prompt explicitly told it to reach for search_code.',
      'Gating both the tool schema and the prompt guidance together—statically at session level so multi-turn KV-Cache prefixes stay intact—dropped invalid calls from 10 to 0, trimmed 372 prompt tokens per round, lifted qwen4-max tool efficiency from 0.25 to 0.82, and passed 5-gram blind anti-leakage with 0.000 overlap.',
    ],
    callout: {
      kind: 'trial-error',
      label: '这轮真模型试错记录',
      labelEn: 'Mid-cycle real-LLM plot twist',
      lines: [
        '尝试 1（只裁 tools JSON Schema）→ 仍幻觉发起 5 次 search_code（Prompt 文案仍在诱导）',
        '尝试 2（Schema + Prompt 同步按会话级门控）→ 无效调用 10 → 0，每轮 -372 input tokens',
      ],
      linesEn: [
        'Attempt 1 (schema-only gating) -> still hallucinated 5 search_code calls (prompt still nudged it)',
        'Attempt 2 (paired schema + prompt gating) -> invalid calls 10 -> 0, -372 prompt tokens/turn',
      ],
    },
    filesChanged: [
      {
        path: 'server/app/ai/harness/tools/registry.py',
        note: '定义 PROJECT_BOUND_TOOL_NAMES，tools Schema 与 agent_tools_prompt 同步支持 include_project_tools',
        noteEn: 'Defined PROJECT_BOUND_TOOL_NAMES and synced include_project_tools across schema & prompt builder',
      },
      {
        path: 'server/app/domains/study/chat/{turn_loader,prompt_composer,orchestrator}.py & blocks.py',
        note: '_load_turn 按 O(1) 规则算出 has_bound_project，会话级静态门控保持 KV-Cache 稳定',
        noteEn: 'Computed has_bound_project in _load_turn and applied session-static gating to protect KV-Cache',
      },
      {
        path: 'server/tests/test_w4_teaching_tools.py',
        note: '更新无项目工具数断言并补齐 Schema+Prompt 双门控单测',
        noteEn: 'Updated unbound tool-count assertions and added paired schema+prompt gating test',
      },
    ],
    gateReceipt:
      'real_llm_only=true（deepseek-v4-flash + qwen4-max）· 无误调率 16.7% → 100% · P95 比 1.06x · 成本比 1.10x · 5-gram 泄漏 0.000 · Blind 0.667 零退化 · 21 项测试通过 · 实花 ¥0.0640',
    gateReceiptEn:
      'real_llm_only=true (deepseek-v4-flash + qwen4-max) · Zero-invalid rate 16.7% → 100% · P95 ratio 1.06x · Cost ratio 1.10x · 5-gram leakage 0.000 · Blind 0.667 unchanged · 21 tests passed · Spend ¥0.0640',
    rollbackNote:
      'include_project_tools 默认保持 True 向后兼容；绑定项目后代码工具完整恢复。',
    rollbackNoteEn:
      'include_project_tools defaults to True for compatibility; bound-project sessions retain full code tools.',
  },
  {
    id: '20261205-online-judge-and-cli-enabler',
    date: '2026-12-05',
    dateLabel: '2026.12.05',
    dateLabelEn: 'Dec 5, 2026',
    domain: 'platform',
    verdict: 'FIX',
    tierLabel: 'Enabler · 飞轮排障与自动化底座',
    tierLabelEn: 'Enabler · Judge & CLI Fixes',
    prNumber: 'PR #149',
    commitSha: '671f9ba',
    title: '跑自进化前先修了三处卡脖子：ImportError、未备案直连与 OTel 炸 CI',
    titleEn: 'Three unglamorous fixes before the loop could run: an ImportError, ICP SNI reset, and a surprise OTel release',
    metrics: [
      {
        label: 'ECS 线上裁判任务',
        labelEn: 'ECS Online Judge Jobs',
        before: '0/7 (ImportError)',
        after: '7/7 (qwen4-max)',
        barRatio: 1,
        tone: 'green',
      },
      {
        label: '同族裁判占比',
        labelEn: 'Same-Family Judge Ratio',
        before: '回退风险',
        after: '0.0%',
        barRatio: 1,
        tone: 'blue',
      },
      {
        label: 'CI 后端测试通过',
        labelEn: 'Backend CI Suite',
        before: '313 项炸穿',
        after: '2,244 / 2,244',
        barRatio: 1,
        tone: 'green',
      },
    ],
    story: [
      '打算让夜间自进化无人值守跑起来之前，现实先泼了三盆冷水。第一盆在线上库里：翻 rsi_eval_jobs 一看，7 条线上裁判任务一个没跑成，清一色报错 ImportError——online_judge.py 写了 from app.ai.llm import AgentAdapter，漏了 .adapter 子模块，之前单测里被 mock 盖过去了。',
      '第二盆卡在拉遥测：域名备案还在管局审核中，直连域名会被 ICP 防火墙 reset，但 rsi_cli.py 原本只认域名、也不自动读本地密钥，每次都得人肉贴环境变量。第三盆最猝不及防：代码刚推上 GitHub Actions，PyPI 刚好新发了 opentelemetry-api 1.46.0，和 fastapi 0.165.1 撞出 TypeError: get_logger()，把 313 个后端测试全炸红。',
      '把这三处一口气修齐——修复 adapter 导入并补回真导入单测、让 rsi_cli.py 自动识别未备案 IP:8443 直连与 gitignored 本地凭证、在 requirements.txt 锁住 opentelemetry-api<1.46，顺便把串行多域队列和三段式中文报告固化进 skill。部署 ECS 后把那 7 条历史失败任务重新入队，25 秒内全部由异构裁判 qwen4-max 跑完（均分 4.2、同族占比 0.0%、花费 ¥0.05），飞轮才算真正咬合。',
    ],
    storyEn: [
      'Before unattended overnight cycles could even begin, three unglamorous blockers showed up at once. First, checking rsi_eval_jobs on ECS revealed all 7 queued judge jobs dead with ImportError—online_judge.py imported AgentAdapter from app.ai.llm instead of app.ai.llm.adapter, masked earlier by mocks.',
      'Second, the domain ICP filing was still pending review so domain SNI got reset by the firewall, while rsi_cli.py neither fell back to the raw IPv4:8443 endpoint nor auto-loaded local gitignored secrets. Third, right as the PR hit GitHub Actions, a fresh PyPI release of opentelemetry-api 1.46.0 clashed with fastapi 0.165.1 and broke 313 tests.',
      'I fixed the import with a real-import regression test, taught rsi_cli.py direct-IP discovery and secret auto-loading, pinned opentelemetry-api<1.46, and baked serial batch queues into the RSI skill. Once deployed to ECS and re-queued, all 7 historical jobs completed under heterogeneous qwen4-max (avg 4.2, 0% same-family, ¥0.05 total).',
    ],
    filesChanged: [
      {
        path: 'server/app/ai/rsi/online_judge.py',
        note: '修复 app.ai.llm.adapter 导入路径，线上 qwen4-max 裁判 7/7 跑通',
        noteEn: 'Fixed app.ai.llm.adapter import path; 7/7 ECS qwen4-max eval jobs succeeded',
      },
      {
        path: 'scripts/rsi/rsi_cli.py',
        note: '自动加载 personal/rsi-secrets.local.env，支持 icpFiled=false 时直连 IP:8443 并绕过代理',
        noteEn: 'Added auto-loading of gitignored local secrets + direct-IP discovery with proxy bypass',
      },
      {
        path: 'server/requirements.txt',
        note: '锁定 opentelemetry-api>=1.44.0,<1.46.0，消除上游破坏性更新',
        noteEn: 'Pinned opentelemetry-api>=1.44.0,<1.46.0 against upstream breaking release',
      },
      {
        path: '.agents/skills/rsi-flywheel/SKILL.md',
        note: '新增 Mode B 串行多域队列、三段式报告模板与预发布无人值守守则',
        noteEn: 'Added Mode B serial multi-domain queue, 3-part report template, and pre-launch autonomous SOP',
      },
    ],
    gateReceipt:
      '全量 CI 2,244/2,244 通过 · ECS 上线重排 7/7 COMPLETED（qwen4-max 均分 4.2，same_family_ratio = 0.0，保险丝 ¥0.05 / ¥30）',
    gateReceiptEn:
      'Full CI 2,244/2,244 passed · Live ECS replay 7/7 COMPLETED (qwen4-max avg 4.2, same_family_ratio 0.0, fuse ¥0.05 / ¥30)',
    rollbackNote:
      '标准 PR 回退；本地凭证文件位于 .gitignore 下的 personal/ 目录，不入仓不回显。',
    rollbackNoteEn:
      'Standard git revert; local secrets live strictly under gitignored personal/ and are never echoed.',
  },
  {
    id: '20261204-rsi-m1-m5-platform',
    date: '2026-12-04',
    dateLabel: '2026.12.04',
    dateLabelEn: 'Dec 4, 2026',
    domain: 'platform',
    verdict: 'BASE',
    tierLabel: 'M1–M5 · 平台骨架与防自欺加固',
    tierLabelEn: 'M1–M5 · Platform & Anti-Gaming',
    prNumber: 'PR #145–148',
    commitSha: 'ec701e1',
    title: '搭一套不哄自己的自进化底座：脱敏遥测、异构裁判与盲测防火墙',
    titleEn: 'Building a self-improvement harness that refuses to fool itself',
    metrics: [
      {
        label: '在线裁判保险丝',
        labelEn: 'Online Judge Fuse',
        before: '按次数粗控',
        after: 'Token+费用双阈值',
        barRatio: 0.9,
        tone: 'blue',
      },
      {
        label: 'TTFT 熔断口径',
        labelEn: 'TTFT Rollback Guard',
        before: '单看 +40%',
        after: '分桶+P95>1.5s+N≥30',
        barRatio: 0.92,
        tone: 'blue',
      },
      {
        label: '防刷分盲测锁',
        labelEn: 'Blind Holdout Lock',
        before: '无隔离',
        after: 'SHA-256 + 5-gram',
        barRatio: 1,
        tone: 'green',
      },
    ],
    story: [
      '给 Agent 做自进化最容易落进一个坑：拿同一套模型当裁判、对着公开用例反复改 Prompt、用 mock 数据跑出 100% 通过率，看起来指标一路飘红，一上线就翻车。所以在动任何一行业务优化前，先花 M1–M5 五个里程碑把“不哄自己”的护栏焊死。',
      '物理上把生产和进化拆开：ECS 生产环境只做零阻塞异步采集与聚合，不跑优化代码；真正的聚类、改分支、跑门禁都在本地离带完成。改参数和 Prompt 走 Tier 1 内存覆写，回滚是毫秒级；动架构代码走 Tier 2，自带整目录备份和 2 分钟独立系统计划任务 Watchdog——就算 uvicorn 假死，看门狗照样在进程外把它拉回上一版。',
      'M5 专门针对统计严谨性补了一轮刀：TTFT 熔断不再一刀切看“涨 40%”（基线 300ms 涨到 420ms 根本不该误杀），改为按上下文长度分桶、同时满足 P95 > 1.5s、相对基线 > +40% 且样本 N ≥ 30 才熔断；裁判强制跨模型家族（被测 DeepSeek、裁判 Qwen4-Max），退化到同族时只告警不触发自动回滚；盲测集用 SHA-256 锁死，门禁只吐汇总分，改 Prompt 还要过 5-gram 防泄漏检查；连续两轮 DISCARDED 自动进冷却期，防止反复在同一个坑里打转。',
    ],
    storyEn: [
      'The easiest way to fake self-improvement is to grade a model with its own twin, tune prompts directly against the test set, and celebrate green mock runs. Before touching a single prompt or router, I spent milestones M1–M5 building guardrails specifically against self-deception.',
      'Production and evolution are physically separated: ECS only records redacted traces asynchronously, while triage, isolated branching, and real-LLM gating happen offline. Prompt/parameter tweaks use Tier 1 millisecond overrides; code changes use Tier 2 with full backup snapshots guarded by an external 2-minute OS scheduled Watchdog that survives uvicorn hangs.',
      'M5 tightened the statistics: TTFT auto-rollback requires context-length bucketing plus P95 > 1.5s, > +40% over baseline, and N ≥ 30 to avoid false alarms; Online Judge uses cross-family qwen4-max (same-family fallback downgrades to alert-only); blind holdouts are SHA-256 locked and return aggregate scores only alongside a 5-gram prompt leakage check; and two consecutive DISCARDED runs put a domain into automatic COOLDOWN.',
    ],
    filesChanged: [
      {
        path: 'server/app/ai/rsi/{attribution,online_judge,judge_rubrics,overrides,watchdog}.py',
        note: '全链路归因、异步异构裁判与双预算保险丝、Tier 1 覆写及独立 Watchdog 巡检回滚',
        noteEn: 'Full-chain attribution, async heterogeneous judge + fuse, Tier 1 overrides, external Watchdog',
      },
      {
        path: 'server/acceptance/rsi_gate.py & rsi_regression/{dev,blind}/',
        note: 'real_llm_only 防假绿门禁、置信容忍帕累托裁决、SHA-256 盲测锁与 5-gram 防泄漏',
        noteEn: 'real_llm_only gate, confidence-band Pareto judge, SHA-256 blind lock, 5-gram anti-leakage',
      },
      {
        path: 'docs/rsi/ledger.jsonl & deploy/ops/{rollback-release,write-release-meta}.ps1',
        note: 'Git + DB 双账本与 ECS Tier 2 自动目录回滚脚本',
        noteEn: 'Dual Git + DB ledger and ECS Tier 2 automated release rollback scripts',
      },
    ],
    gateReceipt:
      'M1–M5 全量覆盖 test_rsi_m1~m4 回归套件 + Watchdog 隔离测试，合入 dev/master 并部署至生产 ECS（基线 321ffb6）。',
    gateReceiptEn:
      'Covered by full test_rsi_m1–m4 suites + isolated Watchdog checks; merged to dev/master and deployed to production ECS (baseline 321ffb6).',
    rollbackNote:
      'Tier 3（自动改用户学习策略 evolution.py）仍永久熔断关闭，见 ADR-0005。',
    rollbackNoteEn:
      'Tier 3 (mutating user learning policy in evolution.py) stays permanently fused off per ADR-0005.',
  },
]

export const EVOLUTION_DOMAIN_LABELS: Record<
  Locale,
  Record<'all' | EvolutionDomain, string>
> = {
  'zh-CN': {
    all: '全部',
    routing: 'Routing 路由',
    rag: 'RAG 检索',
    react: 'ReAct 工具',
    platform: '平台底座',
  },
  en: {
    all: 'All',
    routing: 'Routing',
    rag: 'RAG',
    react: 'ReAct Tools',
    platform: 'Platform',
  },
}

export const EVOLUTION_VERDICT_LABELS: Record<
  Locale,
  Record<EvolutionVerdict, string>
> = {
  'zh-CN': {
    KEEP: 'KEEP · 已上线',
    FIX: 'INFRA FIX',
    BASE: 'FOUNDATION',
    DISCARDED: 'DISCARDED · 舍弃',
  },
  en: {
    KEEP: 'KEEP · LIVE',
    FIX: 'INFRA FIX',
    BASE: 'FOUNDATION',
    DISCARDED: 'DISCARDED',
  },
}
