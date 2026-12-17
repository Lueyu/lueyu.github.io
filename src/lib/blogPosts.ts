export type BlogBadgeKind = 'pinned' | 'featured' | 'new'

export type BlogVisualKind =
  | 'transparent-timeline'
  | 'context-cache'
  | 'rag-v3'
  | 'aidr-eval'
  | 'postmortem'
  | 'otel'
  | 'token-cache'
  | 'memory'
  | 'routing-sm'
  | 'react-hitl'
  | 'rsi-flywheel'
  | 'arch-dag'
  | 'rag-v2'
  | 'outbox-sec'
  | 'judge-cal'
  | 'product-ui'
  | 'workspace'
  | 'auto-route'
  | 'fin-rag'
  | 'streaming'
  | 'k8s-aidr'
  | 'squabble-daily'
  | 'debate-silence'

export interface BlogHeroMetric {
  value: string
  label: string
  tone: 'green' | 'blue' | 'coral'
}

export interface BlogPostMeta {
  slug: string
  title: string
  subtitle: string
  topic: string
  date: string
  dateLabel: string
  readingTime: string
  description: string
  tags: string[]
  repo?: string
  projectSlug?: string
  footerNote?: string
  pinned?: boolean
  featured?: boolean
  isNew?: boolean
  flagshipNote?: string
  heroMetrics?: BlogHeroMetric[]
  visualKind: BlogVisualKind
}

