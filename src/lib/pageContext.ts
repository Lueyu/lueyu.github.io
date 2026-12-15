import type { Locale } from "./locale";

export interface AgentPageContext {
  route: string;
  pageType: "home" | "project" | "projects" | "evolution" | "blog" | "blog_post" | "resume" | "other";
  projectSlug?: "agent-interview" | "aidr" | "squabble";
  projectName?: string;
  defaultRepos: string[];
  blogSlug?: string;
  theme: "night" | "day";
}

export interface ContextualChip {
  id: string;
  label: string;
  prompt: string;
  action?: "tour" | "msg" | "hack";
  variant?: "default" | "showcase";
}

export interface RouteAgentProfile {
  context: AgentPageContext;
  focusLabel: string | null;
  chips: ContextualChip[];
}

export function resolvePageContext(pathname: string, theme: "night" | "day" = "night"): AgentPageContext {
  const cleanPath = (pathname || "/").replace(/\/+$/, "") || "/";

  if (cleanPath === "/") {
    return {
      route: "/",
      pageType: "home",
      defaultRepos: ["careerpilot", "agent-interview", "aidr", "squabble"],
      theme,
    };
  }

  if (
    cleanPath === "/projects/agent-interview" ||
    cleanPath === "/projects/interviewbuddy" ||
    cleanPath === "/projects/careerpilot"
  ) {
    return {
      route: "/projects/agent-interview",
      pageType: "project",
      projectSlug: "agent-interview",
      projectName: "InterviewBuddy",
      defaultRepos: ["agent-interview", "interviewbuddy", "careerpilot"],
      theme,
    };
  }

  if (cleanPath === "/projects/aidr") {
    return {
      route: "/projects/aidr",
      pageType: "project",
      projectSlug: "aidr",
      projectName: "AIDR（AI 数据保护平台）",
      defaultRepos: ["aidr"],
      theme,
    };
  }

  if (cleanPath === "/projects/squabble" || cleanPath === "/projects/daily-portfolio") {
    return {
      route: "/projects/squabble",
      pageType: "project",
      projectSlug: "squabble",
      projectName: "Squabble（多 Agent 投研工作台）",
      defaultRepos: ["squabble"],
      theme,
    };
  }

  if (cleanPath === "/projects") {
    return {
      route: "/projects",
      pageType: "projects",
      defaultRepos: ["careerpilot", "agent-interview", "aidr", "squabble"],
      theme,
    };
  }

  if (cleanPath === "/resume") {
    return {
      route: "/resume",
      pageType: "resume",
      defaultRepos: ["careerpilot", "aidr", "squabble"],
      theme,
    };
  }

  if (cleanPath === "/evolution") {
    return {
      route: "/evolution",
      pageType: "evolution",
      projectSlug: "agent-interview",
      projectName: "InterviewBuddy 自进化系统",
      defaultRepos: ["agent-interview", "interviewbuddy", "careerpilot"],
      theme,
    };
  }

  if (cleanPath === "/blog") {
    return {
      route: "/blog",
      pageType: "blog",
      defaultRepos: ["careerpilot", "aidr", "squabble"],
      theme,
    };
  }

  if (cleanPath.startsWith("/blog/")) {
    const slug = cleanPath.slice("/blog/".length);
    const inferredProject =
      slug.startsWith("interviewbuddy") || slug.startsWith("careerpilot")
        ? {
            projectSlug: "agent-interview" as const,
            projectName: "InterviewBuddy",
            defaultRepos: ["agent-interview", "interviewbuddy", "careerpilot"],
          }
      : slug.includes("aidr")
        ? {
            projectSlug: "aidr" as const,
            projectName: "AIDR",
            defaultRepos: ["aidr"],
          }
        : slug.includes("squabble")
          ? {
              projectSlug: "squabble" as const,
              projectName: "Squabble",
              defaultRepos: ["squabble"],
            }
          : { defaultRepos: ["careerpilot", "aidr", "squabble"] };

    return {
      route: cleanPath,
      pageType: "blog_post",
      blogSlug: slug,
      ...inferredProject,
      theme,
    };
  }

  return {
    route: cleanPath,
    pageType: "other",
    defaultRepos: ["careerpilot", "aidr", "squabble"],
    theme,
  };
}

