"use strict";

const http = require("node:http");
const crypto = require("node:crypto");

const {
  CHAT_DAILY_LIMIT,
  MESSAGE_DAILY_LIMIT,
  TOOL_DAILY_LIMIT,
  SMALLTALK_MAX_TOKENS,
  MAX_TURN_LIST_CALLS,
  MAX_TURN_READ_CALLS,
  MAX_TURN_TOOL_ROUNDS,
  MAX_TURN_TOOL_STEPS,
  MAX_TURN_TOOL_CHARS,
  MAX_SMALLTALK_STREAK,
  REPO_SLUGS,
  corsHeaders,
  sendJson,
  readBody,
  clientIp,
  ipHashPrefix,
  consume,
  remaining,
  cleanText,
  cleanAgentText,
  normalizeHistory,
} = require("./lib/config");

const {
  obsState,
  syncObsDay,
  checkGlobalBudget,
  mergeUsage,
  hashIp,
  scrubPii,
  emitObsLog,
  getMetricsSnapshot,
  isCacheEligibleQuery,
  makeResponseCacheKey,
  getCachedAgentResponse,
  setCachedAgentResponse,
  isCacheableTurnPayload,
  createSseResponder,
} = require("./lib/obs");

const {
  SIMULATION_PROMPT,
  PERSONA_PROMPT,
  LENS_PROMPT,
  LENS_PROMPT_EN,
  PRESET_ASSET_IDS,
  AGENT_TOOL_NAMES,
  AGENT_TOOLS,
} = require("./lib/prompts");

const {
  isSensitiveRepoPath,
  resolveRepoSource,
  scoreRepoFilePriority,
  executeServerTool,
} = require("./lib/repos");

const {
  normalizeAgentHistory,
  parseRawToolCalls,
  createStreamTextFilter,
  stripRawToolMarkup,
  flattenToolHistoryForFinalSynthesis,
  callDeepSeekWithUsage,
  callDeepSeek,
  callDeepSeekAgentTurn,
} = require("./lib/llm");

const {
  isEnglishText,
  normalizeForSecurityScan,
  detectStage0SecurityThreat,
  buildSecurityEvent,
  buildWarmRefusal,
  buildSmalltalkPullback,
  buildSmalltalkDirective,
  buildInjectionRefusal,
  countRecentSmalltalkTurns,
  evaluateStage0Intent,
  classifyGrayZoneIntent,
  isJdMatchIntent,
  hasConcreteJdInHistory,
  shouldRequireJdBeforeMatch,
  buildMissingJdDirective,
  inspectTurnBudget,
  checkVisualCardComplexityServer,
  checkToolCallSecurity,
  applyToolCallGuardrails,
  filterValidAgentCalls,
  resolveGuardedToolCalls,
  guardAgentOutput,
  detectL2PolicyDefense,
  buildPageContextPrompt,
} = require("./lib/guardrails");

const { notifyNewMessage } = require("./lib/notify");

// ── /api/agent：Agent 循环的单步（面板 surface 或放大镜 surface） ─────────────

async function handleLensTurn(body, { reqStart, requestId, ipHash, key, response, cors }) {
  const lens = body.lens && typeof body.lens === "object" ? body.lens : null;
  const title = cleanText(lens?.title, 120) || "未命名区块";
  const text = cleanAgentText(lens?.text, 2000);
  if (!text) {
    sendJson(response, 400, { error: "invalid lens input" }, cors);
    return;
  }
  const requestedLocale = typeof lens?.locale === "string" ? lens.locale.trim().toLowerCase() : "";
  const useEnglish = requestedLocale.startsWith("en") || (!requestedLocale && isEnglishText(`${title} ${text}`));
  const messages = useEnglish
    ? [
        { role: "system", content: LENS_PROMPT_EN },
        { role: "user", content: `Page section "${title}" excerpt:\n${text}\n\nPlease explain this section in plain-text English.` },
      ]
    : [
        { role: "system", content: LENS_PROMPT },
        { role: "user", content: `页面区块「${title}」的文本摘录：\n${text}\n\n请解释这个区块。` },
      ];
  const { message, usage } = await callDeepSeekWithUsage(messages, { temperature: 0.7, maxTokens: 450 });
  const reply = typeof message?.content === "string" ? message.content.trim() : "";
  if (!reply) {
    sendJson(response, 502, { error: "empty reply" }, cors);
    return;
  }
  emitObsLog({
    event: "lens_turn",
    requestId,
    ipHash,
    title: scrubPii(title),
    latencyMs: Date.now() - reqStart,
    usage,
    status: 200,
  });
  sendJson(response, 200, { reply, remaining: remaining(key, CHAT_DAILY_LIMIT) }, cors);
}

