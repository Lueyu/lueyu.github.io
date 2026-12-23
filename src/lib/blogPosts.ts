import { getBlogProjectBlueprint } from './blogProjects'

export type BlogBadgeKind = 'pinned' | 'featured' | 'new'

export type BlogPostKind = 'overview' | 'arch-eval' | 'design' | 'postmortem'

export interface BlogPostLineage {
  status: 'current' | 'evolved'
  supersededBy?: string
  note?: string
}

export interface BlogKeyTakeaway {
  value: string
  label: string
  tone: 'green' | 'blue' | 'coral'
}

export const BLOG_POST_KIND_LABELS: Record<BlogPostKind, string> = {
  overview: '全景导读',
  'arch-eval': '架构与评测',
  design: '功能与设计',
  postmortem: '生产复盘',
}

export function getBlogPostKindLabel(kind: BlogPostKind, locale: 'zh-CN' | 'en' = 'zh-CN'): string {
  if (locale === 'en') {
    const enMap: Record<BlogPostKind, string> = {
      overview: 'Overview',
      'arch-eval': 'Architecture & Eval',
      design: 'Design Rationale',
      postmortem: 'Postmortem',
    }
    return enMap[kind]
  }
  return BLOG_POST_KIND_LABELS[kind]
}

export type BlogVisualKind =
  | 'system-overview'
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
  | 'trip-companion'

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
  keyTakeaways?: BlogKeyTakeaway[]
  visualKind: BlogVisualKind
  kind: BlogPostKind
  subsystemId: string
  seriesOrder: number
  lineage: BlogPostLineage
}

