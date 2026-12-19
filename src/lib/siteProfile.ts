export interface FeaturedProject {
  number: string;
  slug: string;
  eyebrow: string;
  title: string;
  formerTitle?: string;
  role: string;
  shortSummary: string;
  homeMeta: string;
  description: string;
  highlights: string[];
  details: string;
  tags: string[];
  color: "red" | "green" | "blue";
}

export interface ExternalLinkItem {
  label: string;
  href: string;
}

export interface WorkProject {
  id: string;
  eyebrow: string;
  title: string;
  role: string;
  period: string;
  description: string;
  highlights: string[];
  tags: string[];
  links: ExternalLinkItem[];
}

export interface ExperienceEntry {
  period: string;
  company: string;
  title: string;
  description: string;
  tags: string[];
}

export const FEATURED_PROJECTS: FeaturedProject[] = [
  {
    number: "01",
    slug: "agent-interview",
    eyebrow: "AI INTERVIEW WORKBENCH",
    title: "InterviewBuddy",
    role: "FLAGSHIP PROJECT",
    shortSummary:
      "围绕四层无环 Agent 内核、RAG v3 混合检索、单库零图库长期记忆与零源码上云端侧取证构建的面试准备系统：RAG v3 97.5% 召回 / 0.54s 精排、LongMemEval-S 81% / BLIND 100%、四语言端侧取证 28/28 零伪造与看门狗 5/5 混沌自愈。",
    homeMeta: "RAG v3 97.5% · 长期记忆 81% · 端侧取证 28/28 · 混沌自愈",
    description:
      "围绕四层无环原生 Agent Harness、RAG v3 生产级混合检索、单库零图库长期记忆与端侧零索引代码取证构建的生产级面试准备系统：覆盖 8 大主题 161 道结构化题卡与全链路作答证据账本，将混合路由、多跳长期记忆、零源码上云取证与混沌看门狗自愈收敛在同一套单库 PostgreSQL 16 + pgvector 底座上。",
    highlights: [
      "RAG v3 检索与忠实生成闭环：100 题零水分盲测 Recall@5 达 97.5%（口语改写 95%）、精排 P50 压至 0.54s、异构裁判 Faithfulness 与拒答均达 100%",
      "单库零图库长期记忆与多跳推理：零 ORM 解耦 + 3,888 组 DEV 消融剪枝，LongMemEval-S 旗舰 QA 从 71.0% 升至 81.0%、多跳推理费用 -50.8%、BLIND 盲测与越界拒答 100.0%",
      "零源码上云端侧取证与混沌自愈：四语言零索引 AST 骨架探测达成 28/28 旗舰盲测全过与 182/182 引用磁盘校验零伪造；5 项商用混沌故障注入验证看门狗 5/5 自动回滚",
      "三级混合路由与全仓工程门禁：108 题盲测 97.22% 准、对抗否定 0 误通关，离线 RSI 飞轮将线上 TTFT P95 从 35.1s 压至 1.39s，全服务端与 CLI 模块 100% ≤ 550 行零豁免",
    ],
    details:
      "覆盖 RAG、工具调用（MCP）、上下文与长期记忆、评测、系统设计、算法、业务与推理八条线；从早期纯题库演进为以四层无环 Agent Harness、RAG v3、零图库多跳记忆、四语言零索引端侧取证与 5 项混沌看门狗自愈为核心的生产级面试准备系统，并配备 PG 原生分位下推、严格 CSP / DOMPurify 与真实 Chromium 流式 E2E 门禁。",
    tags: ["RAG V3", "LONG-TERM MEMORY", "EDGE AGENT", "CHAOS & EVAL"],
    color: "blue",
  },
  {
    number: "02",
    slug: "aidr",
    eyebrow: "AI DATA RESILIENCE",
    title: "AIDR",
    role: "DEEP CONTRIBUTOR",
    shortSummary:
      "从真实工具调用图推导 Agent 的爆炸半径，把 Agent 与其数据世界绑定成保护组，实现单命令 K8s 部署与原子恢复。",
    homeMeta: "14 Pod · K8s / OTel",
    description:
      "面向 AI 智能体时代的数据保护平台：从真实的工具调用行为推导每个 Agent 的爆炸半径，把 Agent 与它的数据世界绑成一个保护组，原子恢复。",
    highlights: [
      "保护单位从存储对象升级为 Agent 的数据世界，观测与保护共享同一张图",
      "14 Pod 全栈单命令迁入 Kubernetes，集群内昇腾推理与 357 项 E2E 全通",
    ],
    details:
      "传统备份看得见数据库与卷，看不见 Agent 的数据世界。AIDR 把工具调用图当作依赖关系的唯一真相源，观测（OpenTelemetry / Langfuse）与保护共享同一张图，备份引擎可插拔——企业存储与开源 restic 走同一套四端点契约；整套栈（含 vLLM · 昇腾 Ascend910B 的集群内推理）单命令部署进 Kubernetes，14 个 Pod 全栈自包含。",
    tags: ["OTEL", "LANGFUSE", "RESTIC", "K8S"],
    color: "red",
  },
  {
    number: "03",
    slug: "squabble",
    eyebrow: "OPEN-SOURCE AGENT WORKBENCH",
    title: "Squabble",
    role: "INDEPENDENT PROJECT",
    shortSummary:
      "自托管多 Agent 投研工作台：多空与批评者辩论经风控硬门沉淀为 14 节研报与版本化记忆，内置双语财报 RAG 检索。",
    homeMeta: "Multi-Agent · Electron",
    description:
      "自托管的开源投资研究工作台：多头、空头与批评者围绕持仓辩论，风控规则作为硬门，产出正反论点完整保留的 14 节研报与版本化研究记忆，模拟盘只执行你确认过的策略。",
    highlights: [
      "多空辩论、批评者与风控硬门沉淀为 14 节研报与版本化研究记忆",
      "投委会（Council）审批候选策略，财报资料库盲重排将答案正确性提至 90.55%",
    ],
    details:
      "美股、港股与 A 股持仓管理，内置多币种折算；投资理事会（Council）7 种成员模板、2–6 人辩论，结论经投委会审批后进模拟盘；财报资料库用双语证据段落排序回答引用问题，缺项自动回退 SEC EDGAR；可接入本地 CLI 研究 Agent（Codex、Claude Code 等）与外部 MCP 助手；桌面版内置 PostgreSQL，Docker 一键自托管，零埋点。",
    tags: ["REACT", "NESTJS", "POSTGRES", "ELECTRON"],
    color: "green",
  },
];

