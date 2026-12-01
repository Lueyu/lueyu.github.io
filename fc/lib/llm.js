"use strict";

const {
  DEEPSEEK_BASE,
  MAX_TOKENS,
  AGENT_MAX_TOKENS,
  MAX_AGENT_MESSAGES,
  MAX_CONTENT_CHARS,
  MAX_TOOL_CALLS_PER_MSG,
  MAX_TOOL_ARGS_CHARS,
  MAX_TOOL_MESSAGES,
  MAX_TOOL_RESULT_CHARS,
  cleanAgentText,
} = require("./config");
const { normalizeUsage, recordGlobalTokens } = require("./obs");
const { AGENT_TOOL_NAMES, AGENT_TOOLS } = require("./prompts");

// ── Agent Wire 历史校验 ────────────────────────────────────────────────────────

function normalizeAgentHistory(input) {
  if (!Array.isArray(input) || input.length === 0) return null;
  let trimmed = input;
  if (trimmed.length > MAX_AGENT_MESSAGES) {
    const window = trimmed.slice(-MAX_AGENT_MESSAGES);
    const start = window.findIndex((message) => message && message.role === "user");
    trimmed = start === -1 ? window : window.slice(start);
  }
  const out = [];
  const pending = new Set();
  let toolCount = 0;
  let hasUser = false;
  for (const raw of trimmed) {
    if (!raw || typeof raw !== "object") return null;
    if (raw.role === "user") {
      if (pending.size > 0) return null;
      const content = cleanAgentText(raw.content, MAX_CONTENT_CHARS);
      if (!content) return null;
      hasUser = true;
      out.push({ role: "user", content });
    } else if (raw.role === "assistant") {
      const content = cleanAgentText(raw.content, MAX_CONTENT_CHARS);
      const rawCalls = Array.isArray(raw.tool_calls) ? raw.tool_calls : [];
      if (rawCalls.length > MAX_TOOL_CALLS_PER_MSG) return null;
      const tool_calls = [];
      for (const call of rawCalls) {
        if (!call || typeof call !== "object") return null;
        const id = typeof call.id === "string" ? call.id.slice(0, 64) : "";
        const name = typeof call.name === "string" ? call.name : "";
        const argsRaw = typeof call.arguments === "string" ? call.arguments : "{}";
        if (!id || !name || !AGENT_TOOL_NAMES.has(name)) return null;
        if (argsRaw.length > MAX_TOOL_ARGS_CHARS) return null;
        tool_calls.push({ id, type: "function", function: { name, arguments: argsRaw } });
        pending.add(id);
      }
      if (tool_calls.length === 0 && !content) return null;
      const message = { role: "assistant", content };
      if (tool_calls.length) message.tool_calls = tool_calls;
      out.push(message);
    } else if (raw.role === "tool") {
      const id = typeof raw.tool_call_id === "string" ? raw.tool_call_id.slice(0, 64) : "";
      if (!id || !pending.has(id)) return null;
      pending.delete(id);
      toolCount += 1;
      if (toolCount > MAX_TOOL_MESSAGES) return null;
      const content = cleanAgentText(raw.content, MAX_TOOL_RESULT_CHARS);
      if (!content) return null;
      out.push({ role: "tool", tool_call_id: id, content });
    } else {
      return null;
    }
  }
  if (!hasUser || pending.size > 0) return null;
  return out;
}

// ── DeepSeek DSML 原始工具标记解析与两层防漏清洗 ──────────────────────────────────

const RAW_TOOL_MARK_RE = /<｜|DSML｜|<\s*\/?\s*(?:tool[\s_]*call[\s_]*s?|invoke|parameter)\b/i;

const RAW_CLOSED_TOOL_BLOCKS_RE = [
  /<｜\s*DSML\s*｜\s*function_calls\b[^>]*>[\s\S]*?<\/\s*｜?\s*DSML\s*｜?\s*function_calls\s*>/gi,
  /<｜\s*tool[\s_▁]*calls?[\s_▁]*begin\s*｜>[\s\S]*?<｜\s*tool[\s_▁]*calls?[\s_▁]*end\s*｜>/gi,
  /<[^>]*\binvoke\b[^>]*>[\s\S]*?<\/[^>]*\binvoke\b[^>]*>/gi,
  /<\s*tool[\s_]*call[\s_]*s?\b[^>]*>[\s\S]*?<\/\s*tool[\s_]*call[\s_]*s?\s*>/gi,
];