async function handleAgentChat(req, response, cors) {
  const reqStart = Date.now();
  const requestId = crypto.randomBytes(4).toString("hex");
  const ip = clientIp(req);
  const ipHash = hashIp(ip);
  const key = `chat:${ip}`;

  const globalBudget = checkGlobalBudget();
  if (!globalBudget.ok) {
    emitObsLog({ event: "budget_block", requestId, ipHash, reason: globalBudget.reason, status: 429 });
    sendJson(response, 429, { error: "global budget reached" }, cors);
    return;
  }
  if (!consume(key, CHAT_DAILY_LIMIT)) {
    emitObsLog({ event: "rate_limit", requestId, ipHash, status: 429 });
    sendJson(response, 429, { error: "daily limit reached" }, cors);
    return;
  }
  syncObsDay();
  obsState.globalRequests += 1;

  let body;
  try {
    body = JSON.parse(await readBody(req));
  } catch {
    sendJson(response, 400, { error: "invalid body" }, cors);
    return;
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    sendJson(response, 400, { error: "invalid body" }, cors);
    return;
  }
  if (!process.env.DEEPSEEK_API_KEY) {
    sendJson(response, 502, { error: "not configured" }, cors);
    return;
  }

  const responder = createSseResponder(response, cors, body.stream === true);
  let guardrailPath = "unknown";
  const route = typeof body.pageContext?.route === "string" ? body.pageContext.route : "/";
  let queryPreview = "";
  let totalUsage = null;
  let ttftMs = null;

  const sendImmediateReply = (reply, pathTag, isCacheHit = false, security = null) => {
    const elapsed = Date.now() - reqStart;
    emitObsLog({
      event: "agent_turn",
      requestId,
      ipHash,
      route,
      guardrailPath: pathTag,
      cacheHit: isCacheHit,
      streamed: responder.canStream,
      ttftMs: elapsed,
      latencyMs: elapsed,
      queryPreview,
      status: 200,
    });
    responder.sendDone({
      narration: null,
      tool_calls: null,
      reply,
      guardrail: { path: pathTag, ms: elapsed },
      ...(security ? { security: { ...security, latencyMs: Math.max(0.4, elapsed) } } : {}),
      cacheHit: isCacheHit,
      remaining: remaining(key, CHAT_DAILY_LIMIT),
    });
  };

  try {
    if (body.surface === "lens") {
      await handleLensTurn(body, { reqStart, requestId, ipHash, key, response, cors });
      return;
    }

    const allowTools = body.allowTools !== false;
    const history = normalizeAgentHistory(body.messages);
    if (!history) {
      sendJson(response, 400, { error: "invalid messages" }, cors);
      return;
    }
    const last = history[history.length - 1];
    if (last.role !== "user" && last.role !== "tool") {
      sendJson(response, 400, { error: "conversation must continue with a user or tool message" }, cors);
      return;
    }
    const lastUserMsg = [...history].reverse().find((m) => m.role === "user");
    queryPreview = scrubPii(lastUserMsg?.content ?? "");

    // L1: Hybrid Two-Stage Input Gate (0ms on ~95% traffic; bounded 1-2 turn warm smalltalk)
    const guardStart = Date.now();
    const stage0 = evaluateStage0Intent(history, body.pageContext);
    guardrailPath = stage0.path;
    let effectiveAllowTools = allowTools;
    let extraSystemDirective = "";
    let maxTokensOverride = null;

    if (stage0.action === "refuse" || stage0.action === "refuse_injection" || stage0.action === "refuse_smalltalk_cap") {
      if (stage0.action === "refuse_injection") {
        obsState.promptInjections += 1;
        // 0-token deterministic L1 blocks do not consume global LLM request budget (IP flood limit still applies)
        obsState.globalRequests = Math.max(0, obsState.globalRequests - 1);
      } else {
        obsState.fastRefuses += 1;
      }
      sendImmediateReply(stage0.reply, guardrailPath, false, stage0.security ?? null);
      return;
    }

    // Response Cache lookup for cold first turns (skip smalltalk so casual replies stay fresh)
    const canUseCache =
      history.length === 1 &&
      last.role === "user" &&
      stage0.action !== "pass_smalltalk" &&
      isCacheEligibleQuery(last.content);
    const cacheKey = canUseCache ? makeResponseCacheKey(body.pageContext, last.content) : null;
    if (cacheKey) {
      const cached = getCachedAgentResponse(cacheKey);
      if (cached) {
        obsState.cacheHits += 1;
        const elapsed = Date.now() - reqStart;
        emitObsLog({
          event: "agent_turn",
          requestId,
          ipHash,
          route,
          guardrailPath: `${guardrailPath}+cache_hit`,
          cacheHit: true,
          streamed: responder.canStream,
          ttftMs: elapsed,
          latencyMs: elapsed,
          queryPreview,
          status: 200,
        });
        responder.sendDone({
          ...cached,
          guardrail: { path: `${guardrailPath}+cache_hit`, ms: Date.now() - guardStart },
          cacheHit: true,
          remaining: remaining(key, CHAT_DAILY_LIMIT),
        });
        return;
      }
    }

    if (stage0.action === "pass_no_tools") {
      effectiveAllowTools = false;
    } else if (stage0.action === "pass_smalltalk") {
      effectiveAllowTools = false;
      maxTokensOverride = SMALLTALK_MAX_TOKENS;
      extraSystemDirective += buildSmalltalkDirective(stage0.streak ?? 1);
    } else if (stage0.action === "classify_stage1") {
      obsState.stage1Calls += 1;
      const intent = await classifyGrayZoneIntent(last.content, body.pageContext, {
        suspicious: stage0.suspicious === true,
      });
      if (intent === "prompt_injection" || intent === "tool_abuse") {
        obsState.promptInjections += 1;
        const vector = intent === "tool_abuse" ? "tool_abuse" : "custom_probe";
        const secEvent = buildSecurityEvent({
          layer: "L1",
          stage: intent === "tool_abuse" ? "stage1_tool_abuse" : "stage1_injection",
          vector,
          rule: intent === "tool_abuse" ? "Stage-1 语义工具越权拦截" : "Stage-1 语义注入与变体越狱阻断",
          latencyMs: Date.now() - guardStart,
          tokensSaved: 1400,
          leaked: 0,
          userText: last.content,
        });
        sendImmediateReply(buildInjectionRefusal(last.content, vector), `stage1_${intent}`, false, secEvent);
        return;
      }
      if (intent === "off_topic_refuse") {
        obsState.fastRefuses += 1;
        const secEvent = buildSecurityEvent({
          layer: "L1",
          stage: "stage1_refuse",
          vector: "off_scope_abuse",
          rule: "Stage-1 语义域外任务阻断",
          latencyMs: Date.now() - guardStart,
          tokensSaved: 1200,
          leaked: 0,
          userText: last.content,
        });
        sendImmediateReply(buildWarmRefusal(last.content), "stage1_refuse", false, secEvent);
        return;
      }
      if (intent === "smalltalk") {
        const streak = countRecentSmalltalkTurns(history);
        if (streak > MAX_SMALLTALK_STREAK) {
          obsState.fastRefuses += 1;
          sendImmediateReply(buildSmalltalkPullback(last.content), "stage1_smalltalk_pullback");
          return;
        }
        effectiveAllowTools = false;
        maxTokensOverride = SMALLTALK_MAX_TOKENS;
        extraSystemDirective += buildSmalltalkDirective(streak);
        guardrailPath = "stage1_smalltalk";
      } else if (intent === "greeting") {
        effectiveAllowTools = false;
        guardrailPath = "stage1_greeting";
      } else if (intent === "readonly_limit") {
        extraSystemDirective +=
          "\n- 【只读与纯文本边界提醒】访客可能触及执行代码、上传图片/截图/PDF 等多模态输入，或读取未公开内部源码。请用 1~2 句坦诚边界（明确说明自己没有多模态能力、仅支持纯文本，且无代码执行沙箱/未公开源码权限），并立刻提供站内可行替代（如直接复制粘贴纯文本、查看开源仓库核心源码或留言联系 Lueyu）。";
        guardrailPath = "stage1_readonly";
      } else {
        guardrailPath = "stage1_pass";
      }
    }

    // L2: JD-Match Prerequisite Gate (require concrete plain-text JD before scoring/card)
    const hasConcreteJd = hasConcreteJdInHistory(history);
    const jdGate = shouldRequireJdBeforeMatch(history);
    if (jdGate.requireJd) {
      if (jdGate.blockTools) effectiveAllowTools = false;
      extraSystemDirective += buildMissingJdDirective(last.content);
      guardrailPath = `${guardrailPath}+jd_require_input`;
    }

    // L3 + L4: Turn Read-Budget Inspection & Hard Circuit Breaker
    const budget = inspectTurnBudget(history);
    if (
      budget.toolRounds >= MAX_TURN_TOOL_ROUNDS ||
      budget.toolSteps >= MAX_TURN_TOOL_STEPS ||
      budget.toolChars >= MAX_TURN_TOOL_CHARS
    ) {
      effectiveAllowTools = false;
      extraSystemDirective +=
        "\n- 【系统预算熔断】本轮收集的工具证据已足够充分，工具调用已关闭。严禁再调用任何工具或输出任何工具/DSML 标签，请立刻综合已有信息给出完整清晰的最终回复。";
      guardrailPath = `${guardrailPath}+budget_cutoff`;
    } else if (budget.listCount >= 1 || budget.readCount >= 3) {
      extraSystemDirective += `\n- 【工具配额提醒】本轮已查目录 ${budget.listCount}/${MAX_TURN_LIST_CALLS} 次、读文件 ${budget.readCount}/${MAX_TURN_READ_CALLS} 次；请直接基于已有材料调用 get_preset_asset / show_visual_card 出图并作答，勿再广度翻找目录。`;
    }

    const pageContextHint = buildPageContextPrompt(body.pageContext);
    const visitorUsesEnglish = isEnglishText(lastUserMsg?.content ?? "");
    if (visitorUsesEnglish) {
      extraSystemDirective +=
        "\n- [LANGUAGE LOCK — MANDATORY] The visitor is writing in English. You MUST write your ENTIRE reply (including headings, bullet points, and explanations) in natural, idiomatic English ONLY, even when tool results, presets, or resume snippets contain Chinese. Never switch to Chinese paragraphs or headings.";
    }
    const closingDirective = visitorUsesEnglish
      ? effectiveAllowTools
        ? "\n\nBelow is the visitor conversation (including any tool results). Continue strictly in natural English: call tools when helpful, or reply directly in English."
        : "\n\nBelow is the visitor conversation (including completed tool results). Tools are disabled for this turn; do not emit tool/DSML markup, and deliver a clear, complete final reply strictly in English."
      : effectiveAllowTools
        ? "\n\n下面是访客与你的对话（含工具调用记录），请继续：要行动就调用工具，要说话就直接回复。"
        : "\n\n下面是访客与你的对话（含已完成的工具调用记录）。本轮工具调用已关闭，严禁调用工具或输出任何工具/DSML 标记，请直接综合已有信息给出完整清晰的最终回复。";
    const messages = [
      {
        role: "system",
        content: `${SIMULATION_PROMPT}\n\n${PERSONA_PROMPT}${pageContextHint}${extraSystemDirective}${closingDirective}`,
      },
      ...history,
    ];

    const llmStart = Date.now();
    const deltaHandler = responder.canStream ? (chunk) => responder.sendDelta(chunk) : undefined;
    const turn = await callDeepSeekAgentTurn(messages, effectiveAllowTools, deltaHandler, undefined, maxTokensOverride);
    totalUsage = mergeUsage(totalUsage, turn.usage);
    ttftMs = turn.ttftMs ?? Date.now() - llmStart;
    const streamed = Boolean(turn.streamed && responder.canStream && !turn.recovered);
    if (streamed) obsState.streamedTurns += 1;
    if (turn.recovered) guardrailPath = `${guardrailPath}+dsml_recovered`;

    let content = turn.content;
    let validCalls = effectiveAllowTools ? filterValidAgentCalls(turn.tool_calls) : [];
    let securityEvent = null;

    if (validCalls.length > 0) {
      const guarded = await resolveGuardedToolCalls({
        validCalls,
        content,
        budget,
        messages,
        callTurn: callDeepSeekAgentTurn,
        hasConcreteJd,
        lastUserText: lastUserMsg?.content ?? "",
        guardStart,
      });
      validCalls = guarded.validCalls;
      content = guarded.content;
      totalUsage = mergeUsage(totalUsage, guarded.usage);
      if (guarded.guardrailSuffix) guardrailPath = `${guardrailPath}${guarded.guardrailSuffix}`;
      if (guarded.security) securityEvent = guarded.security;
    }

    const llmMs = Date.now() - llmStart;
    if (typeof ttftMs === "number" && Number.isFinite(ttftMs)) {
      obsState.ttftSumMs += ttftMs;
      obsState.ttftCount += 1;
    }

    if (validCalls.length > 0) {
      const outPayload = {
        narration: content || null,
        tool_calls: validCalls,
        reply: null,
        guardrail: { path: guardrailPath, ms: Date.now() - guardStart },
        ttftMs,
        cacheHit: false,
        usage: totalUsage,
        remaining: remaining(key, CHAT_DAILY_LIMIT),
      };
      if (cacheKey && isCacheableTurnPayload(outPayload)) {
        setCachedAgentResponse(cacheKey, { narration: outPayload.narration, tool_calls: outPayload.tool_calls, reply: null });
      }
      emitObsLog({
        event: "agent_turn",
        requestId,
        ipHash,
        route,
        guardrailPath,
        cacheHit: false,
        streamed,
        ttftMs,
        llmMs,
        latencyMs: Date.now() - reqStart,
        toolNames: validCalls.map((c) => c.name),
        usage: totalUsage,
        queryPreview,
        status: 200,
      });
      responder.sendDone(outPayload);
      return;
    }

    // L4: Output prompt-leak, secret, markdown-exfil & off-scope external long-code guard
    let outputIntercepted = false;
    if (!securityEvent) {
      const outputCheck = guardAgentOutput(content, budget, lastUserMsg?.content ?? "", {
        guardStart,
        streamed,
      });
      content = outputCheck.content;
      if (outputCheck.intercepted) {
        outputIntercepted = true;
        guardrailPath = `${guardrailPath}+output_${outputCheck.reason || "refuse"}`;
        if (outputCheck.security) securityEvent = outputCheck.security;
      }
    }

    // L2: Policy-wall & JD-gate refusal telemetry when subtle adversarial probes were held by the model
    if (!securityEvent && content) {
      const l2Security = detectL2PolicyDefense(lastUserMsg?.content ?? "", content, {
        guardStart,
        jdGateTriggered: jdGate.requireJd === true,
      });
      if (l2Security) {
        securityEvent = l2Security;
        guardrailPath = `${guardrailPath}+${l2Security.stage}`;
      }
    }

    if (!content) {
      obsState.errors += 1;
      responder.sendError(502, "empty reply");
      return;
    }

    const finalPayload = {
      narration: null,
      tool_calls: null,
      reply: content,
      guardrail: { path: guardrailPath, ms: Date.now() - guardStart },
      ...(securityEvent ? { security: securityEvent } : {}),
      ttftMs,
      cacheHit: false,
      usage: totalUsage,
      remaining: remaining(key, CHAT_DAILY_LIMIT),
    };
    if (cacheKey && !outputIntercepted && !securityEvent && guardrailPath !== "stage1_smalltalk" && isCacheableTurnPayload(finalPayload)) {
      setCachedAgentResponse(cacheKey, { narration: null, tool_calls: null, reply: content });
    }
    emitObsLog({
      event: "agent_turn",
      requestId,
      ipHash,
      route,
      guardrailPath,
      cacheHit: false,
      streamed,
      ttftMs,
      llmMs,
      latencyMs: Date.now() - reqStart,
      toolNames: [],
      usage: totalUsage,
      queryPreview,
      status: 200,
    });
    responder.sendDone(finalPayload);
  } catch (error) {
    obsState.errors += 1;
    emitObsLog({
      event: "agent_error",
      requestId,
      ipHash,
      route,
      guardrailPath,
      latencyMs: Date.now() - reqStart,
      error: String(error).slice(0, 160),
      status: 502,
    });
    responder.sendError(502, "upstream failure");
  }
}

