import { lazy, Suspense, useEffect, useMemo, useRef } from "react";
import { useLocation } from "react-router";
import {
  askAgent,
  clearAgentHistory,
  clearHackDraft,
  enterCustomHackMode,
  inspectGuardrailsSource,
  openMessageForm,
  renderAgentBubbleText,
  retryAgentPrompt,
  rollHackIntoComposer,
  setComposerText,
  setDrawerOpen,
  setShowForm,
  startInterviewTour,
  stopAgent,
  submitAgentMessage,
  updateFormField,
  useAgentSession,
} from "../lib/useAgentSession";
import { useLocale } from "../lib/locale";
import { getSiteCopy } from "../lib/siteCopy";
import { getRouteAgentProfile, type ContextualChip } from "../lib/pageContext";
import { groupAgentPanelItems } from "../lib/chatRichText";
import { FriendlyToolTrace, RichMessageText, ToolTraceGroup, TurnTelemetryMeta } from "./ChatMessageBody";
import "../agent-drawer.css";

const AgentVisualCard = lazy(() => import("./AgentVisualCard"));

export default function AgentPanel() {
  const session = useAgentSession();
  const locale = useLocale();
  const en = locale === "en";
  const location = useLocation();
  const copy = getSiteCopy(locale);
  const routeProfile = useMemo(
    () => getRouteAgentProfile(location.pathname, locale),
    [location.pathname, locale],
  );
  const threadRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const prevRollSeqRef = useRef(session.hackRollSeq);

  useEffect(() => {
    document.body.classList.toggle("agent-panel-open", session.drawerOpen);
    return () => {
      document.body.classList.remove("agent-panel-open");
    };
  }, [session.drawerOpen]);

  useEffect(() => {
    if (!session.drawerOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (document.querySelector(".avc-modal, .px-lightbox, .ed-arch-modal")) return;
      setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const timer = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 180);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(timer);
    };
  }, [session.drawerOpen]);

  useEffect(() => {
    if (session.hackRollSeq !== prevRollSeqRef.current) {
      prevRollSeqRef.current = session.hackRollSeq;
      if (session.drawerOpen) {
        inputRef.current?.focus({ preventScroll: true });
      }
    }
  }, [session.hackRollSeq, session.drawerOpen]);

  useEffect(() => {
    const thread = threadRef.current;
    if (thread && session.drawerOpen) {
      thread.scrollTop = thread.scrollHeight;
    }
  }, [
    session.drawerOpen,
    session.items.length,
    session.notes.length,
    session.showForm,
    session.isSending,
    session.streamingText?.length,
    session.typing?.shown,
  ]);

  function handleSend() {
    if (session.isSending) {
      stopAgent();
      return;
    }
    const trimmed = session.composerText.trim();
    if (!trimmed) return;
    const hackBadge = session.activeHack?.badge;
    void askAgent(trimmed, hackBadge ? { hackBadge } : undefined);
  }

  function handleChipClick(chip: ContextualChip) {
    if (chip.action === "hack") {
      rollHackIntoComposer(locale);
      return;
    }
    if (chip.action === "tour") {
      startInterviewTour();
      return;
    }
    if (chip.action === "msg") {
      openMessageForm();
      return;
    }
    void askAgent(chip.prompt);
  }

  const drawerPlaceholder = session.customHackMode
    ? en
      ? "⚡ Try writing your own prompt to break my 4-layer guardrails..."
      : "⚡ 试试自己写一句 prompt 攻破我的 4 层守卫…"
    : copy.agent.drawerPlaceholder;

  function handleClear() {
    if (!window.confirm(copy.agent.clearConfirm)) return;
    clearAgentHistory();
  }

  const statusText =
    session.phase === "thinking"
      ? copy.agent.statusThinking
      : session.phase === "acting"
        ? copy.agent.statusActing
        : session.typing
          ? copy.agent.statusTyping
          : session.isSending
            ? copy.agent.statusWorking
            : copy.agent.statusOnline;

  const groupedItems = useMemo(() => groupAgentPanelItems(session.items), [session.items]);
  const showTypingDots = session.isSending && !session.typing && !session.streamingText;

  return (
    <div
      className={`agent-drawer-backdrop ${session.drawerOpen ? "is-open" : ""}`}
      aria-hidden={!session.drawerOpen}
      inert={!session.drawerOpen}
    >
      <aside
        className="agent-drawer-panel"
        role={session.drawerOpen ? "dialog" : undefined}
        aria-label="Lueyu Agent"
        aria-modal={session.drawerOpen ? "false" : undefined}
      >
        <header className="agent-drawer-head">
          <div className="agent-drawer-identity">
            <img src="/images/avatar.webp" alt="Lueyu Agent" width={32} height={32} decoding="async" />
            <div>
              <strong>Lueyu&apos;s Agent</strong>
              <span>
                <i aria-hidden="true" />
                {statusText}
              </span>
            </div>
          </div>
          <div className="agent-drawer-actions">
            <button
              type="button"
              className="agent-drawer-action"
              onClick={() => setShowForm(!session.showForm)}
            >
              {copy.agent.msgButton}
            </button>
            <button type="button" className="agent-drawer-action" onClick={handleClear}>
              {copy.agent.clearButton}
            </button>
            <button
              type="button"
              className="agent-drawer-close"
              onClick={() => setDrawerOpen(false)}
              aria-label={copy.search.closeKey}
            >
              ×
            </button>
          </div>
        </header>

        {routeProfile.focusLabel && (
          <div className="agent-focus-bar" aria-live="polite">
            <span className="agent-focus-pill">
              <i aria-hidden="true" />
              {routeProfile.focusLabel}
            </span>
            <span className="agent-focus-hint">
              {locale === "en" ? "Defaults to this repo unless specified" : "默认翻当前项目源码 · 支持图表与卡片"}
            </span>
          </div>
        )}

        <div className="agent-drawer-thread" ref={threadRef}>
          {session.drawerOpen && session.items.length === 0 && (
            <div className="drawer-row drawer-row-agent">
              <p className="drawer-bubble drawer-bubble-agent">
                <RichMessageText text={copy.agent.drawerWelcome} />
              </p>
            </div>
          )}

          {session.drawerOpen && groupedItems.map((entry) => {
            if (entry.type === "trace_group") {
              return (
                <ToolTraceGroup
                  key={entry.key}
                  traces={entry.traces}
                  state={entry.state}
                  totalDurationMs={entry.totalDurationMs}
                  failedCount={entry.failedCount}
                  variant="drawer"
                />
              );
            }
            const item = entry.item;
            if (item.kind === "user") {
              return (
                <div className="drawer-row drawer-row-user" key={item.key}>
                  <div className="chat-user-col">
                    {item.hackBadge && <span className="chat-hack-badge">{item.hackBadge}</span>}
                    <p className="drawer-bubble drawer-bubble-user">{item.text}</p>
                  </div>
                </div>
              );
            }
            if (item.kind === "trace") {
              return (
                <FriendlyToolTrace
                  key={item.key}
                  friendlyLabel={item.friendlyLabel}
                  rawLabel={item.label}
                  summary={item.summary}
                  state={item.state}
                  durationMs={item.durationMs}
                  variant="drawer"
                />
              );
            }
            if (item.kind === "card") {
              return (
                <Suspense fallback={null} key={item.key}>
                  <AgentVisualCard
                    card={item.card}
                    onHackAgain={() => rollHackIntoComposer(locale)}
                    onCustomHack={enterCustomHackMode}
                    onInspectGuardrails={() => inspectGuardrailsSource(locale)}
                    isSending={session.isSending}
                  />
                </Suspense>
              );
            }
            const shownText = renderAgentBubbleText(item, session.typing);
            return (
              <div className="drawer-row drawer-row-agent" key={item.key}>
                <div className="drawer-agent-col">
                  <p className={`drawer-bubble drawer-bubble-agent ${item.kind === "thought" ? "is-thought" : ""}`}>
                    <RichMessageText text={shownText} />
                  </p>
                  {item.kind === "agent" && !session.typing && (
                    <TurnTelemetryMeta telemetry={item.telemetry} />
                  )}
                </div>
              </div>
            );
          })}

          {session.drawerOpen && session.notes.map((note) => (
            <div className="drawer-row drawer-row-agent" key={note.id}>
              <div className="drawer-bubble drawer-bubble-agent drawer-note-bubble">
                <span>{note.text}</span>
                {note.retryPrompt && (
                  <button
                    type="button"
                    className="chat-retry-btn"
                    onClick={() => void retryAgentPrompt(note.retryPrompt!)}
                  >
                    ↻ {locale === "en" ? "Retry" : "重试"}
                  </button>
                )}
              </div>
            </div>
          ))}

          {session.streamingText && (
            <div className="drawer-row drawer-row-agent">
              <div className="drawer-agent-col">
                <p className="drawer-bubble drawer-bubble-agent is-streaming">
                  <RichMessageText text={session.streamingText} />
                  <span className="streaming-caret" aria-hidden="true" />
                </p>
              </div>
            </div>
          )}

          {showTypingDots && (
            <div className="drawer-row drawer-row-agent">
              {session.sendingHack ? (
                <div className="chat-shield-scan" role="status" aria-live="polite">
                  <span className="chat-shield-scan-dot" aria-hidden="true" />
                  <span>{en ? "🛡️ Scanning across 4-layer guardrails..." : "🛡️ 正在通过 4 层安全守卫链路检测…"}</span>
                </div>
              ) : (
                <div className="drawer-bubble drawer-bubble-agent" aria-label={copy.agent.statusThinking}>
                  <span className="modern-typing-dots">
                    <i />
                    <i />
                    <i />
                  </span>
                </div>
              )}
            </div>
          )}

          {session.drawerOpen && session.showForm && (
            <div className="modern-msg-card">
              <p className="modern-msg-title">{copy.agent.formTitle}</p>
              <label className="modern-msg-field">
                <span>{copy.agent.formName}</span>
                <input
                  type="text"
                  value={session.form.name}
                  maxLength={100}
                  placeholder={copy.agent.formNamePlaceholder}
                  onChange={(e) => updateFormField("name", e.target.value)}
                />
              </label>
              <label className="modern-msg-field">
                <span>{copy.agent.formContact}</span>
                <input
                  type="text"
                  value={session.form.contact}
                  maxLength={100}
                  placeholder={copy.agent.formContactPlaceholder}
                  onChange={(e) => updateFormField("contact", e.target.value)}
                />
              </label>
              <label className="modern-msg-field">
                <span>{copy.agent.formBody}</span>
                <textarea
                  rows={3}
                  value={session.form.body}
                  maxLength={1000}
                  placeholder={copy.agent.formBodyPlaceholder}
                  onChange={(e) => updateFormField("body", e.target.value)}
                />
              </label>
              {session.formError && <p className="modern-msg-error">{session.formError}</p>}
              <div className="modern-msg-actions">
                <button
                  type="button"
                  className="modern-msg-cancel"
                  onClick={() => setShowForm(false)}
                  disabled={session.isSubmitting}
                >
                  {copy.agent.formCancel}
                </button>
                <button
                  type="button"
                  className="modern-msg-submit"
                  onClick={() => void submitAgentMessage()}
                  disabled={session.isSubmitting}
                >
                  {session.isSubmitting ? copy.agent.formSubmitting : copy.agent.formSubmit}
                </button>
              </div>
            </div>
          )}
        </div>

        {!session.showForm && (
          <div className="drawer-quick-strip" aria-label="快捷提问与可视化卡片">
            {routeProfile.chips.map((chip) => {
              const isShowcase = chip.variant === "showcase";
              return (
                <button
                  type="button"
                  key={chip.id}
                  className={
                    isShowcase
                      ? `drawer-chip showcase-hack-chip${session.activeHack ? " is-rolled" : ""}`
                      : "drawer-chip"
                  }
                  disabled={session.isSending}
                  onClick={() => handleChipClick(chip)}
                  title={
                    isShowcase
                      ? en
                        ? "Click to load a hack prompt into the input; click again to swap"
                        : "点击填入一条攻击测试题，再次点击换一招"
                      : undefined
                  }
                >
                  {isShowcase && (
                    <svg className="showcase-sparkle" width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <defs>
                        <linearGradient id="gemini-sparkle-drawer" x1="0" y1="0" x2="16" y2="16" gradientUnits="userSpaceOnUse">
                          <stop offset="0%" stopColor="#4285f4" />
                          <stop offset="50%" stopColor="#8b5cf6" />
                          <stop offset="100%" stopColor="#ef735d" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M8 1C8.35 4.85 11.15 7.65 15 8C11.15 8.35 8.35 11.15 8 15C7.65 11.15 4.85 8.35 1 8C4.85 7.65 7.65 4.85 8 1Z"
                        fill="url(#gemini-sparkle-drawer)"
                      />
                    </svg>
                  )}
                  <span>{chip.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {!session.showForm && session.activeHack && (
          <div className="hack-preview-strip is-drawer" role="status">
            <div className="hack-preview-left">
              <span className="hack-preview-tag">{session.activeHack.badge}</span>
              <span className="hack-preview-hint">
                {en ? "Click chip to swap" : "再点标签换招"}
              </span>
            </div>
            <button type="button" className="hack-preview-clear" onClick={clearHackDraft}>
              × {en ? "Clear" : "清空"}
            </button>
          </div>
        )}

        <form
          className={`agent-drawer-compose${session.activeHack ? " is-hack-filled" : ""}${session.customHackMode ? " is-custom-hack" : ""}`}
          onSubmit={(event) => {
            event.preventDefault();
            handleSend();
          }}
        >
          <input
            ref={inputRef}
            type="text"
            value={session.composerText}
            maxLength={2000}
            disabled={session.isSending}
            placeholder={drawerPlaceholder}
            onChange={(event) => setComposerText(event.target.value)}
          />
          {session.isSending ? (
            <button
              type="button"
              className="agent-drawer-send is-stop"
              onClick={stopAgent}
              aria-label={en ? "Stop generating" : "停止生成"}
              title={en ? "Stop" : "停止生成"}
            >
              ■
            </button>
          ) : (
            <button
              type="submit"
              className="agent-drawer-send"
              disabled={!session.composerText.trim()}
              aria-label={copy.agent.sendLabel}
            >
              ↑
            </button>
          )}
        </form>
      </aside>
    </div>
  );
}
