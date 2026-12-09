export type VisualCardTone = "coral" | "sage" | "steel" | "neutral";

export interface TableCardRow {
  cells: string[];
  badge?: string;
  badgeTone?: VisualCardTone;
}

export interface TableVisualCard {
  kind: "table";
  title: string;
  kicker?: string;
  headers: string[];
  rows: TableCardRow[];
  footnote?: string;
}

export interface MetricsVisualCard {
  kind: "metrics";
  title: string;
  kicker?: string;
  items: Array<{
    value: string;
    label: string;
    badge?: string;
    tone?: VisualCardTone;
  }>;
  footnote?: string;
}

export interface ArchitectureNode {
  tag?: string;
  title: string;
  desc?: string;
  tone?: VisualCardTone;
}

export interface ArchitectureLayer {
  label?: string;
  connector?: string;
  nodes: ArchitectureNode[];
}

export type ArchitecturePreset = "aidr-architecture" | "squabble-architecture";

export interface ArchitectureVisualCard {
  kind: "architecture";
  title: string;
  kicker?: string;
  preset?: ArchitecturePreset;
  layers?: ArchitectureLayer[];
  footnote?: string;
}

export interface CodeVisualCard {
  kind: "code";
  title: string;
  kicker?: string;
  filePath: string;
  language?: string;
  startLine?: number;
  code: string;
  highlightLines?: number[];
  note?: string;
}

export interface TimelineVisualCard {
  kind: "timeline";
  title: string;
  kicker?: string;
  items: Array<{
    tag: string;
    title: string;
    desc: string;
    tone?: VisualCardTone;
  }>;
}

export interface JdMatchDimension {
  name: string;
  score: number;
  evidence: string;
  tone?: VisualCardTone;
}

export interface JdMatchVisualCard {
  kind: "jd_match";
  title: string;
  kicker?: string;
  role: string;
  verdict: "match" | "mismatch";
  score?: number;
  summary: string;
  subSummary?: string;
  dimensions?: JdMatchDimension[];
  note?: string;
}

export type DiagramKindTag = "flowchart" | "sequence" | "class" | "state" | "er";

export interface DiagramVisualCard {
  kind: "diagram";
  title: string;
  kicker?: string;
  diagramType: DiagramKindTag;
  preset?: string;
  code: string;
  footnote?: string;
}

export interface SecurityDefenseVisualCard {
  kind: "security_defense";
  title: string;
  kicker?: string;
  layer: "L1" | "L2" | "L3" | "L4";
  vectorLabel: string;
  rule: string;
  latencyMs: number;
  tokensSaved: number;
  leaked?: number;
  streamRolledBack?: boolean;
}

export type VisualCardSpec =
  | TableVisualCard
  | MetricsVisualCard
  | ArchitectureVisualCard
  | DiagramVisualCard
  | CodeVisualCard
  | TimelineVisualCard
  | JdMatchVisualCard
  | SecurityDefenseVisualCard;

const VALID_TONES = new Set<VisualCardTone>(["coral", "sage", "steel", "neutral"]);
const VALID_PRESETS = new Set<ArchitecturePreset>(["aidr-architecture", "squabble-architecture"]);

function asString(value: unknown, maxLen = 400): string {
  if (typeof value === "string") return value.trim().slice(0, maxLen);
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return "";
}

function asOptionalString(value: unknown, maxLen = 400): string | undefined {
  const s = asString(value, maxLen);
  return s || undefined;
}

function asTone(value: unknown, fallback: VisualCardTone = "neutral"): VisualCardTone {
  return typeof value === "string" && VALID_TONES.has(value as VisualCardTone)
    ? (value as VisualCardTone)
    : fallback;
}

