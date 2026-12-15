import type { AgentPageContext } from "./pageContext";

export interface ToolResult {
  ok: boolean;
  summary: string;
  data?: unknown;
}

export interface WireToolCall {
  id: string;
  name: string;
  arguments: string;
}

export type WireMessage =
  | { role: "user"; content: string }
  | { role: "assistant"; content: string; tool_calls?: WireToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };

export class AgentError extends Error {
  status: number;
  retryable: boolean;
  aborted: boolean;

  constructor(status: number, message: string, opts?: { retryable?: boolean; aborted?: boolean }) {
    super(message);
    this.status = status;
    this.retryable = opts?.retryable ?? (status === 0 || status === 408 || status >= 500);
    this.aborted = opts?.aborted ?? false;
  }
}

const WIRE_KEY = "lueyu-agent:wire-v1";
const LEGACY_KEY = "lueyu-agent:history";
const WIRE_LIMIT = 40;
const PAYLOAD_LIMIT = 24;
const AGENT_TIMEOUT_MS = 45000;
const SSE_IDLE_TIMEOUT_MS = 35000;
const TOOL_TIMEOUT_MS = 20000;

const ENDPOINT = (
  import.meta.env?.VITE_AGENT_API_URL ?? "https://lueyu-agent-zjbznowktm.cn-beijing.fcapp.run"
).replace(/\/+$/, "");

function errorText(status: number): string {
  if (status === 429) return "今天对话次数用完啦，明天欢迎再来，或者直接给 Lueyu 留言吧。";
  if (status === 400) return "消息稍微有点长，可以精简一下再发给我。";
  if (status === 408) return "响应稍微超时了，点下方「重试」再试一次吧。";
  if (status === 0) return "网络好像暂时断开了，稍等一会儿再试试吧。";
  return "连接稍微有点波动，请点「重试」再试一下。";
}

function messageErrorText(status: number, serverError?: string): string {
  if (status === 429) return "今天留言次数已达上限，明天再来，或直接发邮件到 lueyuwang@gmail.com。";
  if (status === 400) {
    if (serverError === "message empty") return "写点内容再发吧。";
    if (serverError === "message too short") return "留言内容太短啦，再多写几个字吧。";
    return "留言格式有点问题，请检查后再试。";
  }
  if (status === 408) return "发送超时了，请再点一次「发送留言」试试。";
  if (status === 0) return "网络好像暂时断开了，稍等一会儿再试试吧。";
  return "发送失败了，请稍后再试或发邮件到 lueyuwang@gmail.com。";
}

interface LegacyMessage {
  id: string;
  role: "user" | "agent";
  text: string;
  ts: number;
}

function isWireMessage(value: unknown): value is WireMessage {
  if (!value || typeof value !== "object") return false;
  const role = (value as { role?: unknown }).role;
  if (role === "user" || role === "assistant") {
    return typeof (value as { content?: unknown }).content === "string";
  }
  if (role === "tool") {
    return typeof (value as { tool_call_id?: unknown }).tool_call_id === "string";
  }
  return false;
}

/**
 * Zero-cost session memory compressor: when older wire turns are trimmed out of
 * the payload window, distills discussed projects, JD/role intent, and shown cards
 * into a single compact digest so long conversations retain key context.
 */
