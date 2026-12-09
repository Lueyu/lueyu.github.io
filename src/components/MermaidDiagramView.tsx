import { useEffect, useId, useRef, useState } from "react";

interface MermaidDiagramViewProps {
  code: string;
  inModal?: boolean;
}

const MIN_ZOOM = 0.6;
const MAX_ZOOM = 2.4;
const ZOOM_STEP = 0.2;

function clampZoom(z: number): number {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(z * 100) / 100));
}

function isNightTheme(): boolean {
  return typeof document !== "undefined" && document.documentElement.classList.contains("night");
}

/**
 * Best-effort single-pass repair for common LLM Mermaid syntax slips
 * (e.g. unquoted parentheses/colons inside flowchart node labels, smart quotes).
 */
export function repairCommonMermaidSyntax(code: string): string {
  const normalized = code.replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
  const lines = normalized.split("\n");
  const head = (lines[0] ?? "").trim();
  if (/^sequenceDiagram\b/i.test(head)) {
    // Mermaid v12 reserves `loop` / `alt` / `opt` / `par` / `end` as block keywords in sequenceDiagram
    if (/^\s*(?:participant|actor)\s+Loop\b/m.test(normalized)) {
      return normalized
        .replace(/^(\s*(?:participant|actor)\s+)Loop\b/gm, "$1StudyLoop")
        .replace(/(\b|[-x)>])Loop(\s*[-x)>:,\n])/g, "$1StudyLoop$2");
    }
    return normalized;
  }
  const isFlow = /^(flowchart|graph)\b/i.test(head);
  if (!isFlow) return normalized;
  return lines
    .map((line, idx) => {
      if (idx === 0) return line;
      let out = line;
      // Cylinder labels: ID[(text with special chars)] -> ID[("text")]
      out = out.replace(/([A-Za-z0-9_]+)\[\(([^\]"\n]*[()（）:：,，/→][^\]"\n]*)\)\]/g, (_m, id, label) => {
        const safe = String(label).replace(/"/g, "'").trim();
        return `${id}[("${safe}")]`;
      });
      // Stadium labels: ID([text with special chars]) -> ID(["text"])
      out = out.replace(/([A-Za-z0-9_]+)\(\[([^\]"\n]*[()（）:：,，/→][^\]"\n]*)\]\)/g, (_m, id, label) => {
        const safe = String(label).replace(/"/g, "'").trim();
        return `${id}(["${safe}"])`;
      });
      // Diamond labels: ID{text with special chars} -> ID{"text"}
      out = out.replace(/([A-Za-z0-9_]+)\{([^\}"\n]*[()（）:：,，/→][^\}"\n]*)\}/g, (_m, id, label) => {
        const safe = String(label).replace(/"/g, "'").trim();
        return `${id}{"${safe}"}`;
      });
      // Square-bracket labels: ID[text with special chars] -> ID["text"] (skip already-cylinder/stadium)
      out = out.replace(
        /([A-Za-z0-9_]+)\[(?![("])([^\]"\n]*[()（）:：,，/→][^\]"\n]*)\]/g,
        (_m, id, label) => {
          const safe = String(label).replace(/"/g, "'").trim();
          return `${id}["${safe}"]`;
        },
      );
      return out;
    })
    .join("\n");
}

function getMermaidThemeConfig(night: boolean) {
  if (night) {
    return {
      theme: "base" as const,
      themeVariables: {
        darkMode: true,
        background: "#11161f",
        primaryColor: "#1a2332",
        primaryTextColor: "#ece7dc",
        primaryBorderColor: "#36465e",
        secondaryColor: "#172721",
        secondaryTextColor: "#ece7dc",
        secondaryBorderColor: "#4f7a5e",
        tertiaryColor: "#291d1f",
        tertiaryTextColor: "#ece7dc",
        tertiaryBorderColor: "#a14e41",
        lineColor: "#7ba3c9",
        textColor: "#ece7dc",
        mainBkg: "#1a2332",
        nodeBorder: "#455873",
        clusterBkg: "#131b26",
        clusterBorder: "#2d3b50",
        titleColor: "#ece7dc",
        edgeLabelBackground: "#141c27",
        actorBkg: "#1a2332",
        actorBorder: "#7ba3c9",
        actorTextColor: "#ece7dc",
        actorLineColor: "#465872",
        signalColor: "#d9d2c4",
        signalTextColor: "#ece7dc",
        labelBoxBkgColor: "#18202c",
        labelBoxBorderColor: "#36465e",
        labelTextColor: "#ece7dc",
        noteBkgColor: "#261d1d",
        noteBorderColor: "#ef735d",
        noteTextColor: "#ece7dc",
        classText: "#ece7dc",
        fontFamily: "var(--sans), system-ui, sans-serif",
        fontSize: "13px",
      },
    };
  }
  return {
    theme: "base" as const,
    themeVariables: {
      darkMode: false,
      background: "#f6f3ec",
      primaryColor: "#fffdf8",
      primaryTextColor: "#1c2026",
      primaryBorderColor: "#cbc4b5",
      secondaryColor: "#edf4ef",
      secondaryTextColor: "#1c2026",
      secondaryBorderColor: "#85aa8f",
      tertiaryColor: "#fbedea",
      tertiaryTextColor: "#1c2026",
      tertiaryBorderColor: "#df8a7a",
      lineColor: "#4a7399",
      textColor: "#1c2026",
      mainBkg: "#fffdf8",
      nodeBorder: "#bcb4a3",
      clusterBkg: "#f2ede2",
      clusterBorder: "#d4cdbe",
      titleColor: "#1c2026",
      edgeLabelBackground: "#f6f3ec",
      actorBkg: "#fffdf8",
      actorBorder: "#4a7399",
      actorTextColor: "#1c2026",
      actorLineColor: "#a8a193",
      signalColor: "#2b323c",
      signalTextColor: "#1c2026",
      labelBoxBkgColor: "#fffdf8",
      labelBoxBorderColor: "#cbc4b5",
      labelTextColor: "#1c2026",
      noteBkgColor: "#fbedea",
      noteBorderColor: "#d95843",
      noteTextColor: "#1c2026",
      classText: "#1c2026",
      fontFamily: "var(--sans), system-ui, sans-serif",
      fontSize: "13px",
    },
  };
}

let renderSeq = 0;
// Mermaid v12 shares global config/parser state across initialize()+render(); serialize to avoid concurrent corruption.
let mermaidRenderQueue: Promise<unknown> = Promise.resolve();

function enqueueMermaidRender<T>(task: () => Promise<T>): Promise<T> {
  const next = mermaidRenderQueue.then(task, task);
  mermaidRenderQueue = next.catch(() => {});
  return next;
}

export default function MermaidDiagramView({ code, inModal = false }: MermaidDiagramViewProps) {
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [night, setNight] = useState<boolean>(isNightTheme);
  const [svg, setSvg] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [zoom, setZoom] = useState(1);
  const viewportRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const naturalWidthRef = useRef<number | null>(null);
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);

  useEffect(() => {
    if (typeof document === "undefined" || typeof MutationObserver === "undefined") return;
    const obs = new MutationObserver(() => {
      setNight(isNightTheme());
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    setZoom(1);
    naturalWidthRef.current = null;
  }, [code, inModal]);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);

    async function run() {
      try {
        const rendered = await enqueueMermaidRender(async () => {
          const mod = await import("mermaid");
          const mermaid = mod.default;
          const themeCfg = getMermaidThemeConfig(night);
          mermaid.initialize({
            startOnLoad: false,
            securityLevel: "strict",
            suppressErrorRendering: true,
            flowchart: { useMaxWidth: false, htmlLabels: true, curve: "basis" },
            sequence: { useMaxWidth: false, wrap: true },
            class: { useMaxWidth: false },
            er: { useMaxWidth: false },
            ...themeCfg,
          });

          const tryRender = async (src: string) => {
            const id = `avc-mmd-${reactId}-${++renderSeq}`;
            const out = await mermaid.render(id, src);
            return out.svg;
          };

          try {
            return await tryRender(code);
          } catch {
            const repaired = repairCommonMermaidSyntax(code);
            if (repaired === code) throw new Error("mermaid syntax invalid");
            return await tryRender(repaired);
          }
        });

        if (!cancelled) {
          setSvg(rendered);
        }
      } catch {
        if (!cancelled) {
          setSvg(null);
          setFailed(true);
        }
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [code, night, reactId]);

  useEffect(() => {
    if (!inModal || !svg) return;
    const svgEl = canvasRef.current?.querySelector("svg");
    if (!svgEl) return;
    if (naturalWidthRef.current === null) {
      const vb = svgEl.viewBox?.baseVal;
      const measured = vb && vb.width > 0 ? vb.width : svgEl.getBoundingClientRect().width;
      if (measured > 0) naturalWidthRef.current = measured;
    }
    if (naturalWidthRef.current) {
      svgEl.style.width = `${Math.round(naturalWidthRef.current * zoom)}px`;
      svgEl.style.maxWidth = "none";
    }
  }, [inModal, svg, zoom]);

  const handleFit = () => {
    const vp = viewportRef.current;
    const nat = naturalWidthRef.current;
    if (!vp || !nat || nat <= 0) {
      setZoom(1);
      return;
    }
    const available = Math.max(240, vp.clientWidth - 28);
    setZoom(clampZoom(available / nat));
  };

  const handleTouchStart: React.TouchEventHandler<HTMLDivElement> = (event) => {
    if (!inModal || event.touches.length !== 2) return;
    const dx = event.touches[0].clientX - event.touches[1].clientX;
    const dy = event.touches[0].clientY - event.touches[1].clientY;
    const dist = Math.hypot(dx, dy);
    if (dist > 10) {
      pinchStartRef.current = { dist, zoom };
    }
  };

  const handleTouchMove: React.TouchEventHandler<HTMLDivElement> = (event) => {
    if (!inModal || event.touches.length !== 2 || !pinchStartRef.current) return;
    const dx = event.touches[0].clientX - event.touches[1].clientX;
    const dy = event.touches[0].clientY - event.touches[1].clientY;
    const dist = Math.hypot(dx, dy);
    if (dist > 10) {
      const ratio = dist / pinchStartRef.current.dist;
      setZoom(clampZoom(pinchStartRef.current.zoom * ratio));
    }
  };

  const handleTouchEnd: React.TouchEventHandler<HTMLDivElement> = () => {
    pinchStartRef.current = null;
  };

  if (failed) {
    return (
      <div className="avc-diagram-fallback">
        <div className="avc-diagram-fallback-head">
          <span className="avc-pill tone-neutral">矢量渲染降级</span>
          <span>保留原始 Mermaid 定义，可点右上角「复制」到任意 Mermaid 工具查看</span>
        </div>
        <pre className="avc-diagram-fallback-code">{code}</pre>
      </div>
    );
  }

  if (!svg) {
    return <p className="avc-footnote avc-diagram-loading">正在渲染标准 UML / 矢量架构图…</p>;
  }

  return (
    <div className={`avc-diagram-pan-shell${inModal ? " is-modal" : ""}`}>
      {inModal && (
        <div className="avc-diagram-zoom-bar" role="toolbar" aria-label="矢量图缩放控制">
          <div className="avc-diagram-zoom-controls">
            <button
              type="button"
              className="avc-diagram-zoom-btn"
              disabled={zoom <= MIN_ZOOM}
              onClick={() => setZoom((z) => clampZoom(z - ZOOM_STEP))}
              aria-label="缩小"
            >
              −
            </button>
            <button
              type="button"
              className="avc-diagram-zoom-btn"
              onClick={() => setZoom(1)}
              aria-label="重置缩放为 100%"
              title="点击重置 100%"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              className="avc-diagram-zoom-btn"
              disabled={zoom >= MAX_ZOOM}
              onClick={() => setZoom((z) => clampZoom(z + ZOOM_STEP))}
              aria-label="放大"
            >
              +
            </button>
            <button
              type="button"
              className="avc-diagram-zoom-btn"
              onClick={handleFit}
              aria-label="适配窗口宽度"
            >
              适配
            </button>
          </div>
          <span className="avc-diagram-zoom-hint">支持拖动与双指缩放</span>
        </div>
      )}
      <div
        ref={viewportRef}
        className="avc-diagram-pan-viewport"
        role="region"
        aria-label="Mermaid 矢量架构图（可左右滑动查看）"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div
          ref={canvasRef}
          className="avc-diagram-svg-canvas"
          // Safe: rendered locally by mermaid with securityLevel: "strict" after sanitizeMermaidCode()
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      </div>
      {!inModal && (
        <div className="avc-swipe-hint is-mobile-only" aria-hidden="true">
          <span>← 左右滑动 · 点右上角 ⤢ 全屏缩放 →</span>
          <span className="avc-pill tone-steel">UML 矢量</span>
        </div>
      )}
    </div>
  );
}