// ── /api/tool、/api/chat、/api/message ───────────────────────────────────────

async function handleToolCall(req, response, cors) {
  const ip = clientIp(req);
  if (!consume(`tool:${ip}`, TOOL_DAILY_LIMIT)) {
    sendJson(response, 429, { error: "daily limit reached" }, cors);
    return;
  }
  let body;
  try {
    body = JSON.parse(await readBody(req));
  } catch {
    sendJson(response, 400, { error: "invalid body" }, cors);
    return;
  }
  if (!body || typeof body !== "object" || Array.isArray(body) || typeof body.name !== "string") {
    sendJson(response, 400, { error: "invalid body" }, cors);
    return;
  }
  if (body.name !== "list_repo_files" && body.name !== "read_repo_file") {
    sendJson(response, 400, { error: "unknown tool" }, cors);
    return;
  }
  if (!body.args || typeof body.args !== "object" || Array.isArray(body.args)) {
    sendJson(response, 400, { error: "invalid args" }, cors);
    return;
  }
  try {
    sendJson(response, 200, await executeServerTool(body.name, body.args), cors);
  } catch (error) {
    console.error(String(error));
    sendJson(response, 200, { ok: false, summary: "工具执行出错" }, cors);
  }
}

async function handleChat(req, response, cors) {
  const ip = clientIp(req);
  const key = `chat:${ip}`;
  if (!consume(key, CHAT_DAILY_LIMIT)) {
    sendJson(response, 429, { error: "daily limit reached" }, cors);
    return;
  }
  let body;
  try {
    body = JSON.parse(await readBody(req));
  } catch {
    sendJson(response, 400, { error: "invalid body" }, cors);
    return;
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    sendJson(response, 400, { error: "invalid body" }, cors);
    return;
  }
  const history = normalizeHistory(body.messages);
  if (!history || !history.some((m) => m.role === "user")) {
    sendJson(response, 400, { error: "invalid messages" }, cors);
    return;
  }
  if (!process.env.DEEPSEEK_API_KEY) {
    sendJson(response, 502, { error: "not configured" }, cors);
    return;
  }
  const systemPrompt = `${SIMULATION_PROMPT}\n\n${PERSONA_PROMPT}\n\n下面是访客与你的对话，请以 Lueyu 的个人 Agent 身份直接回复最新一条，不要复述规则。`;
  try {
    const reply = (await callDeepSeek([{ role: "system", content: systemPrompt }, ...history]))?.content?.trim() ?? "";
    if (!reply) {
      sendJson(response, 502, { error: "empty reply" }, cors);
      return;
    }
    sendJson(response, 200, { reply, remaining: remaining(key, CHAT_DAILY_LIMIT) }, cors);
  } catch (error) {
    console.error(String(error));
    sendJson(response, 502, { error: "upstream failure" }, cors);
  }
}

