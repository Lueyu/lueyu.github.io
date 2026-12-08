import {
  agentCall,
  AgentError,
  legacyChat,
  sanitizeWireForServer,
  synthesizeReplyFromWire,
  type AgentTurnResponse,
  type SecurityDefenseEvent,
  type ToolResult,
  type WireMessage,
  type WireToolCall,
} from "./agent";
import { executeTool, isParallelSafeTool } from "./agentTools";
import type { AgentPageContext } from "./pageContext";

export type AgentPhase = "thinking" | "acting" | "done";

const MAX_TOOL_ROUNDS = 6;
const PAYLOAD_LIMIT = 24;
const NAVIGATION_TOOLS = new Set(["open_project", "open_section", "open_wechat"]);

export interface TurnTelemetry {
  elapsedMs: number;
  toolCount: number;
  ttftMs?: number;
  cacheHit?: boolean;
}

export interface TurnHooks {
  onWire: (messages: WireMessage[]) => void;
  onPhase?: (phase: AgentPhase, detail?: string) => void;
  onNavigate?: (toolName: string) => void;
  onToolTiming?: (toolCallId: string, durationMs: number) => void;
  onStreamDelta?: (partialText: string) => void;
}

export interface TurnResult {
  wire: WireMessage[];
  reply: string;
  telemetry: TurnTelemetry;
  streamed?: boolean;
  security?: SecurityDefenseEvent;
}

export interface RuntimeDeps {
  callAgent?: (input: {
    messages: WireMessage[];
    allowTools: boolean;
    pageContext?: AgentPageContext;
    signal?: AbortSignal;
    onDelta?: (partialText: string) => void;
  }) => Promise<AgentTurnResponse | null>;
  runTool?: (name: string, argsJson: string, signal?: AbortSignal) => Promise<ToolResult>;
  fallbackChat?: (wire: WireMessage[], signal?: AbortSignal) => Promise<string>;
  synthesize?: (wire: WireMessage[], signal?: AbortSignal) => Promise<string>;
  pageContext?: AgentPageContext;
  signal?: AbortSignal;
  delayMs?: number;
}

function sleep(ms: number): Promise<void> {
  return ms > 0 ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve();
}

function normalizeSignature(call: WireToolCall): string {
  try {
    const parsed = JSON.parse(call.arguments || "{}") as Record<string, unknown>;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const sorted = Object.keys(parsed)
        .sort()
        .reduce<Record<string, unknown>>((acc, key) => {
          acc[key] = parsed[key];
          return acc;
        }, {});
      return `${call.name}:${JSON.stringify(sorted)}`;
    }
  } catch {
    // Fall back to raw string
  }
  return `${call.name}:${call.arguments}`;
}

