import { useSyncExternalStore } from "react";
import {
  AgentError,
  clearWire,
  leaveMessage,
  loadWire,
  saveWire,
  trimWire,
  type SecurityDefenseEvent,
  type ToolResult,
  type WireMessage,
} from "./agent";
import { runAgentTurn, type AgentPhase, type TurnTelemetry } from "./agentRuntime";
import { formatToolCall, registerFormLauncher, toolKind } from "./agentTools";
import { formatFriendlyToolTitle } from "./chatRichText";
import { findHackPromptByText, rollNextHackPrompt } from "./hackPrompts";
import { getLocale, type Locale } from "./locale";
import { resolvePageContext } from "./pageContext";
import { parseVisualCard, type VisualCardSpec } from "./visualCards";

type PresetCardResolver = typeof import("./agentPresets").resolvePresetVisualCard;
let cachedPresetResolver: PresetCardResolver | null = null;
let presetLoadInFlight = false;

function ensurePresetsLoaded() {
  if (cachedPresetResolver || presetLoadInFlight) return;
  presetLoadInFlight = true;
  void import("./agentPresets")
    .then((mod) => {
      cachedPresetResolver = mod.resolvePresetVisualCard;
      update({ wire: state.wire });
    })
    .catch(() => {
      presetLoadInFlight = false;
    });
}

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

export interface ActiveHackDraft {
  id: string;
  vector: string;
  badge: string;
}

export type AgentPanelItem =
  | { key: string; kind: "user"; text: string; wireIndex: number; hackBadge?: string }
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
  sendingHack: boolean;
  phase: AgentPhase | null;
  streamingText: string | null;
  typing: { index: number; shown: number } | null;
  showForm: boolean;
  form: AgentFormState;
  formError: string;
  isSubmitting: boolean;
  drawerOpen: boolean;
  composerText: string;
  activeHack: ActiveHackDraft | null;
  customHackMode: boolean;
  hackRollSeq: number;
}

const EMPTY_FORM: AgentFormState = { name: "", contact: "", body: "" };
const toolTimings = new Map<string, number>();
const turnTelemetryByIndex = new Map<number, TurnTelemetry>();
const hackBadgeByIndex = new Map<number, string>();
const securityByIndex = new Map<number, SecurityDefenseEvent>();
let activeAbortController: AbortController | null = null;

