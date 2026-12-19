import type { Locale } from "./locale";

export type { Locale };

export const ACTIVE_LOCALE: Locale = "zh-CN";

export interface LocalizedProjectCopy {
  title: string;
  formerTitle?: string;
  badge?: string;
  eyebrow: string;
  miniLabel: string;
  shortSummary: string;
  homeMeta: string;
  description: string;
  highlights: string[];
}

export interface LocalizedWorkCopy {
  eyebrow: string;
  title: string;
  role: string;
  period: string;
  description: string;
  highlights: string[];
  linkLabels: string[];
}

export type InlineTextSegment = string | { label: string; href: string };

export interface SiteCopy {
  nav: {
    homeAria: string;
    skipToContent: string;
    projects: string;
    evolution: string;
    blog: string;
    resume: string;
    agent: string;
    searchLabel: string;
    agentTitle: string;
    themeToLight: string;
    themeToDark: string;
  };
  hero: {
    name: string;
    subtitle: string;
    stickerAlt: string;
    stickerTitle: string;
    introBubble: string;
  };
  turns: {
    workPrompt: string;
    workReply: string;
    flagshipBadge: string;
    viewDetail: string;
    viewDetailShort: string;
    allProjects: string;
    expPrompt: string;
    expReply: InlineTextSegment[];
    fullResume: string;
    blogPrompt: string;
    blogReply: string;
    allPosts: (count: number) => string;
    linksPrompt: string;
    wechatLabel: string;
    wechatCopy: string;
    wechatCopied: string;
    wechatHint: string;
    wechatCopyFallback: string;
    closingPrompt: string;
    closingBubble: string;
    reactIdle: string;
    reactDone: string;
  };
  timeline: Array<{
    org: string;
    detail: string;
    period: string;
    current?: boolean;
  }>;
  projectsBySlug: Record<string, LocalizedProjectCopy>;
  projectsPage: {
    title: string;
    lead: string;
    categories: { all: string; agent: string; infra: string };
    personalGroup: string;
    enterpriseGroup: string;
    readArchive: string;
    backHome: string;
    work: LocalizedWorkCopy;
  };
  blogPage: {
    title: string;
    lead: string;
    allFilter: string;
    backHome: string;
  };
  evolutionPage: {
    title: string;
    lead: string;
    statsAria: string;
    flywheelCaption: string;
    filterAria: string;
    showReceipt: string;
    hideReceipt: string;
    gateLabel: string;
    rollbackLabel: string;
    viewInterviewBuddy: string;
    backHome: string;
  };
  agent: {
    drawerWelcome: string;
    statusThinking: string;
    statusActing: string;
    statusTyping: string;
    statusWorking: string;
    statusOnline: string;
    msgButton: string;
    clearButton: string;
    clearConfirm: string;
    chips: Array<{
      id: "code" | "tour" | "msg";
      icon: string;
      label: string;
      prompt: string;
    }>;
    placeholder: string;
    drawerPlaceholder: string;
    sendLabel: string;
    formTitle: string;
    formName: string;
    formNamePlaceholder: string;
    formContact: string;
    formContactPlaceholder: string;
    formBody: string;
    formBodyPlaceholder: string;
    formCancel: string;
    formSubmit: string;
    formSubmitting: string;
  };
  search: {
    eyebrow: string;
    title: string;
    placeholder: string;
    closeAria: string;
    resultsHeader: string;
    exploreHeader: string;
    resultCount: (n: number) => string;
    emptyTitle: string;
    emptyHint: string;
    selectKey: string;
    openKey: string;
    closeKey: string;
  };
  error: {
    notFoundBadge: string;
    notFoundTitle: string;
    notFoundDesc: string;
    crashBadge: string;
    crashTitle: string;
    crashDesc: string;
    reload: string;
    backHome: string;
  };
  footer: {
    copyright: (year: number) => string;
    backToTop: string;
  };
}