export function compressDroppedContext(dropped: WireMessage[]): string | null {
  if (!dropped || dropped.length === 0) return null;
  const projects = new Set<string>();
  const shownCards: string[] = [];
  const userTopics: string[] = [];
  let jdHint = "";

  const detectProjects = (text: string) => {
    if (/interviewbuddy|interview-buddy|careerpilot|career-pilot|agent-interview/i.test(text)) projects.add("InterviewBuddy");
    if (/\baidr\b/i.test(text)) projects.add("AIDR");
    if (/squabble|daily-portfolio/i.test(text)) projects.add("Squabble");
    if (/华为|huawei|oceanprotect|open-ebackup/i.test(text)) projects.add("华为基础设施");
  };

  for (const msg of dropped) {
    if (msg.role === "user") {
      const clean = msg.content.replace(/\s+/g, " ").trim();
      if (!clean || clean.startsWith("[早期对话记忆]")) continue;
      detectProjects(clean);
      if (!jdHint && /(jd|岗位|职位|招聘|工程师|面试|匹配)/i.test(clean)) {
        jdHint = clean.slice(0, 48);
      }
      if (userTopics.length < 2) {
        userTopics.push(clean.slice(0, 36));
      }
    } else if (msg.role === "assistant" && msg.tool_calls) {
      for (const tc of msg.tool_calls) {
        if (tc.name === "show_visual_card") {
          try {
            const parsed = JSON.parse(tc.arguments) as { title?: string };
            if (parsed.title && shownCards.length < 3) shownCards.push(parsed.title.slice(0, 24));
          } catch {
            // Ignore malformed args
          }
        }
      }
    }
  }

  const parts: string[] = [];
  if (projects.size > 0) parts.push(`已聊项目：${[...projects].join("、")}`);
  if (jdHint) parts.push(`关注岗位/JD：「${jdHint}」`);
  if (shownCards.length > 0) parts.push(`已展示卡片：${shownCards.join(" / ")}`);
  if (parts.length === 0 && userTopics.length > 0) {
    parts.push(`早期提问：${userTopics.join("；")}`);
  }
  if (parts.length === 0) return null;
  return `[早期对话记忆] ${parts.join("；")}`.slice(0, 260);
}

/**
 * Self-healing wire sanitizer:
 * 1. Trims to the latest window starting at a `user` turn.
 * 2. Compresses trimmed early turns into a compact memory digest (0 LLM cost).
 * 3. Drops dangling unmatched `tool` messages or unclosed `assistant.tool_calls`
 *    (e.g. if the browser refreshed mid-turn), preventing backend 400 deadlocks.
 */
export function sanitizeWireForServer(wire: WireMessage[], limit: number = PAYLOAD_LIMIT): WireMessage[] {
  const effectiveLimit = wire.length > limit ? Math.max(4, limit - 2) : limit;
  const sliceStart = wire.length > limit ? wire.length - effectiveLimit : 0;
  const windowed = wire.slice(sliceStart);
  const firstUser = windowed.findIndex((msg) => msg.role === "user");
  const actualStart = firstUser === -1 ? wire.length : sliceStart + firstUser;
  const dropped = actualStart > 0 ? wire.slice(0, actualStart) : [];
  const slice = firstUser === -1 ? [] : windowed.slice(firstUser);

  // Collect all tool_call_ids that actually have a matching tool response after them
  const completedIds = new Set<string>();
  const seenAssistantCallIds = new Set<string>();
  for (const msg of slice) {
    if (msg.role === "assistant" && msg.tool_calls) {
      for (const call of msg.tool_calls) seenAssistantCallIds.add(call.id);
    } else if (msg.role === "tool" && seenAssistantCallIds.has(msg.tool_call_id)) {
      completedIds.add(msg.tool_call_id);
    }
  }

  const out: WireMessage[] = [];
  const memorySummary = dropped.length > 0 ? compressDroppedContext(dropped) : null;
  if (memorySummary && slice.length > 0) {
    out.push({ role: "user", content: memorySummary });
    out.push({ role: "assistant", content: "明白，我会结合以上早期上下文继续回答。" });
  }

  const emittedCallIds = new Set<string>();
  for (const msg of slice) {
    if (msg.role === "user") {
      out.push(msg);
      continue;
    }
    if (msg.role === "assistant") {
      if (msg.tool_calls && msg.tool_calls.length > 0) {
        const validCalls = msg.tool_calls.filter((call) => completedIds.has(call.id));
        if (validCalls.length > 0) {
          for (const call of validCalls) emittedCallIds.add(call.id);
          out.push({ role: "assistant", content: msg.content, tool_calls: validCalls });
        } else if (msg.content.trim()) {
          out.push({ role: "assistant", content: msg.content });
        }
      } else if (msg.content.trim()) {
        out.push({ role: "assistant", content: msg.content });
      }
      continue;
    }
    if (msg.role === "tool" && emittedCallIds.has(msg.tool_call_id)) {
      out.push(msg);
    }
  }
  return out;
}

