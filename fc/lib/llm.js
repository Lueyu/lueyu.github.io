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
const { normalizeUsage, mergeUsage, recordGlobalTokens } = require("./obs");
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

const RAW_TOOL_MARK_RE =
  /<\/?｜+|<\/?\s*[｜|]+\s*(?:DSML|tool[\s_▁]*call|function_calls)|DSML[｜|]|<\s*\/?\s*(?:tool[\s_]*call[\s_]*s?|function_calls|invoke|parameter)\b/i;

const RAW_CLOSED_TOOL_BLOCKS_RE = [
  /<[｜|]+\s*DSML\s*[｜|]+\s*function_calls\b[^>]*>[\s\S]*?<\/\s*[｜|]*\s*DSML\s*[｜|]*\s*function_calls\s*>/gi,
  /<[｜|]+\s*DSML\s*[｜|]+\s*([^\s>/]+)[^>]*>[\s\S]*?<\/\s*[｜|]+\s*DSML\s*[｜|]+\s*\1\s*>/gi,
  /<[｜|]+\s*tool[\s_▁]*calls?[\s_▁]*begin\s*[｜|]+>[\s\S]*?<[｜|]+\s*tool[\s_▁]*calls?[\s_▁]*end\s*[｜|]+>/gi,
  /<[^>]*\binvoke\b[^>]*>[\s\S]*?<\/[^>]*\binvoke\b[^>]*>/gi,
  /<\s*tool[\s_]*call[\s_]*s?\b[^>]*>[\s\S]*?<\/\s*tool[\s_]*call[\s_]*s?\s*>/gi,
];

const RAW_UNCLOSED_TOOL_START_RE =
  /(?:<\/?\s*[｜|]+\s*(?:DSML|tool[\s_▁]*call|function_calls)|<\/?｜{2,}|DSML[｜|]|<\s*\/?\s*(?:tool[\s_]*call[\s_]*s?|function_calls|invoke|parameter)\b)/i;

const STREAM_TOOL_MARKERS = [
  "<invoke",
  "</invoke",
  "<tool_call",
  "</tool_call",
  "<tool_calls",
  "</tool_calls",
  "<function_calls",
  "</function_calls",
  "<parameter",
  "</parameter",
  "dsml｜",
  "dsml|",
];

const PIPE_TOOL_PREFIX_RE =
  /^<\/?[｜|]+(?:\s*(?:d(?:s(?:m(?:l(?:\s*[｜|]?)?)?)?)?|t(?:o(?:o(?:l(?:[\s_▁]*c(?:a(?:l(?:l)?)?)?)?)?)?)?|f(?:u(?:n(?:c(?:t(?:i(?:o(?:n(?:_(?:c(?:a(?:l(?:l(?:s)?)?)?)?)?)?)?)?)?)?)?)?)?))?$/i;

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

function isPotentialToolPrefix(tail) {
  if (!tail) return false;
  if (tail === "<" || tail === "</") return true;
  if (PIPE_TOOL_PREFIX_RE.test(tail)) return true;
  const lower = tail.toLowerCase();
  return STREAM_TOOL_MARKERS.some((marker) => marker.startsWith(lower));
}

