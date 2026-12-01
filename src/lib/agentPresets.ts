import presetsJson from "../../shared/presets.json";
import { parseVisualCard, type VisualCardSpec } from "./visualCards";

export interface PresetAssetEntry {
  type: "visual_card" | "knowledge";
  project: string;
  aliases?: string[];
  label: string;
  whenToUse: string;
  frontendPayload?: Record<string, unknown>;
  llmTalkingPoints: string[];
  drillDownPaths?: string[];
}

export interface ResolvedPresetAsset {
  id: string;
  entry: PresetAssetEntry;
}

const RAW_PRESETS = presetsJson as Record<string, PresetAssetEntry>;
const ALIAS_TO_ID = new Map<string, string>();

for (const [id, entry] of Object.entries(RAW_PRESETS)) {
  ALIAS_TO_ID.set(id.toLowerCase(), id);
  for (const alias of entry.aliases ?? []) {
    ALIAS_TO_ID.set(alias.toLowerCase(), id);
  }
}

export function listPresetAssetIds(): string[] {
  return Object.keys(RAW_PRESETS);
}

export function resolvePresetAsset(rawId: unknown): ResolvedPresetAsset | null {
  if (typeof rawId !== "string") return null;
  const canonical = ALIAS_TO_ID.get(rawId.trim().toLowerCase());
  if (!canonical) return null;
  const entry = RAW_PRESETS[canonical];
  return entry ? { id: canonical, entry } : null;
}

/**
 * Render-bypass resolver: turns a visual_card preset's `frontendPayload` into a
 * ready-to-render VisualCardSpec purely on the client (0 Mermaid tokens to/from LLM).
 */
export function resolvePresetVisualCard(
  rawId: unknown,
  overrides?: { title?: string; kicker?: string; footnote?: string },
): VisualCardSpec | null {
  const resolved = resolvePresetAsset(rawId);
  if (!resolved || resolved.entry.type !== "visual_card" || !resolved.entry.frontendPayload) {
    return null;
  }
  const merged: Record<string, unknown> = {
    ...resolved.entry.frontendPayload,
  };
  if (overrides?.title && overrides.title.trim()) merged.title = overrides.title.trim();
  if (overrides?.kicker && overrides.kicker.trim()) merged.kicker = overrides.kicker.trim();
  if (overrides?.footnote && overrides.footnote.trim()) merged.footnote = overrides.footnote.trim();
  const card = parseVisualCard(merged);
  if (card && card.kind === "diagram") {
    return { ...card, preset: resolved.id };
  }
  return card;
}

/**
 * Build compact LLM-only tool result (Layer 3 talking points only; NEVER returns frontendPayload/code).
 */
export function buildPresetToolResult(rawId: unknown): {
  ok: boolean;
  summary: string;
  data?: Record<string, unknown>;
} {
  const resolved = resolvePresetAsset(rawId);
  if (!resolved) {
    return {
      ok: false,
      summary: `未找到预置资料：${typeof rawId === "string" ? rawId : "(空)"}`,
      data: { error: "unknown asset_id", available: listPresetAssetIds() },
    };
  }
  const { id, entry } = resolved;
  const isVisual = entry.type === "visual_card";
  return {
    ok: true,
    summary: isVisual ? `已直出预置视图：${entry.label}` : `已查阅预置资料：${entry.label}`,
    data: {
      asset_id: id,
      type: entry.type,
      project: entry.project,
      renderedToVisitor: isVisual,
      talkingPoints: entry.llmTalkingPoints,
      ...(entry.drillDownPaths && entry.drillDownPaths.length > 0 ? { drillDownPaths: entry.drillDownPaths } : {}),
    },
  };
}