export const BLOG_POSTS: BlogPostMeta[] = [
  {
    slug: 'interviewbuddy-system-overview',
    title: 'InterviewBuddy 全景导读：从零散题库到生产级 AI 面试 Agent 的架构蓝图',
    subtitle: '陌生人第一站：6 大子系统如何拼装、为什么放弃重框架自建内核，以及其余 20 篇专题的按需阅读地图',
    topic: 'INTERVIEWBUDDY · 项目全景导读',
    date: '2026-12-18',
    dateLabel: '2026.12.18',
    readingTime: '约 8 分钟',
    description:
      '面向首次接触项目的读者建立全局心智模型：拆解 InterviewBuddy 如何由 6 大子系统拼装为生产级 AI 面试准备 Agent，说明放弃重型编排框架自建四层无环内核的顶层取舍，并提供 15 篇主力架构专题与 5 篇演进记录的按需阅读地图。',
    tags: ['INTERVIEWBUDDY', 'SYSTEM OVERVIEW', 'ARCHITECTURE', 'AI AGENTS', 'READING MAP'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '系统全景与实测指标汇总自 InterviewBuddy 生产架构各专题实测记录，完整消融、边界坏例与交互演示见对应专题。',
    featured: true,
    isNew: true,
    keyTakeaways: [
      { value: '6 大模块', label: '单向无环生产架构', tone: 'blue' },
      { value: '97.5%', label: 'RAG v3 盲测召回率', tone: 'green' },
      { value: '85.6%', label: '长对话热缓存命中', tone: 'blue' },
      { value: '97.2%', label: '三级混合路由准确率', tone: 'coral' },
    ],
    visualKind: 'system-overview',
    kind: 'overview',
    subsystemId: 'overview',
    seriesOrder: 1,
    lineage: { status: 'current' },
  },
  {
    slug: 'aidr-system-overview',
    title: 'AIDR 全景导读：从运行时保护图到零后门 K8s 与 11 规则轨迹风险基准',
    subtitle: '陌生人第一站：为什么 AI Agent 需要运行时爆炸半径保护图、零后门全栈底座与端侧风险判官，以及 2 篇深度专题的阅读地图',
    topic: 'AIDR · 项目全景导读',
    date: '2026-12-18',
    dateLabel: '2026.12.18',
    readingTime: '约 6 分钟',
    description:
      '面向首次接触项目的读者建立全局心智模型：拆解 AIDR 如何以运行时观测构建 Agent 与数据资产二分保护图，说明 16 容器 / 14 Pod 零后门 Kubernetes 底座与 1,775 条三来源轨迹风险基准的顶层取舍，并提供 2 篇深度专题的按需阅读地图。',
    tags: ['AIDR', 'SYSTEM OVERVIEW', 'KUBERNETES', 'SAFETY', 'TRAJECTORY', 'READING MAP'],
    repo: 'https://github.com/Lueyu/AIDR-trace-dataset',
    projectSlug: 'aidr',
    footerNote: '系统全景与实测数据汇总自 AIDR 全栈基础设施与轨迹风险基准实测记录，完整拓扑细节、阈值交互实验与坏例剖析见对应专题。',
    featured: true,
    isNew: true,
    keyTakeaways: [
      { value: '16 容器 / 14 Pod', label: '全量入驻零后门 K8s', tone: 'coral' },
      { value: '357 / 357', label: '断网离线 E2E 全绿通过', tone: 'green' },
      { value: '1,775 条', label: '三来源硬隔离风险轨迹', tone: 'blue' },
      { value: '0.768', label: '异构双模型融合 AUC', tone: 'green' },
    ],
    visualKind: 'system-overview',
    kind: 'overview',
    subsystemId: 'overview',
    seriesOrder: 1,
    lineage: { status: 'current' },
  },
  {
    slug: 'squabble-system-overview',
    title: 'Squabble 全景导读：从多 Agent 投研噪声到可追溯研报、日常工作台与财报 RAG',
    subtitle: '陌生人第一站：如何用发布契约把无休止辩论关进研报、按真实投研动线重构工作台，并用双语财报证据库守住风控边界',
    topic: 'SQUABBLE · 项目全景导读',
    date: '2026-12-18',
    dateLabel: '2026.12.18',
    readingTime: '约 6 分钟',
    description:
      '面向首次接触项目的读者建立全局心智模型：拆解 Squabble 如何将严肃多 Agent 研究与低噪声日常频道物理隔离，以 9 项版本化技能、多账户语义分离与 95.83% 召回的双语财报证据库构成自托管投研工作台，并提供 3 篇专题的按需阅读地图。',
    tags: ['SQUABBLE', 'SYSTEM OVERVIEW', 'MULTI-AGENT', 'FIN-RAG', 'READING MAP'],
    repo: 'https://github.com/Lueyu/squabble',
    projectSlug: 'squabble',
    footerNote: '研究输出不构成投资建议，模拟盘结果不代表真实收益；系统全景汇总自 Squabble 架构设计与离线财报评测记录。',
    featured: true,
    isNew: true,
    keyTakeaways: [
      { value: '4 层解耦', label: '研报 / 频道 / 工作台 / 风控', tone: 'green' },
      { value: '95.83%', label: '财报前 20 召回率', tone: 'blue' },
      { value: '90.55%', label: '盲重排答案正确率', tone: 'blue' },
      { value: '1,453 项', label: '前后端自动化回归', tone: 'coral' },
    ],
    visualKind: 'system-overview',
    kind: 'overview',
    subsystemId: 'overview',
    seriesOrder: 1,
    lineage: { status: 'current' },
  },
  {
    slug: 'trip-companion-encrypted-pwa-and-local-agent-architecture',
    title: '为一次双人跨城私旅造一套全栈 AI 伴侣：零明文加密 PWA、百字节门铃直连本机单权威与 602 张图五层去重实录',
    subtitle: '为什么放弃云端独立 Agent 与传统动态后端，以及双源真轨交算路、感知指纹防雷同和无头真机冒烟的完整工程取舍',
    topic: 'TRIPCOMPANION · 全栈架构与选型',
    date: '2026-12-23',
    dateLabel: '2026.12.23',
    readingTime: '约 12 分钟',
    description:
      '完整复盘私密双人跨城旅行伴侣系统（TripCompanion）的全栈工程选型：客户端 PBKDF2 31 万轮 + AES-256-GCM 零明文加密与边缘离线 PWA；放弃云端独立 Agent 避免双脑分裂，以零依赖北京无服务器百字节门铃唤醒本机常驻单权威 Agent（待机 0 Token、双账号会话与纪元隔离、分级 HITL 审批）；离线预计算 48 段 2,459 点双源真轨交与 176 点位官方 Place ID 锁点；五层感知指纹门禁保障 602 张实拍图零雷同，并配无头真实浏览器全页冒烟与诚实代价边界。',
    tags: ['TRIPCOMPANION', 'AES-256-GCM', 'PWA', 'LOCAL AGENT', 'HITL', 'GEO ROUTING', 'PERCEPTUAL HASH'],
    projectSlug: 'trip-companion',
    footerNote: '文中系统架构、量化指标与实机截图均来自真实运行环境并已完成严格隐私脱敏（去除个人姓名、具体门牌、预订编号、航班号与私有凭据）。',
    featured: true,
    isNew: true,
    keyTakeaways: [
      { value: '零明文金库', label: 'PBKDF2 31 万轮 + AES-256-GCM', tone: 'blue' },
      { value: '0 Token 待机', label: '15s/2s 轻门铃直连本机单权威', tone: 'green' },
      { value: '48 段真轨迹', label: '2,459 点 · 176 点位官方锁点', tone: 'blue' },
      { value: '602 张实拍', label: '5 层感知去重 · 零撞图门禁', tone: 'coral' },
    ],
    visualKind: 'trip-companion',
    kind: 'design',
    subsystemId: 'overview',
    seriesOrder: 1,
    lineage: { status: 'current' },
  },
  {
    slug: 'interviewbuddy-long-term-memory-ablation-and-multihop',
    title: '单库 PG 如何做到 LongMemEval-S 81% 与多跳费用直降 50.8%：长期记忆零 ORM 解耦、3,888 组消融剪枝与零图库多跳架构实录',
    subtitle: '为什么不引入独立知识图谱也能打穿多跳长期记忆——零 ORM 存储解耦、3,888 组 DEV 网格剪枝与置信度门控的多跳逆转实证',
    topic: 'INTERVIEWBUDDY · 长期记忆与多跳推理',
    date: '2026-12-19',
    dateLabel: '2026.12.19',
    readingTime: '约 13 分钟',
    description:
      '完整复盘 InterviewBuddy 长期记忆引擎的三波重构：先将记忆内核与业务 ORM 彻底解耦为单库 PostgreSQL 16 原生存储，再基于 3,888 组 DEV 消融网格沿帕累托前沿剪掉冗余排序特征与无效外部图库依赖；通过单库证据聚类、置信度门控与多跳按需深挖，将 LongMemEval-S 旗舰 QA 准确率从 71.0% 推升至 81.0%、多跳旗舰推理费用压降 50.8%，并在 BLIND 盲测与越界拒答集上同时达成 100.0%。',
    tags: ['INTERVIEWBUDDY', 'LONG-TERM MEMORY', 'ABLATION', 'MULTI-HOP', 'PGVECTOR', 'PARETO'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '全部 3,888 组消融、LongMemEval-S 旗舰 QA 与 BLIND 盲测数据均来自隔离 PostgreSQL 16 与真实公网模型实测（零外部图库、零降级、零泄露），对应仓库 Lueyu/InterviewBuddy。',
    featured: true,
    isNew: true,
    heroMetrics: [
      { value: '81.0%', label: 'LongMemEval-S 旗舰 QA', tone: 'green' },
      { value: '100.0%', label: 'BLIND & 越界拒答', tone: 'blue' },
      { value: '-50.8%', label: '多跳旗舰推理费用降幅', tone: 'coral' },
    ],
    keyTakeaways: [
      { value: '81.0%', label: 'LongMemEval-S 旗舰 QA', tone: 'green' },
      { value: '100.0%', label: 'BLIND 盲测 & 越界拒答', tone: 'blue' },
      { value: '-50.8%', label: '多跳旗舰推理费用降幅', tone: 'green' },
      { value: '0 外部图库', label: '单库 PG + 置信度门控', tone: 'coral' },
    ],
    visualKind: 'memory',
    kind: 'arch-eval',
    subsystemId: 'context',
    seriesOrder: 15,
    lineage: { status: 'current' },
  },
  {
    slug: 'interviewbuddy-edge-crosslang-agent-and-chaos-self-healing',
    title: '零源码上云的端侧四语言取证 Agent 与 5 项商用混沌实证：从 17/28 到 28/28 零伪造与看门狗 5/5 自动回滚',
    subtitle: '跨 Python / TypeScript / Go / Rust 零索引 AST 骨架探测如何堵死 182 条引用的幻觉造假，以及断流、强杀、栅栏令牌与看门狗自动止损全链路演练',
    topic: 'INTERVIEWBUDDY · 端侧代理与混沌自愈',
    date: '2026-12-19',
    dateLabel: '2026.12.19',
    readingTime: '约 13 分钟',
    description:
      '完整复盘 InterviewBuddy 端侧边缘代码取证 Agent 与商用混沌工程自愈演练：坚持零源码上云与离线 Fail-Closed 边界，在本地守护进程侧通过 Edge WSS 单通道与零索引 AST 骨架探测支持 Python / TypeScript / Go / Rust 四语言按需取证，根治脱敏前移毁坏语法、跨语言骨架盲区与旗舰收尾超时倒挂后将旗舰盲测从 17/28 推至 28/28 且 182/182 条代码引用通过磁盘逐行强校验；随后在真实链路注入断流、进程强杀、限流、上游故障透传与配置漂移 5 项混沌故障（顺手抓出云端沙箱策略 403 真缺陷），并验证看门狗 5/5 自动止损回滚。',
    tags: ['INTERVIEWBUDDY', 'EDGE AGENT', 'ZERO-INDEX AST', 'CHAOS ENGINEERING', 'FENCING TOKEN', 'WATCHDOG'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '全部四语言盲测、182/182 引用磁盘校验、5 项混沌故障注入与 5/5 看门狗自动回滚数据均来自真实隔离链路实测（零源码上云、零静态模板替身），对应仓库 Lueyu/InterviewBuddy。',
    featured: true,
    isNew: true,
    heroMetrics: [
      { value: '28 / 28', label: '四语言旗舰盲测全过', tone: 'green' },
      { value: '182 / 182', label: '引用磁盘强校验零伪造', tone: 'blue' },
      { value: '5 / 5 回滚', label: '看门狗异构门禁自动止损', tone: 'coral' },
    ],
    keyTakeaways: [
      { value: '28 / 28', label: '四语言旗舰盲测全过', tone: 'green' },
      { value: '182 / 182', label: '引用磁盘强校验零伪造', tone: 'blue' },
      { value: '5 项混沌', label: '断流/崩溃/限流全链路实证', tone: 'coral' },
      { value: '5 / 5 回滚', label: '看门狗异构门禁自动止损', tone: 'green' },
    ],
    visualKind: 'outbox-sec',
    kind: 'arch-eval',
    subsystemId: 'reliability',
    seriesOrder: 16,
    lineage: { status: 'current' },
  },
  {
    slug: 'interviewbuddy-transparent-timeline-and-parallel-react',
    title: '把“黑盒短答”改造成透明思考时间线：默认深度思考、两波并行只读 ReAct 与可拖拽工作台重构实录',
    subtitle: '为什么后端明明能检索会调工具，体感却像哑巴黑盒——3 处字段错配排查、三方案诚实代价对账与真实流式 API 对照实测',
    topic: 'INTERVIEWBUDDY · 透明交互与并行 ReAct',
    date: '2026-12-18',
    dateLabel: '2026.12.18',
    readingTime: '约 11 分钟',
    description:
      '拆解伴学 Agent“回答过短且看不见思考与工具详情”背后的 4 层短答枷锁、7 处过程断层与 3 个隐蔽字段错配；在 2C2G 单机约束下横评三套架构方案，零新表落地 24 KiB UTF-8 脱敏过程时间线收集器、两波安全并行只读 ReAct、主对话默认思考与快速直答解耦及可拖拽工作台侧栏，真实公网流式模型实测首字感知提速 5.7×（7,000ms → 1,219ms）、深度解答增长 +62.8%。',
    tags: ['INTERVIEWBUDDY', 'REACT', 'STREAMING', 'THINKING', 'UX', 'OBSERVABILITY'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '全部对照延迟、Token 消耗与 24 KiB 体积水位数据均来自隔离 PostgreSQL 16 + 真实公网流式模型 + 真机双端双主题浏览器实测（0 Mock、0 降级），如实披露深度思考 3.1× 总耗时与输出 Token 代价。',
    featured: true,
    isNew: true,
    heroMetrics: [
      { value: '5.7×', label: '首字思考感知提速', tone: 'green' },
      { value: '+62.8%', label: '深度解答篇幅提升', tone: 'blue' },
      { value: '≤24 KiB', label: '全员持久化时间线封顶', tone: 'coral' },
    ],
    keyTakeaways: [
      { value: '5.7×', label: '首字思考感知提速', tone: 'green' },
      { value: '+62.8%', label: '深度解答篇幅提升', tone: 'blue' },
      { value: '≤24 KiB', label: '全员落盘时间线封顶', tone: 'coral' },
      { value: '0.83 s', label: '一键快速直答端到端', tone: 'green' },
    ],
    visualKind: 'transparent-timeline',
    kind: 'arch-eval',
    subsystemId: 'orchestration',
    seriesOrder: 7,
    lineage: { status: 'current' },
  },
  {
    slug: 'interviewbuddy-context-cache-and-async-compaction',
    title: '为什么多轮 Agent 越压缩越贵越慢？四区前缀缓存与异步压缩重构实录',
    subtitle: '拆解滑动窗口如何逐轮击穿前缀缓存、制造 18 秒首字卡顿与 6.4× 成本倒挂，以及如何在零阻塞下达成 85.6% 缓存命中与 100% 长对话约束',
    topic: 'INTERVIEWBUDDY · 上下文与前缀缓存',
    date: '2026-12-17',
    dateLabel: '2026.12.17',
    readingTime: '约 13 分钟',
    description:
      '剖析旧版会话压缩在 20–30 轮流式压测中暴露的成本倒挂、18.6 秒同步首字尖峰与第 13 轮滑窗缓存悬崖；通过字节契约、四方案盲测与国际公开基准（PrefEval ICLR 2025 与 MultiChallenge）重建诚实评测体系，在隔离开发集校准水位参数，落地四区缓存优先布局、回答流后异步单次合并压缩与分支安全检查点树，在 20/30 轮长对话中实现 100% 约束达成、热前缀缓存命中 85.6%、边界阻塞 +0ms、成本直降 77.7%。',
    tags: ['INTERVIEWBUDDY', 'CONTEXT', 'PREFIX-CACHE', 'COMPACTION', 'EVALUATION', 'MEMORY'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '全部盲测、跨厂商验证与国际公开基准数据均来自真实 PostgreSQL 16 与真实公网流式 API 实测（每组独立随机前缀、跨家族异构裁判、零静默降级）。',
    featured: true,
    isNew: true,
    heroMetrics: [
      { value: '100%', label: 'BLIND 20/30轮达成', tone: 'green' },
      { value: '85.6%', label: '热前缀缓存命中', tone: 'blue' },
      { value: '+0ms', label: '边界同步阻塞尖峰', tone: 'coral' },
    ],
    keyTakeaways: [
      { value: '100%', label: '20/30 轮约束达成率', tone: 'green' },
      { value: '85.6%', label: '热前缀缓存命中率', tone: 'blue' },
      { value: '+0ms', label: '压缩边界同步阻塞', tone: 'coral' },
      { value: '-77.7%', label: '30 轮等效输入成本', tone: 'green' },
    ],
    visualKind: 'context-cache',
    kind: 'arch-eval',
    subsystemId: 'context',
    seriesOrder: 3,
    lineage: { status: 'current' },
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
    footerNote: '全部消融、公开基准与 30 题异构裁判数据均来自真实 PostgreSQL 16 与真实公网 API 实测（零 Mock、零缓存刷分），含线上 ECS 配置漂移与过度引用边界坏例复盘。',
    pinned: true,
    featured: true,
    flagshipNote: '旗舰项目 InterviewBuddy · RAG 子系统基本架构与最终设计',
    heroMetrics: [
      { value: '97.5%', label: 'Recall@5 召回', tone: 'green' },
      { value: '0.54s', label: 'P50 端到端精排', tone: 'blue' },
      { value: '100%', label: '异构生成忠实度', tone: 'coral' },
    ],
    keyTakeaways: [
      { value: '97.5%', label: '100 题盲测 Recall@5', tone: 'green' },
      { value: '0.54 s', label: '云端精排 P50（-19.3×）', tone: 'blue' },
      { value: '100%', label: '异构生成忠实度与拒答', tone: 'coral' },
      { value: '11.4 ms', label: '本地零成本 IDF 兜底', tone: 'green' },
    ],
    visualKind: 'rag-v3',
    kind: 'arch-eval',
    subsystemId: 'rag',
    seriesOrder: 2,
    lineage: { status: 'current' },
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
    keyTakeaways: [
      { value: '1,775 条', label: '三来源硬隔离 · 0 重复基准', tone: 'blue' },
      { value: '+0.190', label: '逐规则提问最高 AUC 跃升', tone: 'green' },
      { value: '0.244', label: '实测 Sim-to-Real 乐观鸿沟', tone: 'coral' },
      { value: '0.768', label: '双 4B 互补融合 AUC 上限', tone: 'green' },
    ],
    visualKind: 'aidr-eval',
    kind: 'arch-eval',
    subsystemId: 'guard',
    seriesOrder: 3,
    lineage: { status: 'current' },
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
      '顺着某次真实生产多轮会话的三条用户差评交叉核查 10 张业务表、服务端日志与真实 Trace，挖出 7 域 23 处跨层隐疾：流式协议乱码清洗、续写保 KV-Cache、概念回合工具从 34 个 / 19.2k tokens 裁剪到 11 个 / ~7.4k tokens、拆穿硬编码假快照、修复刷新清空脏标记吞提交与多模态视觉覆盖劫持。',
    tags: ['INTERVIEWBUDDY', 'POSTMORTEM', 'AGENT HARNESS', 'KV-CACHE', 'STREAMING'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '基于 2026 年 12 月阿里云 ECS 真实生产会话日志、数据库取证与六条架构不变量验收闭环整理。',
    featured: true,
    keyTakeaways: [
      { value: '7 域 23 处', label: '三条差评挖出的跨层耦合隐疾', tone: 'coral' },
      { value: '34 → 11', label: '概念回合工具裁剪 68% (~7.4k tok)', tone: 'green' },
      { value: '0 泄漏', label: '流式清洗与逐块容错全路径封口', tone: 'blue' },
      { value: '≤ 550 行', label: '修复全程零豁免守住单向架构红线', tone: 'green' },
    ],
    visualKind: 'postmortem',
    kind: 'postmortem',
    subsystemId: 'reliability',
    seriesOrder: 12,
    lineage: { status: 'current' },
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
      '打通全链路关联标识、W3C OTel GenAI 父子 Span 树（覆盖 RAG/路由/状态机/记忆 7 类子 Span）并实推真实 Jaeger 收录 10/10 节点；用 PG 增量桶聚合解决双 OS 进程 Prometheus Worker 失明问题，配合双角色 HMAC 令牌隔离与 Prompt Inspector 2.0。',
    tags: ['INTERVIEWBUDDY', 'OPENTELEMETRY', 'PROMETHEUS', 'OBSERVABILITY', 'RBAC'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '文中 Jaeger 回环与双 OS 进程指标来自隔离 PG16 与真实 Jaeger 容器实测验证记录。',
    keyTakeaways: [
      { value: '10 / 10', label: '真实 Jaeger 完整收录父子 Span', tone: 'green' },
      { value: '7 项非零', label: '双进程后台模型指标零重算聚合', tone: 'blue' },
      { value: '8 态全绿', label: '鉴权矩阵与令牌吊销即刻阻断', tone: 'coral' },
      { value: '0 泄漏', label: '普通界面零黑话且剥离调试荷载', tone: 'green' },
    ],
    visualKind: 'otel',
    kind: 'arch-eval',
    subsystemId: 'reliability',
    seriesOrder: 11,
    lineage: { status: 'current' },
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
    footerNote: '全部基准数据来自零模拟传输、零人工假睡的真实上游 API 与隔离 PostgreSQL 16 实测记录。',
    keyTakeaways: [
      { value: '94.16%', label: 'qwen4-max 热前缀命中率', tone: 'blue' },
      { value: '-53.11%', label: 'deepseek-v4-flash 总账单降幅', tone: 'green' },
      { value: '2,757×', label: '冻结评分重放提速（7.38 ms）', tone: 'green' },
      { value: '2.39 s', label: '千块实测锁定本地精排主瓶颈', tone: 'coral' },
    ],
    visualKind: 'token-cache',
    kind: 'arch-eval',
    subsystemId: 'context',
    seriesOrder: 19,
    lineage: {
      status: 'evolved',
      supersededBy: 'interviewbuddy-context-cache-and-async-compaction',
      note: '本文记录首版前缀缓存基线与 TTFT 瓶颈排查；后续已演进为四区冻结布局与回答流后异步压缩架构。',
    },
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
      '根除只读接口写库副作用与只读会话丢向量缺陷，落地全局常驻 / 短期有效 / 长期语义三层自主记忆与一键原子回滚；28 例跨行业盲测抽取 16/16、NLI 冲突判定 12/12，96 轮自然长对话紧预算约束保留率从 16.67% 升至 100%，同分代前缀 100% 字节恒定。',
    tags: ['INTERVIEWBUDDY', 'MEMORY', 'PGVECTOR', 'LONG CONTEXT', 'NLI'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '跨行业记忆 NLI 与 96 轮长对话数据来自真实 deepseek-v4-flash 与隔离 PostgreSQL 16 实测验证记录。',
    keyTakeaways: [
      { value: '100%', label: '24 轮活跃约束保留（原 16.67%）', tone: 'green' },
      { value: '12 / 12', label: '开放域 NLI 冲突判定全对', tone: 'blue' },
      { value: '2.62×', label: '长对话 Token 压缩比（省 61.77%）', tone: 'green' },
      { value: '6.63 s', label: '同步分代压缩 P50 耗时代价', tone: 'coral' },
    ],
    visualKind: 'memory',
    kind: 'arch-eval',
    subsystemId: 'context',
    seriesOrder: 20,
    lineage: {
      status: 'evolved',
      supersededBy: 'interviewbuddy-long-term-memory-ablation-and-multihop',
      note: '本文记录三层记忆与早期长对话约束保留；长期记忆解耦与多跳检索已演进为单库零图库多跳架构，长上下文压缩则由四区异步压缩架构接替。',
    },
  },
  {
    slug: 'careerpilot-hybrid-routing-and-semantic-workflow',
    title: '当候选人直言“不太懂幂等”却被判通关：消灭正则伪智能，重构混合路由与条件状态机',
    subtitle: '从前后端词边界分叉与 4/5 否定句误通关出发，构建三级混合意图路由与“语义信号 + 确定性状态机”解耦架构',
    topic: 'INTERVIEWBUDDY · 路由与状态机',
    date: '2026-12-06',
    dateLabel: '2026.12.06',
    readingTime: '约 10 分钟',
    description:
      '根除关键词词频正则伪智能与前后端词边界分叉：落地双端哈希一致的共享规则表、受约束结构化模型分类缓存与低置信反问的三级混合路由，在 108 题真模型盲测中将准确率推至 97.22%（Macro-F1 0.3206 → 0.9677），并以「结构化语义信号 + 确定性状态机」把否定句误通关从 4/5 压降到 0。',
    tags: ['INTERVIEWBUDDY', 'INTENT ROUTING', 'STATE MACHINE', 'WORKFLOW', 'AI AGENTS'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '全部路由准确率、Macro-F1 与对抗否定样本数据均来自真实模型盲测实测记录，正文完整保留 4 例边界误判归因分析。',
    keyTakeaways: [
      { value: '97.22%', label: '108 题跨行业路由准确', tone: 'green' },
      { value: '100.0%', label: '58 题口语长尾意图召回', tone: 'blue' },
      { value: '0 / 5', label: '对抗否定陷阱误通关', tone: 'coral' },
      { value: '0.05 ms', label: '二级语义缓存热命中', tone: 'blue' },
    ],
    visualKind: 'routing-sm',
    kind: 'arch-eval',
    subsystemId: 'orchestration',
    seriesOrder: 5,
    lineage: { status: 'current' },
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
      '用四重硬预算与固定轮次观测折叠约束 ReAct 循环，按只读取证与写提案物理隔离工具权限，通过双锁序幂等账本落地 HITL 写审批；归档离线自测满分后在真实 deepseek-v4-pro 跑 26 跨行业多步任务达成 92.31% 完成率、0 越权写库，并摊开两例真实失败边界。',
    tags: ['INTERVIEWBUDDY', 'REACT', 'HITL', 'TOOL CALLING', 'TRAJECTORY EVAL'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '轨迹评测数据来自真实模型在线多步实测记录，不含已归档的离线确定性假满分报告。',
    keyTakeaways: [
      { value: '92.31%', label: '26 题真模型多步完成率 (24/26)', tone: 'green' },
      { value: '0.9841', label: '工具选择 Micro-F1 (召回 1.00)', tone: 'blue' },
      { value: '5 / 5 拦截', label: '写提案全进审批 · 越权写库为 0', tone: 'coral' },
      { value: '3 / 3 自愈', label: '参数校验报错结构化自动修正', tone: 'green' },
    ],
    visualKind: 'react-hitl',
    kind: 'arch-eval',
    subsystemId: 'orchestration',
    seriesOrder: 6,
    lineage: { status: 'current' },
  },
  {
    slug: 'careerpilot-rsi-self-improvement-flywheel',
    title: '为什么硬编码熔断了在线自演化，却用 ¥0.35 离线门禁把线上 TTFT 压降了 96%',
    subtitle: '从脱敏 ECS 遥测、单变量 Git 分支、跨家族异构裁判到 24h Watchdog 自动回滚的 RSI 工程闭环',
    topic: 'INTERVIEWBUDDY · 自进化飞轮',
    date: '2026-12-05',
    dateLabel: '2026.12.05',
    readingTime: '约 10 分钟',
    description:
      '解释为什么硬编码关闭在线自动激活，转而建设离线单变量 RSI 飞轮：12 月 5 日夜间串行跑完路由、检索与工具三轮优化，累计真模型门禁仅花 ¥0.35（跨家族异构裁判），将 TTFT P95 从 35.1s 压至 1.39s、题库 8s 超时与无项目误调全部清零。',
    tags: ['INTERVIEWBUDDY', 'RSI', 'EVAL GATE', 'TTFT', 'WATCHDOG'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '基于 2026 年 12 月 5 日夜间三轮单变量实测与上线当日监控看板实机截图整理。',
    keyTakeaways: [
      { value: '¥0.35', label: '三轮全真异构门禁总花费', tone: 'green' },
      { value: '-96.0%', label: '线上快档首字 P95 (35.1s → 1.39s)', tone: 'blue' },
      { value: '0% → 100%', label: '题库 8 秒检索成功率恢复', tone: 'green' },
      { value: '10 → 0 次', label: '无项目会话代码工具误调清零', tone: 'coral' },
    ],
    visualKind: 'rsi-flywheel',
    kind: 'arch-eval',
    subsystemId: 'eval',
    seriesOrder: 9,
    lineage: { status: 'current' },
  },
  {
    slug: 'careerpilot-why-no-langchain-agent-harness',
    title: '为什么放弃 LangChain，将 134 个平铺文件重构为四层无环 Agent Harness',
    subtitle: '划清“模型自主”与“确定性代码”的红线，以及自建原生多轮网关付出的真实代价',
    topic: 'INTERVIEWBUDDY · 架构与边界',
    date: '2026-12-04',
    dateLabel: '2026.12.04',
    readingTime: '约 11 分钟',
    description:
      '完整拆解 InterviewBuddy 为什么放弃 LangChain、LlamaIndex、Dify 与厂商 SDK，如何废除单条打包反模式并砍掉 5 个空壳 UI 工作流，将 134 个平铺文件重构为四层单向 DAG，以及五项刻意不做的架构边界取舍。',
    tags: ['INTERVIEWBUDDY', 'ARCHITECTURE', 'AGENT HARNESS', 'BOUNDARIES', 'REFACTORING'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '综合原生多轮网关改造、架构边界决策与四层单向无环模块化重构实践整理。',
    featured: true,
    keyTakeaways: [
      { value: '4 层 DAG', label: '单向无环引擎架构', tone: 'blue' },
      { value: '20 巨石', label: '超 550 行模块全拆解', tone: 'coral' },
      { value: '6 → 1', label: '砍掉 5 个空壳工作流', tone: 'green' },
      { value: '2,240+', label: '零豁免隔离测试守门', tone: 'green' },
    ],
    visualKind: 'arch-dag',
    kind: 'arch-eval',
    subsystemId: 'orchestration',
    seriesOrder: 4,
    lineage: { status: 'current' },
  },
  {
    slug: 'careerpilot-industrial-hybrid-rag-v2',
    title: '推翻一份 MRR 0.9914 的“假满分”报告：多格式 Hybrid RAG v2 重构实录',
    subtitle: '从 37 维自指词表与读路径写库，到 160 篇多格式父子索引、精确 Okapi BM25 与 100 题零泄题盲测',
    topic: 'INTERVIEWBUDDY · HYBRID RAG',
    date: '2026-12-03',
    dateLabel: '2026.12.03',
    readingTime: '约 11 分钟',
    description:
      '归档旧版自指词表假高分报告后，重做读写解耦的 9 格式版面感知父子索引、精确 Okapi BM25 并行向量迭代扫描、最大段落倒数融合与交叉编码器精排：160 篇 / 2,028 子块 100 题盲测 Recall@5 达 0.8780、多轮召回 0.9167、超纲拒答 1.0000，并坦诚暴露 3.98s CPU 精排代价。',
    tags: ['INTERVIEWBUDDY', 'RAG', 'BM25', 'PGVECTOR', 'CROSS-ENCODER'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '全部五阶消融数据来自禁外网真实本地模型与隔离 PostgreSQL 16 的零自指盲测实测记录。',
    keyTakeaways: [
      { value: '0.8780', label: '100 题盲测 Recall@5', tone: 'green' },
      { value: '0.9167', label: '多轮指代 Recall@12', tone: 'blue' },
      { value: '18 / 18', label: '超纲拒答空引精确率 100%', tone: 'green' },
      { value: '3.98 s', label: '本地 CPU 精排 P50 代价', tone: 'coral' },
    ],
    visualKind: 'rag-v2',
    kind: 'arch-eval',
    subsystemId: 'rag',
    seriesOrder: 17,
    lineage: {
      status: 'evolved',
      supersededBy: 'interviewbuddy-rag-v3-ablation-and-production-architecture',
      note: '本文记录 RAG v2 多格式父子索引与本地精排阶段；后续已升级为 RAG v3 加权 RRF 与云端/本地双轨生产架构。',
    },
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
      '用共享 PG 事务性发件箱在 kill -9 故障注入下验证 0 次重复付费，优雅排水将释租从 45s/180s 压到 492ms；安全侧落地传输层字面 IP 钉死防 DNS Rebinding、一次性无密钥有界子进程防压缩炸弹，以及只告警不静默删文的被动资料防注入合同。',
    tags: ['INTERVIEWBUDDY', 'OUTBOX', 'RELIABILITY', 'SECURITY', 'SSRF'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '故障注入与安全边界验证数据均来自隔离 PostgreSQL 16 与本地真实进程强杀实测记录。',
    keyTakeaways: [
      { value: '0 次重付', label: 'kill -9 强杀全程仅 1 次付费调用', tone: 'green' },
      { value: '492.35 ms', label: '长任务主动释租 · 提速 91×–365×', tone: 'blue' },
      { value: '字面 IP 钉死', label: '保 TLS SNI 且阻断 DNS 重绑定', tone: 'coral' },
      { value: '≤ 200×', label: '无密钥子进程流式阻断压缩炸弹', tone: 'green' },
    ],
    visualKind: 'outbox-sec',
    kind: 'arch-eval',
    subsystemId: 'reliability',
    seriesOrder: 10,
    lineage: { status: 'current' },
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
    footerNote: '对齐数据来自真实 deepseek-chat 在冻结 36 题单人标注集与只读影子复评链路上的实测记录。',
    keyTakeaways: [
      { value: 'κ = 0.9628', label: '36 题人工校准二次加权一致率', tone: 'green' },
      { value: 'MAE 2.67', label: '总分平均绝对误差 · 1 档内 100%', tone: 'blue' },
      { value: '0.0% 膨胀', label: '8 组冗长废话对抗零正向涨分', tone: 'coral' },
      { value: 'F1 = 1.000', label: '致命关键错误拦截与硬封顶准确', tone: 'green' },
    ],
    visualKind: 'judge-cal',
    kind: 'arch-eval',
    subsystemId: 'eval',
    seriesOrder: 8,
    lineage: { status: 'current' },
  },
  {
    slug: 'careerpilot-product-redesign',
    title: '为什么放弃 InterviewBuddy 的多页签旧设计：转向以任务为中心的 Agent 工作台',
    subtitle: '功能已经不少，准备工作仍需人工拼装——如何重新组织聊天工作台、资料库与能力对标的关系',
    topic: 'INTERVIEWBUDDY · 产品设计',
    date: '2026-11-27',
    dateLabel: '2026.11.27',
    readingTime: '约 10 分钟',
    description: '一次围绕产品信息架构的改版记录：为什么以 Agent 工作台连接面试准备，为什么保留资料库和能力对标，以及聊天里的角色、技能、图形界面与文字解释各自解决什么问题。',
    tags: ['INTERVIEWBUDDY', '产品设计', 'AI AGENTS', '交互设计'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '本文记录 2026 年 11 月的产品设计取舍。新旧界面对比来自实机截图，Figma 配图为设计稿并含示意数据，不代表全部能力已上线或学习效果已验证。',
    keyTakeaways: [
      { value: '4 个入口', label: '常驻导航收敛（工作台/资料库/对标/设置）', tone: 'blue' },
      { value: '3 种触发', label: '自然语言 · 可见卡片 · 斜杠菜单同源', tone: 'green' },
      { value: '4 类角色', label: '面试官 · 教练 · 简历顾问 · 素材管家', tone: 'blue' },
      { value: '证据回流', label: '考试报告与产出回归同一准备上下文', tone: 'coral' },
    ],
    visualKind: 'product-ui',
    kind: 'design',
    subsystemId: 'product',
    seriesOrder: 13,
    lineage: { status: 'current' },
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
    projectSlug: 'agent-interview',
    footerNote: '本地面试练习系统的工程记录。配图中的隔离验收使用测试数据；完整流程使用受控本地响应，未验证真实模型点评质量、长期学习效果或求职结果。',
    keyTakeaways: [
      { value: '30 / 30', label: '列题直出真实记录（0 次模型重写）', tone: 'green' },
      { value: '34 条文案', label: '中英按钮入库契约回归（抓出 7 条漏网）', tone: 'coral' },
      { value: '5 关必答', label: '前 5 关须实答且点评落库方推进', tone: 'blue' },
      { value: '版本绑定', label: '复盘报告仅读同版本已接受替换答卷', tone: 'green' },
    ],
    visualKind: 'workspace',
    kind: 'design',
    subsystemId: 'product',
    seriesOrder: 21,
    lineage: {
      status: 'evolved',
      supersededBy: 'careerpilot-product-redesign',
      note: '本文记录工作台初版形态与作答证据链修复；整体交互信息架构已由后续产品改版全面重构。',
    },
  },
  {
    slug: 'careerpilot-auto-routing',
    title: '24 道盲测题，InterviewBuddy 的 Auto 多选对了 7 道',
    subtitle: '一次等了 42 秒的项目问答，推动重新量化选档准确率、资料召回与首段正文延迟',
    topic: 'INTERVIEWBUDDY · 模型路由',
    date: '2026-11-24',
    dateLabel: '2026.11.24',
    readingTime: '约 9 分钟',
    description: '跨岗位盲测从 12/24 到 19/24，项目代码行的 Recall@8 从 54.5% 到 78.0%。两轮真实模型对照的延迟走向相反，还有一道门店调拨题，路由依然判错了。',
    tags: ['模型路由', '资料检索', 'TTFT', '故障恢复', 'INTERVIEWBUDDY'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: '2026 年 11 月的本机工程记录。评测题、项目和账户为合成样例，延迟对照使用真实模型服务。',
    keyTakeaways: [
      { value: '19 / 24', label: '跨岗位盲测选档（原 12/24）', tone: 'green' },
      { value: '78.0%', label: '项目代码行 Recall@8（原 54.5%）', tone: 'blue' },
      { value: '42.11 s', label: '项目深度追问首段等待触发点', tone: 'coral' },
      { value: '29.77 s', label: '生成进程强杀后租约超时恢复', tone: 'blue' },
    ],
    visualKind: 'auto-route',
    kind: 'arch-eval',
    subsystemId: 'orchestration',
    seriesOrder: 18,
    lineage: {
      status: 'evolved',
      supersededBy: 'careerpilot-hybrid-routing-and-semantic-workflow',
      note: '本文记录早期双档 Auto 路由基线；后续已升级为三级混合意图路由与确定性条件状态机。',
    },
  },
  {
    slug: 'squabble-financial-rag',
    title: '前 20 条平均召回率达到 95.83%，财报问答还漏了一题',
    subtitle: '拆解 Squabble 财报资料库的设计权衡，并用公开财报追查入库、检索、重排与证据回放',
    topic: 'SQUABBLE · 资料库与 RAG 评测',
    date: '2026-11-24',
    dateLabel: '2026.11.24',
    readingTime: '约 10 分钟',
    description:
      '从 Apple 财报的真实上传和页码定位，到 Meta 分部亏损的证据回放。用公开财报拆测检索和作答，最终盲重排把答案正确性从 83.90% 提到 90.55%，达到 15 项门槛中的 13 项。',
    tags: ['SQUABBLE', 'RAG', '财报', '离线评测', '证据追溯'],
    repo: 'https://github.com/Lueyu/squabble',
    projectSlug: 'squabble',
    footerNote: '结果来自公开财报、隔离资料库与离线评测实验。15 项门槛为实验预先设定的技术目标，高风险自动放行验收尚未通过。',
    featured: true,
    keyTakeaways: [
      { value: '95.83%', label: '前 20 段落与前 6 必要召回', tone: 'green' },
      { value: '90.55%', label: '盲重排答案正确性（+6.65pp）', tone: 'blue' },
      { value: '100%', label: '忠实度 · 引用可追溯 · 0 越权', tone: 'blue' },
      { value: '13 / 15', label: '预设门槛 · 高风险验收未放行', tone: 'coral' },
    ],
    visualKind: 'fin-rag',
    kind: 'arch-eval',
    subsystemId: 'fin-rag',
    seriesOrder: 4,
    lineage: { status: 'current' },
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
      'AI 面试教练的聊天回复从“等 30–60 秒空白、然后一块块跳”修成“思考面板先亮起、正文 60ms 级流出”；首段正文 P50 仍约 10.9–12.8 秒（真实模型配对测量）。根因是推理模型的思考流被流式解析器当噪音丢弃、思考 Token 吃满输出预算导致截断重试、0.5 秒数据库轮询加整段渲染造成卡顿。',
    tags: ['STREAMING', 'REASONING MODEL', 'SSE', 'UX', 'INTERVIEWBUDDY'],
    repo: 'https://github.com/Lueyu/InterviewBuddy',
    projectSlug: 'agent-interview',
    footerNote: 'InterviewBuddy 本地个人实例工程记录；文中延迟与流式节奏来自本机真实模型链路配对验证。',
    keyTakeaways: [
      { value: '30–60s → ~1s', label: '首屏可见反馈（空白等待→思考面板亮起）', tone: 'green' },
      { value: '30–60 ms', label: '进程内推送细粒度流式吐字节奏', tone: 'blue' },
      { value: '10.9–12.8s', label: '真实模型配对首段正文 P50（诚实披露）', tone: 'coral' },
      { value: '839 项通过', label: '后端全量回归 + 真实流式浏览器验证', tone: 'green' },
    ],
    visualKind: 'streaming',
    kind: 'design',
    subsystemId: 'product',
    seriesOrder: 14,
    lineage: { status: 'current' },
  },
  {
    slug: 'zero-backdoors-aidr-on-kubernetes',
    title: '零后门：把整套 AI 数据韧性平台搬进 Kubernetes 的隔离实录',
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
    footerNote: '部署基座面向单节点本地集群与昇腾推理叠加层，真实运行代价与继承妥协见正文「诚实边界与代价清单」。',
    keyTakeaways: [
      { value: '16 容器 / 14 Pod', label: '一条命令从零拉起全栈', tone: 'blue' },
      { value: '0 个后门', label: '全量端点 100% 指向 Pod IP', tone: 'green' },
      { value: '3 处隐疾', label: '全新空集群一次曝光修复', tone: 'coral' },
      { value: '357 / 357', label: '离线自洽全量 E2E 通过', tone: 'green' },
    ],
    visualKind: 'k8s-aidr',
    kind: 'arch-eval',
    subsystemId: 'k8s',
    seriesOrder: 2,
    lineage: { status: 'current' },
  },
  {
    slug: 'rebuilding-squabble-for-daily-use',
    title: '把 Squabble 重构为适合日常高频使用的 AI 投研工作台',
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
    keyTakeaways: [
      { value: '3 条曲线', label: '估值 / 参考 / 账户语义分离', tone: 'blue' },
      { value: '9 项技能', label: '固定版本入链 · 恢复可复现', tone: 'green' },
      { value: '4 跳血缘', label: '资料→报告→记忆→后续阻断', tone: 'blue' },
      { value: '1,453 项', label: '1,010 后端 + 443 前端回归全通', tone: 'coral' },
    ],
    visualKind: 'squabble-daily',
    kind: 'design',
    subsystemId: 'workbench',
    seriesOrder: 3,
    lineage: { status: 'current' },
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
    keyTakeaways: [
      { value: '2 条链路', label: '严肃研究与日常频道物理隔离', tone: 'green' },
      { value: '4 级噪声', label: '静默留痕至唯一置顶门控', tone: 'blue' },
      { value: '≤ 90 字', label: '受审模板短句硬契约上限', tone: 'blue' },
      { value: '0 次即兴', label: '常规事件触发路径零 LLM 调用', tone: 'coral' },
    ],
    visualKind: 'debate-silence',
    kind: 'design',
    subsystemId: 'contract',
    seriesOrder: 2,
    lineage: { status: 'current' },
  },
]

export type BlogTopicGroup = 'InterviewBuddy' | 'Squabble' | 'AIDR' | 'TripCompanion'

export const BLOG_TOPIC_GROUPS: readonly BlogTopicGroup[] = ['InterviewBuddy', 'Squabble', 'AIDR', 'TripCompanion']

export function getBlogTopicGroup(post: BlogPostMeta): BlogTopicGroup {
  const haystack = `${post.topic} ${post.slug} ${post.tags.join(' ')}`.toLowerCase()
  if (haystack.includes('interviewbuddy') || haystack.includes('careerpilot') || haystack.includes('agent-interview')) {
    return 'InterviewBuddy'
  }
  if (haystack.includes('aidr')) return 'AIDR'
  if (haystack.includes('tripcompanion') || haystack.includes('trip-companion')) return 'TripCompanion'
  return 'Squabble'
}

export function getBlogTopicCounts(posts: readonly BlogPostMeta[] = BLOG_POSTS): Array<{ group: BlogTopicGroup; count: number }> {
  return BLOG_TOPIC_GROUPS.map((group) => ({
    group,
    count: posts.filter((post) => getBlogTopicGroup(post) === group).length,
  })).filter((entry) => entry.count > 0)
}

export function isEvolvedPost(post: BlogPostMeta): boolean {
  return post.lineage?.status === 'evolved'
}

export function getSortedProjectPosts(
  group: BlogTopicGroup,
  posts: readonly BlogPostMeta[] = BLOG_POSTS,
): BlogPostMeta[] {
  return posts
    .filter((post) => getBlogTopicGroup(post) === group)
    .sort((a, b) => a.seriesOrder - b.seriesOrder)
}

export function getSeriesNeighbors(
  slug: string,
  posts: readonly BlogPostMeta[] = BLOG_POSTS,
): { prev?: BlogPostMeta; next?: BlogPostMeta; index: number; total: number } {
  const current = posts.find((post) => post.slug === slug)
  if (!current) return { index: -1, total: 0 }
  const ordered = getSortedProjectPosts(getBlogTopicGroup(current), posts)
  const index = ordered.findIndex((post) => post.slug === slug)
  return {
    prev: index > 0 ? ordered[index - 1] : undefined,
    next: index >= 0 && index < ordered.length - 1 ? ordered[index + 1] : undefined,
    index,
    total: ordered.length,
  }
}

export function getSubsystemLabel(post: BlogPostMeta, mode: 'full' | 'short' = 'full'): string {
  if (post.subsystemId === 'overview') return '系统总览'
  const bp = getBlogProjectBlueprint(getBlogTopicGroup(post))
  const match = bp.subsystems.find((node) => node.id === post.subsystemId)
  if (!match) return '系统专题'
  return mode === 'short' ? match.shortLabel : match.label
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
