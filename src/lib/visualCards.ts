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

export type VisualCardSpec =
  | TableVisualCard
  | MetricsVisualCard
  | ArchitectureVisualCard
  | CodeVisualCard
  | TimelineVisualCard
  | JdMatchVisualCard;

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

  if (rawKind === "code") {
    const code = typeof merged.code === "string" ? merged.code.replace(/\r\n/g, "\n").trimEnd().slice(0, 2600) : "";
    const filePath = asString(merged.filePath ?? merged.path, 160);
    if (!code) return null;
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
    const role = asString(merged.role ?? merged.targetRole, 90);
    const summary = asString(merged.summary, 300);
    if (!role && !summary) return null;
    const rawVerdict = asString(merged.verdict, 20).toLowerCase();
    const verdict: "match" | "mismatch" = rawVerdict === "mismatch" ? "mismatch" : "match";
    const rawDims = Array.isArray(merged.dimensions) ? merged.dimensions : [];
    const dimensions: JdMatchDimension[] = rawDims
      .slice(0, 6)
      .map((entry) => {
        const rec = asRecord(entry);
        if (!rec) return null;
        const name = asString(rec.name ?? rec.label, 80);
        if (!name) return null;
        return {
          name,
          score: clampScore(rec.score, 90),
          evidence: asString(rec.evidence, 180),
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

  return null;
}

export function visualCardSummary(card: VisualCardSpec): string {
  const labels: Record<VisualCardSpec["kind"], string> = {
    table: "对比表",
    metrics: "指标卡",
    architecture: "架构图",
    code: "源码卡",
    timeline: "时间线",
    jd_match: "JD 对标卡",
  };
  return `已展示${labels[card.kind]}：${card.title}`;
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
