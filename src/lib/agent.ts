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
const AGENT_TIMEOUT_MS = 30000;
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
 * Self-healing wire sanitizer:
 * 1. Trims to the latest window starting at a `user` turn.
 * 2. Drops dangling unmatched `tool` messages or unclosed `assistant.tool_calls`
 *    (e.g. if the browser refreshed mid-turn), preventing backend 400 deadlocks.
 */
export function sanitizeWireForServer(wire: WireMessage[], limit: number = PAYLOAD_LIMIT): WireMessage[] {
  const windowed = wire.length > limit ? wire.slice(-limit) : [...wire];
  const firstUser = windowed.findIndex((msg) => msg.role === "user");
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

export interface AgentTurnResponse {
  narration: string | null;
  tool_calls: WireToolCall[] | null;
  reply: string | null;
  remaining: number;
}

let agentEndpointMissing = false;

function stripRawToolMarks(text: string): string {
  return text
    .replace(/<｜[^>]*>/g, "")
    .replace(/<\/?[^>]*(?:tool[\s_]*call[\s_]*s?|invoke|parameter|DSML)[^>]*>/gi, "")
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

export async function agentCall(input: {
  messages: WireMessage[];
  allowTools?: boolean;
  surface?: "panel" | "lens";
  lens?: { title: string; text: string };
  pageContext?: AgentPageContext;
  signal?: AbortSignal;
}): Promise<AgentTurnResponse | null> {
  if (agentEndpointMissing) return null;
  const payload = {
    messages: input.surface === "lens" ? [] : sanitizeWireForServer(input.messages, PAYLOAD_LIMIT),
    allowTools: input.allowTools,
    surface: input.surface,
    lens: input.lens,
    pageContext: input.pageContext,
  };
  const res = await fetchWithRetry(
    `${ENDPOINT}/api/agent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    { timeoutMs: AGENT_TIMEOUT_MS, signal: input.signal, retries: 1 },
  );
  if (res.status === 404) {
    agentEndpointMissing = true;
    return null;
  }
  if (!res.ok) throw new AgentError(res.status, errorText(res.status));
  let data: {
    reply?: unknown;
    narration?: unknown;
    tool_calls?: unknown;
    remaining?: unknown;
  };
  try {
    data = (await res.json()) as typeof data;
  } catch {
    throw new AgentError(502, errorText(502));
  }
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
  return {
    narration,
    tool_calls: tool_calls.length ? tool_calls : null,
    reply,
    remaining: typeof data.remaining === "number" ? data.remaining : 0,
  };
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

export async function requestLensExplain(title: string, text: string): Promise<string> {
  const viaAgent = await agentCall({ messages: [], surface: "lens", lens: { title, text }, allowTools: false });
  if (viaAgent) {
    if (!viaAgent.reply) throw new AgentError(502, errorText(502));
    return viaAgent.reply;
  }
  return legacyChat([
    {
      role: "user",
      content: `访客用放大镜点中了页面上的区块「${title}」，内容摘录：\n${text}\n\n你是 Lueyu 个人网站温和友善、有亲和力的技术向导：用轻松清晰的同行口吻，3~5 句中文纯文本讲清这是什么，并自然点出背后的工程思考或亮点，不要自我介绍。`,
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
  const res = await fetchWithRetry(
    `${ENDPOINT}/api/message`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    },
    { timeoutMs: 20000, retries: 0 },
  );
  if (!res.ok) throw new AgentError(res.status, errorText(res.status));
}