/**
 * Enterprise / company infrastructure projects shown ONLY on /projects and /resume.
 * Intentionally excluded from the Homepage (/) per owner preference.
 */
export const WORK_PROJECTS: WorkProject[] = [
  {
    id: "open-ebackup-oceanprotect",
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
    tags: ["KUBERNETES", "BACKEND", "INSTALL / UPGRADE", "MIDDLEWARE", "C++"],
    links: [
      { label: "open-eBackup 开源仓库 (GitCode)", href: "https://gitcode.com/eBackup/open-eBackup" },
      { label: "Huawei OceanProtect 产品页", href: "https://e.huawei.com/cn/products/storage/oceanprotect" },
    ],
  },
];

export const OTHER_EXPERIENCE: ExperienceEntry[] = [
  {
    period: "2024 — NOW",
    company: "Huawei",
    title: "Infrastructure & Automation",
    description:
      "参与智能数据存储与数据保护基础设施研发（后端与 Kubernetes、安装部署升级链路、中间件供应与测试自动化），担任基础平台 PL。",
    tags: ["KUBERNETES", "C++", "AUTOMATION"],
  },
  {
    period: "2023 — 2024",
    company: "Subaru R&D",
    title: "Driver Research Platform · Intern",
    description:
      "构建数据与访问密集型云应用，结合视觉、文本与驾驶模拟进行用户意图分析，支持研究决策。",
    tags: ["PYTHON", "OPENCV", "REACT", "DJANGO"],
  },
  {
    period: "2022 — 2023",
    company: "Earlier Work",
    title: "Internships & Research",
    description:
      "在 Irdeto、CryoHub 与研究实验室完成自动化测试、全栈数据工具及机器学习相关项目。",
    tags: ["APPIUM", "FULL-STACK", "ML"],
  },
];