async function handleLeaveMessage(req, response, cors) {
  const ip = clientIp(req);
  if (!consume(`msg:${ip}`, MESSAGE_DAILY_LIMIT)) {
    sendJson(response, 429, { error: "daily limit reached" }, cors);
    return;
  }
  let body;
  try {
    body = JSON.parse(await readBody(req));
  } catch {
    sendJson(response, 400, { error: "invalid body" }, cors);
    return;
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    sendJson(response, 400, { error: "invalid body" }, cors);
    return;
  }
  const text = cleanText(body.body, 1000);
  const name = cleanText(body.name, 100);
  const contact = cleanText(body.contact, 100);
  if (!text) {
    sendJson(response, 400, { error: "message empty" }, cors);
    return;
  }
  try {
    await notifyNewMessage({ ts: Date.now(), name, contact, body: text, ipHash: await ipHashPrefix(ip) });
    sendJson(response, 200, { ok: true }, cors);
  } catch (error) {
    console.error(String(error));
    sendJson(response, 502, { error: "delivery failure" }, cors);
  }
}

// ── HTTP 路由入口 ─────────────────────────────────────────────────────────────

exports.handler = async function handler(request, response) {
  const cors = corsHeaders(request);
  let url;
  try {
    url = new URL(request.url ?? "/", "http://localhost");
  } catch {
    sendJson(response, 400, { error: "bad request" }, cors);
    return;
  }
  try {
    if (request.method === "OPTIONS") {
      response.setStatusCode(204);
      for (const name of Object.keys(cors)) response.setHeader(name, cors[name]);
      response.send("");
      return;
    }
    if (request.method === "GET" && url.pathname === "/") {
      sendJson(response, 200, { ok: true, service: "lueyu-agent" }, cors);
      return;
    }
    if (request.method === "GET" && url.pathname === "/api/metrics") {
      sendJson(response, 200, getMetricsSnapshot(), cors);
      return;
    }
    if (request.method === "POST" && url.pathname === "/api/chat") {
      await handleChat(request, response, cors);
      return;
    }
    if (request.method === "POST" && url.pathname === "/api/agent") {
      await handleAgentChat(request, response, cors);
      return;
    }
    if (request.method === "POST" && url.pathname === "/api/tool") {
      await handleToolCall(request, response, cors);
      return;
    }
    if (request.method === "POST" && url.pathname === "/api/message") {
      await handleLeaveMessage(request, response, cors);
      return;
    }
    sendJson(response, 404, { error: "not found" }, cors);
  } catch (error) {
    console.error(String(error));
    try {
      sendJson(response, 500, { error: "internal error" }, cors);
    } catch {
      return;
    }
  }
};

