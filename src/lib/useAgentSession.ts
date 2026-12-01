import { useSyncExternalStore } from "react";
import {
  AgentError,
  clearWire,
  leaveMessage,
  loadWire,
  saveWire,
  trimWire,
  type ToolResult,
  type WireMessage,
} from "./agent";
import { runAgentTurn, type AgentPhase, type TurnTelemetry } from "./agentRuntime";
import { formatToolCall, registerFormLauncher, toolKind } from "./agentTools";
import { resolvePresetVisualCard } from "./agentPresets";
import { formatFriendlyToolTitle } from "./chatRichText";
import { resolvePageContext } from "./pageContext";
import { parseVisualCard, type VisualCardSpec } from "./visualCards";

export interface AgentNote {
  id: string;
  text: string;
  retryPrompt?: string;
}

export interface AgentFormState {
  name: string;
  contact: string;
  body: string;
}

export type AgentPanelItem =
  | { key: string; kind: "user"; text: string; wireIndex: number }
  | { key: string; kind: "agent"; text: string; wireIndex: number; telemetry?: TurnTelemetry }
  | { key: string; kind: "thought"; text: string; wireIndex: number }
  | {
      key: string;
      kind: "trace";
      label: string;
      friendlyLabel: string;
      read: boolean;
      state: "run" | "ok" | "fail";
      summary?: string;
      durationMs?: number;
    }
  | { key: string; kind: "card"; card: VisualCardSpec };

export interface AgentSessionSnapshot {
  wire: WireMessage[];
  items: AgentPanelItem[];
  notes: AgentNote[];
  isSending: boolean;
  phase: AgentPhase | null;
  streamingText: string | null;
  typing: { index: number; shown: number } | null;
  showForm: boolean;
  form: AgentFormState;
  formError: string;
  isSubmitting: boolean;
  drawerOpen: boolean;
}

const EMPTY_FORM: AgentFormState = { name: "", contact: "", body: "" };
const toolTimings = new Map<string, number>();
const turnTelemetryByIndex = new Map<number, TurnTelemetry>();
let activeAbortController: AbortController | null = null;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function deriveAgentItems(wire: WireMessage[], isRunning: boolean): AgentPanelItem[] {
  const results = new Map<string, ToolResult>();
  for (const message of wire) {
    if (message.role === "tool") {
      try {
        results.set(message.tool_call_id, JSON.parse(message.content) as ToolResult);
      } catch {
        results.set(message.tool_call_id, { ok: false, summary: "结果解析失败" });
      }
    }
  }
  const items: AgentPanelItem[] = [];
  wire.forEach((message, index) => {
    if (message.role === "user") {
      items.push({ key: `u${index}`, kind: "user", text: message.content, wireIndex: index });
      return;
    }
    if (message.role === "assistant") {
      if (message.content.trim()) {
        const isThought = Boolean(message.tool_calls?.length);
        items.push({
          key: `a${index}`,
          kind: isThought ? "thought" : "agent",
          text: message.content,
          wireIndex: index,
          telemetry: isThought ? undefined : turnTelemetryByIndex.get(index),
        });
      }
      for (const call of message.tool_calls ?? []) {
        const result = results.get(call.id);
        const state = result ? (result.ok ? "ok" : "fail") : isRunning ? "run" : "fail";
        items.push({
          key: `t${index}-${call.id}`,
          kind: "trace",
          label: formatToolCall(call.name, call.arguments),
          friendlyLabel: formatFriendlyToolTitle(call.name, call.arguments),
          read: toolKind(call.name) === "read",
          state,
          summary: result?.summary,
          durationMs: toolTimings.get(call.id),
        });
        if (call.name === "get_preset_asset" && state !== "fail") {
          try {
            const parsedArgs = JSON.parse(call.arguments || "{}") as Record<string, unknown>;
            const card = resolvePresetVisualCard(parsedArgs.asset_id);
            if (card) {
              items.push({ key: `c${index}-${call.id}`, kind: "card", card });
            }
          } catch {
            // Ignore malformed args
          }
        } else if (call.name === "show_visual_card" && state !== "fail") {
          let card: VisualCardSpec | null = null;
          try {
            const parsedArgs = JSON.parse(call.arguments || "{}") as Record<string, unknown>;
            card =
              resolvePresetVisualCard(parsedArgs.preset, {
                title: typeof parsedArgs.title === "string" ? parsedArgs.title : undefined,
                kicker: typeof parsedArgs.kicker === "string" ? parsedArgs.kicker : undefined,
                footnote: typeof parsedArgs.footnote === "string" ? parsedArgs.footnote : undefined,
              }) ?? parseVisualCard(parsedArgs);
          } catch {
            card = parseVisualCard(call.arguments);
          }
          if (card) {
            items.push({ key: `c${index}-${call.id}`, kind: "card", card });
          }
        }
      }
    }
  });
  return items;
}

const listeners = new Set<() => void>();

const initialWire = typeof window !== "undefined" ? loadWire() : [];

let state: AgentSessionSnapshot = {
  wire: initialWire,
  items: deriveAgentItems(initialWire, false),
  notes: [],
  isSending: false,
  phase: null,
  streamingText: null,
  typing: null,
  showForm: false,
  form: { ...EMPTY_FORM },
  formError: "",
  isSubmitting: false,
  drawerOpen: false,
};

function emit() {
  for (const listener of listeners) listener();
}