export const HOME_SECTIONS = [
  { id: "home", title: "HERO" },
  { id: "work", title: "WORK" },
  { id: "experience", title: "EXPERIENCE" },
  { id: "blog", title: "BLOG" },
  { id: "contact", title: "CONTACT" },
] as const;

export type HomeSectionId = (typeof HOME_SECTIONS)[number]["id"];

export const PROJECT_SLUGS = FEATURED_PROJECTS.map((project) => project.slug);

const PROFILE_SUMMARY = {
  name: "Lueyu",
  role: "程序员，专注 AI Agent 与系统工程",
  current: "Huawei · 工程师A / 基础平台 PL（2024 至今）",
  previous: "Subaru R&D · Driver Research Platform（2023–2024）",
  focus: [
    "Agent 规划、工具调用与多智能体协作",
    "真实业务场景的软件工程实践与系统思考",
    "Kubernetes 基础设施、安装部署升级与中间件供应",
  ],
  based: "China",
};

const PROFILE_SKILLS = [
  "AI Agent：规划 / 工具调用 / 多智能体协作",
  "LLM 集成、路由与离线评测",
  "TypeScript · React · Node · NestJS",
  "Python · OpenCV · Django",
  "Kubernetes · 安装部署升级 · 中间件供应 · CI/CD",
  "可观测性：OpenTelemetry · Langfuse",
];

export const SITE_CONTACT = {
  email: "lueyuwang@gmail.com",
  academicEmail: "lueyuw@umich.edu",
  githubUrl: "https://github.com/Lueyu",
  linkedinUrl: "https://www.linkedin.com/in/brian-wang-a8132b154/",
  wechatId: "w13361862255",
} as const;

const PROFILE_CONTACT = {
  email: SITE_CONTACT.email,
  academicEmail: SITE_CONTACT.academicEmail,
  github: SITE_CONTACT.githubUrl,
  linkedin: SITE_CONTACT.linkedinUrl,
  wechat: "主页 #contact 区块公开提供「微信 WeChat」弹窗查看与一键复制（请调用 open_wechat 帮访客定位并打开弹窗，不要在文本中猜测或凭空编造微信号）",
  messageForm: "首页底部对话栏或顶栏 Agent 中的留言表单（调用 show_message_form 打开，由我帮你转交）",
};

const PROFILE_FIELDS = ["summary", "projects", "experience", "skills", "contact", "all"] as const;
export type ProfileField = (typeof PROFILE_FIELDS)[number];

function projectBrief(project: FeaturedProject) {
  return {
    slug: project.slug,
    page: `/projects/${project.slug}`,
    title: project.title,
    role: project.role,
    description: project.description,
    highlights: project.highlights,
    tags: project.tags,
  };
}

export function getProfile(field: string): { ok: boolean; summary: string; data?: unknown } {
  if (!PROFILE_FIELDS.includes(field as ProfileField)) {
    return { ok: false, summary: `unknown field: ${field}`, data: { error: "unknown field", fields: PROFILE_FIELDS } };
  }
  let data: unknown;
  switch (field) {
    case "summary":
      data = PROFILE_SUMMARY;
      break;
    case "projects":
      data = [...FEATURED_PROJECTS.map(projectBrief), ...WORK_PROJECTS];
      break;
    case "experience":
      data = OTHER_EXPERIENCE;
      break;
    case "skills":
      data = PROFILE_SKILLS;
      break;
    case "contact":
      data = PROFILE_CONTACT;
      break;
    default:
      data = {
        summary: PROFILE_SUMMARY,
        projects: [...FEATURED_PROJECTS.map(projectBrief), ...WORK_PROJECTS],
        experience: OTHER_EXPERIENCE,
        skills: PROFILE_SKILLS,
        contact: PROFILE_CONTACT,
      };
  }
  return { ok: true, summary: `profile: ${field}`, data };
}