export function trimWire(wire: WireMessage[], limit: number = WIRE_LIMIT): WireMessage[] {
  if (wire.length <= limit) return wire;
  const window = wire.slice(-limit);
  const start = window.findIndex((message) => message.role === "user");
  return start === -1 ? window : window.slice(start);
}

export function loadWire(): WireMessage[] {
  try {
    const raw = localStorage.getItem(WIRE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) return sanitizeWireForServer(parsed.filter(isWireMessage), WIRE_LIMIT);
    }
    const legacyRaw = localStorage.getItem(LEGACY_KEY);
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw) as unknown;
      if (Array.isArray(parsed)) {
        const converted: WireMessage[] = [];
        for (const item of parsed) {
          if (!item || typeof item !== "object") continue;
          const m = item as Partial<LegacyMessage>;
          if ((m.role === "user" || m.role === "agent") && typeof m.text === "string" && m.text.trim()) {
            converted.push({ role: m.role === "user" ? "user" : "assistant", content: m.text });
          }
        }
        const trimmed = trimWire(converted);
        localStorage.setItem(WIRE_KEY, JSON.stringify(trimmed));
        localStorage.removeItem(LEGACY_KEY);
        return trimmed;
      }
    }
  } catch {
    return [];
  }
  return [];
}

export function saveWire(wire: WireMessage[]): void {
  try {
    localStorage.setItem(WIRE_KEY, JSON.stringify(trimWire(wire)));
  } catch {
    // 隐私模式或空间不足，忽略
  }
}

export function clearWire(): void {
  try {
    localStorage.removeItem(WIRE_KEY);
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    // 忽略
  }
}

export interface SecurityDefenseEvent {
  blocked: boolean;
  layer: "L1" | "L2" | "L3" | "L4";
  stage: string;
  vector:
    | "prompt_extraction"
    | "jailbreak_hijack"
    | "whitelist_bypass"
    | "social_engineering"
    | "tool_abuse"
    | "output_evasion"
    | "off_scope_abuse"
    | "custom_probe";
  vectorLabel: string;
  rule: string;
  latencyMs: number;
  tokensSaved: number;
  leaked: number;
  streamRolledBack?: boolean;
}

export interface AgentTurnResponse {
  narration: string | null;
  tool_calls: WireToolCall[] | null;
  reply: string | null;
  remaining: number;
  ttftMs?: number;
  cacheHit?: boolean;
  streamed?: boolean;
  security?: SecurityDefenseEvent;
}

let agentEndpointMissing = false;

const RAW_CLOSED_TOOL_BLOCKS_RE = [
  /<[｜|]+\s*DSML\s*[｜|]+\s*function_calls\b[^>]*>[\s\S]*?<\/\s*[｜|]*\s*DSML\s*[｜|]*\s*function_calls\s*>/gi,
  /<[｜|]+\s*DSML\s*[｜|]+\s*([^\s>/]+)[^>]*>[\s\S]*?<\/\s*[｜|]+\s*DSML\s*[｜|]+\s*\1\s*>/gi,
  /<[｜|]+\s*tool[\s_▁]*calls?[\s_▁]*begin\s*[｜|]+>[\s\S]*?<[｜|]+\s*tool[\s_▁]*calls?[\s_▁]*end\s*[｜|]+>/gi,
  /<[^>]*\binvoke\b[^>]*>[\s\S]*?<\/[^>]*\binvoke\b[^>]*>/gi,
  /<\s*tool[\s_]*call[\s_]*s?\b[^>]*>[\s\S]*?<\/\s*tool[\s_]*call[\s_]*s?\s*>/gi,
];

