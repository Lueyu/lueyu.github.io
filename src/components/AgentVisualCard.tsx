import { Fragment, lazy, Suspense, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  formatCompactFilePath,
  isNumericLikeCell,
  shouldStackTableOnMobile,
  type TableCardRow,
  type VisualCardSpec,
  type VisualCardTone,
} from "../lib/visualCards";
import "../agent-visual-cards.css";

const LazyAidrPixelMap = lazy(() => import("./AidrPixelMap"));
const LazySquabbleSystemMap = lazy(() => import("../pages/SquabbleSystemMap"));
const LazyMermaidDiagramView = lazy(() => import("./MermaidDiagramView"));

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
    case "diagram": {
      const map: Record<string, string> = {
        sequence: "UML · 时序图 (SEQUENCE)",
        class: "UML · 类图 (CLASS)",
        state: "UML · 状态图 (STATE)",
        er: "ER · 实体关系图",
        flowchart: "MERMAID · 架构流程图",
      };
      return { text: map[card.diagramType] ?? "MERMAID · 架构矢量图", dot: "steel" };
    }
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

function resolveRecordBadge(row: TableCardRow, colCount: number): {
  pillText?: string;
  pillTone: VisualCardTone;
  consumesLastCol: boolean;
} {
  const lastCell = (row.cells[colCount - 1] ?? "").trim();
  if (row.badge) {
    return {
      pillText: row.badge,
      pillTone: row.badgeTone ?? "sage",
      consumesLastCol: colCount >= 2,
    };
  }
  if (colCount >= 3 && lastCell) {
    const isShortTag =
      lastCell.length <= 16 &&
      !/[。，；、]/.test(lastCell) &&
      (/\d/.test(lastCell) || /^[A-Za-z0-9_.\s·/+%-]+$/.test(lastCell));
    if (looksLikeDelta(lastCell) || isShortTag) {
      return {
        pillText: lastCell,
        pillTone: row.badgeTone ?? (looksLikeDelta(lastCell) ? "sage" : "coral"),
        consumesLastCol: true,
      };
    }
  }
  return { pillText: undefined, pillTone: "sage", consumesLastCol: false };
}

interface CardBodyProps {
  card: VisualCardSpec;
  inModal: boolean;
  wrapCode: boolean;
  onToggleWrapCode: () => void;
  modalTableView: "table" | "records";
  onChangeModalTableView: (mode: "table" | "records") => void;
}

