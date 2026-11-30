import { Fragment, useState } from "react";
import { formatDurationMs, parseInlineRichText } from "../lib/chatRichText";
import type { TurnTelemetry } from "../lib/agentRuntime";

export function RichMessageText({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <>
      {lines.map((line, lineIdx) => {
        const segments = parseInlineRichText(line);
        return (
          <Fragment key={lineIdx}>
            {lineIdx > 0 && "\n"}
            {segments.map((seg, segIdx) => {
              if (seg.type === "bold") {
                return (
                  <strong className="chat-inline-bold" key={segIdx}>
                    {seg.value}
                  </strong>
                );
              }
              if (seg.type === "code") {
                return (
                  <code className="chat-inline-code" key={segIdx}>
                    {seg.value}
                  </code>
                );
              }
              return <Fragment key={segIdx}>{seg.value}</Fragment>;
            })}
          </Fragment>
        );
      })}
    </>
  );
}

export function FriendlyToolTrace({
  friendlyLabel,
  rawLabel,
  summary,
  state,
  durationMs,
  variant = "drawer",
}: {
  friendlyLabel: string;
  rawLabel: string;
  summary?: string;
  state: "run" | "ok" | "fail";
  durationMs?: number;
  variant?: "drawer" | "inline";
}) {
  const [open, setOpen] = useState(false);
  const dur = formatDurationMs(durationMs);
  const baseClass = variant === "inline" ? "inline-tool-trace" : "drawer-trace";
  const dotClass = variant === "inline" ? "inline-tool-mark" : "drawer-trace-dot";

  return (
    <div className={`trace-pill-wrap trace-wrap-${variant}`}>
      <button
        type="button"
        className={`${baseClass} is-${state} is-interactive`}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        title="点击展开或收起底层工具调用明细"
      >
        <span className={dotClass} aria-hidden="true">
          {state === "run" ? "…" : state === "ok" ? "✓" : "×"}
        </span>
        <span className="trace-friendly-label">{friendlyLabel}</span>
        {dur && state !== "run" && <span className="trace-duration">{dur}</span>}
        <span className="trace-chevron" aria-hidden="true">
          {open ? "▴" : "▾"}
        </span>
      </button>
      {open && (
        <div className="trace-detail-box">
          <code>{rawLabel}</code>
          {summary && <span>{summary}</span>}
        </div>
      )}
    </div>
  );
}

export function TurnTelemetryMeta({ telemetry }: { telemetry?: TurnTelemetry }) {
  if (!telemetry) return null;
  const elapsed = formatDurationMs(telemetry.elapsedMs);
  if (!elapsed) return null;
  return (
    <span className="chat-telemetry-meta">
      {elapsed}
      {telemetry.toolCount > 0 ? ` · ${telemetry.toolCount} 次工具` : ""}
    </span>
  );
}
