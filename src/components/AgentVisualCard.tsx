import { Fragment, lazy, Suspense, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { VisualCardSpec, VisualCardTone } from "../lib/visualCards";
import "../agent-visual-cards.css";

const LazyAidrPixelMap = lazy(() => import("./AidrPixelMap"));
const LazySquabbleSystemMap = lazy(() => import("../pages/SquabbleSystemMap"));

const CODE_TOKEN_RE =
  /(\/\/.*$|#.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:export|import|from|async|await|function|const|let|var|return|if|else|for|while|def|class|with|as|try|except|raise|in|not|and|or|true|false|null|None|True|False)\b|\b[A-Z][A-Za-z0-9_]*\b)/gm;

function renderHighlightedLine(line: string) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  CODE_TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = CODE_TOKEN_RE.exec(line)) !== null) {
    if (match.index > last) {
      parts.push(<Fragment key={key++}>{line.slice(last, match.index)}</Fragment>);
    }
    const token = match[0];
    let cls = "";
    if (token.startsWith("//") || token.startsWith("#")) cls = "avc-tok-com";
    else if (token.startsWith('"') || token.startsWith("'")) cls = "avc-tok-str";
    else if (/^[A-Z]/.test(token) && token !== "True" && token !== "False" && token !== "None") cls = "avc-tok-type";
    else cls = "avc-tok-kw";
    parts.push(
      <span className={cls} key={key++}>
        {token}
      </span>,
    );
    last = match.index + token.length;
  }
  if (last < line.length) {
    parts.push(<Fragment key={key++}>{line.slice(last)}</Fragment>);
  }
  return parts.length > 0 ? parts : " ";
}

function defaultKicker(card: VisualCardSpec): { text: string; dot: VisualCardTone } {
  switch (card.kind) {
    case "table":
      return { text: "TABLE · 对比评测", dot: "coral" };
    case "metrics":
      return { text: "METRICS · 量化证据", dot: "sage" };
    case "architecture":
      return {
        text: card.preset ? "ARCHITECTURE · 站内高精度图" : "ARCHITECTURE · 链路图",
        dot: "steel",
      };
    case "code":
      return { text: "CODE EVIDENCE · 源码证据", dot: "coral" };
    case "timeline":
      return { text: "TIMELINE · 演进历程", dot: "sage" };
    case "jd_match":
      return card.verdict === "mismatch"
        ? { text: "JD MATCH · 方向评估", dot: "neutral" }
        : { text: "JD MATCH · 能力对标", dot: "sage" };
  }
}

function looksLikeDelta(text: string): boolean {
  return /^([+-]\d|<|>|100%|秒级|零)/.test(text.trim());
}