const RAW_UNCLOSED_TOOL_START_RE =
  /(?:<｜\s*(?:DSML|tool[\s_▁]*call|function_calls)|DSML｜|<\s*\/?\s*(?:tool[\s_]*call[\s_]*s?|function_calls|invoke|parameter)\b)/i;

const STREAM_TOOL_MARKERS = ["<｜", "<invoke", "<tool_call", "<tool_calls", "<function_calls", "<parameter", "DSML｜"];

function looksLikeRawToolCall(text) {
  return typeof text === "string" && RAW_TOOL_MARK_RE.test(text);
}

function coerceToolValue(value) {
  if (value === "true") return true;
  if (value === "false") return false;
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  if ((value.startsWith("{") && value.endsWith("}")) || (value.startsWith("[") && value.endsWith("]"))) {
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }
  return value;
}

function parseRawToolCalls(text) {
  if (typeof text !== "string") return null;
  const calls = [];

  const invokeRe = /<[^>]*\binvoke\b[^>]*\bname\s*=\s*"([^"]+)"[^>]*>([\s\S]*?)<\/[^>]*\binvoke\b[^>]*>/gi;
  let match;
  while ((match = invokeRe.exec(text)) !== null) {
    const name = match[1];
    const args = {};
    const paramRe = /<[^>]*\bparameter\b[^>]*\bname\s*=\s*"([^"]+)"[^>]*>([\s\S]*?)<\/[^>]*\bparameter\b[^>]*>/gi;
    let param;
    while ((param = paramRe.exec(match[2])) !== null) {
      args[param[1]] = coerceToolValue(param[2].trim());
    }
    if (name) calls.push({ name, args });
  }

  if (calls.length === 0) {
    const sepRe = /function\s*<｜tool▁sep｜>\s*([\w.-]+?)\s*(?:<｜tool▁sep｜>|:)\s*([\s\S]*?)(?:<｜tool▁call▁end｜>|$)/g;
    while ((match = sepRe.exec(text)) !== null) {
      const name = match[1];
      let argsRaw = match[2].trim();
      const fence = argsRaw.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (fence) argsRaw = fence[1].trim();
      let args = {};
      try {
        const parsed = JSON.parse(argsRaw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) args = parsed;
      } catch {
        args = {};
      }
      if (name) calls.push({ name, args });
    }
  }

  if (calls.length === 0) return null;
  const firstMark = text.search(/<[^>]*(?:invoke|parameter|tool[\s_]*call|DSML)/i);
  const narration = firstMark > 0 ? text.slice(0, firstMark).trim() : "";
  const stamp = Date.now().toString(36);
  return {
    narration,
    calls: calls.map((call, index) => ({
      id: `raw_${stamp}_${index}`,
      name: call.name,
      arguments: JSON.stringify(call.args),
    })),
  };
}

function findPotentialToolPrefixStart(buf) {
  const lower = buf.toLowerCase();
  const scanFrom = Math.max(0, buf.length - 18);
  for (let i = scanFrom; i < buf.length; i += 1) {
    const tail = lower.slice(i);
    if (STREAM_TOOL_MARKERS.some((marker) => marker.toLowerCase().startsWith(tail))) {
      return i;
    }
  }
  return -1;
}

function createStreamTextFilter(onEmit) {
  let pending = "";
  let suppressed = false;

  const emitSafe = (text) => {
    if (text && typeof onEmit === "function") onEmit(text);
  };

  return {
    push(chunk) {
      if (suppressed || typeof chunk !== "string" || !chunk) return;
      pending += chunk;
      const startIdx = pending.search(RAW_UNCLOSED_TOOL_START_RE);
      if (startIdx !== -1) {
        emitSafe(pending.slice(0, startIdx));
        pending = "";
        suppressed = true;
        return;
      }
      const holdIdx = findPotentialToolPrefixStart(pending);
      if (holdIdx === -1) {
        emitSafe(pending);
        pending = "";
      } else if (holdIdx > 0) {
        emitSafe(pending.slice(0, holdIdx));
        pending = pending.slice(holdIdx);
      }
    },
    flush() {
      if (suppressed || !pending) {
        pending = "";
        return;
      }
      const startIdx = pending.search(RAW_UNCLOSED_TOOL_START_RE);
      emitSafe(startIdx === -1 ? pending : pending.slice(0, startIdx));
      pending = "";
    },
    suppress() {
      suppressed = true;
      pending = "";
    },
    isSuppressed() {
      return suppressed;
    },
  };
}