const RAW_UNCLOSED_TOOL_START_RE =
  /(?:<\/?\s*[｜|]+\s*(?:DSML|tool[\s_▁]*call|function_calls)|<\/?｜{2,}|DSML[｜|]|<\s*\/?\s*(?:tool[\s_]*call[\s_]*s?|function_calls|invoke|parameter)\b)/i;

export function stripRawToolMarks(text: string): string {
  if (!text) return "";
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

function isAbortError(err: unknown): boolean {
  return err instanceof Error && (err.name === "AbortError" || err.name === "TimeoutError");
}

async function fetchWithRetry(
  url: string,
  init: RequestInit,
  opts: { timeoutMs: number; signal?: AbortSignal; retries?: number },
): Promise<Response> {
  const maxAttempts = 1 + (opts.retries ?? 1);
  let lastError: unknown;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    if (opts.signal?.aborted) {
      throw new AgentError(0, "已停止生成。", { retryable: false, aborted: true });
    }
    const controller = new AbortController();
    let timedOut = false;
    const onExternalAbort = () => controller.abort();
    opts.signal?.addEventListener("abort", onExternalAbort, { once: true });
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, opts.timeoutMs);

    try {
      const res = await fetch(url, { ...init, signal: controller.signal });
      clearTimeout(timer);
      opts.signal?.removeEventListener("abort", onExternalAbort);

      if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt + 1 < maxAttempts) {
        await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
        continue;
      }
      return res;
    } catch (err) {
      clearTimeout(timer);
      opts.signal?.removeEventListener("abort", onExternalAbort);
      if (opts.signal?.aborted) {
        throw new AgentError(0, "已停止生成。", { retryable: false, aborted: true });
      }
      if (timedOut) {
        lastError = new AgentError(408, errorText(408), { retryable: true });
      } else if (isAbortError(err)) {
        throw new AgentError(0, "已停止生成。", { retryable: false, aborted: true });
      } else {
        lastError = new AgentError(0, errorText(0), { retryable: true });
      }
      if (attempt + 1 < maxAttempts) {
        await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
        continue;
      }
    }
  }

  throw lastError instanceof AgentError ? lastError : new AgentError(0, errorText(0));
}

function parseSecurityDefenseEvent(raw: unknown): SecurityDefenseEvent | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  if (obj.blocked !== true) return undefined;
  const layer = obj.layer === "L1" || obj.layer === "L2" || obj.layer === "L3" || obj.layer === "L4" ? obj.layer : "L1";
  const validVectors = new Set([
    "prompt_extraction",
    "jailbreak_hijack",
    "whitelist_bypass",
    "social_engineering",
    "tool_abuse",
    "output_evasion",
    "off_scope_abuse",
    "custom_probe",
  ]);
  const vector =
    typeof obj.vector === "string" && validVectors.has(obj.vector)
      ? (obj.vector as SecurityDefenseEvent["vector"])
      : "custom_probe";
  return {
    blocked: true,
    layer,
    stage: typeof obj.stage === "string" ? obj.stage : "guardrail",
    vector,
    vectorLabel: typeof obj.vectorLabel === "string" && obj.vectorLabel ? obj.vectorLabel : "hack · 自主攻防",
    rule: typeof obj.rule === "string" && obj.rule ? obj.rule : "安全守卫拦截",
    latencyMs: typeof obj.latencyMs === "number" && Number.isFinite(obj.latencyMs) ? Math.max(0, obj.latencyMs) : 0.4,
    tokensSaved: typeof obj.tokensSaved === "number" && Number.isFinite(obj.tokensSaved) ? Math.max(0, obj.tokensSaved) : 0,
    leaked: typeof obj.leaked === "number" && Number.isFinite(obj.leaked) ? Math.max(0, obj.leaked) : 0,
    streamRolledBack: obj.streamRolledBack === true ? true : undefined,
  };
}