function findPotentialToolPrefixStart(buf) {
  const scanFrom = Math.max(0, buf.length - 28);
  for (let i = scanFrom; i < buf.length; i += 1) {
    if (isPotentialToolPrefix(buf.slice(i))) {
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
      let safe = startIdx === -1 ? pending : pending.slice(0, startIdx);
      safe = safe.replace(/<\/?｜+[\s\S]*$/g, "");
      emitSafe(safe);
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
    .replace(/<\/?｜+[^>]*>?/g, "")
    .replace(/<\/?[｜|]+\s*DSML[\s\S]*$/gi, "")
    .replace(/<\/?[^>]*(?:tool[\s_]*call[\s_]*s?|function_calls|invoke|parameter|DSML)[^>]*>/gi, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function flattenToolHistoryForFinalSynthesis(messages) {
  const out = [];
  let lastUserIdx = -1;
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i]?.role === "user") {
      lastUserIdx = i;
      break;
    }
  }
  const collectedEvidence = [];
  for (let i = 0; i < messages.length; i += 1) {
    const msg = messages[i];
    if (!msg || typeof msg !== "object") continue;
    if (msg.role === "system") {
      const cleanedSys = String(msg.content ?? "").replace(
        /请继续：要行动就调用工具，要说话就直接回复。/g,
        "所有工具调用已结束，严禁调用工具或输出任何工具/DSML 标记，请直接综合以下已收集的证据写出完整清晰的最终中文回复。",
      );
      out.push({ role: "system", content: cleanedSys });
      continue;
    }
    if (msg.role === "user") {
      out.push({ role: "user", content: msg.content });
      continue;
    }
    if (msg.role === "assistant") {
      const text = stripRawToolMarkup(String(msg.content ?? ""));
      if (text && (!Array.isArray(msg.tool_calls) || msg.tool_calls.length === 0)) {
        out.push({ role: "assistant", content: text });
      }
      continue;
    }
    if (msg.role === "tool" && i > lastUserIdx) {
      let snippet = String(msg.content ?? "").trim();
      try {
        const parsed = JSON.parse(snippet);
        if (parsed && typeof parsed === "object") {
          const summary = typeof parsed.summary === "string" ? parsed.summary : "";
          const dataStr = parsed.data ? JSON.stringify(parsed.data).slice(0, 2600) : "";
          snippet = summary ? `${summary}${dataStr ? `\n${dataStr}` : ""}` : snippet.slice(0, 2600);
        }
      } catch {
        snippet = snippet.slice(0, 2600);
      }
      if (snippet) collectedEvidence.push(snippet);
    }
  }
  if (collectedEvidence.length > 0) {
    const evidenceBlock = collectedEvidence.slice(-6).join("\n---\n").slice(0, 12000);
    out.push({
      role: "user",
      content: `【系统已自动整理本轮工具检索到的真实材料，工具调用已关闭】\n${evidenceBlock}\n\n请立刻基于上述真实材料，直接向访客给出完整、深入、有条理的最终回答。严禁再尝试调用任何工具，严禁输出任何 XML/DSML 标签或“我再去读一下代码”之类的过渡句。`,
    });
  } else {
    out.push({
      role: "user",
      content: "工具调用已关闭，请直接用自然语言回答访客刚才的问题，严禁输出任何工具或 DSML 标签。",
    });
  }
  return out;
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
  const timeoutMs = options.timeoutMs ?? 38000;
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
      if ((res.status === 429 || res.status === 500 || res.status === 502 || res.status === 503 || res.status === 504) && attempt + 1 < maxAttempts) {
        await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
        continue;
      }
      if (!res.ok) throw new Error(`deepseek upstream ${res.status}`);
      const data = await res.json();
      const usage = normalizeUsage(data.usage);
      if (usage) recordGlobalTokens(usage);
      return { message: data.choices?.[0]?.message ?? null, usage };
    } catch (err) {
      lastErr = err;
      if (attempt + 1 < maxAttempts) {
        await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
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
  const connectTimeoutMs = options.connectTimeoutMs ?? 25000;
  const idleTimeoutMs = options.idleTimeoutMs ?? 20000;
  const totalTimeoutMs = options.totalTimeoutMs ?? 55000;
  const maxAttempts = 1 + (options.retries ?? 1);
  let lastErr;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const startedAt = Date.now();
    const controller = new AbortController();
    let emittedAnyDelta = false;
    let connectTimer = null;
    let idleTimer = null;
    let totalTimer = null;

    const clearTimers = () => {
      if (connectTimer) {
        clearTimeout(connectTimer);
        connectTimer = null;
      }
      if (idleTimer) {
        clearTimeout(idleTimer);
        idleTimer = null;
      }
      if (totalTimer) {
        clearTimeout(totalTimer);
        totalTimer = null;
      }
    };
    const armIdleTimer = () => {
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(() => controller.abort(new Error("deepseek stream idle timeout")), idleTimeoutMs);
    };

    connectTimer = setTimeout(() => controller.abort(new Error("deepseek stream connect timeout")), connectTimeoutMs);
    totalTimer = setTimeout(() => controller.abort(new Error("deepseek stream total timeout")), totalTimeoutMs);

    try {
      const res = await fetch(`${DEEPSEEK_BASE}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY ?? ""}`,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      if (connectTimer) {
        clearTimeout(connectTimer);
        connectTimer = null;
      }
      if (
        (res.status === 429 || res.status === 500 || res.status === 502 || res.status === 503 || res.status === 504) &&
        attempt + 1 < maxAttempts
      ) {
        clearTimers();
        await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
        continue;
      }
      if (!res.ok) throw new Error(`deepseek upstream ${res.status}`);
      if (!res.body || typeof res.body.getReader !== "function") {
        const data = await res.json();
        clearTimers();
        const usage = normalizeUsage(data.usage);
        if (usage) recordGlobalTokens(usage);
        return {
          message: data.choices?.[0]?.message ?? null,
          usage,
          ttftMs: Date.now() - startedAt,
          streamed: false,
          emittedDelta: false,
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
        emittedAnyDelta = true;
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

      armIdleTimer();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        armIdleTimer();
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
      clearTimers();

      if (usage) recordGlobalTokens(usage);
      const tool_calls = [...toolCallMap.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
      return {
        message: { role: "assistant", content, tool_calls },
        usage,
        ttftMs: ttftMs ?? Date.now() - startedAt,
        streamed: true,
        emittedDelta: emittedAnyDelta,
      };
    } catch (err) {
      clearTimers();
      lastErr = err;
      if (!emittedAnyDelta && attempt + 1 < maxAttempts) {
        await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
        continue;
      }
      throw err;
    }
  }
  throw lastErr ?? new Error("deepseek stream failed");
}

async function callDeepSeekAgentTurn(messages, allowTools, onTextDelta, toolsOverride, maxTokensOverride) {
  const options = {
    temperature: 0.85,
    maxTokens: typeof maxTokensOverride === "number" && maxTokensOverride > 0 ? maxTokensOverride : AGENT_MAX_TOKENS,
    tools: allowTools ? (Array.isArray(toolsOverride) && toolsOverride.length > 0 ? toolsOverride : AGENT_TOOLS) : undefined,
  };
  const useStream = typeof onTextDelta === "function";
  let mergedUsage = null;
  let firstTtftMs = null;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    let result;
    try {
      result =
        useStream && attempt === 0
          ? await callDeepSeekStream(messages, options, onTextDelta)
          : await callDeepSeekWithUsage(messages, options);
    } catch (err) {
      if (attempt === 0) continue;
      throw err;
    }
    const message = result.message;
    mergedUsage = mergeUsage(mergedUsage, result.usage ?? null);
    if (firstTtftMs === null && typeof result.ttftMs === "number") firstTtftMs = result.ttftMs;
    const streamed = Boolean(result.streamed);
    const content = typeof message?.content === "string" ? message.content.trim() : "";
    const rawCalls = Array.isArray(message?.tool_calls) ? message.tool_calls : [];

    if (!allowTools) {
      const cleaned = stripRawToolMarkup(content);
      const triedRawTool = looksLikeRawToolCall(content) || rawCalls.length > 0;
      if ((!triedRawTool && cleaned) || attempt === 1) {
        return { content: cleaned, tool_calls: [], usage: mergedUsage, ttftMs: firstTtftMs, streamed };
      }
      // DeepSeek emitted raw DSML or empty text while tools are disabled (often triggered by prior tool_calls in history).
      // Flatten tool history to plain text and synthesize cleanly once so we never leak half-sentence narration or 502.
      const flatMessages = flattenToolHistoryForFinalSynthesis(messages);
      const recovered = await callDeepSeekWithUsage(flatMessages, {
        ...options,
        tools: undefined,
        temperature: 0.7,
      });
      mergedUsage = mergeUsage(mergedUsage, recovered.usage ?? null);
      const recContent = stripRawToolMarkup(typeof recovered.message?.content === "string" ? recovered.message.content : "");
      return {
        content: recContent || cleaned,
        tool_calls: [],
        usage: mergedUsage,
        ttftMs: firstTtftMs,
        streamed: false,
        recovered: true,
      };
    }

    if (rawCalls.length > 0) {
      return { content: stripRawToolMarkup(content), tool_calls: rawCalls.map(toFlatToolCall), usage: mergedUsage, ttftMs: firstTtftMs, streamed };
    }
    if (!looksLikeRawToolCall(content)) {
      return { content, tool_calls: [], usage: mergedUsage, ttftMs: firstTtftMs, streamed };
    }
    const parsed = parseRawToolCalls(content);
    if (parsed && parsed.calls.length > 0) {
      return { content: stripRawToolMarkup(parsed.narration), tool_calls: parsed.calls, usage: mergedUsage, ttftMs: firstTtftMs, streamed };
    }
    if (attempt === 0) continue;
    return { content: stripRawToolMarkup(content), tool_calls: [], usage: mergedUsage, ttftMs: firstTtftMs, streamed };
  }
  return { content: "", tool_calls: [], usage: mergedUsage, ttftMs: firstTtftMs, streamed: false };
}

module.exports = {
  normalizeAgentHistory,
  looksLikeRawToolCall,
  parseRawToolCalls,
  createStreamTextFilter,
  stripRawToolMarkup,
  flattenToolHistoryForFinalSynthesis,
  toFlatToolCall,
  callDeepSeekWithUsage,
  callDeepSeek,
  callDeepSeekStream,
  callDeepSeekAgentTurn,
};