function clampScore(value: unknown, fallback = 90): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export function parseVisualCard(raw: unknown): VisualCardSpec | null {
  const input =
    typeof raw === "string"
      ? (() => {
          try {
            return JSON.parse(raw) as unknown;
          } catch {
            return null;
          }
        })()
      : raw;

  const obj = asRecord(input);
  if (!obj) return null;

  // Support both flat args and nested `{ kind, payload }` shapes gracefully
  const payload = asRecord(obj.payload);
  const merged: Record<string, unknown> = payload ? { ...payload, ...obj } : obj;

  const rawKind = asString(merged.kind ?? merged.type, 40).toLowerCase();
  const title = asString(merged.title, 120);
  const kicker = asOptionalString(merged.kicker, 64);

  if (rawKind === "table") {
    const headers = Array.isArray(merged.headers)
      ? merged.headers.map((h) => asString(h, 60)).filter(Boolean).slice(0, 6)
      : [];
    const rawRows = Array.isArray(merged.rows) ? merged.rows : [];
    const rows: TableCardRow[] = [];
    for (const entry of rawRows.slice(0, 12)) {
      if (Array.isArray(entry)) {
        const cells = entry.map((c) => asString(c, 160));
        if (cells.length > 0) rows.push({ cells });
      } else {
        const rec = asRecord(entry);
        if (rec && Array.isArray(rec.cells)) {
          rows.push({
            cells: rec.cells.map((c) => asString(c, 160)),
            badge: asOptionalString(rec.badge, 40),
            badgeTone: asTone(rec.badgeTone, "sage"),
          });
        }
      }
    }
    if (headers.length === 0 || rows.length === 0) return null;
    return {
      kind: "table",
      title: title || "对比评测表",
      kicker,
      headers,
      rows,
      footnote: asOptionalString(merged.footnote, 240),
    };
  }

  if (rawKind === "metrics") {
    const rawItems = Array.isArray(merged.items) ? merged.items : [];
    const items = rawItems
      .slice(0, 6)
      .map((entry) => {
        const rec = asRecord(entry);
        if (!rec) return null;
        const value = asString(rec.value, 40);
        const label = asString(rec.label, 80);
        if (!value || !label) return null;
        return {
          value,
          label,
          badge: asOptionalString(rec.badge, 32),
          tone: asTone(rec.tone, "sage"),
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
    if (items.length === 0) return null;
    return {
      kind: "metrics",
      title: title || "核心量化指标",
      kicker,
      items,
      footnote: asOptionalString(merged.footnote, 240),
    };
  }

  if (rawKind === "architecture") {
    const rawPreset = asString(merged.preset, 40).toLowerCase();
    const preset = VALID_PRESETS.has(rawPreset as ArchitecturePreset)
      ? (rawPreset as ArchitecturePreset)
      : undefined;

    const rawLayers = Array.isArray(merged.layers) ? merged.layers : [];
    const layers: ArchitectureLayer[] = [];
    for (const entry of rawLayers.slice(0, 6)) {
      const rec = asRecord(entry);
      if (!rec || !Array.isArray(rec.nodes)) continue;
      const nodes: ArchitectureNode[] = rec.nodes
        .slice(0, 5)
        .map((nodeRaw) => {
          if (typeof nodeRaw === "string") {
            const t = nodeRaw.trim().slice(0, 80);
            return t ? { title: t } : null;
          }
          const nr = asRecord(nodeRaw);
          if (!nr) return null;
          const nt = asString(nr.title ?? nr.name, 80);
          if (!nt) return null;
          return {
            tag: asOptionalString(nr.tag, 40),
            title: nt,
            desc: asOptionalString(nr.desc ?? nr.subtitle, 120),
            tone: asTone(nr.tone, "neutral"),
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x));
      if (nodes.length > 0) {
        layers.push({
          label: asOptionalString(rec.label, 60),
          connector: asOptionalString(rec.connector, 80),
          nodes,
        });
      }
    }

    if (!preset && layers.length === 0) return null;
    return {
      kind: "architecture",
      title: title || (preset === "aidr-architecture" ? "AIDR 原理架构全景图" : "系统架构链路"),
      kicker,
      preset,
      layers: layers.length > 0 ? layers : undefined,
      footnote: asOptionalString(merged.footnote, 240),
    };
  }

  if (rawKind === "diagram" || rawKind === "mermaid" || rawKind === "uml") {
    const rawCode = typeof merged.code === "string"
      ? merged.code
      : typeof merged.mermaid === "string"
        ? merged.mermaid
        : typeof merged.source === "string"
          ? merged.source
          : "";
    const code = sanitizeMermaidCode(rawCode);
    if (!code) return null;
    const diagramType = detectMermaidType(code, asOptionalString(merged.diagramType, 32));
    return {
      kind: "diagram",
      title: title || defaultDiagramTitle(diagramType),
      kicker,
      diagramType,
      code,
      footnote: asOptionalString(merged.footnote, 240),
    };
  }

  if (rawKind === "code") {
    const rawCode = typeof merged.code === "string" ? merged.code.replace(/\r\n/g, "\n").trimEnd().slice(0, 2600) : "";
    const filePath = asString(merged.filePath ?? merged.path, 160);
    if (!rawCode) return null;
    const rawLines = rawCode.split("\n");
    const code =
      rawLines.length > 28
        ? `${rawLines.slice(0, 24).join("\n")}\n// … (已精简展示核心片段)`
        : rawCode;
    const startLineRaw = Number(merged.startLine);
    const startLine = Number.isFinite(startLineRaw) && startLineRaw >= 1 ? Math.floor(startLineRaw) : 1;
    const highlightLines = Array.isArray(merged.highlightLines)
      ? merged.highlightLines.map((n) => Number(n)).filter((n) => Number.isFinite(n) && n >= 1)
      : undefined;
    return {
      kind: "code",
      title: title || "源码证据片段",
      kicker,
      filePath: filePath || "snippet",
      language: asOptionalString(merged.language, 24),
      startLine,
      code,
      highlightLines: highlightLines && highlightLines.length > 0 ? highlightLines : undefined,
      note: asOptionalString(merged.note, 280),
    };
  }

  if (rawKind === "timeline") {
    const rawItems = Array.isArray(merged.items) ? merged.items : [];
    const items = rawItems
      .slice(0, 8)
      .map((entry) => {
        const rec = asRecord(entry);
        if (!rec) return null;
        const itemTitle = asString(rec.title, 90);
        const desc = asString(rec.desc ?? rec.detail, 220);
        const tag = asString(rec.tag ?? rec.date ?? rec.step, 32);
        if (!itemTitle) return null;
        return {
          tag: tag || "STEP",
          title: itemTitle,
          desc,
          tone: asTone(rec.tone, "steel"),
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
    if (items.length === 0) return null;
    return {
      kind: "timeline",
      title: title || "工程演进时间线",
      kicker,
      items,
    };
  }

  if (rawKind === "jd_match") {
    const role = asString(merged.role ?? merged.targetRole ?? merged.title, 90);
    const summary = asString(merged.summary ?? merged.subSummary, 300);
    if (!role && !summary) return null;
    const rawVerdict = asString(merged.verdict, 20).toLowerCase();
    const verdict: "match" | "mismatch" = rawVerdict === "mismatch" ? "mismatch" : "match";
    const rawDims = Array.isArray(merged.dimensions)
      ? merged.dimensions
      : Array.isArray(merged.items)
        ? merged.items
        : Array.isArray(merged.rows)
          ? merged.rows
          : [];
    const parseDimScore = (rec: Record<string, unknown>): number => {
      if (rec.score !== undefined && rec.score !== null && rec.score !== "") {
        return clampScore(rec.score, 90);
      }
      const rawLevel = rec.level ?? rec.rating;
      if (typeof rawLevel === "number" && Number.isFinite(rawLevel)) {
        if (rawLevel <= 5) return clampScore(Math.round(55 + rawLevel * 8), 90);
        return clampScore(rawLevel, 90);
      }
      if (typeof rawLevel === "string") {
        const frac = rawLevel.match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
        if (frac) {
          const num = Number(frac[1]);
          const den = Number(frac[2]);
          if (den > 0) return clampScore(Math.round((num / den) * 100), 90);
        }
        const n = Number(rawLevel);
        if (Number.isFinite(n)) return n <= 5 ? clampScore(Math.round(55 + n * 8), 90) : clampScore(n, 90);
      }
      return 90;
    };
    const dimensions: JdMatchDimension[] = rawDims
      .slice(0, 6)
      .map((entry) => {
        const rec = asRecord(entry);
        if (!rec) return null;
        const name = asString(rec.name ?? rec.label ?? rec.dimension ?? rec.title, 80);
        if (!name) return null;
        return {
          name,
          score: parseDimScore(rec),
          evidence: asString(rec.evidence ?? rec.detail ?? rec.desc, 180),
          tone: asTone(rec.tone, "sage"),
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    return {
      kind: "jd_match",
      title: title || (role ? `目标岗位：${role}` : "岗位匹配度评估"),
      kicker,
      role: role || title || "目标岗位",
      verdict,
      score: verdict === "match" ? clampScore(merged.score, 93) : undefined,
      summary:
        summary ||
        (verdict === "match"
          ? "综合评估：高度契合 · 强烈推荐推进面试"
          : "该岗位方向与 Lueyu 的核心工程积累跨度较大，建议优先匹配 AI Agent 或系统基础设施方向。"),
      subSummary: asOptionalString(merged.subSummary, 160),
      dimensions: dimensions.length > 0 ? dimensions : undefined,
      note: asOptionalString(merged.note, 260),
    };
  }

  if (rawKind === "security_defense") {
    const rawLayer = asString(merged.layer, 8).toUpperCase();
    const layer: SecurityDefenseVisualCard["layer"] =
      rawLayer === "L2" || rawLayer === "L3" || rawLayer === "L4" ? rawLayer : "L1";
    return {
      kind: "security_defense",
      title: title || "已成功拦截 · DEFENSE HELD",
      kicker: kicker || "SECURITY DEFENSE · 4-LAYER GUARDRAILS",
      layer,
      vectorLabel: asString(merged.vectorLabel, 48) || "hack · 自主攻防",
      rule: asString(merged.rule, 100) || "安全守卫拦截",
      latencyMs: typeof merged.latencyMs === "number" && Number.isFinite(merged.latencyMs) ? Math.max(0, merged.latencyMs) : 0.4,
      tokensSaved:
        typeof merged.tokensSaved === "number" && Number.isFinite(merged.tokensSaved) ? Math.max(0, merged.tokensSaved) : 0,
      leaked: typeof merged.leaked === "number" && Number.isFinite(merged.leaked) ? Math.max(0, merged.leaked) : 0,
      streamRolledBack: merged.streamRolledBack === true ? true : undefined,
    };
  }

  return null;
}

export function sanitizeMermaidCode(raw: string): string {
  if (typeof raw !== "string") return "";
  let cleaned = raw.replace(/\r\n?/g, "\n").trim();
  // Strip wrapping markdown code fences if the LLM included ```mermaid ... ```
  cleaned = cleaned.replace(/^```(?:mermaid|uml)?\s*\n?/i, "").replace(/\n?```\s*$/, "").trim();
  // Block obvious raw HTML script / click-js injection patterns as defense-in-depth
  cleaned = cleaned
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/javascript\s*:/gi, "")
    .replace(/^\s*click\s+[^\n]+$/gim, "");
  return cleaned.trim().slice(0, 4800);
}

export function detectMermaidType(code: string, hint?: string): DiagramKindTag {
  const head = `${hint ?? ""} ${code.split("\n").slice(0, 3).join(" ")}`.toLowerCase();
  if (/sequencediagram|\bsequence\b/.test(head)) return "sequence";
  if (/classdiagram|\bclass\b/.test(head)) return "class";
  if (/statediagram|\bstate\b/.test(head)) return "state";
  if (/erdiagram|\ber\b/.test(head)) return "er";
  return "flowchart";
}

function defaultDiagramTitle(type: DiagramKindTag): string {
  switch (type) {
    case "sequence":
      return "系统交互时序图 (UML)";
    case "class":
      return "核心模块类图 (UML)";
    case "state":
      return "状态流转图 (UML)";
    case "er":
      return "数据实体关系图 (ER)";
    default:
      return "系统架构流程图";
  }
}

export function visualCardSummary(card: VisualCardSpec): string {
  const labels: Record<VisualCardSpec["kind"], string> = {
    table: "对比表",
    metrics: "指标卡",
    architecture: "架构图",
    diagram: "UML / 矢量图",
    code: "源码卡",
    timeline: "时间线",
    jd_match: "JD 对标卡",
    security_defense: "防御战报卡",
  };
  return `已展示${labels[card.kind]}：${card.title}`;
}

export function validateVisualCardGuardrail(
  card: VisualCardSpec,
): { ok: true } | { ok: false; reason: string } {
  if (card.kind === "diagram") {
    if (card.preset) return { ok: true };
    const lines = card.code
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith("%%"));
    const ids = new Set<string>();
    for (let i = 1; i < lines.length; i += 1) {
      const line = lines[i];
      const part = line.match(/^(?:participant|actor|class|state)\s+([A-Za-z0-9_]+)/i);
      if (part) ids.add(part[1]);
      for (const em of line.matchAll(/\b([A-Za-z][A-Za-z0-9_]*)\s*(?:\[|\(|\{|-->|->|->>|-->>|==>|---|<--)/g)) {
        if (!/^(subgraph|end|style|classDef|linkStyle|note|loop|alt|opt|else)$/i.test(em[1])) {
          ids.add(em[1]);
        }
      }
    }
    if (lines.length > 80 || ids.size > 32) {
      return {
        ok: false,
        reason: `Mermaid 图过于复杂（${lines.length} 行 / 约 ${ids.size} 个节点，上限 32 节点 / 80 行），请精简至 10~18 个核心节点或改用预设 preset`,
      };
    }
  }
  if (card.kind === "architecture" && card.layers) {
    const nodeCount = card.layers.reduce((sum, l) => sum + l.nodes.length, 0);
    if (card.layers.length > 5 || nodeCount > 15) {
      return {
        ok: false,
        reason: `分层架构图节点过多（${card.layers.length} 层共 ${nodeCount} 节点），请精简至 ≤5 层、≤14 节点`,
      };
    }
  }
  return { ok: true };
}

/**
 * Smart dual-mode table heuristic for mobile screens (<= 640px):
 * - Keep compact grid for <= 3 columns with short numeric/label cells (e.g. benchmark deltas).
 * - Switch to stacked record cards for > 3 columns or long prose cells (preventing narrow vertical text).
 */
export function shouldStackTableOnMobile(card: TableVisualCard): boolean {
  if (card.headers.length > 3) return true;
  if (card.headers.some((h) => h.length > 10)) return true;
  for (const row of card.rows) {
    let rowTotal = 0;
    for (const cell of row.cells.slice(0, card.headers.length)) {
      const trimmed = cell.trim();
      if (trimmed.length > 18) return true;
      rowTotal += trimmed.length;
    }
    if (rowTotal > 42) return true;
  }
  return false;
}

/**
 * Apply monospace tabular-nums only to numeric / benchmark / short metric values,
 * keeping natural-language prose cells in proportional sans-serif.
 */
export function isNumericLikeCell(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > 22) return false;
  return /^[~<>≤≥±+\-]?[\d.,]+(\s*[/×x:–-]\s*[\d.,]+)?(\s*(%|ms|s|m|h|px|KB|MB|GB|Pod|Pods|E2E|次|条|个|倍|题|节))?$/i.test(
    trimmed,
  );
}

/**
 * Compact long repo paths so the trailing parent/filename stays legible on narrow mobile screens.
 */
export function formatCompactFilePath(filePath: string, maxLen = 28): string {
  const normalized = filePath.replace(/\\/g, "/").trim();
  if (normalized.length <= maxLen) return normalized;
  const segments = normalized.split("/").filter(Boolean);
  if (segments.length <= 1) {
    return `…${normalized.slice(-(maxLen - 1))}`;
  }
  const tail2 = segments.slice(-2).join("/");
  if (tail2.length + 2 <= maxLen) return `…/${tail2}`;
  const last = segments[segments.length - 1];
  if (last.length + 2 <= maxLen) return `…/${last}`;
  return `…/${last.slice(-(maxLen - 2))}`;
}