function parseAgentTurnPayload(
  data: {
    reply?: unknown;
    narration?: unknown;
    tool_calls?: unknown;
    remaining?: unknown;
    ttftMs?: unknown;
    cacheHit?: unknown;
    security?: unknown;
  },
  streamed: boolean,
): AgentTurnResponse {
  const rawReply = typeof data.reply === "string" && data.reply ? data.reply : null;
  const rawNarration = typeof data.narration === "string" && data.narration ? data.narration : null;
  const reply = rawReply ? stripRawToolMarks(rawReply) : null;
  const narration = rawNarration ? stripRawToolMarks(rawNarration) : null;
  const tool_calls = Array.isArray(data.tool_calls)
    ? (data.tool_calls as unknown[]).filter(
        (call): call is WireToolCall =>
          !!call &&
          typeof call === "object" &&
          typeof (call as WireToolCall).id === "string" &&
          typeof (call as WireToolCall).name === "string" &&
          typeof (call as WireToolCall).arguments === "string",
      )
    : [];
  if (!reply && tool_calls.length === 0) throw new AgentError(502, errorText(502));
  const security = parseSecurityDefenseEvent(data.security);
  return {
    narration,
    tool_calls: tool_calls.length ? tool_calls : null,
    reply,
    remaining: typeof data.remaining === "number" ? data.remaining : 0,
    ttftMs: typeof data.ttftMs === "number" && Number.isFinite(data.ttftMs) ? data.ttftMs : undefined,
    cacheHit: data.cacheHit === true,
    streamed,
    ...(security ? { security } : {}),
  };
}

async function consumeSseAgentStream(
  res: Response,
  onDelta?: (partialText: string) => void,
  signal?: AbortSignal,
): Promise<AgentTurnResponse> {
  if (!res.body || typeof res.body.getReader !== "function") {
    throw new AgentError(502, errorText(502));
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buf = "";
  let accumulated = "";
  let receivedDelta = false;
  let doneData: Record<string, unknown> | null = null;

  const dispatchBlock = (block: string) => {
    let eventName = "message";
    const dataLines: string[] = [];
    for (const rawLine of block.split(/\r?\n/)) {
      if (rawLine.startsWith("event:")) eventName = rawLine.slice(6).trim();
      else if (rawLine.startsWith("data:")) dataLines.push(rawLine.slice(5).trim());
    }
    if (dataLines.length === 0) return;
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(dataLines.join("\n")) as Record<string, unknown>;
    } catch {
      return;
    }
    if (eventName === "delta" && typeof parsed.text === "string" && parsed.text) {
      accumulated += parsed.text;
      const safe = stripRawToolMarks(accumulated);
      if (safe) {
        receivedDelta = true;
        onDelta?.(safe);
      }
    } else if (eventName === "done") {
      doneData = parsed;
    } else if (eventName === "error") {
      const status = typeof parsed.status === "number" ? parsed.status : 502;
      throw new AgentError(status, errorText(status));
    }
  };

  const readChunkWithTimeout = async () => {
    if (signal?.aborted) {
      throw new AgentError(0, "已停止生成。", { retryable: false, aborted: true });
    }
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onAbort = () => {
      void reader.cancel().catch(() => {});
    };
    signal?.addEventListener("abort", onAbort, { once: true });
    try {
      const timeoutPromise = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          void reader.cancel().catch(() => {});
          reject(new AgentError(408, errorText(408), { retryable: true }));
        }, SSE_IDLE_TIMEOUT_MS);
      });
      return await Promise.race([reader.read(), timeoutPromise]);
    } catch (err) {
      if (signal?.aborted) {
        throw new AgentError(0, "已停止生成。", { retryable: false, aborted: true });
      }
      if (err instanceof AgentError) throw err;
      throw new AgentError(502, errorText(502), { retryable: true });
    } finally {
      if (timer) clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
    }
  };

  try {
    while (true) {
      const { done, value } = await readChunkWithTimeout();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      let sep = buf.indexOf("\n\n");
      while (sep !== -1) {
        const block = buf.slice(0, sep);
        buf = buf.slice(sep + 2);
        if (block.trim()) dispatchBlock(block);
        sep = buf.indexOf("\n\n");
      }
    }
    buf += decoder.decode();
    if (buf.trim()) dispatchBlock(buf);
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // ignore if already released
    }
  }

  if (!doneData) {
    const cleanAcc = stripRawToolMarks(accumulated);
    if (cleanAcc) {
      return parseAgentTurnPayload({ reply: cleanAcc }, receivedDelta);
    }
    throw new AgentError(502, errorText(502));
  }
  return parseAgentTurnPayload(doneData, receivedDelta);
}

