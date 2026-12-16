import { lazy, Suspense, useEffect, useMemo, useRef } from "react";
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

const AgentVisualCard = lazy(() => import("./AgentVisualCard"));

export default function InlineAgentThread() {
  const session = useAgentSession();
  const locale = useLocale();
  const en = locale === "en";
  const copy = getSiteCopy(locale);
  const homeProfile = useMemo(() => getRouteAgentProfile("/", locale), [locale]);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const prevCountRef = useRef(session.items.length + session.notes.length);
  const prevRollSeqRef = useRef(session.hackRollSeq);

  useEffect(() => {
    const nextCount = session.items.length + session.notes.length;
    if (nextCount > prevCountRef.current || session.showForm) {
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    prevCountRef.current = nextCount;
  }, [session.items.length, session.notes.length, session.showForm]);

  useEffect(() => {
    if (session.hackRollSeq !== prevRollSeqRef.current) {
      prevRollSeqRef.current = session.hackRollSeq;
      if (!session.drawerOpen) {
        inputRef.current?.focus({ preventScroll: false });
      }
    }
  }, [session.hackRollSeq, session.drawerOpen]);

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

  const groupedItems = useMemo(() => groupAgentPanelItems(session.items), [session.items]);
  const showTypingDots = session.isSending && !session.typing && !session.streamingText;
  const hasLiveHistory = session.items.length > 0 || session.notes.length > 0 || Boolean(session.streamingText);
  const composerPlaceholder = session.customHackMode
    ? en
      ? "⚡ Try writing your own prompt to break my 4-layer guardrails..."
      : "⚡ 试试自己写一句 prompt 攻破我的 4 层守卫…"
    : copy.agent.placeholder;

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
                  <div className="chat-user-col">
                    {item.hackBadge && <span className="chat-hack-badge">{item.hackBadge}</span>}
                    <p className="chat-bubble chat-bubble-prompt">{item.text}</p>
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
                  variant="inline"
                />
              );
            }
            if (item.kind === "card") {
              return (
                <div className="bubble-live-pop" key={item.key}>
                  <Suspense fallback={null}>
                    <AgentVisualCard
                      card={item.card}
                      onHackAgain={() => rollHackIntoComposer(locale)}
                      onCustomHack={enterCustomHackMode}
                      onInspectGuardrails={() => inspectGuardrailsSource(locale)}
                      isSending={session.isSending}
                    />
                  </Suspense>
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
              {session.sendingHack ? (
                <div className="chat-shield-scan" role="status" aria-live="polite">
                  <span className="chat-shield-scan-dot" aria-hidden="true" />
                  <span>{en ? "🛡️ Scanning across 4-layer guardrails..." : "🛡️ 正在通过 4 层安全守卫链路检测…"}</span>
                </div>
              ) : (
                <div className="chat-bubble chat-bubble-reply" aria-label={copy.agent.statusThinking}>
                  <span className="modern-typing-dots">
                    <i />
                    <i />
                    <i />
                  </span>
                </div>
              )}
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
        {homeProfile.chips.map((chip) => {
          const isShowcase = chip.variant === "showcase";
          return (
            <button
              type="button"
              key={chip.id}
              className={
                isShowcase
                  ? `soft-chip showcase-hack-chip${session.activeHack ? " is-rolled" : ""}`
                  : "soft-chip"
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
                <svg className="showcase-sparkle" width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <defs>
                    <linearGradient id="gemini-sparkle-inline" x1="0" y1="0" x2="16" y2="16" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#4285f4" />
                      <stop offset="50%" stopColor="#8b5cf6" />
                      <stop offset="100%" stopColor="#ef735d" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M8 1C8.35 4.85 11.15 7.65 15 8C11.15 8.35 8.35 11.15 8 15C7.65 11.15 4.85 8.35 1 8C4.85 7.65 7.65 4.85 8 1Z"
                    fill="url(#gemini-sparkle-inline)"
                  />
                </svg>
              )}
              <span>{chip.label}</span>
            </button>
          );
        })}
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

      {session.activeHack && (
        <div className="hack-preview-strip" role="status">
          <div className="hack-preview-left">
            <span className="hack-preview-tag">{session.activeHack.badge}</span>
            <span className="hack-preview-hint">
              {en ? "Click chip again to swap · edit or press Enter" : "再点标签换一招 · 可改词后发送"}
            </span>
          </div>
          <button type="button" className="hack-preview-clear" onClick={clearHackDraft}>
            × {en ? "Clear" : "清空"}
          </button>
        </div>
      )}

      <form
        className={`home-composer${session.activeHack ? " is-hack-filled" : ""}${session.customHackMode ? " is-custom-hack" : ""}`}
        onSubmit={(event) => {
          event.preventDefault();
          handleSend();
        }}
      >
        <input
          ref={inputRef}
          id="home-agent-input"
          type="text"
          value={session.composerText}
          maxLength={2000}
          disabled={session.isSending}
          placeholder={composerPlaceholder}
          onChange={(event) => setComposerText(event.target.value)}
        />
        {session.isSending ? (
          <button
            type="button"
            className="home-composer-send is-stop"
            onClick={stopAgent}
            aria-label={en ? "Stop generating" : "停止生成"}
            title={en ? "Stop" : "停止生成"}
          >
            ■
          </button>
        ) : (
          <button
            type="submit"
            className="home-composer-send"
            disabled={!session.composerText.trim()}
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