export function getRouteAgentProfile(
  pathname: string,
  locale: Locale,
  theme: "night" | "day" = "night",
): RouteAgentProfile {
  const context = resolvePageContext(pathname, theme);
  const en = locale === "en";

  if (context.projectSlug === "agent-interview") {
    return {
      context,
      focusLabel: en ? "Focused: InterviewBuddy" : "当前聚焦：InterviewBuddy",
      chips: [
        {
          id: "cp-arch",
          label: en ? "✦ Route diagram & eval table" : "✦ 画路由架构图与评测表",
          prompt:
            "请用可视化卡片帮我讲解 InterviewBuddy 的 RAG v3、双档 Auto 路由架构和改版前后评测对比（97.5% Recall@5 与 19/24 盲测）。",
        },
        {
          id: "cp-code",
          label: en ? "✦ Inspect InterviewBuddy code" : "✦ 翻 InterviewBuddy 源码贴证据卡",
          prompt:
            "翻一下 InterviewBuddy 的真实代码仓库，挑一段最有工程深度的核心实现，并用源码证据卡带我看看。",
        },
        {
          id: "cp-jd",
          label: en ? "✦ AI Agent JD match card" : "✦ 测 AI Agent 岗位匹配度",
          prompt: en
            ? "I'd like to evaluate Lueyu's JD fit for our AI Agent application/platform engineer role."
            : "我想评估 Lueyu 与我们 AI Agent 应用/平台研发岗位的 JD 匹配度。",
        },
      ],
    };
  }

  if (context.projectSlug === "aidr") {
    return {
      context,
      focusLabel: en ? "Focused: AIDR" : "当前聚焦：AIDR",
      chips: [
        {
          id: "hack-agent",
          label: en ? "Hack my agent" : "hack我的agent",
          prompt: "",
          action: "hack",
          variant: "showcase",
        },
        {
          id: "aidr-arch",
          label: en ? "✦ AIDR architecture & KPIs" : "✦ 展示 AIDR 架构图与硬指标",
          prompt:
            "请结合站内 AIDR 原版动态架构图（preset='aidr-architecture'）和核心指标卡，帮我讲清它的爆炸半径与原子恢复设计。",
        },
        {
          id: "aidr-timeline",
          label: en ? "✦ PR #47-50 debugging timeline" : "✦ PR #47-50 排障时间线",
          prompt:
            "用时间线卡片拆解 Lueyu 在 AIDR 中定位并修复的 4 个生产静默失败（PR #47-#50）与零后门 K8s 迁移。",
        },
        {
          id: "aidr-code",
          label: en ? "✦ Inspect AIDR source code" : "✦ 翻 AIDR 仓库核心源码",
          prompt:
            "翻一下 AIDR 的真实仓库代码，找一处保护组、OTel 轨迹或 K8s 部署的关键实现，用源码证据卡讲解。",
        },
      ],
    };
  }

  if (context.projectSlug === "squabble") {
    return {
      context,
      focusLabel: en ? "Focused: Squabble" : "当前聚焦：Squabble",
      chips: [
        {
          id: "sq-arch",
          label: en ? "✦ Debate & risk-gate diagram" : "✦ 画多空辩论与风控链路图",
          prompt:
            "请用架构链路图和核心指标卡，帮我讲解 Squabble 的多空辩论、确定性风控硬门和财报 RAG 评测设计。",
        },
        {
          id: "sq-code",
          label: en ? "✦ Inspect Squabble code" : "✦ 翻 Squabble 仓库源码卡",
          prompt:
            "翻一下 Squabble 的真实仓库代码，挑一段多 Agent 运行时、研究记忆或风控核心逻辑，用源码证据卡带我看看。",
        },
        {
          id: "sq-jd",
          label: en ? "✦ Multi-Agent JD match" : "✦ 测 Multi-Agent 岗位匹配",
          prompt: en
            ? "I'd like to evaluate Lueyu's JD fit for our Multi-Agent Engineer role."
            : "我想结合 Squabble 等项目，评估 Lueyu 与我们 Multi-Agent 工程师岗位的 JD 匹配度。",
        },
      ],
    };
  }

  if (context.pageType === "resume") {
    return {
      context,
      focusLabel: en ? "Focused: Resume & JD Match" : "当前聚焦：简历与岗位匹配",
      chips: [
        {
          id: "res-jd",
          label: en ? "✦ AI Agent JD match card" : "✦ 出 AI Agent 岗位匹配度卡",
          prompt: en
            ? "I'd like to compare Lueyu's resume against our AI Agent / LLM Engineer JD and generate a match card."
            : "我想对照简历评估 Lueyu 与我们 AI Agent / 大模型应用工程师岗位的 JD 匹配度并生成匹配卡。",
        },
        {
          id: "res-metrics",
          label: en ? "✦ Key engineering highlights" : "✦ 量化成果总览卡",
          prompt:
            "用核心指标卡和对比表，帮我快速汇总 Lueyu 在华为基础设施、InterviewBuddy、AIDR 和 Squabble 上的代表性量化成果。",
        },
        {
          id: "res-msg",
          label: en ? "✉ Leave a message" : "✉ 直接约聊 / 留言",
          prompt: "",
          action: "msg",
        },
      ],
    };
  }

  // Home / Projects / Blog default contextual chips (highlighting visual capabilities!)
  return {
    context,
    focusLabel:
      context.pageType === "blog_post" && context.projectName
        ? en
          ? `Focused: ${context.projectName}`
          : `当前聚焦：${context.projectName}`
        : null,
    chips: [
      {
        id: "hack-agent",
        label: en ? "Hack my agent" : "hack我的agent",
        prompt: "",
        action: "hack",
        variant: "showcase",
      },
      {
        id: "home-jd",
        label: en ? "✦ JD match report card" : "✦ 生成 AI Agent 岗位匹配卡",
        prompt: en
          ? "I'd like to evaluate Lueyu's JD fit for our AI Agent Engineer role and generate a match card."
          : "我想评估 Lueyu 与我们 AI Agent 工程师岗位的 JD 匹配度，帮我生成岗位匹配卡。",
      },
      {
        id: "home-code",
        label: en ? "✦ Inspect real repo code" : "✦ 翻真实仓库贴源码卡",
        prompt:
          "从 InterviewBuddy、AIDR 或 Squabble 的真实仓库里挑一个最有工程深度的实现，用源码证据卡带我看看。",
      },
      {
        id: "home-arch",
        label: en ? "✦ Compare projects visually" : "✦ 画架构图 / 对比三大项目",
        prompt:
          "请用对比表和架构卡片帮我一眼看懂 InterviewBuddy、AIDR、Squabble 三个项目分别解决了什么硬核工程问题。",
      },
      {
        id: "tour",
        label: en ? "▶ 3-min interview tour" : "▶ 3 分钟面试官导览",
        prompt: "",
        action: "tour",
      },
      {
        id: "msg",
        label: en ? "✉ Leave a message" : "✉ 给 Lueyu 留言",
        prompt: "",
        action: "msg",
      },
    ],
  };
}
