import { useEffect, useId, useState } from "react";

interface MermaidDiagramViewProps {
  code: string;
  inModal?: boolean;
}

function isNightTheme(): boolean {
  return typeof document !== "undefined" && document.documentElement.classList.contains("night");
}

/**
 * Best-effort single-pass repair for common LLM Mermaid syntax slips
 * (e.g. unquoted parentheses/colons inside flowchart node labels).
 */
export function repairCommonMermaidSyntax(code: string): string {
  const lines = code.split("\n");
  const isFlow = /^\s*(flowchart|graph)\b/i.test(lines[0] ?? "");
  if (!isFlow) return code;
  return lines
    .map((line, idx) => {
      if (idx === 0) return line;
      // Quote square-bracket labels containing parentheses or special chars if not already quoted
      return line.replace(/([A-Za-z0-9_]+)\[([^\]"\n]*[()（）:：,，/][^\]"\n]*)\]/g, (_m, id, label) => {
        const safe = String(label).replace(/"/g, "'").trim();
        return `${id}["${safe}"]`;
      });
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

export default function MermaidDiagramView({ code, inModal = false }: MermaidDiagramViewProps) {
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [night, setNight] = useState<boolean>(isNightTheme);
  const [svg, setSvg] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (typeof document === "undefined" || typeof MutationObserver === "undefined") return;
    const obs = new MutationObserver(() => {
      setNight(isNightTheme());
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);

    async function run() {
      try {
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

        let rendered: string;
        try {
          rendered = await tryRender(code);
        } catch {
          const repaired = repairCommonMermaidSyntax(code);
          if (repaired === code) throw new Error("mermaid syntax invalid");
          rendered = await tryRender(repaired);
        }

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
      <div className="avc-diagram-pan-viewport" role="region" aria-label="Mermaid 矢量架构图（可左右滑动查看）">
        <div
          className="avc-diagram-svg-canvas"
          // Safe: rendered locally by mermaid with securityLevel: "strict" after sanitizeMermaidCode()
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      </div>
      <div className="avc-swipe-hint is-mobile-only" aria-hidden="true">
        <span>← 左右滑动查看完整矢量图 →</span>
        <span className="avc-pill tone-steel">UML 矢量</span>
      </div>
    </div>
  );
}