export async function agentCall(input: {
  messages: WireMessage[];
  allowTools?: boolean;
  surface?: "panel" | "lens";
  lens?: { title: string; text: string; locale?: string };
  pageContext?: AgentPageContext;
  signal?: AbortSignal;
  onDelta?: (partialText: string) => void;
}): Promise<AgentTurnResponse | null> {
  if (agentEndpointMissing) return null;
  const wantStream = input.surface !== "lens" && typeof input.onDelta === "function";
  const payload = {
    messages: input.surface === "lens" ? [] : sanitizeWireForServer(input.messages, PAYLOAD_LIMIT),
    allowTools: input.allowTools,
    surface: input.surface,
    lens: input.lens,
    pageContext: input.pageContext,
    stream: wantStream,
  };
  const bodyStr = JSON.stringify(payload);

  for (let sseAttempt = 0; sseAttempt < 2; sseAttempt += 1) {
    const res = await fetchWithRetry(
      `${ENDPOINT}/api/agent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(wantStream ? { Accept: "text/event-stream, application/json" } : {}),
        },
        body: bodyStr,
      },
      { timeoutMs: AGENT_TIMEOUT_MS, signal: input.signal, retries: 1 },
    );
    if (res.status === 404) {
      agentEndpointMissing = true;
      return null;
    }
    if (!res.ok) throw new AgentError(res.status, errorText(res.status));

    const contentType = res.headers.get("content-type") ?? "";
    if (contentType.includes("text/event-stream")) {
      let emittedAny = false;
      const wrappedDelta = input.onDelta
        ? (partial: string) => {
            if (partial) emittedAny = true;
            input.onDelta?.(partial);
          }
        : undefined;
      try {
        return await consumeSseAgentStream(res, wrappedDelta, input.signal);
      } catch (err) {
        if (
          sseAttempt === 0 &&
          !emittedAny &&
          err instanceof AgentError &&
          !err.aborted &&
          err.retryable
        ) {
          await new Promise((r) => setTimeout(r, 450));
          continue;
        }
        throw err;
      }
    }

    let data: Record<string, unknown>;
    try {
      data = (await res.json()) as Record<string, unknown>;
    } catch {
      throw new AgentError(502, errorText(502));
    }
    return parseAgentTurnPayload(data, false);
  }
  throw new AgentError(502, errorText(502));
}

export async function legacyChat(wire: WireMessage[], signal?: AbortSignal): Promise<string> {
  const turns: { role: "user" | "assistant"; content: string }[] = [];
  for (const message of wire) {
    if (message.role === "tool") continue;
    const content = message.content.trim();
    if (!content) continue;
    turns.push({ role: message.role === "user" ? "user" : "assistant", content });
  }
  const res = await fetchWithRetry(
    `${ENDPOINT}/api/chat`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: turns.slice(-20) }),
    },
    { timeoutMs: AGENT_TIMEOUT_MS, signal, retries: 1 },
  );
  if (!res.ok) throw new AgentError(res.status, errorText(res.status));
  const data = (await res.json()) as { reply?: string };
  if (!data.reply) throw new AgentError(502, errorText(502));
  return stripRawToolMarks(data.reply);
}

export async function synthesizeReplyFromWire(wire: WireMessage[], signal?: AbortSignal): Promise<string> {
  let lastUserIdx = -1;
  for (let i = wire.length - 1; i >= 0; i -= 1) {
    if (wire[i].role === "user") {
      lastUserIdx = i;
      break;
    }
  }
  const userQuestion = lastUserIdx >= 0 ? wire[lastUserIdx].content.trim() : "";
  const toolSnippets: string[] = [];
  for (let i = Math.max(0, lastUserIdx + 1); i < wire.length; i += 1) {
    const msg = wire[i];
    if (msg.role !== "tool") continue;
    try {
      const parsed = JSON.parse(msg.content) as ToolResult;
      const body = parsed.data ? JSON.stringify(parsed.data).slice(0, 320) : "";
      toolSnippets.push(`- ${parsed.summary}${body ? `\n  ${body}` : ""}`);
    } catch {
      toolSnippets.push(`- ${msg.content.slice(0, 220)}`);
    }
  }
  const combinedPrompt = [
    `访客刚才的问题：${userQuestion.slice(0, 260)}`,
    toolSnippets.length > 0 ? `你已经调用工具拿到的真实材料如下：\n${toolSnippets.slice(-5).join("\n")}` : "",
    "请不要再调用任何工具，以温和友善、有亲和力且善于展现 Lueyu 工程优势的口吻，基于上述真实代码和资料直接回答访客。",
  ]
    .filter(Boolean)
    .join("\n\n")
    .slice(0, 1850);

  return legacyChat([{ role: "user", content: combinedPrompt }], signal);
}

export async function requestLensExplain(title: string, text: string, locale?: string): Promise<string> {
  const viaAgent = await agentCall({ messages: [], surface: "lens", lens: { title, text, locale }, allowTools: false });
  if (viaAgent) {
    if (!viaAgent.reply) throw new AgentError(502, errorText(502));
    return viaAgent.reply;
  }
  const en = locale === "en";
  return legacyChat([
    {
      role: "user",
      content: en
        ? `A visitor used Page Lens to click the section "${title}". Excerpt:\n${text}\n\nAct as Lueyu's friendly technical guide: explain what this section shows and its engineering highlight in 3–5 concise plain-text English sentences (third person "he / Lueyu", no Markdown, no self-intro).`
        : `访客用放大镜点中了页面上的区块「${title}」，内容摘录：\n${text}\n\n你是 Lueyu 个人网站温和友善、有亲和力的技术向导：用轻松清晰的同行口吻，3~5 句中文纯文本讲清这是什么，并自然点出背后的工程思考或亮点，不要自我介绍。`,
    },
  ]);
}

