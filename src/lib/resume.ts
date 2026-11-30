import { FEATURED_PROJECTS, WORK_PROJECTS, type ExternalLinkItem } from "./siteProfile"

export const RESUME_META = {
  name: "王略宇",
  role: "AI Agent & Systems Engineer",
  roleNote: "工程师A · 基础平台 PL · 华为",
  location: "底特律 → 中国",
  email: "lueyuw@umich.edu",
  site: "https://lueyu.github.io",
  pdfPath: "/resume/lueyu-resume.pdf",
  updated: "2026-11",
}

export const RESUME_SUMMARY =
  "专注 AI Agent、系统工程与云原生基础设施。密歇根大学电子与计算机工程硕士（GPA 4.0），计算机科学本科（GPA 3.73）。目前在华为从事 OceanProtect / open-eBackup 数据保护基础设施研发（后端与 Kubernetes、安装部署升级链路、中间件供应），曾在斯巴鲁研究院开发计算机视觉与全栈工具，在 Irdeto、博世及密歇根大学实验室参与自动化测试、智能应用与安全研究。"

export const RESUME_EDUCATION = [
  {
    school: "密歇根大学安娜堡分校",
    degree: "电子与计算机工程 · 硕士",
    gpa: "4.0",
    period: "2022.09 — 2023.12",
    fullTime: true,
  },
  {
    school: "密歇根大学安娜堡分校",
    degree: "计算机科学 · 本科",
    gpa: "3.73",
    period: "2019.09 — 2022.04",
    fullTime: true,
  },
]

export interface ResumeExperienceItem {
  company: string
  title: string
  internship?: boolean
  location: string
  period: string
  current: boolean
  points: string[]
  tags: string[]
  links?: ExternalLinkItem[]
}

export const RESUME_EXPERIENCE: ResumeExperienceItem[] = [
  {
    company: "Huawei · 华为",
    title: "工程师A · 基础平台 PL",
    internship: false,
    location: "",
    period: "2024 — 至今",
    current: true,
    points: [
      "参与华为企业级数据保护产品 OceanProtect 及其开源备份软件 open-eBackup 的基础设施研发，聚焦后端服务与 Kubernetes 集群底座",
      "负责产品安装、部署与平滑升级全链路工程化建设，以及核心中间件的容器化供应与配置治理",
      "负责测试自动化基础设施、CI/CD 构建交付链路与团队协作落地",
    ],
    tags: ["KUBERNETES", "BACKEND", "INSTALL / UPGRADE", "MIDDLEWARE", "C++", "AUTOMATION"],
    links: [
      { label: "open-eBackup (GitCode)", href: "https://gitcode.com/eBackup/open-eBackup" },
      { label: "Huawei OceanProtect", href: "https://e.huawei.com/cn/products/storage/oceanprotect" },
    ],
  },
  {
    company: "Subaru Research and Development, Inc.",
    title: "ADAS 工程师",
    internship: true,
    location: "底特律，密歇根",
    period: "2023 — 2024",
    current: false,
    points: [
      "智能车门设计：运用计算机视觉开发自动开关车门功能，实现人脸识别、低光照增强、面部对齐和眼球追踪（OpenCV, Pygaze, Docker）",
      "红外摄像头研究：低光照路况数据收集与大数据预处理，成功训练低光照条件下的神经网络（OpenCV, Matlab, Python）",
      "测试车辆预约软件：React + Django 前后端，JWT 鉴权",
      "Android Automotive 研究：开发自定义 Android Automotive 车机模拟器",
    ],
    tags: ["OPENCV", "REACT", "DJANGO", "DOCKER"],
  },
  {
    company: "Irdeto USA, Inc.",
    title: "软件工程师",
    internship: true,
    location: "底特律，密歇根",
    period: "2023.01 — 2023.04",
    current: false,
    points: [
      "为 UPS Keystone Fleet 项目开发端到端自动化测试（Appium + Selenium，覆盖嵌入式硬件、iOS/Android、Web）",
      "设计效用函数与压力测试工具（并发编程）",
    ],
    tags: ["APPIUM", "SELENIUM", "并发编程"],
  },
  {
    company: "博世中国",
    title: "软件工程师",
    internship: true,
    location: "上海",
    period: "2021.05 — 2021.08",
    current: false,
    points: [
      "博世 500+ 人财务部门 Q&A 机器人前端管理系统与 NLP 语义训练前端（Vue, MDN Web API）",
      "Q&A 机器人后端：Flask + Python，添加表情发送、语言识别等功能",
      "部门新版网页开发与日常更新（Nginx）",
    ],
    tags: ["VUE", "FLASK", "PYTHON", "NGINX"],
  },
  {
    company: "密歇根大学安全云制造实验室",
    title: "研究助理",
    internship: true,
    location: "安娜堡，密歇根",
    period: "2020.01 — 2021.01",
    current: false,
    points: [
      "大数据处理与异常检测：Java + Apache Spark 处理机床大数据并发现异常",
      "安全测试开发：自动生成 EN/IP 包模糊测试 PLC 程序，检测 DDoS 漏洞（Python, Boofuzz）",
    ],
    tags: ["JAVA", "SPARK", "BOOFUZZ"],
  },
]

export interface ResumeProject {
  name: string
  role: string
  period: string
  current: boolean
  href?: string
  links?: ExternalLinkItem[]
  points: string[]
  tags: string[]
}

export const RESUME_PROJECTS: ResumeProject[] = [
  ...FEATURED_PROJECTS.map((project) => ({
    name: project.formerTitle ? `${project.title}（${project.formerTitle}）` : project.title,
    role: project.slug === "aidr" ? "深度参与" : "独立项目",
    period: "进行中",
    current: true,
    href: `/projects/${project.slug}`,
    points: [project.description, ...project.highlights],
    tags: project.tags,
  })),
  ...WORK_PROJECTS.map((project) => ({
    name: project.title,
    role: project.role,
    period: project.period,
    current: true,
    links: project.links,
    points: [project.description, ...project.highlights],
    tags: project.tags,
  })),
  {
    name: "密歇根大学生命科学研究院 Cianfrocco 实验室",
    role: "软件开发",
    period: "2022.11 — 2023.01",
    current: false,
    points: [
      "构建全栈 SaaS GUI 处理低温电子显微镜数据（React, Material Design）",
      "实现用户登录、yaml 解析器与数据可视化（React, Node.js）",
      "编写部署与新功能文档，促进组内高效开发",
    ],
    tags: ["REACT", "NODE.JS", "CRYO-EM"],
  },
]

export const RESUME_SKILLS = [
  "编程语言：Python · C++ · TypeScript · Java · Go · SQL",
  "AI 与工程：AI Agent 编排 · RAG 与离线评测 · OpenTelemetry · Langfuse · MCP",
  "云原生与框架：Kubernetes · Docker · 安装部署升级 · 中间件供应 · React · NestJS · Django · Flask",
  "语言：普通话（母语）· 英语 · 日语（JLPT N2）",
]

export const RESUME_HONORS = [
  { name: "华为质量之星", organization: "华为", year: "2025" },
  { name: "华为明日之星", organization: "华为", year: "2024" },
  { name: "Ingersoll Prize", organization: "University of Wisconsin", year: "2019" },
]