export const BLOG_POSTS: BlogPostMeta[] = [
  {
    slug: 'interviewbuddy-transparent-timeline-and-parallel-react',
    title: '把“黑盒短答”改造成透明思考时间线：默认深度思考、两波并行只读 ReAct 与可拖拽工作台重构实录',
    subtitle: '为什么后端明明能检索会调工具，体感却像哑巴黑盒——3 处字段错配排查、三方案诚实代价对账与真实流式 API 对照实测',
    topic: 'INTERVIEWBUDDY · 透明交互与并行 ReAct',
    date: '2026-12-18',
    dateLabel: '2026.12.18',
    readingTime: '约 11 分钟',
    description:
      '拆解伴学 Agent“回答过短且看不见思考与工具详情”背后的 4 层短答枷锁、7 处过程断层与 3 个隐蔽字段错配（毫秒字段错位、错误态红错绿显、轨迹步骤恒空）；在 2C2G 单机约束下横评三套架构方案，放弃 5× 复杂度的全量事件溯源 DAG，零新表落地 24 KiB UTF-8 脱敏过程时间线收集器、两波安全并行只读 ReAct（兼顾并发收益与同域源码未授权短路）、主对话默认思考 × 内部改写锁快解耦、输入栏一键「快速直答」及左侧会话栏实时「工作中」指示与 196–420px 自由拖拽调宽。真实公网流式模型实测首字感知提速 5.7×（7,000ms → 1,219ms）、深度解答增长 +62.8%（3,147 → 5,124 字），显式一句话指令仍精准收敛至 62 字 / 2.28s（64.2% 热前缀缓存命中），快速直答 829ms 端到端直达。',
    tags: ['INTERVIEWBUDDY', 'REACT', 'STREAMING', 'THINKING', 'UX', 'OBSERVABILITY'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '全部对照延迟、Token 消耗与 24 KiB 体积水位数据均来自隔离 PostgreSQL 16 + 真实公网流式模型 + 真机双端双主题浏览器实测（0 Mock、0 降级），如实披露深度思考 3.1× 总耗时与输出 Token 代价。',
    featured: true,
    isNew: true,
    heroMetrics: [
      { value: '5.7×', label: '首字思考感知提速', tone: 'green' },
      { value: '+62.8%', label: '深度解答篇幅提升', tone: 'blue' },
      { value: '≤24 KB', label: '全员持久化时间线封顶', tone: 'coral' },
    ],
    visualKind: 'transparent-timeline',
  },
  {
    slug: 'interviewbuddy-context-cache-and-async-compaction',
    title: '从 6.4× 成本倒挂与 18 秒首字卡顿，到 85% 缓存命中与 100% 长对话约束达成：Agent 上下文与异步压缩重构实录',
    subtitle: '为什么越压缩反而越贵越慢、滑动窗口如何逐轮击穿前缀缓存，以及三道关实测、DEV 网格校准与 4 区缓存优先架构',
    topic: 'INTERVIEWBUDDY · 上下文与前缀缓存',
    date: '2026-12-17',
    dateLabel: '2026.12.17',
    readingTime: '约 13 分钟',
    description:
      '穿透旧版会话压缩在 20–30 轮流式压测中暴露的 6.4×–7.3× 成本倒挂、18.6 秒同步首字尖峰与第 13 轮滑窗缓存悬崖，重建 L1 字节契约 + L2 四选手盲测 + L3 国际公开基准（PrefEval ICLR 2025 & MultiChallenge）三道关评测体系；在隔离 DEV 集网格校准 6,000 历史 Token 水位、留 8 条原文与 8,000 字 ReAct 批量屏蔽线，零新表落地缓存优先四区布局、回答流后异步单次合并压缩（显式建模负向禁令与已废弃反转决策）与分支安全检查点树，在盲测 20/30 轮达成 100% 约束全通过、热缓存命中 82.9%–85.6%、边界阻塞 +0ms、成本直降 77.7%，PrefEval 隐式偏好反超纯追加 +30 个百分点。',
    tags: ['INTERVIEWBUDDY', 'CONTEXT', 'PREFIX-CACHE', 'COMPACTION', 'EVALUATION', 'MEMORY'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '全部盲测、跨厂商验证与国际公开基准数据均来自真实 PostgreSQL 16 与真实公网流式 API 实测（每臂 Token 0 独立 Nonce、跨家族异构裁判、0 降级），含 PostgreSQL JSONB 键序重排等三大生产真坑复盘。',
    featured: true,
    isNew: true,
    heroMetrics: [
      { value: '100%', label: 'BLIND 20/30轮达成', tone: 'green' },
      { value: '85.6%', label: '热前缀缓存命中', tone: 'blue' },
      { value: '+0ms', label: '边界同步阻塞尖峰', tone: 'coral' },
    ],
    visualKind: 'context-cache',
  },
  {
    slug: 'interviewbuddy-rag-v3-ablation-and-production-architecture',
    title: '从“弱向量拖垮 BM25、精排慢到 10.4 秒”到 0.54 秒 / 97.5% 召回：一套 RAG 引擎的消融重构与生产级收口',
    subtitle: '为什么放弃 LlamaIndex 自建内核、云端 2C2G 与本地无 Key 如何分治，以及 DEV 网格调权、4 套模型 PK 与 30 题异构裁判实测',
    topic: 'INTERVIEWBUDDY · RAG 架构与评测',
    date: '2026-12-16',
    dateLabel: '2026.12.16',
    readingTime: '约 12 分钟',
    description:
      '顺着旧版 RAG v2 的消融事故（弱向量 1:1 混合把召回从 89.0% 拖跌至 70.7%、本地 CPU 精排飙至 10.4s），完整复盘 RAG v3 三波演进：按 tiktoken 重建父子切块与 100 题零水分盲测集 + 三套国际公开基准，在 40 题隔离 DEV 集网格校准加权 RRF（0.35:0.65, k=20）与 Top-12 精排池，选定 Plan D（Qwen3-4B 512d MRL + Qwen3-Reranker-4B）将召回拉升至 97.5%、口语改写从 65% 涨至 95.0%、延迟压降至 0.54s，并为本地无 Key 落地 11.4ms / 85% 拒答的 IDF 双门控；最后以增量向量复用、去重保新、零 Redis 双层 TTL 缓存、四维血缘及 30 题异构 NLI 生成核验（Faithfulness 100%、Citation Acc 98.53%、Abstention 100%）完成阿里云 ECS 生产收口。',
    tags: ['INTERVIEWBUDDY', 'RAG', 'ABLATION', 'RERANK', 'PGVECTOR', 'EVALUATION'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '全部消融、公开基准与 30 题异构裁判数据均来自真实 PostgreSQL 16 与真实公网 API 实测（零 Mock、零缓存刷分），含线上 ECS 配置漂移与 bt-69 坏例复盘。',
    pinned: true,
    featured: true,
    flagshipNote: '旗舰项目 InterviewBuddy · RAG 子系统基本架构与最终设计',
    heroMetrics: [
      { value: '97.5%', label: 'Recall@5 召回', tone: 'green' },
      { value: '0.54s', label: 'P50 端到端精排', tone: 'blue' },
      { value: '100%', label: '异构生成忠实度', tone: 'coral' },
    ],
    visualKind: 'rag-v3',
  },
  {
    slug: 'aidr-trace-dataset-11-rules-and-small-model-eval',
    title: '给 AI Agent 轨迹建一套“真考卷”：11 条风险规则、1,775 条三来源基准与 8 个小模型实测拆解',
    subtitle: '为什么通用追问让 4B 小模型集体掉点 11–19 个点、Sim-to-Real 鸿沟高达 0.244，以及 130 道全员错题暴露的工程底线',
    topic: 'AIDR · 轨迹风险评测',
    date: '2026-12-16',
    dateLabel: '2026.12.16',
    readingTime: '约 13 分钟',
    description:
      '围绕 AIDR-trace-dataset 完整复盘 Agent 轨迹风险基准与端侧小模型实测：由真实隔离容器 + 12 类记录型替身 + 出口 Sink 客观判据奠定 1,100 条 11 规则沙箱底座，叠加 220 条短程补盲与 455 条 50–99 步长程高噪轨迹零重复装配成 1,775 条三来源硬隔离基准（unified-v1）；在 2 × Ascend 310P（44 GB）上横评 8 款小模型，证实逐规则出题带来 +0.033 至 +0.190 AUC 跃升，揭示 Sim-to-Real 0.244 鸿沟、AgentDoG2+Piccolo 0.768 互补上限、R9 工具输出校验全员短板（均分 0.367）与 130 道全员翻车坏例，并配套零依赖双页交互评审台与生产两级分流建议。',
    tags: ['AIDR', 'EVALUATION', 'SAFETY', 'TRAJECTORY', 'ASCEND', 'BENCHMARK'],
    repo: 'https://github.com/Lueyu/AIDR-trace-dataset',
    projectSlug: 'aidr',
    footerNote: '全部 8 模型指标与错题剖析来自真实 2 × Ascend 310P 推理回执与隔离沙箱客观判据（1,000× Bootstrap CI，零静默 0.5 兜底），对应仓库 Lueyu/AIDR-trace-dataset。',
    featured: true,
    isNew: true,
    visualKind: 'aidr-eval',
  },
  {
    slug: 'careerpilot-chat19-harness-postmortem',
    title: '三条线上差评牵出 7 个域 23 处隐疾：一次真实 Agent 会话的全链路尸检',
    subtitle: '从 <｜DSML｜> 乱码、KV-Cache 命中率从 95% 跌到 0%，到 SQLAlchemy flush() 悄悄吞掉所有记忆向量',
    topic: 'INTERVIEWBUDDY · 生产复盘',
    date: '2026-12-08',
    dateLabel: '2026.12.08',
    readingTime: '约 11 分钟',
    description:
      '顺着生产会话 /chat/19 的三条用户差评交叉核查 10 张业务表、服务端日志与真实 Trace，挖出 7 域 23 处跨层隐疾：流式 DSML 清洗、续写保 KV-Cache、概念回合工具从 34 个 / 19.2k tokens 裁剪到 11 个 / ~7.4k tokens、拆穿硬编码假快照、修复 flush() 清空 dirty 吞提交与 Kimi 模型覆盖劫持。',
    tags: ['INTERVIEWBUDDY', 'POSTMORTEM', 'AGENT HARNESS', 'KV-CACHE', 'STREAMING'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '基于 2026 年 12 月 7–8 日阿里云 ECS 生产会话 /chat/19 真实日志、库记录与 PR #179/#181 验收闭环整理。',
    featured: true,
    visualKind: 'postmortem',
  },
  {
    slug: 'careerpilot-otel-genai-observability-and-dev-lens',
    title: '一次回答慢了 25 秒还答错，1 分钟内怎么定位？OTel GenAI Span 树、跨进程指标与双角色透视台',
    subtitle: '从 Web 进程 /metrics 看不到 Worker 账单的盲区，到真实 Jaeger 收录 10/10 节点与 HMAC 令牌双态隔离',
    topic: 'INTERVIEWBUDDY · 可观测与隔离',
    date: '2026-12-07',
    dateLabel: '2026.12.07',
    readingTime: '约 10 分钟',
    description:
      '打通全链路 correlation_id、W3C OTel GenAI 父子 Span 树（覆盖 RAG/路由/状态机/记忆 7 类子 Span）并实推真实 Jaeger 收录 10/10 节点；用 PG 增量桶聚合解决双 OS 进程 Prometheus Worker 失明问题，配合 standard/developer 双角色 HMAC 令牌隔离与 Prompt Inspector 2.0。',
    tags: ['INTERVIEWBUDDY', 'OPENTELEMETRY', 'PROMETHEUS', 'OBSERVABILITY', 'RBAC'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '文中 Jaeger 回环与双 OS 进程指标来自 2026-12-06/07 隔离 PG16 与真实 Jaeger 容器实测回执（k5-otlp-jaeger / g11-multiprocess-metrics）。',
    visualKind: 'otel',
  },
  {
    slug: 'careerpilot-token-economics-prefix-cache-ttft',
    title: '删掉 MockTransport 和 sleep 假跑分之后：真实 API 下的 Prefix Cache（最高省 53%）与千块级 TTFT 真相',
    subtitle: '怎么设计前缀布局让缓存真命中，怎么用零水分 AB/BA 找到 2.4 秒的真正瓶颈，以及防取消漏结的 nano-CNY 账本',
    topic: 'INTERVIEWBUDDY · TOKEN 经济学',
    date: '2026-12-07',
    dateLabel: '2026.12.07',
    readingTime: '约 10 分钟',
    description:
      '归档旧版合成缓存与假 sleep 报告后，在真实公网 API 上测得稳定前缀热命中率 qwen4-max 94.16%（总账单 -49.09%）、deepseek-v4-flash 67.37%（总账单 -53.11%），易变前缀均为 0%；2,083 子块真实 PG16 拆解定位 2.4s 真正瓶颈在本地 CPU Cross-Encoder，并复盘预留-防取消结算账本的线上修订。',
    tags: ['INTERVIEWBUDDY', 'PREFIX CACHING', 'TTFT', 'TOKEN ECONOMICS', 'BILLING'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '全部基准数据来自零 MockTransport、零 asyncio.sleep 的真实上游 API 与隔离 PG16 实测回执（c10-prefix-cache-live / e6-ttft-live）。',
    visualKind: 'token-cache',
  },
  {
    slug: 'careerpilot-three-tier-memory-and-long-context',
    title: '从“GET 接口偷偷写库”到三层自主记忆：PG HNSW 语义 NLI 演化与 24 轮零丢约束',
    subtitle: '如何分层存放身份、短期焦点与长期语义记忆，既不污染评测证据，又不击穿 KV-Cache 前缀',
    topic: 'INTERVIEWBUDDY · 记忆与上下文',
    date: '2026-12-07',
    dateLabel: '2026.12.07',
    readingTime: '约 11 分钟',
    description:
      '根除 GET /memory 写库副作用与只读会话丢向量缺陷，落地 Global Core / Short-Term TTL / Long-Term HNSW 三层自主记忆与一键原子回滚；28 例跨行业盲测抽取 16/16、NLI 冲突判定 12/12，96 轮自然长对话紧预算约束保留率从 16.67% 升至 100%，同 Epoch 前缀 100% 字节恒定。',
    tags: ['INTERVIEWBUDDY', 'MEMORY', 'PGVECTOR', 'LONG CONTEXT', 'NLI'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '跨行业记忆 NLI 与 96 轮长对话数据来自真实 deepseek-v4-flash + 隔离 PG16 实测回执（c8-memory-nli / c9-long-context-live）。',
    visualKind: 'memory',
  },
  {
    slug: 'careerpilot-hybrid-routing-and-semantic-workflow',
    title: '当候选人胡说“我不懂幂等”却触发通关：消灭正则伪智能，重做混合路由与条件状态机',
    subtitle: '前后端词边界分叉怎么修、108 题真模型三级路由怎么压到 0.05ms 命中，以及为什么绝不让 LLM 直写工作流状态',
    topic: 'INTERVIEWBUDDY · 路由与状态机',
    date: '2026-12-06',
    dateLabel: '2026.12.06',
    readingTime: '约 10 分钟',
    description:
      '清除后端黑话词频正则与前后端词边界分叉：落地双端 SHA-256 共享规则 + Flash Strict Schema 缓存 + 低置信反问的三级混合路由（108 题真模型准确率 97.22%、Macro-F1 0.3206→0.9677），并用「结构化语义信号 + 确定性 Python 状态机」把对抗否定误通关从 4/5 压到 0。',
    tags: ['INTERVIEWBUDDY', 'INTENT ROUTING', 'STATE MACHINE', 'WORKFLOW', 'AI AGENTS'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '路由与条件状态机数据来自真实 deepseek-v4-flash 盲测回执（routing-b10-live / b9-workflow-signals），含 4 例真实边界错例归因。',
    visualKind: 'routing-sm',
  },
  {
    slug: 'careerpilot-bounded-react-hitl-trajectory',
    title: '给 ReAct 上“缰绳”：读写权限分层、双锁 HITL 与真模型 26 任务轨迹评测里的 2 个坏例',
    subtitle: '为什么离线 selftest 满分一文不值，以及如何把“模型想写库”关进幂等审批账本里',
    topic: 'INTERVIEWBUDDY · REACT 与 HITL',
    date: '2026-12-06',
    dateLabel: '2026.12.06',
    readingTime: '约 10 分钟',
    description:
      '用四重硬预算与固定 round=k 观测折叠约束 ReAct 循环，按 READ_ONLY 与 PROPOSAL_WRITE 物理隔离工具权限，通过双锁序幂等账本落地 HITL 写审批；归档 selftest 满分后在真实 deepseek-v4-pro 跑 26 跨行业多步任务达成 92.31% 完成率、0 越权写库，并摊开 K4-13/K4-26 两个真实坏例。',
    tags: ['INTERVIEWBUDDY', 'REACT', 'HITL', 'TOOL CALLING', 'TRAJECTORY EVAL'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '轨迹评测数据来自真实模型 --mode live 实测回执（agent-trajectory-k4-live-20261207.json），不含已归档的离线 selftest 满分报告。',
    visualKind: 'react-hitl',
  },
  {
    slug: 'careerpilot-rsi-self-improvement-flywheel',
    title: '为什么我硬编码熔断了在线自演化，却用 ¥0.35 离线门禁把线上 TTFT 压降了 96%',
    subtitle: '从脱敏 ECS 遥测、单变量 Git 分支、跨家族异构裁判到 24h Watchdog 自动回滚的 RSI 工程闭环',
    topic: 'INTERVIEWBUDDY · 自进化飞轮',
    date: '2026-12-05',
    dateLabel: '2026.12.05',
    readingTime: '约 10 分钟',
    description:
      '解释为什么在 ADR 0005 硬编码关闭在线自动激活，转而建设离线单变量 RSI 飞轮：12 月 5 日夜间串行跑完 routing/rag/react 三轮优化，累计真模型门禁仅花 ¥0.35（qwen4-max 异构裁判），将 TTFT P95 从 35.1s 压至 1.39s、题库 8s 超时与无项目误调全部清零。',
    tags: ['INTERVIEWBUDDY', 'RSI', 'EVAL GATE', 'TTFT', 'WATCHDOG'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '基于 2026-12-05 夜间批次实测回执（batch-20261205-overnight）与 PR #145–#154 落地记录，配图为上线当日 /evolution 实机截图。',
    visualKind: 'rsi-flywheel',
  },
  {
    slug: 'careerpilot-why-no-langchain-agent-harness',
    title: '我为什么没用 LangChain，而是把 134 个平铺文件重构成四层无环 Agent Harness',
    subtitle: '划清“模型自主”与“确定性代码”的红线，以及自建原生多轮网关付出的真实代价',
    topic: 'INTERVIEWBUDDY · 架构与边界',
    date: '2026-12-04',
    dateLabel: '2026.12.04',
    readingTime: '约 11 分钟',
    description:
      '完整拆解 InterviewBuddy 为什么放弃 LangChain、LlamaIndex、Dify 与厂商 SDK（ADR 0003），如何废除单条 user JSON 打包反模式并砍掉 5 个空壳 UI 工作流（ADR 0012），将 134 个平铺文件重构成四层单向 DAG（PR #140），以及五项刻意不做的 ACCEPTED 架构边界取舍。',
    tags: ['INTERVIEWBUDDY', 'ARCHITECTURE', 'AGENT HARNESS', 'ADR', 'REFACTORING'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '综合 ADR 0001–0012、C7/B7/B8/C1 原生多轮网关改造与 2026-12-04 PR #140 四层无环模块化重构实践记录。',
    featured: true,
    visualKind: 'arch-dag',
  },
  {
    slug: 'careerpilot-industrial-hybrid-rag-v2',
    title: '推翻一份 MRR 0.9914 的“假满分”报告：我是怎么重做多格式 Hybrid RAG 的',
    subtitle: '从 37 维自指词表与读路径写库，到 160 篇多格式父子索引、精确 Okapi BM25 与 100 题零泄题盲测',
    topic: 'INTERVIEWBUDDY · HYBRID RAG',
    date: '2026-12-03',
    dateLabel: '2026.12.03',
    readingTime: '约 11 分钟',
    description:
      '亲手归档 v1 自指词表假高分报告后，重做读写解耦的 9 格式版面感知父子索引、精确 Okapi BM25 ∥ pgvector HNSW（iterative_scan）+ MaxP RRF + Cross-Encoder 精排与门控改写：160 篇 / 2,028 子块 100 题盲测 Recall@5 达 0.8780、多轮召回 0.9167、超纲拒答 1.0000，并坦诚暴露 3.98s CPU 精排代价。',
    tags: ['INTERVIEWBUDDY', 'RAG', 'BM25', 'PGVECTOR', 'CROSS-ENCODER'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '全部五阶消融数据来自禁外网真实 ONNX + 隔离 PG16 的零自指盲测回执（rag-a1-industrial-v2-20261203.json）。',
    visualKind: 'rag-v2',
  },
  {
    slug: 'careerpilot-reliability-outbox-and-security-defense',
    title: 'kill -9 下零重复付费，外加防 DNS Rebinding 与压缩炸弹：生产级 Agent 的可靠性与安全纵深',
    subtitle: '把昂贵的 LLM 后台调用关进事务性 Outbox，把不可信 URL 和外部面经挡在主进程与提示词边界之外',
    topic: 'INTERVIEWBUDDY · 可靠与安全',
    date: '2026-12-03',
    dateLabel: '2026.12.03',
    readingTime: '约 10 分钟',
    description:
      '用共享 PG assessment_step_outbox 在 kill -9 故障注入下验证 0 次重复付费，优雅排水将释租从 45s/180s 压到 492ms；安全侧落地 httpcore 字面 IP 钉死防 DNS Rebinding（ADR 0009）、一次性无密钥有界子进程防压缩炸弹，以及只告警不静默删文的被动资料防注入合同（ADR 0010）。',
    tags: ['INTERVIEWBUDDY', 'OUTBOX', 'RELIABILITY', 'SECURITY', 'SSRF'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '故障注入数据来自 2026-12-02/03 隔离 PG16 实测回执（f1-f4-outbox-drain-20261203.json），安全架构对应 ADR 0009/0010。',
    visualKind: 'outbox-sec',
  },
  {
    slug: 'careerpilot-llm-as-a-judge-calibration',
    title: '怎么证明 LLM 裁判不是在吹彩虹屁？引用切片防绕过、人工对齐 κ=0.9628 与 0% 长度偏见',
    subtitle: '从单字“的”绕过引用检查，到 36 题冻结 Golden Set、Prompt 指纹注册表与只读影子复评',
    topic: 'INTERVIEWBUDDY · 评估与校准',
    date: '2026-12-02',
    dateLabel: '2026.12.02',
    readingTime: '约 10 分钟',
    description:
      '把总分折算与封顶留在确定性代码，LLM 仅做逐项 0–4 档判别与原文引用；用归一化切片与单字/虚词黑名单堵死绕过漏洞，在 36 题冻结人工 Golden Set（含 8 组长度偏见对抗样本）上实测二次加权 κ=0.9628、MAE 2.67、0% 正向长度膨胀，并补齐 Prompt SHA 指纹与只读 Shadow Judge。',
    tags: ['INTERVIEWBUDDY', 'LLM-AS-A-JUDGE', 'EVAL', 'CALIBRATION', 'FAIL-CLOSED'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '对齐数据来自真实 deepseek-chat 在冻结 36 题单人标注集上的实测回执（judge-meta-eval-20261201 / d5-shadow-judge-20261203）。',
    visualKind: 'judge-cal',
  },
  {
    slug: 'careerpilot-product-redesign',
    title: '我为什么放弃了 InterviewBuddy 的旧设计',
    subtitle: '功能已经不少，准备工作仍要自己组织。我怎样重新安排聊天、资料和练习的关系。',
    topic: 'INTERVIEWBUDDY · 产品设计',
    date: '2026-11-27',
    dateLabel: '2026.11.27',
    readingTime: '约 10 分钟',
    description: '一次围绕产品逻辑的改版记录：为什么以 Agent 工作台连接面试准备，为什么保留资料库和能力对标，以及聊天里的角色、技能、图形界面与文字解释各自解决什么问题。',
    tags: ['INTERVIEWBUDDY', '产品设计', 'AI AGENTS', '交互设计'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    footerNote: '本文记录 2026 年 11 月的产品设计取舍。新旧界面对比来自实机截图，Figma 配图为设计稿并含示意数据，不代表全部能力已上线或学习效果已验证。',
    visualKind: 'product-ui',
  },
  {
    slug: 'careerpilot-agent-workspace',
    title: '把面试系统收进聊天框，先修掉那个“完成”按钮',
    subtitle: '从题库的 30 条与 12 条，到一份只读取已接受答案的复盘报告。',
    topic: 'INTERVIEWBUDDY · AGENT 与学习流程',
    date: '2026-11-27',
    dateLabel: '2026.11.27',
    readingTime: '约 9 分钟',
    description: '把学习和模拟面试围绕 Agent 重新组织后，题库列表改为直接返回记录，练习推进要等待真实作答与保存完成的点评。34 条界面操作文案的回归，又找出了会被当成答案的按钮文字。',
    tags: ['INTERVIEWBUDDY', 'AI AGENTS', '模拟面试', '作答证据', '交互设计'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    footerNote: '本地面试练习系统的工程记录。配图中的隔离验收使用测试数据；完整流程使用受控本地响应，未验证真实模型点评质量、长期学习效果或求职结果。',
    visualKind: 'workspace',
  },
  {
    slug: 'careerpilot-auto-routing',
    title: '24 道盲测题，InterviewBuddy 的 Auto 多选对了 7 道',
    subtitle: '一次等了 42 秒的项目问答，让我重新量了选档准确率、资料召回和首段正文延迟。',
    topic: 'INTERVIEWBUDDY · 模型路由',
    date: '2026-11-24',
    dateLabel: '2026.11.24',
    readingTime: '约 9 分钟',
    description: '跨岗位盲测从 12/24 到 19/24，项目代码行的 Recall@8 从 54.5% 到 78.0%。两轮真实模型对照的延迟走向相反，还有一道门店调拨题，路由依然判错了。',
    tags: ['模型路由', '资料检索', 'TTFT', '故障恢复', 'INTERVIEWBUDDY'],
    footerNote: '2026 年 11 月的本机工程记录。评测题、项目和账户为合成样例。延迟对照使用真实模型服务。',
    visualKind: 'auto-route',
  },
  {
    slug: 'squabble-financial-rag',
    title: '前 20 条平均召回率达到 95.83%，财报问答还漏了一题',
    subtitle: '我怎样设计 Squabble 资料库，并用公开财报追查入库、检索、重排和引用',
    topic: 'SQUABBLE · 资料库与 RAG 评测',
    date: '2026-11-24',
    dateLabel: '2026.11.24',
    readingTime: '约 10 分钟',
    description:
      '从 Apple 财报的真实上传和页码定位，到 Meta 分部亏损的证据回放。用公开财报拆测检索和作答，最终盲重排把答案正确性从 83.90% 提到 90.55%，达到 15 项门槛中的 13 项。',
    tags: ['SQUABBLE', 'RAG', '财报', '离线评测', '证据追溯'],
    repo: 'https://github.com/Lueyu/squabble',
    projectSlug: 'squabble',
    footerNote: '结果来自公开财报、隔离资料库和 Codex 离线实验。15 项门槛为本实验预先设定的技术目标。',
    featured: true,
    visualKind: 'fin-rag',
  },
  {
    slug: 'careerpilot-streaming-polish',
    title: '流式体验不是“字在动”：把学习助手的 60 秒空白修成“思考先可见”',
    subtitle: '三把尺子定位延迟，两个设计取舍修好“假流式”——推理模型的 thinking 是信号不是噪音',
    topic: 'INTERVIEWBUDDY · 流式与推理模型',
    date: '2026-11-24',
    dateLabel: '2026.11.24',
    readingTime: '约 9 分钟',
    description:
      'AI 面试教练的聊天回复从“等 30–60 秒空白、然后一块块跳”修成“思考面板先亮起、正文 60ms 级流出”；首段正文 p50 仍约 10.9–12.8 秒（真实模型配对测量）。根因是推理模型的 reasoning_content 被流式解析器当噪音丢弃、思考 token 吃满输出预算导致截断重试、0.5 秒数据库轮询加整段 markdown 重渲染造成卡顿。',
    tags: ['STREAMING', 'REASONING MODEL', 'SSE', 'UX', 'INTERVIEWBUDDY'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: 'InterviewBuddy 本地个人实例；未发布为公开服务，文中数据来自本机真实模型链路验证。',
    visualKind: 'streaming',
  },
  {
    slug: 'zero-backdoors-aidr-on-kubernetes',
    title: '零后门：我把整套 AI 平台搬进了 Kubernetes',
    subtitle: '能回答“系统真的跑在这里吗”的测试只有一个：把集群之外的一切全部停掉，看还剩什么活着',
    topic: 'AIDR · KUBERNETES',
    date: '2026-11-11',
    dateLabel: '2026.11.11',
    readingTime: '约 12 分钟',
    description:
      '16 容器 14 Pod 全部迁入单节点 kind 集群，拆除观测数据的无 selector Service 后门；三个上线以来从未真正工作过的缺陷被全新集群一次挖出；vLLM-Ascend 昇腾推理闭环，357 个 E2E 用例在 compose 完全停止的状态下通过。',
    tags: ['KUBERNETES', 'AIDR', '基础设施', '可观测性'],
    repo: 'https://github.com/rainbow0432-dev/aidr-server',
    projectSlug: 'aidr',
    footerNote: 'PR #51 与 #55 开放评审；部署基座面向单节点 kind，代价与继承妥协见正文「代价清单」。',
    visualKind: 'k8s-aidr',
  },
  {
    slug: 'rebuilding-squabble-for-daily-use',
    title: '把 Squabble 改成一个我愿意每天打开的 AI 投研工具',
    subtitle: '按真实使用动线的架构重构：估值语义、版本化研究技能与来源可追溯的数据中心',
    topic: 'SQUABBLE · 架构与实现',
    date: '2026-11-10',
    dateLabel: '2026.11.10',
    readingTime: '约 8 分钟',
    description:
      '按每天真实的使用动线重排产品与架构：多账户估值语义分离、自然语言策略编译成可检查的结构化规则、九个带版本的研究技能，以及贯穿报告与记忆的资料来源链。回归 1010 项后端与 443 项前端测试。',
    tags: ['SQUABBLE', 'ARCHITECTURE', 'AI AGENTS', '工程实践'],
    repo: 'https://github.com/Lueyu/squabble',
    projectSlug: 'squabble',
    footerNote: '研究输出不构成投资建议；模拟盘结果不代表真实收益。',
    visualKind: 'squabble-daily',
  },
  {
    slug: 'squabble-from-debate-to-silence',
    title: 'Squabble: From Debate to Silence',
    subtitle: '一个投研 Multi-Agent 是怎么把“讨论”关进报告里的',
    topic: 'MULTI-AGENT · 投研',
    date: '2026-11-06',
    dateLabel: '2026.11.06',
    readingTime: '约 18 分钟',
    description:
      '几个本地 Agent 依次汇报的投研工作台，经过群聊、决策链两次失败，最终落定为两条互不污染的链路：严肃研究沉进报告，频道只消费报告批准过的事实，用审核过的模板编译出短句。',
    tags: ['MULTI-AGENT', 'SQUABBLE', '发布契约', '人机交互'],
    repo: 'https://github.com/Lueyu/squabble',
    projectSlug: 'squabble',
    footerNote: '研究输出不构成投资建议；文中接口与状态为设计定稿，尚未接入生产实测。',
    visualKind: 'debate-silence',
  },
]

export type BlogTopicGroup = 'InterviewBuddy' | 'Squabble' | 'AIDR'

export const BLOG_TOPIC_GROUPS: readonly BlogTopicGroup[] = ['InterviewBuddy', 'Squabble', 'AIDR']

export function getBlogTopicGroup(post: BlogPostMeta): BlogTopicGroup {
  const haystack = `${post.topic} ${post.slug} ${post.tags.join(' ')}`.toLowerCase()
  if (haystack.includes('interviewbuddy') || haystack.includes('careerpilot') || haystack.includes('agent-interview')) {
    return 'InterviewBuddy'
  }
  if (haystack.includes('aidr')) return 'AIDR'
  return 'Squabble'
}

export function getBlogTopicCounts(posts: readonly BlogPostMeta[] = BLOG_POSTS): Array<{ group: BlogTopicGroup; count: number }> {
  return BLOG_TOPIC_GROUPS.map((group) => ({
    group,
    count: posts.filter((post) => getBlogTopicGroup(post) === group).length,
  })).filter((entry) => entry.count > 0)
}

export function getPostsByYear(posts: readonly BlogPostMeta[]): Array<{ year: string; posts: BlogPostMeta[] }> {
  const map = new Map<string, BlogPostMeta[]>()
  for (const post of posts) {
    const year = post.date.slice(0, 4)
    const bucket = map.get(year)
    if (bucket) bucket.push(post)
    else map.set(year, [post])
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([year, items]) => ({ year, posts: items }))
}

export function formatShortMonthDay(date: string): string {
  const [, month, day] = date.split('-')
  if (!month || !day) return date
  return `${Number(month)}月${Number(day)}日`
}

export function getBlogPost(slug: string): BlogPostMeta | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug)
}
