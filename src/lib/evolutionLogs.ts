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
  releaseSha: 'a620c12',
  baselineSha: '321ffb6',
  watchdogInterval: '2m',
  judgeModel: 'qwen4-max',
  totalGateSpendCny: '¥0.35',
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
    label: '题库检索 8s 超时',
    labelEn: 'search_bank 8s Timeout',
    value: '100% 败 → 0%',
    delta: 'P50 918ms · 173 题预热',
    deltaEn: 'P50 918ms · 173 indexed',
    tone: 'green',
  },
  {
    label: '无项目误调代码工具',
    labelEn: 'Unbound Code-Tool Calls',
    value: '10 次 → 0 次',
    delta: '工具效率 0.25 → 0.82',
    deltaEn: 'Tool eff. 0.25 → 0.82',
    tone: 'green',
  },
  {
    label: '真模型门禁实花',
    labelEn: 'Real-LLM Gate Spend',
    value: '¥0.35 / ¥200',
    delta: '3 轮 KEEP · qwen4-max 裁判',
    deltaEn: '3 KEEP runs · qwen4-max',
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
