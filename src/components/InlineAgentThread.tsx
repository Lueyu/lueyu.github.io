import { useEffect, useMemo, useRef, useState } from "react";
import {
  askAgent,
  clearAgentHistory,
  openMessageForm,
  renderAgentBubbleText,
  retryAgentPrompt,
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

export default function InlineAgentThread() {
  const session = useAgentSession();
  const locale = useLocale();
  const copy = getSiteCopy(locale);
  const homeProfile = useMemo(() => getRouteAgentProfile("/", locale), [locale]);
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const prevCountRef = useRef(session.items.length + session.notes.length);

  useEffect(() => {
    const nextCount = session.items.length + session.notes.length;
    if (nextCount > prevCountRef.current || session.showForm) {
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    prevCountRef.current = nextCount;
  }, [session.items.length, session.notes.length, session.showForm]);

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

  const groupedItems = useMemo(() => groupAgentPanelItems(session.items), [session.items]);
  const showTypingDots = session.isSending && !session.typing && !session.streamingText;
  const hasLiveHistory = session.items.length > 0 || session.notes.length > 0 || Boolean(session.streamingText);

  return (
    <div className="inline-agent-wrap">
      {hasLiveHistory && (
        <div className="inline-agent-thread" aria-live="polite">
          {groupedItems.map((entry) => {
            if (entry.type === "trace_group") {
              return (
                <ToolTraceGroup
                  key={entry.key}
                  traces={entry.traces}
                  state={entry.state}
                  totalDurationMs={entry.totalDurationMs}
                  failedCount={entry.failedCount}
                  variant="inline"
                />
              );
            }
            const item = entry.item;
            if (item.kind === "user") {
              return (
                <div className="bubble-row bubble-row-right bubble-live-pop" key={item.key}>
                  <p className="chat-bubble chat-bubble-prompt">{item.text}</p>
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
                  variant="inline"
                />
              );
            }
            if (item.kind === "card") {
              return (
                <div className="bubble-live-pop" key={item.key}>
                  <AgentVisualCard card={item.card} />
                </div>
              );
            }
            const shownText = renderAgentBubbleText(item, session.typing);
            return (
              <div className="bubble-row bubble-row-left bubble-live-pop" key={item.key}>
                <div className="inline-agent-col">
                  <p className={`chat-bubble chat-bubble-reply ${item.kind === "thought" ? "is-thought" : ""}`}>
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
            <div className="bubble-row bubble-row-left bubble-live-pop" key={note.id}>
              <div className="chat-bubble chat-bubble-reply drawer-note-bubble">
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
            <div className="bubble-row bubble-row-left bubble-live-pop">
              <div className="inline-agent-col">
                <p className="chat-bubble chat-bubble-reply is-streaming">
                  <RichMessageText text={session.streamingText} />
                  <span className="streaming-caret" aria-hidden="true" />
                </p>
              </div>
            </div>
          )}

          {showTypingDots && (
            <div className="bubble-row bubble-row-left bubble-live-pop">
              <div className="chat-bubble chat-bubble-reply" aria-label={copy.agent.statusThinking}>
                <span className="modern-typing-dots">
                  <i />
                  <i />
                  <i />
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {session.showForm && (
        <div className="modern-msg-card inline-msg-card">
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

      <div ref={endRef} />

      <div className="inline-agent-chips">
        {homeProfile.chips.map((chip) => (
          <button
            type="button"
            key={chip.id}
            className="soft-chip"
            disabled={session.isSending}
            onClick={() => handleChipClick(chip)}
          >
            <span>{chip.label}</span>
          </button>
        ))}
        {hasLiveHistory && (
          <button
            type="button"
            className="soft-chip soft-chip-subtle"
            disabled={session.isSending}
            onClick={() => clearAgentHistory()}
          >
            {copy.agent.clearButton}
          </button>
        )}
      </div>

      <form
        className="home-composer"
        onSubmit={(event) => {
          event.preventDefault();
          handleSend();
        }}
      >
        <input
          id="home-agent-input"
          type="text"
          value={input}
          maxLength={2000}
          disabled={session.isSending}
          placeholder={copy.agent.placeholder}
          onChange={(event) => setInput(event.target.value)}
        />
        {session.isSending ? (
          <button
            type="button"
            className="home-composer-send is-stop"
            onClick={stopAgent}
            aria-label={locale === "en" ? "Stop generating" : "停止生成"}
            title={locale === "en" ? "Stop" : "停止生成"}
          >
            ■
          </button>
        ) : (
          <button
            type="submit"
            className="home-composer-send"
            disabled={!input.trim()}
            aria-label={copy.agent.sendLabel}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 19V5" />
              <path d="m5 12 7-7 7 7" />
            </svg>
          </button>
        )}
      </form>
    </div>
  );
}