export async function runAgentTurn(
  base: WireMessage[],
  userText: string,
  hooks: TurnHooks,
  deps: RuntimeDeps = {},
): Promise<TurnResult> {
  const callAgent = deps.callAgent ?? ((input) => agentCall(input));
  const runTool = deps.runTool ?? executeTool;
  const fallbackChat = deps.fallbackChat ?? legacyChat;
  const synthesize = deps.synthesize ?? synthesizeReplyFromWire;
  const delayMs = deps.delayMs ?? 90;
  const signal = deps.signal;
  const startedAt = Date.now();
  let totalToolCount = 0;
  let firstTtftMs: number | undefined;
  let anyCacheHit = false;
  let finalStreamed = false;

  const wire: WireMessage[] = [...base];
  const seenSignatures = new Map<string, ToolResult>();

  const push = (messages: WireMessage[]) => {
    wire.push(...messages);
    hooks.onWire(messages);
  };

  push([{ role: "user", content: userText }]);

  for (let round = 0; round <= MAX_TOOL_ROUNDS; round += 1) {
    if (signal?.aborted) {
      throw new AgentError(0, "已停止生成。", { retryable: false, aborted: true });
    }
    const isFinalRound = round === MAX_TOOL_ROUNDS;
    hooks.onPhase?.("thinking");
    hooks.onStreamDelta?.("");
    let streamedThisRound = false;
    let response: AgentTurnResponse | null;
    try {
      response = await callAgent({
        messages: sanitizeWireForServer(wire, PAYLOAD_LIMIT),
        allowTools: !isFinalRound,
        pageContext: deps.pageContext,
        signal,
        onDelta: hooks.onStreamDelta
          ? (partial) => {
              if (partial && firstTtftMs === undefined) {
                firstTtftMs = Date.now() - startedAt;
              }
              streamedThisRound = true;
              hooks.onStreamDelta?.(partial);
            }
          : undefined,
      });
    } catch (err) {
      hooks.onStreamDelta?.("");
      const canRecoverWithSynthesis =
        totalToolCount > 0 &&
        !(err instanceof AgentError && (err.aborted || !err.retryable));
      if (canRecoverWithSynthesis) {
        try {
          const recovered = (await synthesize(wire, signal)).trim();
          if (recovered) {
            push([{ role: "assistant", content: recovered }]);
            hooks.onPhase?.("done");
            return {
              wire,
              reply: recovered,
              streamed: false,
              telemetry: {
                elapsedMs: Date.now() - startedAt,
                toolCount: totalToolCount,
                ttftMs: firstTtftMs,
                cacheHit: anyCacheHit || undefined,
              },
            };
          }
        } catch {
          // Fall through and rethrow original error
        }
      }
      throw err;
    }
    if (response?.ttftMs !== undefined && firstTtftMs === undefined) {
      firstTtftMs = response.ttftMs;
    }
    if (response?.cacheHit) anyCacheHit = true;

    if (response === null) {
      hooks.onStreamDelta?.("");
      const reply = await fallbackChat(sanitizeWireForServer(wire, PAYLOAD_LIMIT), signal);
      push([{ role: "assistant", content: reply }]);
      hooks.onPhase?.("done");
      return {
        wire,
        reply,
        telemetry: { elapsedMs: Date.now() - startedAt, toolCount: totalToolCount, ttftMs: firstTtftMs },
      };
    }

    const hasToolCalls = Boolean(response.tool_calls && response.tool_calls.length > 0);

    if (hasToolCalls && !isFinalRound) {
      hooks.onStreamDelta?.("");
      const calls = response.tool_calls!;
      push([{ role: "assistant", content: response.narration ?? "", tool_calls: calls }]);
      hooks.onPhase?.("acting");
      totalToolCount += calls.length;

      const executeOne = async (call: WireToolCall): Promise<{ call: WireToolCall; result: ToolResult }> => {
        const sig = normalizeSignature(call);
        const toolStart = Date.now();
        // Loop breaker: prevent repeating an identical call inside the same turn
        if (call.name !== "show_visual_card" && seenSignatures.has(sig)) {
          const prev = seenSignatures.get(sig)!;
          hooks.onToolTiming?.(call.id, 0);
          return {
            call,
            result: {
              ok: prev.ok,
              summary: `${prev.summary}（已复用同轮缓存）`,
              data: prev.data,
            },
          };
        }
        const result = await runTool(call.name, call.arguments, signal);
        const durationMs = Date.now() - toolStart;
        hooks.onToolTiming?.(call.id, durationMs);
        if (call.name !== "show_visual_card") {
          seenSignatures.set(sig, result);
        }
        return { call, result };
      };

      const allParallelSafe = calls.length > 1 && calls.every((call) => isParallelSafeTool(call.name));
      if (allParallelSafe) {
        const settled = await Promise.all(calls.map((call) => executeOne(call)));
        push(
          settled.map(({ call, result }) => ({
            role: "tool" as const,
            tool_call_id: call.id,
            content: JSON.stringify(result),
          })),
        );
      } else {
        for (const call of calls) {
          if (signal?.aborted) {
            throw new AgentError(0, "已停止生成。", { retryable: false, aborted: true });
          }
          const { result } = await executeOne(call);
          push([{ role: "tool", tool_call_id: call.id, content: JSON.stringify(result) }]);
          if (NAVIGATION_TOOLS.has(call.name) && result.ok) {
            hooks.onNavigate?.(call.name);
          }
          if (calls.length > 1) await sleep(delayMs);
        }
      }
      continue;
    }

    hooks.onStreamDelta?.("");
    const security = response.security?.blocked ? response.security : undefined;
    // If L4 output guard rolled back a streamed response, ensure the safe replacement renders cleanly
    finalStreamed = security?.streamRolledBack ? false : streamedThisRound || Boolean(response.streamed);
    let reply = response.reply?.trim() ?? "";
    if (!reply) {
      try {
        reply = (await synthesize(wire, signal)).trim();
      } catch {
        reply = response.narration?.trim() ?? "";
      }
    }
    if (!reply) {
      throw new AgentError(502, "刚才工具调得有点久，回复没生成出来，点「重试」再试一次吧。");
    }
    push([{ role: "assistant", content: reply }]);
    hooks.onPhase?.("done");
    return {
      wire,
      reply,
      streamed: finalStreamed,
      ...(security ? { security } : {}),
      telemetry: {
        elapsedMs: Date.now() - startedAt,
        toolCount: totalToolCount,
        ttftMs: firstTtftMs,
        cacheHit: anyCacheHit || undefined,
      },
    };
  }

  throw new AgentError(500, "刚才工具调得有点久，回复没生成出来，点「重试」再试一次吧。");
}