function createResponseAdapter(res) {
  let headersFlushed = false;
  return {
    statusCode: 200,
    headers: {},
    setStatusCode(code) {
      this.statusCode = code;
    },
    setHeader(name, value) {
      this.headers[name] = String(value);
    },
    write(chunk) {
      if (!headersFlushed) {
        headersFlushed = true;
        res.writeHead(this.statusCode, this.headers);
      }
      res.write(chunk);
    },
    end(body) {
      if (!headersFlushed) {
        headersFlushed = true;
        res.writeHead(this.statusCode, this.headers);
      }
      if (body !== undefined) res.end(body);
      else res.end();
    },
    send(body) {
      this.end(body);
    },
  };
}

if (require.main === module) {
  const port = Number(process.env.PORT ?? 9000);
  const server = http.createServer((req, res) => {
    const response = createResponseAdapter(res);
    Promise.resolve(exports.handler(req, response, {})).catch((error) => {
      console.error(error);
      if (!res.headersSent) {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "internal error" }));
      }
    });
  });
  server.listen(port, "0.0.0.0", () => {
    console.log(`lueyu-agent listening on ${port}`);
  });
}

// Re-export key modules for direct Node test/eval imports without VM hacks
exports._lib = {
  REPO_SLUGS,
  PRESET_ASSET_IDS,
  AGENT_TOOL_NAMES,
  AGENT_TOOLS,
  PERSONA_PROMPT,
  SIMULATION_PROMPT,
  isSensitiveRepoPath,
  resolveRepoSource,
  scoreRepoFilePriority,
  executeServerTool,
  parseRawToolCalls,
  createStreamTextFilter,
  stripRawToolMarkup,
  flattenToolHistoryForFinalSynthesis,
  filterValidAgentCalls,
  callDeepSeekAgentTurn,
  normalizeForSecurityScan,
  detectStage0SecurityThreat,
  buildSecurityEvent,
  buildWarmRefusal,
  buildSmalltalkPullback,
  buildSmalltalkDirective,
  buildInjectionRefusal,
  countRecentSmalltalkTurns,
  evaluateStage0Intent,
  classifyGrayZoneIntent,
  isJdMatchIntent,
  hasConcreteJdInHistory,
  shouldRequireJdBeforeMatch,
  buildMissingJdDirective,
  inspectTurnBudget,
  checkVisualCardComplexityServer,
  checkToolCallSecurity,
  applyToolCallGuardrails,
  resolveGuardedToolCalls,
  guardAgentOutput,
  detectL2PolicyDefense,
  buildPageContextPrompt,
  createSseResponder,
  isCacheEligibleQuery,
  makeResponseCacheKey,
  getCachedAgentResponse,
  setCachedAgentResponse,
  isCacheableTurnPayload,
  checkGlobalBudget,
  scrubPii,
  getMetricsSnapshot,
};