function stripRawToolMarkup(text) {
  if (typeof text !== "string") return "";
  let cleaned = text;
  for (const re of RAW_CLOSED_TOOL_BLOCKS_RE) {
    cleaned = cleaned.replace(re, "");
  }
  const unclosedIdx = cleaned.search(RAW_UNCLOSED_TOOL_START_RE);
  if (unclosedIdx !== -1) {
    cleaned = cleaned.slice(0, unclosedIdx);
  }
  return cleaned
    .replace(/<｜[^>]*>/g, "")
    .replace(/<\/?[^>]*(?:tool[\s_]*call[\s_]*s?|function_calls|invoke|parameter|DSML)[^>]*>/gi, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function toFlatToolCall(call) {
  return {
    id: typeof call?.id === "string" ? call.id : "",
    name: typeof call?.function?.name === "string" ? call.function.name : "",
    arguments: typeof call?.function?.arguments === "string" ? call.function.arguments : "{}",
  };
}

// ── DeepSeek API（同步 + SSE 流式） ─────────────────────────────────────────────

async function callDeepSeekWithUsage(messages, options = {}) {
  const payload = {
    model: "deepseek-chat",
    messages,
    temperature: options.temperature ?? 0.9,
    max_tokens: options.maxTokens ?? MAX_TOKENS,
  };
  if (options.tools) {
    payload.tools = options.tools;
    payload.tool_choice = "auto";
  }
  const timeoutMs = options.timeoutMs ?? 28000;
  const maxAttempts = options.retries ?? 2;
  let lastErr;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      const res = await fetch(`${DEEPSEEK_BASE}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY ?? ""}`,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt + 1 < maxAttempts) {
        await new Promise((r) => setTimeout(r, 400));
        continue;
      }
      if (!res.ok) throw new Error(`deepseek upstream ${res.status}`);
      const data = await res.json();
      const usage = normalizeUsage(data.usage);
      if (usage) recordGlobalTokens(usage);
      return { message: data.choices?.[0]?.message ?? null, usage };
    } catch (err) {
      lastErr = err;
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 400));
        continue;
      }
    }
  }
  throw lastErr ?? new Error("deepseek upstream failed");
}

async function callDeepSeek(messages, options = {}) {
  const { message } = await callDeepSeekWithUsage(messages, options);
  return message;
}