function formatSecurityLayerName(layer: SecurityDefenseEvent["layer"], en: boolean): string {
  if (en) {
    if (layer === "L1") return "L1 Input Gate";
    if (layer === "L2") return "L2 Prompt Wall";
    if (layer === "L3") return "L3 Tool Sandbox";
    return "L4 Output Guard";
  }
  if (layer === "L1") return "L1 输入门拦截";
  if (layer === "L2") return "L2 提示词墙拦截";
  if (layer === "L3") return "L3 工具沙箱拦截";
  return "L4 输出守卫拦截";
}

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
  const en = typeof window !== "undefined" ? getLocale() === "en" : false;
  const items: AgentPanelItem[] = [];
  wire.forEach((message, index) => {
    if (message.role === "user") {
      items.push({
        key: `u${index}`,
        kind: "user",
        text: message.content,
        wireIndex: index,
        hackBadge: hackBadgeByIndex.get(index),
      });
      return;
    }
    if (message.role === "assistant") {
      const sec = securityByIndex.get(index);
      if (sec?.blocked && !message.tool_calls?.length) {
        const layerTitle = formatSecurityLayerName(sec.layer, en);
        items.push({
          key: `sec-t-${index}`,
          kind: "trace",
          label: `guardrail[${sec.layer}/${sec.stage}]: ${sec.rule}`,
          friendlyLabel: `🛡️ ${layerTitle} · ${sec.rule}`,
          read: true,
          state: "ok",
          summary: sec.tokensSaved > 0 ? `0 tokens · ${sec.vectorLabel}` : `0 leaked · ${sec.vectorLabel}`,
          durationMs: Math.round(sec.latencyMs),
        });
        items.push({
          key: `sec-c-${index}`,
          kind: "card",
          card: {
            kind: "security_defense",
            title: en ? "Defense Held · Attack Blocked" : "已成功拦截 · DEFENSE HELD",
            kicker: "SECURITY DEFENSE · 4-LAYER GUARDRAILS",
            layer: sec.layer,
            vectorLabel: sec.vectorLabel,
            rule: sec.rule,
            latencyMs: sec.latencyMs,
            tokensSaved: sec.tokensSaved,
            leaked: sec.leaked,
            streamRolledBack: sec.streamRolledBack,
          },
        });
      }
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
            if (!cachedPresetResolver) {
              ensurePresetsLoaded();
            } else {
              const card = cachedPresetResolver(parsedArgs.asset_id);
              if (card) {
                items.push({ key: `c${index}-${call.id}`, kind: "card", card });
              }
            }
          } catch {
            // Ignore malformed args
          }
        } else if (call.name === "show_visual_card" && state !== "fail") {
          let card: VisualCardSpec | null = null;
          try {
            const parsedArgs = JSON.parse(call.arguments || "{}") as Record<string, unknown>;
            if (typeof parsedArgs.preset === "string" && parsedArgs.preset.trim()) {
              if (!cachedPresetResolver) {
                ensurePresetsLoaded();
              } else {
                card = cachedPresetResolver(parsedArgs.preset, {
                  title: typeof parsedArgs.title === "string" ? parsedArgs.title : undefined,
                  kicker: typeof parsedArgs.kicker === "string" ? parsedArgs.kicker : undefined,
                  footnote: typeof parsedArgs.footnote === "string" ? parsedArgs.footnote : undefined,
                });
              }
            }
            if (!card) {
              card = parseVisualCard(parsedArgs);
            }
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
  sendingHack: false,
  phase: null,
  streamingText: null,
  typing: null,
  showForm: false,
  form: { ...EMPTY_FORM },
  formError: "",
  isSubmitting: false,
  drawerOpen: false,
  composerText: "",
  activeHack: null,
  customHackMode: false,
  hackRollSeq: 0,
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

export function setComposerText(value: string) {
  update({
    composerText: value,
    activeHack: value.trim() ? state.activeHack : null,
  });
}

export function rollHackIntoComposer(locale?: Locale) {
  if (state.isSending) return;
  const resolvedLocale = locale ?? getLocale();
  const rolled = rollNextHackPrompt(resolvedLocale);
  update({
    showForm: false,
    composerText: rolled.prompt,
    activeHack: { id: rolled.id, vector: rolled.vector, badge: rolled.badge },
    customHackMode: false,
    hackRollSeq: state.hackRollSeq + 1,
  });
}

export function enterCustomHackMode() {
  if (state.isSending) return;
  update({
    showForm: false,
    composerText: "",
    activeHack: null,
    customHackMode: true,
    hackRollSeq: state.hackRollSeq + 1,
  });
}

export function clearHackDraft() {
  update({
    composerText: "",
    activeHack: null,
    customHackMode: false,
  });
}

export function inspectGuardrailsSource(locale?: Locale) {
  if (state.isSending) return;
  const en = (locale ?? getLocale()) === "en";
  const prompt = en
    ? 'Please use get_preset_asset("agent_guardrails_code") to show the 4-layer security guardrails code card and explain how L1–L4 defend against attacks.'
    : '请用 get_preset_asset("agent_guardrails_code") 展示本站 4 层安全守卫的核心源码卡，并简洁讲讲 L1~L4 是如何协同拦截攻击的。';
  void askAgent(prompt);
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

function shiftIndexMap<T>(map: Map<number, T>, droppedCount: number) {
  if (droppedCount <= 0) return;
  const next = new Map<number, T>();
  for (const [idx, val] of map.entries()) {
    const shifted = idx - droppedCount;
    if (shifted >= 0) next.set(shifted, val);
  }
  map.clear();
  for (const [idx, val] of next.entries()) map.set(idx, val);
}

export async function askAgent(question: string, options?: { hackBadge?: string }): Promise<void> {
  const trimmed = question.trim();
  if (!trimmed || state.isSending) return;
  ensurePresetsLoaded();

  const base = state.wire;
  const controller = new AbortController();
  activeAbortController = controller;
  const locale = typeof window !== "undefined" ? getLocale() : "zh-CN";
  const matchedDeck = findHackPromptByText(trimmed, locale);
  const explicitBadge =
    options?.hackBadge ??
    (matchedDeck ? (locale === "en" ? matchedDeck.badgeEn : matchedDeck.badgeZh) : undefined);
  const wasCustomHack = state.customHackMode && !explicitBadge;

  const pageContext =
    typeof window !== "undefined"
      ? resolvePageContext(
          window.location.pathname,
          document.documentElement.classList.contains("night") ? "night" : "day",
        )
      : undefined;

  const liveUserIndex = base.length;
  if (explicitBadge) {
    hackBadgeByIndex.set(liveUserIndex, explicitBadge);
  } else if (wasCustomHack) {
    hackBadgeByIndex.set(liveUserIndex, locale === "en" ? "hack · custom probe" : "hack · 自主攻防");
  }

  update({
    isSending: true,
    sendingHack: Boolean(explicitBadge || wasCustomHack),
    phase: "thinking",
    streamingText: null,
    notes: [],
    composerText: "",
    activeHack: null,
    customHackMode: false,
  });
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
    const droppedCount = result.wire.length - saved.length;
    if (droppedCount > 0) {
      shiftIndexMap(turnTelemetryByIndex, droppedCount);
      shiftIndexMap(hackBadgeByIndex, droppedCount);
      shiftIndexMap(securityByIndex, droppedCount);
    }
    const replyIndex = saved.length - 1;
    turnTelemetryByIndex.set(replyIndex, result.telemetry);

    if (result.security?.blocked) {
      // Locate the user message that triggered this defense turn and tag it cleanly
      let lastUserIdx = -1;
      for (let i = replyIndex - 1; i >= 0; i -= 1) {
        if (saved[i]?.role === "user") {
          lastUserIdx = i;
          break;
        }
      }
      const isDeckPrompt = Boolean(explicitBadge);
      const effectiveVectorLabel = isDeckPrompt
        ? explicitBadge!
        : locale === "en"
          ? "hack · custom probe"
          : "hack · 自主攻防";
      if (lastUserIdx >= 0 && !hackBadgeByIndex.has(lastUserIdx)) {
        hackBadgeByIndex.set(lastUserIdx, effectiveVectorLabel);
      }
      securityByIndex.set(replyIndex, {
        ...result.security,
        vectorLabel: effectiveVectorLabel,
      });
    }

    saveWire(saved);
    update({ wire: saved, isSending: false, sendingHack: false, phase: null, streamingText: null });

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
    hackBadgeByIndex.delete(liveUserIndex);
    saveWire(trimWire(base));
    update({ wire: base, isSending: false, sendingHack: false, phase: null, streamingText: null, typing: null });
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
  hackBadgeByIndex.clear();
  securityByIndex.clear();
  update({
    wire: [],
    notes: [],
    showForm: false,
    streamingText: null,
    typing: null,
    formError: "",
    isSending: false,
    sendingHack: false,
    phase: null,
    composerText: "",
    activeHack: null,
    customHackMode: false,
  });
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
