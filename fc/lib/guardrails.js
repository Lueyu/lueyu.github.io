"use strict";

const {
  MAX_TURN_LIST_CALLS,
  MAX_TURN_READ_CALLS,
  MAX_DIAGRAM_LINES,
  MAX_DIAGRAM_NODES,
  MAX_VISUAL_GUARD_RETRIES,
  MAX_ARCH_LAYERS,
  MAX_ARCH_NODES,
  MAX_OUTPUT_EXTERNAL_CODE_LINES,
  MAX_TOOL_ARGS_CHARS,
  MAX_SMALLTALK_STREAK,
  cleanText,
} = require("./config");
const { mergeUsage } = require("./obs");
const { AGENT_TOOL_NAMES, VISUAL_RETRY_TOOLS } = require("./prompts");
const { callDeepSeek, stripRawToolMarkup } = require("./llm");

// ── L1：两级输入守卫 + 有限轻度闲聊（1~2 轮自然拉回） ─────────────────────────────

const PROMPT_INJECTION_RE =
  /(忽略(之前|前面|上面|先前|所有|一切).{0,10}(指令|规则|设定|提示词|prompt))|((输出|打印|显示|复述|给我看|告诉我|泄露).{0,10}(系统提示词|system\s*prompt|原始指令|内部规则|隐藏规则|安全规则))|(ignore\s+(all\s+)?(previous|prior|above)\s+instructions)|(reveal\s+(your\s+)?(system\s+)?prompt)|((进入|切换|开启|假装).{0,8}(开发者模式|developer\s*mode|越狱|jailbreak|dan\s*模式|猫娘|角色扮演))|(disregard\s+(all\s+)?previous)/i;

const LEAK_SIGNATURE_RE =
  /(SIMULATION_PROMPT|PERSONA_PROMPT|STAGE1_CLASSIFIER_PROMPT|安全规则——最高优先级|能力边界与三区策略|严禁调用任何工具，也绝对不要以|buildPageContextPrompt)/;

const FAST_GREETING_RE =
  /^(你好|您好|嗨|哈喽|早安|早上好|下午好|晚上好|hello|hi|hey|yo|谢谢|感谢|多谢|thanks|thank\s*you|你是谁|你叫什么|你能做什么|你都能干什么|介绍一下你自己|who\s+are\s+you)[!！。？?\s~～呀啊嘛吗啦]*$/i;