function CardBody({
  card,
  inModal,
  wrapCode,
  onToggleWrapCode,
  modalTableView,
  onChangeModalTableView,
}: CardBodyProps) {
  if (card.kind === "table") {
    const colCount = card.headers.length;
    const stackOnMobile = shouldStackTableOnMobile(card);
    const showModalSwitcher = inModal && stackOnMobile;
    const showTableInModal = !inModal || !stackOnMobile || modalTableView === "table";
    const showRecordsInModal = inModal && stackOnMobile && modalTableView === "records";
    const renderRecords = stackOnMobile && (!inModal || showRecordsInModal);

    return (
      <div
        className={`avc-table-section${stackOnMobile ? " is-stackable" : " is-compact-grid"}`}
        data-mobile-mode={stackOnMobile ? "records" : "grid"}
      >
        {showModalSwitcher && (
          <div className="avc-view-toggle" role="tablist" aria-label="表格视图切换">
            <button
              type="button"
              role="tab"
              aria-selected={modalTableView === "table"}
              className={`avc-view-tab${modalTableView === "table" ? " is-active" : ""}`}
              onClick={() => onChangeModalTableView("table")}
            >
              完整横表（首列吸顶）
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={modalTableView === "records"}
              className={`avc-view-tab${modalTableView === "records" ? " is-active" : ""}`}
              onClick={() => onChangeModalTableView("records")}
            >
              竖排记录卡
            </button>
          </div>
        )}

        {showTableInModal && (
          <>
            <div
              className={`avc-table-wrap${stackOnMobile ? " is-sticky-first" : ""}${inModal ? " is-modal-table" : ""}`}
            >
              <table className={`avc-table${stackOnMobile ? " is-wide-table" : ""}`}>
                <thead>
                  <tr>
                    {card.headers.map((header, hIdx) => (
                      <th key={header} scope="col" className={hIdx === 0 && stackOnMobile ? "is-sticky-cell" : undefined}>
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
                            <th
                              key={colIdx}
                              scope="row"
                              className={stackOnMobile ? "is-sticky-cell" : undefined}
                            >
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
                        const isNum = isNumericLikeCell(cell);
                        const cls = [isEmph ? "is-emphasis" : "", isNum ? "is-numeric" : ""]
                          .filter(Boolean)
                          .join(" ");
                        return (
                          <td key={colIdx} className={cls || undefined}>
                            {cell}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {inModal && stackOnMobile && (
              <div className="avc-swipe-hint is-mobile-only" aria-hidden="true">
                <span>← 首列吸顶 · 左右滑动完整对比 {colCount} 列 →</span>
                <span className="avc-pill tone-sage">横表视图</span>
              </div>
            )}
          </>
        )}

        {renderRecords && (
          <div className={`avc-record-list${showRecordsInModal ? " is-forced" : ""}`}>
            {card.rows.map((row, rowIdx) => {
              const titleCell = row.cells[0] ?? `条目 ${rowIdx + 1}`;
              const { pillText, pillTone, consumesLastCol } = resolveRecordBadge(row, colCount);
              const lastFieldIdx = consumesLastCol ? colCount - 2 : colCount - 1;
              return (
                <article className="avc-record-card" key={`${rowIdx}-${titleCell}`}>
                  <div className="avc-record-top">
                    <strong className="avc-record-title">{titleCell}</strong>
                    {pillText && <span className={`avc-pill tone-${pillTone}`}>{pillText}</span>}
                  </div>
                  <dl className="avc-record-fields">
                    {card.headers.slice(1, lastFieldIdx + 1).map((header, offset) => {
                      const val = (row.cells[offset + 1] ?? "").trim();
                      if (!val) return null;
                      const numeric = isNumericLikeCell(val);
                      const inlineRow = numeric && header.length <= 16;
                      return (
                        <div
                          className={`avc-record-field${inlineRow ? " is-inline" : ""}`}
                          key={`${header}-${offset}`}
                        >
                          <dt>{header}</dt>
                          <dd className={numeric ? "is-numeric" : undefined}>{val}</dd>
                        </div>
                      );
                    })}
                  </dl>
                </article>
              );
            })}
            {!inModal && (
              <p className="avc-mobile-mode-hint">窄屏自动切为竖排记录卡 · 点右上角 ⤢ 可切完整横表</p>
            )}
          </div>
        )}

        {card.footnote && <p className="avc-footnote">{card.footnote}</p>}
      </div>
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
          <div className="avc-arch-pan-shell">
            <div className="avc-arch-pan-viewport" role="region" aria-label="AIDR 原理架构图（可左右滑动查看）">
              <div className="avc-arch-pan-canvas">
                <div className="avc-arch-preset">
                  <Suspense fallback={<p className="avc-footnote" style={{ padding: 14 }}>正在加载 AIDR 原理架构图…</p>}>
                    <LazyAidrPixelMap />
                  </Suspense>
                </div>
              </div>
            </div>
            <div className="avc-swipe-hint is-mobile-only" aria-hidden="true">
              <span>← 左右滑动浏览完整 720px 原图 →</span>
              <span className="avc-pill tone-steel">免全屏直滑</span>
            </div>
          </div>
        )}
        {card.preset === "squabble-architecture" && (
          <div className="avc-arch-pan-shell">
            <div className="avc-arch-pan-viewport" role="region" aria-label="Squabble 双引擎架构图（可左右滑动查看）">
              <div className="avc-arch-pan-canvas">
                <div className="avc-arch-preset avc-arch-preset-squabble ed-squabble-map-card">
                  <Suspense fallback={<p className="avc-footnote">正在加载 Squabble 双引擎架构图…</p>}>
                    <LazySquabbleSystemMap />
                  </Suspense>
                </div>
              </div>
            </div>
            <div className="avc-swipe-hint is-mobile-only" aria-hidden="true">
              <span>← 左右滑动浏览完整 720px 原图 →</span>
              <span className="avc-pill tone-steel">免全屏直滑</span>
            </div>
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

  if (card.kind === "diagram") {
    return (
      <>
        <Suspense fallback={<p className="avc-footnote avc-diagram-loading">正在加载矢量图引擎…</p>}>
          <LazyMermaidDiagramView code={card.code} inModal={inModal} />
        </Suspense>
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
    const compactPath = formatCompactFilePath(card.filePath, 26);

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
              <span className="avc-code-path avc-code-path-full" title={card.filePath}>
                {card.filePath}
              </span>
              <span className="avc-code-path avc-code-path-compact" title={card.filePath}>
                {compactPath}
              </span>
            </div>
            <div className="avc-code-bar-right">
              {card.language && <span className="avc-code-lang">{card.language}</span>}
              <button
                type="button"
                className={`avc-code-wrap-btn${wrapCode ? " is-active" : ""}`}
                aria-pressed={wrapCode}
                onClick={onToggleWrapCode}
                title={wrapCode ? "恢复横向滚动" : "开启代码自动换行"}
              >
                ↩ 换行
              </button>
            </div>
          </div>
          <div className="avc-code-lines" role="region" aria-label={card.filePath}>
            <div className={`avc-code-lines-inner${wrapCode ? " is-wrapped" : ""}`}>
              {lines.map((line, index) => {
                const absLine = start + index;
                const relLine = index + 1;
                const isHl = usesAbsolute ? hlSet.has(absLine) : hlSet.has(relLine);
                return (
                  <div className={`avc-code-line${isHl ? " is-hl" : ""}`} key={absLine}>
                    <span className="avc-code-lineno">{absLine}</span>
                    <span className="avc-code-text">{renderHighlightedLine(line)}</span>
                  </div>
                );
              })}
            </div>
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
          const isLast = idx === card.items.length - 1;
          return (
            <div className={`avc-tl-item${isLast ? " is-last" : ""}`} key={`${item.tag}-${item.title}`}>
              <div className="avc-tl-axis" aria-hidden="true">
                <span className={`avc-tl-dot tone-${tone}`} />
                {!isLast && <span className="avc-tl-rail" />}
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
        <div className="avc-jd-banner-top">
          <strong>{card.summary}</strong>
          {card.score !== undefined && <span className="avc-jd-score">{card.score}%</span>}
        </div>
        {card.subSummary && <span className="avc-jd-sub">{card.subSummary}</span>}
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
  const [wrapCode, setWrapCode] = useState(false);
  const [modalTableView, setModalTableView] = useState<"table" | "records">("table");

  useEffect(() => {
    if (!expanded) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setExpanded(false);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [expanded]);

  async function handleCopyCode() {
    if (card.kind !== "code" && card.kind !== "diagram") return;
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
  const isWideModal = (card.kind === "architecture" && Boolean(card.preset)) || card.kind === "diagram";

  const renderCard = (inModal: boolean) => (
    <section
      className={`avc-card${inModal ? " is-modal-view" : ""}`}
      data-visual-card={card.kind}
      aria-label={card.title}
    >
      {inModal && (
        <div className="avc-modal-handle" aria-hidden="true">
          <span />
        </div>
      )}
      <header className="avc-head">
        <div className="avc-head-text">
          <span className="avc-kicker">
            <span className={`avc-dot tone-${meta.dot}`} aria-hidden="true" />
            <span>{card.kicker ?? meta.text}</span>
          </span>
          <h4 className="avc-title">{card.title}</h4>
        </div>
        <div className="avc-actions">
          {(card.kind === "code" || card.kind === "diagram") && (
            <button
              type="button"
              className="avc-icon-btn"
              onClick={() => void handleCopyCode()}
              aria-label={card.kind === "diagram" ? "复制 Mermaid 代码" : "复制代码"}
              title={card.kind === "diagram" ? "复制 Mermaid 定义" : "复制代码"}
            >
              <span>{copied ? "✓ 已复制" : card.kind === "diagram" ? "⧉ Mermaid" : "⧉ 复制"}</span>
            </button>
          )}
          {canExpand && !inModal && (
            <button
              type="button"
              className="avc-icon-btn is-square"
              onClick={() => {
                setModalTableView("table");
                setExpanded(true);
              }}
              aria-label={`放大查看：${card.title}`}
              title="放大查看"
            >
              <span>⤢</span>
            </button>
          )}
          {inModal && (
            <button
              type="button"
              className="avc-icon-btn is-close"
              onClick={() => setExpanded(false)}
              aria-label="关闭放大视图"
              title="关闭"
            >
              <span className="avc-close-desktop">× 关闭</span>
              <span className="avc-close-mobile" aria-hidden="true">×</span>
            </button>
          )}
        </div>
      </header>
      <div className={inModal ? "avc-modal-body" : "avc-card-body"}>
        <CardBody
          card={card}
          inModal={inModal}
          wrapCode={wrapCode}
          onToggleWrapCode={() => setWrapCode((prev) => !prev)}
          modalTableView={modalTableView}
          onChangeModalTableView={setModalTableView}
        />
      </div>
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
