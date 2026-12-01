"use strict";

const crypto = require("node:crypto");
const {
  GLOBAL_DAILY_LIMIT,
  GLOBAL_DAILY_TOKEN_BUDGET,
  RESPONSE_CACHE_TTL,
  MAX_RESPONSE_CACHE,
  today,
  sendJson,
} = require("./config");

const obsState = {
  startedAt: Date.now(),
  day: today(),
  globalRequests: 0,
  globalTokens: 0,
  cacheHits: 0,
  fastRefuses: 0,
  promptInjections: 0,
  stage1Calls: 0,
  streamedTurns: 0,
  ttftSumMs: 0,
  ttftCount: 0,
  errors: 0,
};

function syncObsDay() {
  const d = today();
  if (obsState.day !== d) {
    obsState.day = d;
    obsState.globalRequests = 0;
    obsState.globalTokens = 0;
    obsState.cacheHits = 0;
    obsState.fastRefuses = 0;
    obsState.promptInjections = 0;
    obsState.stage1Calls = 0;
    obsState.streamedTurns = 0;
    obsState.ttftSumMs = 0;
    obsState.ttftCount = 0;
    obsState.errors = 0;
  }
}

function checkGlobalBudget() {
  syncObsDay();
  if (obsState.globalRequests >= GLOBAL_DAILY_LIMIT) {
    return { ok: false, reason: "global_request_limit" };
  }
  if (obsState.globalTokens >= GLOBAL_DAILY_TOKEN_BUDGET) {
    return { ok: false, reason: "global_token_budget" };
  }
  return { ok: true };
}

function recordGlobalTokens(usage) {
  syncObsDay();
  const total = Number(usage?.total_tokens ?? 0);
  if (Number.isFinite(total) && total > 0) {
    obsState.globalTokens += total;
  }
}

function normalizeUsage(raw) {
  if (!raw || typeof raw !== "object") return null;
  const prompt = Number(raw.prompt_tokens ?? 0) || 0;
  const completion = Number(raw.completion_tokens ?? 0) || 0;
  const total = Number(raw.total_tokens ?? prompt + completion) || 0;
  const cacheHit = Number(raw.prompt_cache_hit_tokens ?? raw.prompt_tokens_details?.cached_tokens ?? 0) || 0;
  return { prompt_tokens: prompt, completion_tokens: completion, total_tokens: total, cache_hit_tokens: cacheHit };
}

function mergeUsage(a, b) {
  if (!a) return b || null;
  if (!b) return a;
  return {
    prompt_tokens: (a.prompt_tokens || 0) + (b.prompt_tokens || 0),
    completion_tokens: (a.completion_tokens || 0) + (b.completion_tokens || 0),
    total_tokens: (a.total_tokens || 0) + (b.total_tokens || 0),
    cache_hit_tokens: (a.cache_hit_tokens || 0) + (b.cache_hit_tokens || 0),
  };
}

function hashIp(ip) {
  return crypto.createHash("sha256").update(String(ip || "unknown")).digest("hex").slice(0, 10);
}

function scrubPii(text) {
  return String(text || "")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[email]")
    .replace(/(?<!\d)1[3-9]\d{9}(?!\d)/g, "[phone]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

function emitObsLog(record) {
  try {
    console.log(JSON.stringify({ ts: new Date().toISOString(), ...record }));
  } catch {
    // Never break request flow on logging error
  }
}

const responseCache = new Map();
const CACHE_SKIP_QUERY_RE =
  /(留言|联系|邮箱|微信|电话|手机|jd|岗位|招聘|面试|匹配|薪资|offer|我是|我叫|主题|浅色|深色|跳转|打开|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})/i;

function normalizeCacheQuery(text) {
  return String(text ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[？?!！。.~～]+$/g, "")
    .trim();
}

function isCacheEligibleQuery(text) {
  const norm = normalizeCacheQuery(text);
  if (!norm || norm.length > 160) return false;
  return !CACHE_SKIP_QUERY_RE.test(norm);
}

function makeResponseCacheKey(pageContext, userText) {
  const route = typeof pageContext?.route === "string" && pageContext.route ? pageContext.route : "/";
  return `${route}::${normalizeCacheQuery(userText)}`;
}

function getCachedAgentResponse(key) {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.at > RESPONSE_CACHE_TTL) {
    responseCache.delete(key);
    return null;
  }
  responseCache.delete(key);
  responseCache.set(key, entry);
  return entry.payload;
}