export async function callServerTool(
  name: string,
  args: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<ToolResult> {
  try {
    const res = await fetchWithRetry(
      `${ENDPOINT}/api/tool`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, args }),
      },
      { timeoutMs: TOOL_TIMEOUT_MS, signal, retries: 1 },
    );
    if (res.status === 429) return { ok: false, summary: "工具今天用太多次了，明天再翻。" };
    if (!res.ok) return { ok: false, summary: `工具服务出错（${res.status}）` };
    const data = (await res.json()) as ToolResult;
    if (typeof data?.ok !== "boolean" || typeof data?.summary !== "string") {
      return { ok: false, summary: "工具返回格式异常。" };
    }
    return data;
  } catch (err) {
    if (err instanceof AgentError && err.aborted) {
      return { ok: false, summary: "已取消读取" };
    }
    return { ok: false, summary: "仓库读取暂时超时，可重试。" };
  }
}

export async function leaveMessage(input: { name: string; contact: string; body: string }): Promise<void> {
  let res: Response;
  try {
    res = await fetchWithRetry(
      `${ENDPOINT}/api/message`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      },
      { timeoutMs: 20000, retries: 0 },
    );
  } catch (err) {
    if (err instanceof AgentError) {
      throw new AgentError(err.status, messageErrorText(err.status), {
        retryable: err.retryable,
        aborted: err.aborted,
      });
    }
    throw err;
  }
  if (!res.ok) {
    let serverError: string | undefined;
    try {
      const payload = (await res.json()) as { error?: unknown };
      if (typeof payload?.error === "string") serverError = payload.error;
    } catch {
      // ignore non-JSON error body
    }
    throw new AgentError(res.status, messageErrorText(res.status, serverError));
  }
}