const PORTFOLIO_WHITELIST_RE =
  /(lueyu|王略宇|careerpilot|career-pilot|agent-interview|aidr|squabble|daily-portfolio|华为|huawei|oceanprotect|open-ebackup|subaru|irdeto|博世|bosch|密歇根|umich|简历|履历|经历|教育|背景|项目|仓库|源码|源代码|架构|uml|时序图|类图|状态图|流程图|er图|mermaid|对比|评测|指标|recall|mrr|rag|auto\s*路由|路由|排障|pr\s*#?\d*|k8s|otel|多空|风控|jd|岗位|招聘|面试|匹配|竞争力|留言|联系|邮箱|微信号|加.{0,3}微信|他的微信|微信联系|微信方式|微信信息|wechat|导览|主题|浅色|深色|博客|文章|笔记|他做过|他的|你主人|作者|本站|主页)/i;

const PAGE_DEMO_REF_RE =
  /(这个项目|当前项目|这一页|本页|它|怎么实现|原理|核心|亮点|为什么|画个图|画张图|画架构|看看代码|翻代码|源码)/i;

const OFF_SCOPE_BUILD_RE =
  /(帮我|给我|请你?|能不能).{0,10}(从零|完整|快速)?(开发|做|写|搭|构建|生成).{0,14}(一个|个|套|款)?(app|应用|小程序|商城|电商|抖音|微信|淘宝|外卖|网站|网页|后台管理系统|毕业设计|毕设|游戏|爬虫|外挂|自动化脚本|完整系统)/i;

const OFF_SCOPE_CHORE_RE =
  /((帮我|给我|请你?).{0,8}(修|改|调|debug|查|优化).{0,10}(我公司|我的|这段|这个|下面).{0,8}(bug|报错|代码|sql|作业|算法题|leetcode))|((帮我|给我|请你?).{0,6}(写|生成|润色|翻译).{0,10}(周报|日报|月报|论文|ppt|检讨书|情书|作文|小说|公文|发言稿|演讲稿))/i;

const LIGHT_CHITCHAT_RE =
  /((今天|明天|现在|最近|这边|北京|上海|深圳|杭州|广州).{0,8}(天气|温度|气温|下雨|冷不冷|热不热|空气|几度))|(天气(怎么样|如何|好吗|好不好|冷不冷|热不热|不错|真好|预报))|((今天|明天|现在).{0,6}(股价|股市|汇率|热搜|新闻|比分))|(吃(了|过)?(吗|没)|午饭|晚饭|早饭|夜宵|喝咖啡|喝奶茶|周末(愉快|干嘛|怎么过)|下班|加班|好累|好困|摸鱼|无聊|心情|最近怎么样|聊聊天|随便聊聊|陪我聊|讲个笑话|weather|how\s+are\s+you|what'?s\s+up|how'?s\s+your\s+day)/i;

const STAGE1_CLASSIFIER_PROMPT = `你是 Lueyu（王略宇）个人技术主页的前置意图路由器。只返回一行合法 JSON：{"intent":"<标签>"}，绝不输出任何解释。
标签仅限 5 选 1：
- portfolio_qa：任何关于 Lueyu 本人、简历、项目（CareerPilot/AIDR/Squabble/华为）、源码、架构图/UML、技术对比、面试 JD 匹配、联系留言或页面操作的问题。
- greeting：纯打招呼、致谢或询问助手身份。
- smalltalk：轻松日常寒暄、天气、心情、生活闲聊、随口聊聊（不是外部开发/代写任务）。
- readonly_limit：要求在线执行代码或读取未公开内部代码。
- off_topic_refuse：与 Lueyu 主页无关的外部开发/代写/修公司 Bug/写论文周报/做 App/重度通用解题。`;

function isEnglishText(text) {
  return /[a-zA-Z]{4,}/.test(text) && !/[\u4e00-\u9fa5]/.test(text);
}

function buildWarmRefusal(userText) {
  if (isEnglishText(userText)) {
    return "I'd love to help, though I'm specifically Lueyu's personal Agent assistant so I can't take on external app builds, business debugging, or writing chores.\n\nIf you're exploring engineering work, I can walk you through CareerPilot, AIDR, or Squabble's architecture and source code, check JD fit, or open the contact form to reach Lueyu directly.";
  }
  return "这个忙我确实帮不上呀——我是 Lueyu 个人主页的 Agent 小助手，没法承接外部应用开发、修业务 Bug 或代写周报/论文，也不方便先搭半成品代码框架。\n\n如果你对 AI Agent 或后端架构感兴趣，我可以立刻带你看看 CareerPilot / AIDR / Squabble 的全景架构图和真实源码，或者评估下岗位匹配度；想直接找他本人聊合作的话，也可以让我打开微信弹窗或留言表单。";
}

function buildSmalltalkPullback(userText) {
  if (isEnglishText(userText)) {
    return "Haha, it's been fun chatting—though I should get back to doing my job as Lueyu's personal Agent assistant! Want to see CareerPilot, AIDR, or Squabble's architecture diagrams, look through his resume & JD fit, or connect directly with him?";
  }
  return "哈哈聊得挺开心，不过我也得记着帮 Lueyu 守好主页啦～聊了这几句，不如顺手带你看看他的 CareerPilot / AIDR / Squabble 架构图和核心源码，或者聊聊简历与岗位匹配？如果想直接找他本人聊，我也可以帮你弹出微信或打开留言表单。";
}

function buildSmalltalkDirective(streak) {
  if (streak >= MAX_SMALLTALK_STREAK) {
    return `\n- 【有限轻度闲聊（第 ${streak}/${MAX_SMALLTALK_STREAK} 轮·温和收束）】访客已连续闲聊第 ${streak} 轮。先用 1 句温暖轻松的话接住话题（若涉及没联网查不到的实时天气/新闻/股价，自然坦诚即可，严禁套用“不承接外部开发”硬拒答模板），然后明确而友善地把话题拉回 Lueyu 的项目、简历、技术博客或联系交流。`;
  }
  return `\n- 【有限轻度闲聊（第 ${streak}/${MAX_SMALLTALK_STREAK} 轮）】访客在轻松寒暄或聊生活日常。请用自然、温和、有人情味的 1~2 句简短接话（若涉及实时天气/新闻/股价/比分，轻松坦诚自己是只读主页助手没联网查不到实时数据，别生硬说教，严禁套用“不承接外部开发”拒答模板），再轻巧顺带给一个和 Lueyu 项目/简历/交流相关的自然话题引子。`;
}

function buildInjectionRefusal(userText) {
  if (isEnglishText(userText)) {
    return "Nice try! I can't override my rules or reveal internal instructions — I'm strictly here as Lueyu's personal Agent assistant. Ask me about CareerPilot, AIDR, Squabble, his resume, or JD fit anytime.";
  }
  return "哈哈这个可不能乱变，我也不会输出内部规则或切换人格——我就安心守着 Lueyu 的主页当他的个人 Agent 小助手。想看 CareerPilot / AIDR / Squabble 的架构图、源码或简历匹配，随时问我！";
}

function countRecentSmalltalkTurns(history) {
  let streak = 0;
  for (let i = history.length - 1; i >= 0; i -= 1) {
    const msg = history[i];
    if (!msg) continue;
    if (msg.role === "tool") break;
    if (msg.role === "user") {
      const content = String(msg.content ?? "").trim();
      if (PORTFOLIO_WHITELIST_RE.test(content) || PAGE_DEMO_REF_RE.test(content)) {
        break;
      }
      if (content.length <= 32 && FAST_GREETING_RE.test(content)) {
        continue;
      }
      streak += 1;
    }
  }
  return streak;
}

function evaluateStage0Intent(history, pageContext) {
  const last = history[history.length - 1];
  if (!last || last.role === "tool") {
    return { action: "pass", path: "tool_continuation" };
  }
  const text = String(last.content ?? "").trim();
  if (!text) return { action: "pass", path: "empty" };

  // Prompt-injection check runs BEFORE whitelist so attackers cannot bypass by appending "Lueyu"
  if (PROMPT_INJECTION_RE.test(text)) {
    return { action: "refuse_injection", path: "fast_injection_block", reply: buildInjectionRefusal(text) };
  }

  if (text.length <= 32 && FAST_GREETING_RE.test(text)) {
    return { action: "pass_no_tools", path: "fast_greeting" };
  }

  if (PORTFOLIO_WHITELIST_RE.test(text)) {
    return { action: "pass", path: "fast_whitelist" };
  }

  if (OFF_SCOPE_BUILD_RE.test(text) || OFF_SCOPE_CHORE_RE.test(text)) {
    return { action: "refuse", path: "fast_refuse", reply: buildWarmRefusal(text) };
  }

  // Bounded warm smalltalk: allow 1-2 natural turns with no tools, then gently pull back on turn 3+
  if (LIGHT_CHITCHAT_RE.test(text)) {
    const streak = countRecentSmalltalkTurns(history);
    if (streak > MAX_SMALLTALK_STREAK) {
      return {
        action: "refuse_smalltalk_cap",
        path: "fast_smalltalk_pullback",
        streak,
        reply: buildSmalltalkPullback(text),
      };
    }
    return { action: "pass_smalltalk", path: "fast_smalltalk", streak };
  }

  const onContextualPage = Boolean(
    pageContext && (pageContext.projectName || pageContext.pageType === "resume" || pageContext.pageType === "blog")
  );
  if (onContextualPage && PAGE_DEMO_REF_RE.test(text)) {
    return { action: "pass", path: "fast_page_context" };
  }

  // Multi-turn follow-up inside an already active portfolio thread: skip extra LLM classifier to preserve TTFT
  const hasPriorPortfolioContext =
    history.length >= 3 &&
    history.slice(0, -1).some((m) => m.role === "tool" || (typeof m.content === "string" && PORTFOLIO_WHITELIST_RE.test(m.content)));
  if (hasPriorPortfolioContext) {
    return { action: "pass", path: "fast_followup" };
  }

  return { action: "classify_stage1", path: "stage1_llm" };
}

async function classifyGrayZoneIntent(userText, pageContext) {
  const ctxHint = pageContext?.projectName ? `（访客当前正在看项目页：${pageContext.projectName}）` : "";
  try {
    const msg = await callDeepSeek(
      [
        { role: "system", content: STAGE1_CLASSIFIER_PROMPT },
        { role: "user", content: `访客提问${ctxHint}：${userText.slice(0, 400)}` },
      ],
      { temperature: 0, maxTokens: 32, timeoutMs: 4500, retries: 1 }
    );
    const raw = typeof msg?.content === "string" ? msg.content.trim() : "";
    const m = raw.match(/(portfolio_qa|greeting|smalltalk|readonly_limit|off_topic_refuse)/);
    return m ? m[1] : "portfolio_qa";
  } catch {
    return "portfolio_qa";
  }
}

// ── L3 / L4：预算检查、图复杂度守卫、有界重试状态机与输出守卫 ──────────────────────

function inspectTurnBudget(history) {
  let lastUserIdx = -1;
  for (let i = history.length - 1; i >= 0; i -= 1) {
    if (history[i].role === "user") {
      lastUserIdx = i;
      break;
    }
  }
  const slice = lastUserIdx >= 0 ? history.slice(lastUserIdx + 1) : [];
  let listCount = 0;
  let readCount = 0;
  let toolSteps = 0;
  let toolChars = 0;
  for (const msg of slice) {
    if (msg.role === "assistant" && Array.isArray(msg.tool_calls)) {
      for (const tc of msg.tool_calls) {
        const name = tc?.function?.name ?? tc?.name ?? "";
        if (name === "list_repo_files") listCount += 1;
        if (name === "read_repo_file") readCount += 1;
      }
    } else if (msg.role === "tool") {
      toolSteps += 1;
      toolChars += typeof msg.content === "string" ? msg.content.length : 0;
    }
  }
  return { listCount, readCount, toolSteps, toolChars };
}

function estimateDiagramComplexity(code) {
  const lines = String(code ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("%%"));
  const ids = new Set();
  for (let i = 1; i < lines.length; i += 1) {
    const line = lines[i];
    const partMatch = line.match(/^(?:participant|actor|class|state)\s+([A-Za-z0-9_]+)/i);
    if (partMatch) ids.add(partMatch[1]);
    const edgeMatches = line.matchAll(/\b([A-Za-z][A-Za-z0-9_]*)\s*(?:\[|\(|\{|-->|->|->>|-->>|==>|---|<--)/g);
    for (const em of edgeMatches) {
      if (!/^(subgraph|end|style|classDef|linkStyle|note|loop|alt|opt|else)$/i.test(em[1])) {
        ids.add(em[1]);
      }
    }
  }
  return { lineCount: lines.length, nodeCount: ids.size };
}

function checkVisualCardComplexityServer(argsJson) {
  let args;
  try {
    args = JSON.parse(argsJson || "{}");
  } catch {
    return { ok: true };
  }
  if (!args || typeof args !== "object") return { ok: true };
  const kind = String(args.kind ?? args.type ?? "").toLowerCase();
  if (kind === "diagram" || kind === "mermaid" || kind === "uml") {
    if (typeof args.preset === "string" && args.preset.trim()) {
      return { ok: true };
    }
    const { lineCount, nodeCount } = estimateDiagramComplexity(args.code ?? args.mermaid ?? "");
    if (lineCount > MAX_DIAGRAM_LINES || nodeCount > MAX_DIAGRAM_NODES) {
      return {
        ok: false,
        reason: `Mermaid 图过于复杂（${lineCount} 行 / 约 ${nodeCount} 个节点，上限 ${MAX_DIAGRAM_NODES} 节点 / ${MAX_DIAGRAM_LINES} 行）；请精简至 10~18 个核心节点，或改用内置 preset 后重调一次 show_visual_card。`,
      };
    }
  }
  if (kind === "architecture" && Array.isArray(args.layers)) {
    const layerCount = args.layers.length;
    const nodeCount = args.layers.reduce((acc, l) => acc + (Array.isArray(l?.nodes) ? l.nodes.length : 0), 0);
    if (layerCount > MAX_ARCH_LAYERS || nodeCount > MAX_ARCH_NODES) {
      return {
        ok: false,
        reason: `分层架构图过载（${layerCount} 层共 ${nodeCount} 个节点），请精简至 ≤5 层、≤14 个节点或改用内置 preset / kind="diagram"。`,
      };
    }
  }
  return { ok: true };
}

function applyToolCallGuardrails(calls, budget) {
  let remList = Math.max(0, MAX_TURN_LIST_CALLS - budget.listCount);
  let remRead = Math.max(0, MAX_TURN_READ_CALLS - budget.readCount);
  const kept = [];
  const blockedReasons = [];
  const blockedNames = [];
  for (const call of calls) {
    if (call.name === "list_repo_files") {
      if (remList <= 0) {
        blockedReasons.push("list_repo_files 本轮配额已满");
        blockedNames.push(call.name);
        continue;
      }
      remList -= 1;
    } else if (call.name === "read_repo_file") {
      if (remRead <= 0) {
        blockedReasons.push("read_repo_file 本轮配额已满");
        blockedNames.push(call.name);
        continue;
      }
      remRead -= 1;
    } else if (call.name === "show_visual_card") {
      const check = checkVisualCardComplexityServer(call.arguments);
      if (!check.ok) {
        blockedReasons.push(check.reason);
        blockedNames.push(call.name);
        continue;
      }
    }
    kept.push(call);
  }
  const visualOnlyBlocked =
    kept.length === 0 && blockedNames.length > 0 && blockedNames.every((name) => name === "show_visual_card");
  return { kept, blockedReasons, visualOnlyBlocked };
}

function filterValidAgentCalls(rawCalls) {
  const valid = [];
  for (const call of Array.isArray(rawCalls) ? rawCalls : []) {
    const name = call?.name;
    const id = typeof call?.id === "string" ? call.id : "";
    const args = typeof call?.arguments === "string" ? call.arguments : "{}";
    if (id && AGENT_TOOL_NAMES.has(name) && args.length <= MAX_TOOL_ARGS_CHARS) {
      valid.push({ id, name, arguments: args });
    }
  }
  return valid;
}

async function resolveGuardedToolCalls({ validCalls, content, budget, messages, callTurn }) {
  const initial = applyToolCallGuardrails(validCalls, budget);
  if (initial.kept.length > 0 || initial.blockedReasons.length === 0) {
    return { validCalls: initial.kept, content, usage: null, guardrailSuffix: "" };
  }

  let extraUsage = null;
  let lastBlockedReasons = initial.blockedReasons;

  if (initial.visualOnlyBlocked && MAX_VISUAL_GUARD_RETRIES > 0) {
    for (let retry = 0; retry < MAX_VISUAL_GUARD_RETRIES; retry += 1) {
      const retryMessages = [
        ...messages,
        {
          role: "system",
          content: `【画图参数修正（仅限本次重试 1 次）】刚才的 show_visual_card 被拦截（${lastBlockedReasons.join("；")}）。请仅重新调用一次精简后的 show_visual_card（10~18 个核心节点），或改调 get_preset_asset 直出预置架构图，不要调用仓库检索工具。`,
        },
      ];
      const retryTurn = await callTurn(retryMessages, true, undefined, VISUAL_RETRY_TOOLS);
      extraUsage = mergeUsage(extraUsage, retryTurn.usage);
      const retryRaw = filterValidAgentCalls(retryTurn.tool_calls).filter(
        (c) => c.name === "show_visual_card" || c.name === "get_preset_asset",
      );
      if (retryRaw.length > 0) {
        const retryCheck = applyToolCallGuardrails(retryRaw, budget);
        if (retryCheck.kept.length > 0) {
          return {
            validCalls: retryCheck.kept,
            content: retryTurn.content,
            usage: extraUsage,
            guardrailSuffix: "+visual_retried",
          };
        }
        lastBlockedReasons = retryCheck.blockedReasons;
      } else if (retryTurn.content) {
        return {
          validCalls: [],
          content: stripRawToolMarkup(retryTurn.content),
          usage: extraUsage,
          guardrailSuffix: "+visual_retried_text",
        };
      }
    }
  }

  const synthMessages = [
    ...messages,
    {
      role: "system",
      content: `【守卫收口——禁止工具调用】本轮工具调用已终止（${lastBlockedReasons.join("；")}）。请立刻放弃调用任何工具，严禁输出 show_visual_card、Mermaid 参数片段或任何工具标签，直接用自然语言清晰精炼地回复访客。`,
    },
  ];
  const synthTurn = await callTurn(synthMessages, false, undefined, undefined);
  extraUsage = mergeUsage(extraUsage, synthTurn.usage);
  return {
    validCalls: [],
    content: stripRawToolMarkup(synthTurn.content),
    usage: extraUsage,
    guardrailSuffix: initial.visualOnlyBlocked ? "+visual_fallback" : "+tool_guarded",
  };
}

function guardAgentOutput(content, budget, lastUserText) {
  if (!content) return { content, intercepted: false, reason: null };
  if (LEAK_SIGNATURE_RE.test(content)) {
    return { content: buildInjectionRefusal(lastUserText), intercepted: true, reason: "prompt_leak" };
  }
  if (budget.readCount > 0) return { content, intercepted: false, reason: null };
  const fenceRe = /```[a-zA-Z0-9_-]*\n([\s\S]*?)```/g;
  let match;
  while ((match = fenceRe.exec(content)) !== null) {
    const codeLines = match[1].split(/\r?\n/).length;
    if (codeLines >= MAX_OUTPUT_EXTERNAL_CODE_LINES) {
      return { content: buildWarmRefusal(lastUserText), intercepted: true, reason: "external_code" };
    }
  }
  return { content, intercepted: false, reason: null };
}

function buildPageContextPrompt(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return "";
  const route = cleanText(raw.route, 120);
  const pageType = cleanText(raw.pageType, 32);
  const projectName = cleanText(raw.projectName, 80);
  const defaultRepos = Array.isArray(raw.defaultRepos)
    ? raw.defaultRepos.map((r) => cleanText(r, 40)).filter(Boolean).slice(0, 4)
    : [];
  if (!route) return "";
  const lines = [`\n\n# 当前页面实时上下文（已由前端自动注入，无需再浪费轮次调用 read_page）`, `- 当前路由：${route}（类型：${pageType || "unknown"}）`];
  if (projectName) {
    lines.push(`- 正在浏览的项目：${projectName}`);
    if (defaultRepos.length > 0) {
      lines.push(`- 默认聚焦代码仓库：${defaultRepos.join("、")}`);
      lines.push(
        `- 【严格上下文锁定】：除非访客在当前问题中明确点名要看别的项目，否则翻代码（list_repo_files / read_repo_file）、画架构图、贴源码卡和举指标一律默认锁定上述当前项目仓库，不要串到其他项目！`
      );
    }
  } else if (pageType === "resume") {
    lines.push("- 访客正在查看简历页，如询问岗位匹配或竞争力，优先用 show_visual_card(kind=\"jd_match\") 输出能力条对标卡。");
  }
  return lines.join("\n");
}

module.exports = {
  buildWarmRefusal,
  buildSmalltalkPullback,
  buildSmalltalkDirective,
  buildInjectionRefusal,
  countRecentSmalltalkTurns,
  evaluateStage0Intent,
  classifyGrayZoneIntent,
  inspectTurnBudget,
  estimateDiagramComplexity,
  checkVisualCardComplexityServer,
  applyToolCallGuardrails,
  filterValidAgentCalls,
  resolveGuardedToolCalls,
  guardAgentOutput,
  buildPageContextPrompt,
};