function setCachedAgentResponse(key, payload) {
  if (!payload || typeof payload !== "object") return;
  if (responseCache.size >= MAX_RESPONSE_CACHE) {
    const oldest = responseCache.keys().next().value;
    if (oldest) responseCache.delete(oldest);
  }
  responseCache.set(key, { at: Date.now(), payload });
}

function isCacheableTurnPayload(payload) {
  if (!payload || typeof payload !== "object") return false;
  if (payload.reply && !payload.tool_calls) return true;
  if (Array.isArray(payload.tool_calls) && payload.tool_calls.length > 0) {
    return payload.tool_calls.every((tc) => tc.name === "show_visual_card" || tc.name === "get_preset_asset");
  }
  return false;
}

function getMetricsSnapshot() {
  syncObsDay();
  return {
    ok: true,
    service: "lueyu-agent",
    uptimeSec: Math.round((Date.now() - obsState.startedAt) / 1000),
    today: obsState.day,
    globalRequests: obsState.globalRequests,
    globalDailyLimit: GLOBAL_DAILY_LIMIT,
    globalTokens: obsState.globalTokens,
    globalTokenBudget: GLOBAL_DAILY_TOKEN_BUDGET,
    cacheHits: obsState.cacheHits,
    fastRefuses: obsState.fastRefuses,
    promptInjections: obsState.promptInjections,
    stage1Calls: obsState.stage1Calls,
    streamedTurns: obsState.streamedTurns,
    avgTtftMs: obsState.ttftCount > 0 ? Math.round(obsState.ttftSumMs / obsState.ttftCount) : null,
    errors: obsState.errors,
    responseCacheSize: responseCache.size,
  };
}

function createSseResponder(response, cors, wantStream) {
  const canStream = Boolean(wantStream && typeof response.write === "function" && typeof response.end === "function");
  let started = false;
  let ended = false;

  const ensureOpen = () => {
    if (!canStream || started) return;
    started = true;
    response.setStatusCode(200);
    for (const [k, v] of Object.entries(cors)) response.setHeader(k, v);
    response.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    response.setHeader("Cache-Control", "no-cache, no-transform");
    response.setHeader("Connection", "keep-alive");
    response.setHeader("X-Accel-Buffering", "no");
  };

  return {
    canStream,
    sendDelta(text) {
      if (!canStream || ended || !text) return;
      ensureOpen();
      response.write(`event: delta\ndata: ${JSON.stringify({ text })}\n\n`);
    },
    sendDone(payload) {
      if (ended) return;
      ended = true;
      if (canStream) {
        ensureOpen();
        response.write(`event: done\ndata: ${JSON.stringify(payload)}\n\n`);
        response.end();
      } else {
        sendJson(response, 200, payload, cors);
      }
    },
    sendError(status, message) {
      if (ended) return;
      ended = true;
      if (canStream && started) {
        response.write(`event: error\ndata: ${JSON.stringify({ status, error: message })}\n\n`);
        response.end();
      } else {
        sendJson(response, status, { error: message }, cors);
      }
    },
  };
}

module.exports = {
  obsState,
  syncObsDay,
  checkGlobalBudget,
  recordGlobalTokens,
  normalizeUsage,
  mergeUsage,
  hashIp,
  scrubPii,
  emitObsLog,
  getMetricsSnapshot,
  normalizeCacheQuery,
  isCacheEligibleQuery,
  makeResponseCacheKey,
  getCachedAgentResponse,
  setCachedAgentResponse,
  isCacheableTurnPayload,
  createSseResponder,
};