export const SITE_COPY: Record<Locale, SiteCopy> = {
  "zh-CN": {
    nav: {
      homeAria: "关于 Lueyu（回到首页）",
      skipToContent: "跳到正文",
      projects: "项目",
      evolution: "自进化",
      blog: "博客",
      resume: "简历",
      agent: "Agent",
      searchLabel: "搜索网站",
      agentTitle: "和 Lueyu 的个人 Agent 对话",
      themeToLight: "切换到浅色模式",
      themeToDark: "切换到深色模式",
    },
    hero: {
      name: "Lueyu",
      subtitle: "AI Agent & 系统工程师，现居中国",
      stickerAlt: "Lueyu 手绘贴纸插画",
      stickerTitle: "点击去底部和我聊聊",
      introBubble:
        "你好，我是王略宇（Lueyu）。专注做能真正落地的 AI Agent 与系统工程，目前在华为从事基础设施与自动化研发。平时喜欢把复杂的模型能力打磨成顺手、可验证的个人工具。",
    },
    turns: {
      workPrompt: "最近在忙什么？",
      workReply:
        "主力在打磨 InterviewBuddy，同时也在推进 AI 数据保护（AIDR）与多 Agent 投研工具。目前最核心的是这三个项目：",
      flagshipBadge: "主打项目",
      viewDetail: "查看详情 →",
      viewDetailShort: "详情 →",
      allProjects: "查看全部项目 →",
      expPrompt: "目前的公司和背景是？",
      expReply: [
        "现在在",
        { label: "华为", href: "https://www.huawei.com/cn/" },
        "做基础设施与自动化，此前在底特律的 ",
        { label: "Subaru 研究院", href: "https://www.subaru.com/about/our-company.html" },
        "，毕业于",
        { label: "密歇根大学", href: "https://umich.edu/" },
        "。",
      ],
      fullResume: "查看完整简历 →",
      blogPrompt: "你也会写文章吗？",
      blogReply: "会的，主要记录 AI Agent 架构取舍、离线评测和踩过的真实工程坑。",
      allPosts: (count) => `全部 ${count} 篇文章 →`,
      linksPrompt: "还能在哪里找到你？",
      wechatLabel: "微信 WeChat",
      wechatCopy: "复制微信号",
      wechatCopied: "微信号已复制",
      wechatHint: "在微信中搜索此微信号添加好友",
      wechatCopyFallback: "请选中上方微信号手动复制",
      closingPrompt: "想继续深聊，或者看你的代码可以吗？",
      closingBubble:
        "当然可以。从这里往下，我的 AI 分身会直接接管对话——它能现场翻我的仓库真实代码、带你 3 分钟逛完项目，也可以直接把留言转交到我手机上。",
      reactIdle: "回应这条消息",
      reactDone: "已回应",
    },
    timeline: [
      { org: "华为 · Huawei", detail: "工程师A · 基础平台 PL", period: "2024 — 至今", current: true },
      { org: "Subaru R&D", detail: "ADAS 工程师（实习） · 底特律", period: "2023 — 2024" },
      { org: "密歇根大学安娜堡分校", detail: "ECE 硕士 (4.0) & CS 本科 (3.73)", period: "2019 — 2023" },
    ],
    projectsBySlug: {
      "agent-interview": {
        title: "InterviewBuddy",
        eyebrow: "AI INTERVIEW WORKBENCH",
        miniLabel: "面试工作台",
        shortSummary:
          "围绕四层无环 Agent 内核、RAG v3 混合检索、单库零图库长期记忆与零源码上云端侧取证构建的面试准备系统：RAG v3 97.5% 召回 / 0.54s 精排、LongMemEval-S 81% / BLIND 100%、四语言端侧取证 28/28 零伪造与看门狗 5/5 混沌自愈。",
        homeMeta: "RAG v3 97.5% · 长期记忆 81% · 端侧取证 28/28 · 混沌自愈",
        description:
          "围绕四层无环原生 Agent Harness、RAG v3 生产级混合检索、单库零图库长期记忆与端侧零索引代码取证构建的生产级面试准备系统：覆盖 8 大主题 161 道结构化题卡与全链路作答证据账本，在单库 PostgreSQL 16 + pgvector 上收口混合路由、多跳长期记忆与混沌看门狗自愈。",
        highlights: [
          "RAG v3 检索与忠实生成闭环：100 题零水分盲测 Recall@5 达 97.5%（口语改写 95%）、精排 P50 压至 0.54s、异构裁判 Faithfulness 与拒答 100%",
          "单库零图库长期记忆：零 ORM 解耦 + 3,888 组 DEV 消融剪枝，LongMemEval-S 旗舰 QA 71.0% → 81.0%、多跳推理费用 -50.8%、BLIND 与越界拒答 100.0%",
          "四语言零索引端侧取证与混沌自愈：28/28 旗舰盲测全过与 182/182 引用磁盘强校验零伪造，5 项混沌注入验证看门狗 5/5 自动回滚",
          "三级混合路由与全仓门禁：108 题盲测 97.22% 准、对抗否定 0 误通关，离线 RSI 飞轮将 TTFT P95 从 35.1s 压至 1.39s，全仓模块 100% ≤ 550 行零豁免",
        ],
      },
      aidr: {
        title: "AIDR",
        eyebrow: "AI DATA RESILIENCE",
        miniLabel: "AI 数据保护",
        shortSummary:
          "从真实工具调用图推导 Agent 的爆炸半径，把 Agent 与其数据世界绑定成保护组，实现单命令 K8s 部署与原子恢复。",
        homeMeta: "14 Pod · K8s / OTel",
        description:
          "面向 AI 智能体时代的数据保护平台：从真实的工具调用行为推导每个 Agent 的爆炸半径，把 Agent 与它的数据世界绑成一个保护组，原子恢复。",
        highlights: [
          "保护单位从存储对象升级为 Agent 的数据世界，观测与保护共享同一张图",
          "14 Pod 全栈单命令迁入 Kubernetes，集群内昇腾推理与 357 项 E2E 全通",
        ],
      },
      squabble: {
        title: "Squabble",
        eyebrow: "OPEN-SOURCE AGENT WORKBENCH",
        miniLabel: "开源投研工作台",
        shortSummary:
          "自托管多 Agent 投研工作台：多空与批评者辩论经风控硬门沉淀为 14 节研报与版本化记忆，内置双语财报 RAG 检索。",
        homeMeta: "Multi-Agent · Electron",
        description:
          "自托管的开源投资研究工作台：多头、空头与批评者围绕持仓辩论，风控规则作为硬门，产出正反论点完整保留的 14 节研报与版本化研究记忆，模拟盘只执行你确认过的策略。",
        highlights: [
          "多空辩论、批评者与风控硬门沉淀为 14 节研报与版本化研究记忆",
          "投委会（Council）审批候选策略，财报资料库盲重排将答案正确性提至 90.55%",
        ],
      },
    },
    projectsPage: {
      title: "项目",
      lead: "首页只保留主线概览；这里汇总主打 AI Agent 作品与企业级云原生基础设施实践的完整亮点与技术栈。",
      categories: { all: "全部", agent: "Agent 应用", infra: "基础设施" },
      personalGroup: "个人与 AI Agent 项目",
      enterpriseGroup: "企业级基础设施实践（华为）",
      readArchive: "阅读完整档案 →",
      backHome: "← 回到首页",
      work: {
        eyebrow: "ENTERPRISE INFRASTRUCTURE · HUAWEI",
        title: "Huawei OceanProtect / open-eBackup",
        role: "基础设施研发 · 基础平台 PL",
        period: "2024 — 至今",
        description:
          "参与华为企业级数据保护产品 OceanProtect 及其开源备份软件 open-eBackup 的基础设施研发，聚焦后端服务与 Kubernetes 底座，负责集群安装、部署、升级全链路与核心中间件供应。",
        highlights: [
          "后端与 Kubernetes 基础设施研发：支撑企业级高扩展备份集群的稳定运行与平台治理",
          "安装、部署与平滑升级链路：建设自动化交付与版本演进能力，保障生产环境可靠落地",
          "中间件供应与自动化底座：负责核心中间件的容器化编排、资源供给与运维能力建设",
        ],
        linkLabels: ["open-eBackup 开源仓库 (GitCode)", "Huawei OceanProtect 产品页"],
      },
    },
    blogPage: {
      title: "文章",
      lead: "关于 AI Agent、离线评测、流式交互与系统重构的工程笔记。",
      allFilter: "全部",
      backHome: "← 回到首页",
    },
    evolutionPage: {
      title: "InterviewBuddy 自进化日志",
      lead: "这里记的不是人工手写的更新公告，而是 InterviewBuddy 怎么盯着自己的线上遥测，把慢点、超时和工具误调一件件翻出来，在隔离分支里单变量动刀，过了真模型盲测和异构裁判才合入上线——顺带把中途翻过的车也留着。",
      statsAria: "自进化核心指标变化",
      flywheelCaption: "每一轮改动是怎么跑出来的（生产零阻塞 · 本地离带进化）",
      filterAria: "按优化域筛选",
      showReceipt: "查看改动文件与真模型门禁回执 ▾",
      hideReceipt: "收起改动文件与真模型门禁回执 ▴",
      gateLabel: "门禁实证：",
      rollbackLabel: "回滚与护栏：",
      viewInterviewBuddy: "看 InterviewBuddy 项目档案 →",
      backHome: "← 回到首页",
    },
    agent: {
      drawerWelcome:
        "嗨，我是 Lueyu 的个人 Agent 小助手（与首页底部对话同步），平时帮他接待访客、介绍项目和代码。你可以让我**画架构 / UML 图、现场翻仓库源码、对比项目评测**，也可以贴一段 **JD 聊聊匹配度**，或者直接带你 **3 分钟逛完主页、转达留言**——想看什么随便问～",
      statusThinking: "思考中…",
      statusActing: "调用工具中…",
      statusTyping: "回复中…",
      statusWorking: "处理中…",
      statusOnline: "在线 · 源码 / UML 图 / JD 评估",
      msgButton: "留言",
      clearButton: "清空",
      clearConfirm: "清空聊天记录？",
      chips: [
        {
          id: "code",
          icon: "✦",
          label: "现场翻他仓库源码",
          prompt: "挑一个 AIDR 或 Squabble 仓库里最有工程深度的真实源码文件，读完直接给我讲讲它的核心设计（不用跳转页面）。",
        },
        {
          id: "tour",
          icon: "▶",
          label: "3 分钟面试官导览",
          prompt: "",
        },
        {
          id: "msg",
          icon: "✉",
          label: "给 Lueyu 留言",
          prompt: "我想给 Lueyu 留条消息，帮我打开留言表单。",
        },
      ],
      placeholder: "继续问点什么，或来建立联系吧…",
      drawerPlaceholder: "问点什么，或让我翻翻仓库代码…",
      sendLabel: "发送消息",
      formTitle: "给 Lueyu 留言",
      formName: "称呼",
      formNamePlaceholder: "怎么称呼你（可不填）",
      formContact: "联系方式",
      formContactPlaceholder: "邮箱 / 微信 / 手机（可不填）",
      formBody: "留言内容",
      formBodyPlaceholder: "想聊什么项目、机会或想法……",
      formCancel: "取消",
      formSubmit: "发送留言",
      formSubmitting: "转交中…",
    },
    search: {
      eyebrow: "QUICK FIND",
      title: "搜索本站",
      placeholder: "项目、经历、文章或技术标签…",
      closeAria: "关闭搜索",
      resultsHeader: "SEARCH RESULTS",
      exploreHeader: "EXPLORE THE SITE",
      resultCount: (n) => `${n} 个结果`,
      emptyTitle: "还没有找到匹配内容",
      emptyHint: "试试 InterviewBuddy、AIDR、React、Python，或减少关键词。",
      selectKey: "选择",
      openKey: "打开",
      closeKey: "关闭",
    },
    error: {
      notFoundBadge: "404 · PAGE NOT FOUND",
      notFoundTitle: "这个页面不存在",
      notFoundDesc: "链接可能已经更新或移动了，可以从首页继续浏览。",
      crashBadge: "RUNTIME ERROR",
      crashTitle: "页面加载出了点小问题",
      crashDesc: "可能是刚更新版本导致资源缓存失效，刷新一次通常即可恢复。",
      reload: "刷新页面",
      backHome: "回到首页",
    },
    footer: {
      copyright: (year) => `© ${year} Lueyu. Built with care.`,
      backToTop: "回到顶部 ↑",
    },
  },
  en: {
    nav: {
      homeAria: "About Lueyu (Home)",
      skipToContent: "Skip to content",
      projects: "Projects",
      evolution: "Evolution",
      blog: "Writing",
      resume: "Resume",
      agent: "Agent",
      searchLabel: "Search site",
      agentTitle: "Chat with Lueyu's personal Agent",
      themeToLight: "Switch to light mode",
      themeToDark: "Switch to dark mode",
    },
    hero: {
      name: "Lueyu",
      subtitle: "AI Agent & Systems Engineer based in China",
      stickerAlt: "Hand-drawn sticker illustration of Lueyu",
      stickerTitle: "Jump down to start a conversation",
      introBubble:
        "Hi, I'm Lueyu Wang. I build observable, verifiable AI Agent systems and infrastructure. Currently working on platform infrastructure & automation at Huawei, and crafting practical open-source Agent workbenches on the side.",
    },
    turns: {
      workPrompt: "What are you building lately?",
      workReply:
        "Mostly focused on InterviewBuddy, alongside AI data resilience (AIDR) and a multi-agent investment workbench. Here are the three main projects:",
      flagshipBadge: "Flagship",
      viewDetail: "Read more →",
      viewDetailShort: "Details →",
      allProjects: "View all projects →",
      expPrompt: "Where do you work & what's your background?",
      expReply: [
        "I work on infrastructure & automation at ",
        { label: "Huawei", href: "https://www.huawei.com/en/" },
        ". Previously at ",
        { label: "Subaru R&D", href: "https://www.subaru.com/about/our-company.html" },
        " in Detroit, and studied at the ",
        { label: "University of Michigan", href: "https://umich.edu/" },
        ".",
      ],
      fullResume: "Full resume →",
      blogPrompt: "Do you write as well?",
      blogReply:
        "Yes — field notes on AI Agent architecture trade-offs, offline evals, streaming UX, and real engineering postmortems.",
      allPosts: (count) => `All ${count} articles →`,
      linksPrompt: "Where else can I find you?",
      wechatLabel: "WeChat",
      wechatCopy: "Copy ID",
      wechatCopied: "WeChat ID copied",
      wechatHint: "Search this ID on WeChat to connect",
      wechatCopyFallback: "Select the ID above to copy manually",
      closingPrompt: "Can we dig deeper or look at your code?",
      closingBubble:
        "Of course. From here on, my live AI Agent takes over the thread — it can inspect my real repositories, run a 3-minute guided tour, or forward a direct message straight to me.",
      reactIdle: "React to this",
      reactDone: "Reacted",
    },
    timeline: [
      { org: "Huawei", detail: "Infrastructure Engineer · Platform PL", period: "2024 — Present", current: true },
      { org: "Subaru R&D", detail: "ADAS Engineer Intern · Detroit, MI", period: "2023 — 2024" },
      { org: "University of Michigan", detail: "M.S. ECE (4.0) & B.S. CS (3.73)", period: "2019 — 2023" },
    ],
    projectsBySlug: {
      "agent-interview": {
        title: "InterviewBuddy",
        eyebrow: "AI INTERVIEW WORKBENCH",
        miniLabel: "Interview Workbench",
        shortSummary:
          "Production AI interview workbench built on a 4-layer acyclic Agent harness, RAG v3 (97.5% Recall@5 / 0.54s), single-PG zero-graph memory (LongMemEval-S 81% / BLIND 100%), 4-language Edge code forensics (28/28, 0 fabricated citations), and 5/5 Watchdog chaos self-healing.",
        homeMeta: "RAG v3 97.5% · Memory 81% · Edge 28/28 · 5/5 Chaos",
        description:
          "A production AI Agent interview workbench unifying RAG v3 hybrid retrieval, zero-graph multi-hop long-term memory, zero-cloud-source four-language Edge code forensics, and chaos-tested Watchdog self-healing on a single PostgreSQL 16 + pgvector engine.",
        highlights: [
          "Production RAG v3 pipeline: 97.5% Recall@5 (95% colloquial paraphrase), 0.54s P50 rerank latency, 100% Faithfulness & abstention on heterogeneous NLI eval",
          "Single-PG zero-graph long-term memory: ORM-decoupled with 3,888-combo DEV Pareto pruning, lifting LongMemEval-S flagship QA 71.0% → 81.0%, cutting multi-hop cost 50.8%, and hitting 100.0% on BLIND & abstention",
          "Zero-cloud-source Edge Agent & chaos resilience: 4-language zero-index AST probing passed 28/28 blind tasks with 182/182 disk-verified citations; 5 chaos drills proved 5/5 Watchdog auto-rollbacks",
          "Hybrid 3-tier routing & repo-wide gates: 97.22% across 108 blind intents (0 adversarial false passes), offline RSI cut TTFT P95 35.1s → 1.39s, and 100% of modules enforced ≤ 550 lines",
        ],
      },
      aidr: {
        title: "AIDR",
        eyebrow: "AI DATA RESILIENCE",
        miniLabel: "AI Data Resilience",
        shortSummary:
          "Derives each Agent's blast radius from live tool-call traces, binding the Agent and its data world into one protection group for atomic Kubernetes recovery.",
        homeMeta: "14 Pods · K8s / OTel",
        description:
          "Data resilience platform built for the AI Agent era: derives each Agent's blast radius from real tool-call traces and binds the Agent and its data world into an atomic protection group.",
        highlights: [
          "Upgrades the protection unit from static volumes to an Agent's live data world via one shared trace graph",
          "Full 14-Pod single-command Kubernetes migration with in-cluster Ascend inference and 357 passing E2E tests",
        ],
      },
      squabble: {
        title: "Squabble",
        eyebrow: "OPEN-SOURCE AGENT WORKBENCH",
        miniLabel: "Investment Workbench",
        shortSummary:
          "Self-hosted multi-agent investment research workbench: bull, bear, and critic debates gated by hard risk rules into versioned 14-section reports and bilingual filings RAG.",
        homeMeta: "Multi-Agent · Electron",
        description:
          "Self-hosted open-source investment research workbench where bull, bear, and critic agents debate holdings behind hard risk gates to produce 14-section reports, versioned memory, and bilingual filings RAG.",
        highlights: [
          "Council approval gates paper-trading execution while preserving both pro and con arguments",
          "Bilingual financial filings RAG with blind reranking raised answer accuracy to 90.55%",
        ],
      },
    },
    projectsPage: {
      title: "Projects",
      lead: "The homepage keeps the story concise; here are the full engineering highlights, stacks, and enterprise infrastructure work.",
      categories: { all: "All", agent: "Agent Apps", infra: "Infrastructure" },
      personalGroup: "Personal & AI Agent Projects",
      enterpriseGroup: "Enterprise Infrastructure (Huawei)",
      readArchive: "Read case study →",
      backHome: "← Back to home",
      work: {
        eyebrow: "ENTERPRISE INFRASTRUCTURE · HUAWEI",
        title: "Huawei OceanProtect / open-eBackup",
        role: "Infrastructure Engineer · Platform PL",
        period: "2024 — Present",
        description:
          "Core infrastructure engineering for Huawei OceanProtect enterprise data protection and its open-source engine open-eBackup, focusing on backend services, Kubernetes foundations, install/deploy/upgrade lifecycles, and middleware provisioning.",
        highlights: [
          "Backend & Kubernetes platform foundations supporting scalable enterprise backup clusters",
          "End-to-end cluster installation, deployment, and zero-drama upgrade pipelines",
          "Containerized middleware provisioning, configuration governance, and delivery automation",
        ],
        linkLabels: ["open-eBackup Repository (GitCode)", "Huawei OceanProtect Product Page"],
      },
    },
    blogPage: {
      title: "Writing",
      lead: "Engineering field notes on AI Agents, offline evaluations, streaming UX, and architecture rebuilds.",
      allFilter: "All",
      backHome: "← Back to home",
    },
    evolutionPage: {
      title: "InterviewBuddy Evolution Log",
      lead: "Not a hand-crafted release changelog—a live lab notebook of how InterviewBuddy reads its own production telemetry, isolates one bottleneck per branch, clears real-LLM blind gates with a cross-family judge, and ships behind an auto-rollback watchdog (mid-run mistakes included).",
      statsAria: "Self-evolution key metric shifts",
      flywheelCaption: "How each cycle runs (zero-blocking production · offline local evolution)",
      filterAria: "Filter by domain",
      showReceipt: "Inspect changed files & real-LLM gate receipt ▾",
      hideReceipt: "Hide changed files & gate receipt ▴",
      gateLabel: "Gate receipt: ",
      rollbackLabel: "Rollback & guard: ",
      viewInterviewBuddy: "InterviewBuddy project archive →",
      backHome: "← Back to home",
    },
    agent: {
      drawerWelcome:
        "Hi! I'm Lueyu's personal Agent assistant (synced with the homepage chat), here to welcome visitors and walk through his projects and code. Ask me to **draw architecture / UML diagrams, inspect live repo code, or compare benchmarks**, paste a **role JD to check fit**, or jump into a **3-minute tour or leave a note** — just ask away!",
      statusThinking: "Thinking…",
      statusActing: "Running tool…",
      statusTyping: "Typing…",
      statusWorking: "Working…",
      statusOnline: "Online · Code / UML / JD Fit",
      msgButton: "Message",
      clearButton: "Clear",
      clearConfirm: "Clear chat history?",
      chips: [
        {
          id: "code",
          icon: "✦",
          label: "Inspect live repo code",
          prompt: "Pick one technically interesting source file from AIDR or Squabble, read it, and explain its core engineering design without navigating away.",
        },
        {
          id: "tour",
          icon: "▶",
          label: "3-min guided tour",
          prompt: "",
        },
        {
          id: "msg",
          icon: "✉",
          label: "Leave a message",
          prompt: "I want to leave a message for Lueyu, please open the message form.",
        },
      ],
      placeholder: "Ask a follow-up, or leave a note…",
      drawerPlaceholder: "Ask anything or inspect repo code…",
      sendLabel: "Send message",
      formTitle: "Leave a message for Lueyu",
      formName: "Name",
      formNamePlaceholder: "Your name (optional)",
      formContact: "Contact",
      formContactPlaceholder: "Email / WeChat / Phone (optional)",
      formBody: "Message",
      formBodyPlaceholder: "What would you like to discuss…",
      formCancel: "Cancel",
      formSubmit: "Send message",
      formSubmitting: "Sending…",
    },
    search: {
      eyebrow: "QUICK FIND",
      title: "Search this site",
      placeholder: "Projects, experience, articles, or tags…",
      closeAria: "Close search",
      resultsHeader: "SEARCH RESULTS",
      exploreHeader: "EXPLORE THE SITE",
      resultCount: (n) => `${n} results`,
      emptyTitle: "No matching results",
      emptyHint: "Try InterviewBuddy, AIDR, React, Python, or fewer keywords.",
      selectKey: "Select",
      openKey: "Open",
      closeKey: "Close",
    },
    error: {
      notFoundBadge: "404 · PAGE NOT FOUND",
      notFoundTitle: "Page not found",
      notFoundDesc: "The link may have moved or been updated. Head back to the homepage to continue.",
      crashBadge: "RUNTIME ERROR",
      crashTitle: "Something went wrong",
      crashDesc: "A fresh deploy or stale cache may have interrupted loading. Reloading usually resolves it.",
      reload: "Reload page",
      backHome: "Back to home",
    },
    footer: {
      copyright: (year) => `© ${year} Lueyu. Built with care.`,
      backToTop: "Back to top ↑",
    },
  },
};

export function getSiteCopy(locale: Locale = ACTIVE_LOCALE): SiteCopy {
  return SITE_COPY[locale];
}
