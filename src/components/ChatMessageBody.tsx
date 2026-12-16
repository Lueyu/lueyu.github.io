import { Fragment, useState } from "react";
import { formatDurationMs, parseInlineRichText, type TraceItemLike } from "../lib/chatRichText";
import type { TurnTelemetry } from "../lib/agentRuntime";
import "../chat-shared.css";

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
  compact = false,
}: {
  friendlyLabel: string;
  rawLabel: string;
  summary?: string;
  state: "run" | "ok" | "fail";
  durationMs?: number;
  variant?: "drawer" | "inline";
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const dur = formatDurationMs(durationMs);
  const baseClass = variant === "inline" ? "inline-tool-trace" : "drawer-trace";
  const dotClass = variant === "inline" ? "inline-tool-mark" : "drawer-trace-dot";

  return (
    <div className={`trace-pill-wrap trace-wrap-${variant}${compact ? " is-nested" : ""}`}>
      <button
        type="button"
        className={`${baseClass} is-${state} is-interactive${compact ? " is-nested-step" : ""}`}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        title="点击展开或收起底层工具调用明细"
      >
        <span className={dotClass} aria-hidden="true">
          {state === "run" ? "…" : state === "ok" ? "✓" : "×"}
        </span>
        <span className="trace-friendly-label">{friendlyLabel}</span>
        <span className="trace-meta-right">
          {dur && state !== "run" && <span className="trace-duration">{dur}</span>}
          <span className="trace-chevron" aria-hidden="true">
            {open ? "▴" : "▾"}
          </span>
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

export function ToolTraceGroup({
  traces,
  state,
  totalDurationMs,
  failedCount,
  variant = "drawer",
}: {
  traces: TraceItemLike[];
  state: "run" | "ok" | "partial";
  totalDurationMs?: number;
  failedCount: number;
  variant?: "drawer" | "inline";
}) {
  const [expanded, setExpanded] = useState(false);
  const baseClass = variant === "inline" ? "inline-tool-trace" : "drawer-trace";
  const dotClass = variant === "inline" ? "inline-tool-mark" : "drawer-trace-dot";
  const dur = formatDurationMs(totalDurationMs);
  const latest = traces[traces.length - 1];

  const headline =
    state === "run"
      ? `正在执行第 ${traces.length} 步：${latest?.friendlyLabel ?? "处理中"}`
      : failedCount > 0
        ? `已完成 ${traces.length} 步检索与生成（${failedCount} 步跳过）`
        : `已完成 ${traces.length} 步检索与生成`;

  const toneClass = state === "run" ? "is-run" : state === "partial" ? "is-partial" : "is-ok";

  return (
    <div className={`trace-group-wrap trace-wrap-${variant}`}>
      <button
        type="button"
        className={`${baseClass} trace-group-toggle ${toneClass} is-interactive`}
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
        title="点击展开或收起本轮所有工具调用步骤"
      >
        <span className={dotClass} aria-hidden="true">
          {state === "run" ? "…" : "✓"}
        </span>
        <span className="trace-friendly-label">{headline}</span>
        <span className="trace-meta-right">
          {dur && state !== "run" && <span className="trace-duration">{dur}</span>}
          <span className="trace-chevron" aria-hidden="true">
            {expanded ? "▴" : "▾"}
          </span>
        </span>
      </button>
      {expanded && (
        <div className="trace-group-list">
          {traces.map((step) => (
            <FriendlyToolTrace
              key={step.key}
              friendlyLabel={step.friendlyLabel}
              rawLabel={step.label}
              summary={step.summary}
              state={step.state}
              durationMs={step.durationMs}
              variant={variant}
              compact
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function TurnTelemetryMeta({ telemetry }: { telemetry?: TurnTelemetry }) {
  if (!telemetry) return null;
  const elapsed = formatDurationMs(telemetry.elapsedMs);
  if (!elapsed) return null;
  const ttft = telemetry.ttftMs !== undefined ? formatDurationMs(telemetry.ttftMs) : "";
  return (
    <span className="chat-telemetry-meta">
      {elapsed}
      {telemetry.cacheHit ? " · 缓存秒回" : ttft && telemetry.elapsedMs >= 900 ? ` · 首字 ${ttft}` : ""}
      {telemetry.toolCount > 0 ? ` · ${telemetry.toolCount} 次工具` : ""}
    </span>
  );
}