function CardBody({ card }: { card: VisualCardSpec }) {
  if (card.kind === "table") {
    const colCount = card.headers.length;
    return (
      <>
        <div className="avc-table-wrap">
          <table className="avc-table">
            <thead>
              <tr>
                {card.headers.map((header) => (
                  <th key={header} scope="col">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {card.rows.map((row, rowIdx) => (
                <tr key={`${rowIdx}-${row.cells[0] ?? ""}`}>
                  {row.cells.slice(0, colCount).map((cell, colIdx) => {
                    if (colIdx === 0) {
                      return (
                        <th key={colIdx} scope="row">
                          {cell}
                        </th>
                      );
                    }
                    const isLast = colIdx === colCount - 1;
                    const showBadge =
                      isLast && (row.badge || (colCount >= 3 && looksLikeDelta(cell)));
                    if (showBadge) {
                      return (
                        <td key={colIdx} className="is-delta">
                          <span className={`avc-pill tone-${row.badgeTone ?? "sage"}`}>
                            {row.badge ?? cell}
                          </span>
                        </td>
                      );
                    }
                    const isEmph = colCount >= 4 && colIdx === colCount - 2;
                    return (
                      <td key={colIdx} className={isEmph ? "is-emphasis" : undefined}>
                        {cell}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {card.footnote && <p className="avc-footnote">{card.footnote}</p>}
      </>
    );
  }

  if (card.kind === "metrics") {
    return (
      <>
        <div className="avc-metrics-grid">
          {card.items.map((item, idx) => {
            const tone = item.tone ?? (idx % 2 === 0 ? "sage" : "coral");
            return (
              <div className="avc-metric-item" key={`${item.value}-${item.label}`}>
                <div className="avc-metric-top">
                  <span className={`avc-metric-val tone-${tone}`}>{item.value}</span>
                  {item.badge && <span className={`avc-pill tone-${tone}`}>{item.badge}</span>}
                </div>
                <span className="avc-metric-label">{item.label}</span>
              </div>
            );
          })}
        </div>
        {card.footnote && <p className="avc-footnote">{card.footnote}</p>}
      </>
    );
  }

  if (card.kind === "architecture") {
    return (
      <>
        {card.preset === "aidr-architecture" && (
          <div className="avc-arch-preset">
            <Suspense fallback={<p className="avc-footnote" style={{ padding: 14 }}>正在加载 AIDR 原理架构图…</p>}>
              <LazyAidrPixelMap />
            </Suspense>
          </div>
        )}
        {card.preset === "squabble-architecture" && (
          <div className="avc-arch-preset avc-arch-preset-squabble ed-squabble-map-card">
            <Suspense fallback={<p className="avc-footnote">正在加载 Squabble 双引擎架构图…</p>}>
              <LazySquabbleSystemMap />
            </Suspense>
          </div>
        )}
        {card.layers && card.layers.length > 0 && (
          <div className="avc-arch-stage">
            {card.layers.map((layer, layerIdx) => (
              <Fragment key={`${layerIdx}-${layer.label ?? ""}`}>
                {layerIdx > 0 && (
                  <div className="avc-arch-connector" aria-hidden="true">
                    ↓ {layer.connector ?? ""}
                  </div>
                )}
                {layer.label && <div className="avc-arch-layer-label">{layer.label}</div>}
                <div className="avc-arch-nodes">
                  {layer.nodes.map((node, nodeIdx) => (
                    <div
                      className={`avc-arch-node tone-${node.tone ?? "neutral"}`}
                      key={`${nodeIdx}-${node.title}`}
                    >
                      {node.tag && <span className="avc-arch-node-tag">{node.tag}</span>}
                      <span className="avc-arch-node-title">{node.title}</span>
                      {node.desc && <span className="avc-arch-node-desc">{node.desc}</span>}
                    </div>
                  ))}
                </div>
              </Fragment>
            ))}
          </div>
        )}
        {card.footnote && <p className="avc-footnote">{card.footnote}</p>}
      </>
    );
  }

  if (card.kind === "code") {
    const start = card.startLine ?? 1;
    const lines = card.code.split("\n");
    const hlSet = new Set(card.highlightLines ?? []);
    const usesAbsolute =
      card.highlightLines?.some((lineNo) => lineNo >= start && lineNo < start + lines.length) ?? false;

    return (
      <>
        <div className="avc-code-window">
          <div className="avc-code-bar">
            <div className="avc-code-bar-left">
              <span className="avc-code-dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span className="avc-code-path" title={card.filePath}>
                {card.filePath}
              </span>
            </div>
            {card.language && <span className="avc-code-lang">{card.language}</span>}
          </div>
          <div className="avc-code-lines" role="region" aria-label={card.filePath}>
            {lines.map((line, index) => {
              const absLine = start + index;
              const relLine = index + 1;
              const isHl = usesAbsolute ? hlSet.has(absLine) : hlSet.has(relLine);
              return (
                <div className={`avc-code-line${isHl ? " is-hl" : ""}`} key={absLine}>
                  <span className="avc-code-lineno">{absLine}</span>
                  <span>{renderHighlightedLine(line)}</span>
                </div>
              );
            })}
          </div>
        </div>
        {card.note && <div className="avc-code-note">{card.note}</div>}
      </>
    );
  }

  if (card.kind === "timeline") {
    return (
      <div className="avc-timeline">
        {card.items.map((item, idx) => {
          const tone = item.tone ?? (idx === 0 ? "coral" : idx === card.items.length - 1 ? "sage" : "steel");
          return (
            <div className="avc-tl-item" key={`${item.tag}-${item.title}`}>
              <div className="avc-tl-axis" aria-hidden="true">
                <span className={`avc-tl-dot tone-${tone}`} />
              </div>
              <div className="avc-tl-body">
                <div className="avc-tl-head">
                  <span className={`avc-pill tone-${tone}`}>{item.tag}</span>
                  <strong>{item.title}</strong>
                </div>
                {item.desc && <p>{item.desc}</p>}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // jd_match
  if (card.verdict === "mismatch") {
    return (
      <div className="avc-jd-mismatch">
        <div className="avc-jd-mismatch-head">
          <span className="avc-pill tone-neutral">方向不匹配 · 如实告知</span>
          <span>不做勉强包装</span>
        </div>
        <p>{card.summary}</p>
        {card.note && <p className="avc-footnote">{card.note}</p>}
      </div>
    );
  }

  return (
    <>
      <div className="avc-jd-banner">
        <div className="avc-jd-banner-copy">
          <strong>{card.summary}</strong>
          {card.subSummary && <span>{card.subSummary}</span>}
        </div>
        {card.score !== undefined && <span className="avc-jd-score">{card.score}%</span>}
      </div>
      {card.dimensions && card.dimensions.length > 0 && (
        <div className="avc-jd-dims">
          {card.dimensions.map((dim) => {
            const tone = dim.tone ?? "sage";
            return (
              <div className="avc-jd-dim" key={dim.name}>
                <div className="avc-jd-dim-top">
                  <strong>{dim.name}</strong>
                  <span className={`tone-${tone}`}>{dim.score}%</span>
                </div>
                <div className="avc-jd-track" aria-hidden="true">
                  <div className={`avc-jd-fill tone-${tone}`} style={{ width: `${dim.score}%` }} />
                </div>
                {dim.evidence && <span className="avc-jd-evidence">证据：{dim.evidence}</span>}
              </div>
            );
          })}
        </div>
      )}
      {card.note && <p className="avc-footnote">{card.note}</p>}
    </>
  );
}

export default function AgentVisualCard({ card }: { card: VisualCardSpec }) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setExpanded(false);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [expanded]);

  async function handleCopyCode() {
    if (card.kind !== "code") return;
    try {
      await navigator.clipboard.writeText(card.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore unavailable clipboard
    }
  }

  const meta = defaultKicker(card);
  const canExpand = !(card.kind === "jd_match" && card.verdict === "mismatch");
  const isWideModal = card.kind === "architecture" && Boolean(card.preset);

  const renderCard = (inModal: boolean) => (
    <section
      className={`avc-card${inModal ? " is-modal-view" : ""}`}
      data-visual-card={card.kind}
      aria-label={card.title}
    >
      <header className="avc-head">
        <div className="avc-head-text">
          <span className="avc-kicker">
            <span className={`avc-dot tone-${meta.dot}`} aria-hidden="true" />
            <span>{card.kicker ?? meta.text}</span>
          </span>
          <h4 className="avc-title">{card.title}</h4>
        </div>
        <div className="avc-actions">
          {card.kind === "code" && (
            <button
              type="button"
              className="avc-icon-btn"
              onClick={() => void handleCopyCode()}
              aria-label="复制代码"
              title="复制代码"
            >
              <span>{copied ? "✓ 已复制" : "⧉ 复制"}</span>
            </button>
          )}
          {canExpand && !inModal && (
            <button
              type="button"
              className="avc-icon-btn"
              onClick={() => setExpanded(true)}
              aria-label={`放大查看：${card.title}`}
              title="放大查看"
            >
              <span>⤢</span>
            </button>
          )}
          {inModal && (
            <button
              type="button"
              className="avc-icon-btn"
              onClick={() => setExpanded(false)}
              aria-label="关闭放大视图"
              title="关闭"
            >
              <span>× 关闭</span>
            </button>
          )}
        </div>
      </header>
      <CardBody card={card} />
    </section>
  );

  return (
    <>
      {renderCard(false)}
      {expanded &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="avc-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`放大查看：${card.title}`}
            onClick={() => setExpanded(false)}
          >
            <div
              className={`avc-modal-inner${isWideModal ? " is-wide" : ""}`}
              onClick={(event) => event.stopPropagation()}
            >
              {renderCard(true)}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