function update(patch: Partial<AgentSessionSnapshot>) {
  const nextWire = patch.wire ?? state.wire;
  const nextSending = patch.isSending ?? state.isSending;
  const nextItems =
    patch.wire !== undefined || patch.isSending !== undefined
      ? deriveAgentItems(nextWire, nextSending)
      : state.items;
  state = {
    ...state,
    ...patch,
    wire: nextWire,
    isSending: nextSending,
    items: nextItems,
  };
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return state;
}

function addNote(text: string, retryPrompt?: string) {
  const id = `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  update({ notes: [...state.notes, { id, text, retryPrompt }] });
}

export function setDrawerOpen(open: boolean) {
  if (state.drawerOpen === open) return;
  update({ drawerOpen: open });
}

export function openMessageForm(draft?: string) {
  update({
    showForm: true,
    formError: "",
    form: draft ? { ...state.form, body: draft } : state.form,
  });
}

export function setShowForm(show: boolean) {
  update({ showForm: show, formError: "" });
}

export function updateFormField(field: keyof AgentFormState, value: string) {
  update({ form: { ...state.form, [field]: value } });
}

export function startInterviewTour() {
  setDrawerOpen(false);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("lueyu-agent:start-tour"));
  }
}

export function stopAgent() {
  if (activeAbortController) {
    activeAbortController.abort();
    activeAbortController = null;
  }
}

export async function askAgent(question: string): Promise<void> {
  const trimmed = question.trim();
  if (!trimmed || state.isSending) return;

  const base = state.wire;
  const controller = new AbortController();
  activeAbortController = controller;

  const pageContext =
    typeof window !== "undefined"
      ? resolvePageContext(
          window.location.pathname,
          document.documentElement.classList.contains("night") ? "night" : "day",
        )
      : undefined;

  update({ isSending: true, phase: "thinking", streamingText: null, notes: [] });
  let latestWire = base;
  try {
    const result = await runAgentTurn(
      base,
      trimmed,
      {
        onWire: (delta) => {
          latestWire = [...latestWire, ...delta];
          update({ wire: latestWire });
        },
        onPhase: (phase) => {
          update({ phase });
        },
        onStreamDelta: (partialText) => {
          update({ streamingText: partialText || null });
        },
        onToolTiming: (toolCallId, durationMs) => {
          toolTimings.set(toolCallId, durationMs);
        },
        onNavigate: (toolName) => {
          if (toolName === "open_wechat") {
            setDrawerOpen(false);
            return;
          }
          if (typeof window !== "undefined" && window.location.pathname !== "/") {
            setDrawerOpen(true);
          }
        },
      },
      { pageContext, signal: controller.signal },
    );
    const saved = trimWire(result.wire);
    const replyIndex = saved.length - 1;
    turnTelemetryByIndex.set(replyIndex, result.telemetry);
    saveWire(saved);
    update({ wire: saved, isSending: false, phase: null, streamingText: null });

    const total = result.reply.length;
    const reduced =
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!result.streamed && !reduced && total > 0 && !controller.signal.aborted) {
      const step = Math.max(2, Math.ceil(total / 42));
      for (let shown = step; shown < total; shown += step) {
        update({ typing: { index: replyIndex, shown } });
        await sleep(16);
      }
    }
    update({ typing: null });
  } catch (error) {
    saveWire(trimWire(base));
    update({ wire: base, isSending: false, phase: null, streamingText: null, typing: null });
    if (error instanceof AgentError && error.aborted) {
      addNote("已停止本次回复，你可以继续提问或换个角度聊聊。");
    } else {
      const msg = error instanceof AgentError ? error.message : "连接稍微有点波动，请点「重试」再试一下。";
      addNote(msg, trimmed);
    }
  } finally {
    if (activeAbortController === controller) {
      activeAbortController = null;
    }
  }
}

export async function retryAgentPrompt(prompt: string): Promise<void> {
  if (!prompt.trim() || state.isSending) return;
  update({ notes: [] });
  await askAgent(prompt);
}

export async function submitAgentMessage(): Promise<void> {
  const { form, isSubmitting } = state;
  if (isSubmitting) return;
  const body = form.body.trim();
  if (!body) {
    update({ formError: "写点内容再发吧。" });
    return;
  }
  update({ formError: "", isSubmitting: true });
  try {
    await leaveMessage({ name: form.name.trim(), contact: form.contact.trim(), body });
    update({ showForm: false, form: { ...EMPTY_FORM }, isSubmitting: false });
    addNote("留言已经发给 Lueyu 啦，他看到后会尽快回复你。");
  } catch (error) {
    update({
      formError: error instanceof AgentError ? error.message : "发送失败了，请稍后再试或发邮件到 lueyuwang@gmail.com。",
      isSubmitting: false,
    });
  }
}

export function clearAgentHistory(): void {
  stopAgent();
  clearWire();
  toolTimings.clear();
  turnTelemetryByIndex.clear();
  update({ wire: [], notes: [], showForm: false, streamingText: null, typing: null, formError: "", isSending: false, phase: null });
}

if (typeof window !== "undefined") {
  registerFormLauncher((draft) => {
    if (window.location.pathname !== "/") {
      setDrawerOpen(true);
    }
    openMessageForm(draft);
  });
}

export function useAgentSession(): AgentSessionSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function renderAgentBubbleText(
  item: Extract<AgentPanelItem, { kind: "agent" | "thought" }>,
  typing: AgentSessionSnapshot["typing"],
): string {
  if (typing && typing.index === item.wireIndex) {
    return item.text.slice(0, typing.shown);
  }
  return item.text;
}