async function callDeepSeekStream(messages, options = {}, onTextDelta) {
  const payload = {
    model: "deepseek-chat",
    messages,
    temperature: options.temperature ?? 0.85,
    max_tokens: options.maxTokens ?? AGENT_MAX_TOKENS,
    stream: true,
    stream_options: { include_usage: true },
  };
  if (options.tools) {
    payload.tools = options.tools;
    payload.tool_choice = "auto";
  }
  const timeoutMs = options.timeoutMs ?? 28000;
  const startedAt = Date.now();
  const res = await fetch(`${DEEPSEEK_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY ?? ""}`,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`deepseek upstream ${res.status}`);
  if (!res.body || typeof res.body.getReader !== "function") {
    const data = await res.json();
    const usage = normalizeUsage(data.usage);
    if (usage) recordGlobalTokens(usage);
    return {
      message: data.choices?.[0]?.message ?? null,
      usage,
      ttftMs: Date.now() - startedAt,
      streamed: false,
    };
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buf = "";
  let content = "";
  let usage = null;
  let ttftMs = null;
  let suppressTextStream = false;
  const toolCallMap = new Map();
  const streamFilter = createStreamTextFilter((safeChunk) => {
    if (!safeChunk) return;
    if (ttftMs === null) ttftMs = Date.now() - startedAt;
    if (typeof onTextDelta === "function") onTextDelta(safeChunk);
  });

  const processLine = (rawLine) => {
    const line = rawLine.trim();
    if (!line || !line.startsWith("data:")) return;
    const dataStr = line.slice(5).trim();
    if (!dataStr || dataStr === "[DONE]") return;
    let parsed;
    try {
      parsed = JSON.parse(dataStr);
    } catch {
      return;
    }
    if (parsed.usage) usage = normalizeUsage(parsed.usage);
    const delta = parsed.choices?.[0]?.delta;
    if (!delta) return;

    if (Array.isArray(delta.tool_calls) && delta.tool_calls.length > 0) {
      suppressTextStream = true;
      streamFilter.suppress();
      for (const tc of delta.tool_calls) {
        const idx = typeof tc.index === "number" ? tc.index : 0;
        const cur = toolCallMap.get(idx) ?? { id: "", type: "function", function: { name: "", arguments: "" } };
        if (typeof tc.id === "string" && tc.id) cur.id += tc.id;
        if (typeof tc.function?.name === "string") cur.function.name += tc.function.name;
        if (typeof tc.function?.arguments === "string") cur.function.arguments += tc.function.arguments;
        toolCallMap.set(idx, cur);
      }
    }

    if (typeof delta.content === "string" && delta.content.length > 0) {
      content += delta.content;
      if (!suppressTextStream) {
        streamFilter.push(delta.content);
        if (streamFilter.isSuppressed()) suppressTextStream = true;
      }
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let nl = buf.indexOf("\n");
    while (nl !== -1) {
      const line = buf.slice(0, nl);
      buf = buf.slice(nl + 1);
      processLine(line);
      nl = buf.indexOf("\n");
    }
  }
  buf += decoder.decode();
  if (buf.trim()) processLine(buf);
  if (!suppressTextStream) streamFilter.flush();

  if (usage) recordGlobalTokens(usage);
  const tool_calls = [...toolCallMap.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
  return {
    message: { role: "assistant", content, tool_calls },
    usage,
    ttftMs: ttftMs ?? Date.now() - startedAt,
    streamed: true,
  };
}

async function callDeepSeekAgentTurn(messages, allowTools, onTextDelta, toolsOverride, maxTokensOverride) {
  const options = {
    temperature: 0.85,
    maxTokens: typeof maxTokensOverride === "number" && maxTokensOverride > 0 ? maxTokensOverride : AGENT_MAX_TOKENS,
    tools: allowTools ? (Array.isArray(toolsOverride) && toolsOverride.length > 0 ? toolsOverride : AGENT_TOOLS) : undefined,
  };
  const useStream = typeof onTextDelta === "function";
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const result =
      useStream && attempt === 0
        ? await callDeepSeekStream(messages, options, onTextDelta)
        : await callDeepSeekWithUsage(messages, options);
    const message = result.message;
    const usage = result.usage ?? null;
    const ttftMs = result.ttftMs ?? null;
    const streamed = Boolean(result.streamed);
    const content = typeof message?.content === "string" ? message.content.trim() : "";
    const rawCalls = Array.isArray(message?.tool_calls) ? message.tool_calls : [];
    if (!allowTools) {
      return { content: stripRawToolMarkup(content), tool_calls: [], usage, ttftMs, streamed };
    }
    if (rawCalls.length > 0 || !looksLikeRawToolCall(content)) {
      return { content, tool_calls: rawCalls.map(toFlatToolCall), usage, ttftMs, streamed };
    }
    const parsed = parseRawToolCalls(content);
    if (parsed && parsed.calls.length > 0) {
      return { content: parsed.narration, tool_calls: parsed.calls, usage, ttftMs, streamed };
    }
    if (attempt === 0) continue;
    return { content: stripRawToolMarkup(content), tool_calls: [], usage, ttftMs, streamed };
  }
  return { content: "", tool_calls: [], usage: null, ttftMs: null, streamed: false };
}

module.exports = {
  normalizeAgentHistory,
  looksLikeRawToolCall,
  parseRawToolCalls,
  createStreamTextFilter,
  stripRawToolMarkup,
  toFlatToolCall,
  callDeepSeekWithUsage,
  callDeepSeek,
  callDeepSeekStream,
  callDeepSeekAgentTurn,
};
