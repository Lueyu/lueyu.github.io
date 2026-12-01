import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router";
import {
  askAgent,
  clearAgentHistory,
  openMessageForm,
  renderAgentBubbleText,
  retryAgentPrompt,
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
import AgentVisualCard from "./AgentVisualCard";
import { FriendlyToolTrace, RichMessageText, ToolTraceGroup, TurnTelemetryMeta } from "./ChatMessageBody";
import "../agent-drawer.css";

export default function AgentPanel() {
  const session = useAgentSession();
  const locale = useLocale();
  const location = useLocation();
  const copy = getSiteCopy(locale);
  const routeProfile = useMemo(
    () => getRouteAgentProfile(location.pathname, locale),
    [location.pathname, locale],
  );
  const [input, setInput] = useState("");
  const threadRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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
    const trimmed = input.trim();
    if (!trimmed) return;
    setInput("");
    void askAgent(trimmed);
  }

  function handleChipClick(chip: ContextualChip) {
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
            <img src="/images/avatar.png" alt="Lueyu Agent" width={32} height={32} />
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
          {session.items.length === 0 && (
            <div className="drawer-row drawer-row-agent">
              <p className="drawer-bubble drawer-bubble-agent">
                <RichMessageText text={copy.agent.drawerWelcome} />
              </p>
            </div>
          )}

          {groupedItems.map((entry) => {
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
                  <p className="drawer-bubble drawer-bubble-user">{item.text}</p>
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
              return <AgentVisualCard card={item.card} key={item.key} />;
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

          {session.notes.map((note) => (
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
              <div className="drawer-bubble drawer-bubble-agent" aria-label={copy.agent.statusThinking}>
                <span className="modern-typing-dots">
                  <i />
                  <i />
                  <i />
                </span>
              </div>
            </div>
          )}

          {session.showForm && (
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
            {routeProfile.chips.map((chip) => (
              <button
                type="button"
                key={chip.id}
                className="drawer-chip"
                disabled={session.isSending}
                onClick={() => handleChipClick(chip)}
              >
                <span>{chip.label}</span>
              </button>
            ))}
          </div>
        )}

        <form
          className="agent-drawer-compose"
          onSubmit={(event) => {
            event.preventDefault();
            handleSend();
          }}
        >
          <input
            ref={inputRef}
            type="text"
            value={input}
            maxLength={2000}
            disabled={session.isSending}
            placeholder={copy.agent.drawerPlaceholder}
            onChange={(event) => setInput(event.target.value)}
          />
          {session.isSending ? (
            <button
              type="button"
              className="agent-drawer-send is-stop"
              onClick={stopAgent}
              aria-label={locale === "en" ? "Stop generating" : "停止生成"}
              title={locale === "en" ? "Stop" : "停止生成"}
            >
              ■
            </button>
          ) : (
            <button
              type="submit"
              className="agent-drawer-send"
              disabled={!input.trim()}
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
