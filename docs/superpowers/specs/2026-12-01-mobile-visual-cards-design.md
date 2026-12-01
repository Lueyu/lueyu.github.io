# Mobile Visual Cards Redesign Spec (390px Responsive 6-Card System)

**Date:** 2026-12-01  
**Figma Source of Truth:** Page 3 (`Mobile Visual Cards — 390px 6 件套 & 抽屉/全屏展开态`, `fileKey=f4Arj45aOrkVV2S3OHkUy3`, `node-id=75-88`)  
**Status:** Approved for implementation

## 1. Problem & Goal
Real-device testing at `390px` viewport revealed that Agent visual cards—especially multi-column prose `table` cards—squeezed columns into unreadable 3–4 character vertical strips, clipped trailing badge columns with no scroll affordance, forced monospace fonts onto Chinese prose, shrunk wide `AIDR`/`Squabble` diagrams into microscopic text, and lost ~88px of horizontal space inside mobile drawer nesting.

Goal: Make all 6 Agent visual cards (`table`, `metrics`, `architecture`, `code`, `timeline`, `jd_match`) plus the expand modal and mobile drawer container native-feeling, high-density, and zero-clipping on `360px–430px` phones while preserving the existing desktop experience verbatim.

## 2. Design Decisions

### 2.1 Container Width Recovery (`<= 680px`)
- Mobile `.agent-drawer-backdrop`: edge-to-edge bottom-docked sheet (`padding: max(56px, env(safe-area-inset-top)) 0 0;`), `.agent-drawer-panel` full width (`border-radius: 20px 20px 0 0`), `.agent-drawer-thread` padding `12px`, `.avc-card` padding `12px 12px 13px`.
- Mobile homepage `.stream-container` (`<= 640px`): side padding tightened to `12px` so inline visual cards match the `366px` effective width on a `390px` phone (`+42px` recovered inside drawer, `+16px` on homepage).
- Card header action buttons (`.avc-icon-btn`): thumb-friendly minimum touch target (`min-height: 36px`, icon-only `min-width: 36px`; `40×40px` close target in mobile expand sheet).

### 2.2 Card-by-Card Mobile Adaptation (`<= 640px`)
1. **`table` — Smart Dual Mode (`shouldStackTableOnMobile`)**:
   - **Stacked Record Cards** when `headers.length > 3` OR any body cell length `> 18` chars OR total row length `> 42` chars: each row renders as a bordered `.avc-record-card` with `cells[0]` as bold title, optional concise trailing badge/delta as top-right `.avc-pill`, and remaining columns as proportional `--sans` `label + value` blocks.
   - **Compact Grid** when `<= 3` columns and short cell values: preserves clean tabular scan.
   - **Typography fix (all viewports)**: `.avc-table tbody td` uses `--sans` by default and applies monospace `tabular-nums` (`.is-numeric`) only when `isNumericLikeCell(cell)` matches.
   - **Expand Modal Switcher**: for stackable tables, the expanded modal renders a segmented toggle (`完整横表（首列吸顶）` / `竖排记录卡`), defaulting to the sticky-first-column horizontal table (`min-width: 580px`, sticky `th[scope="row"]`, comfortable column widths, bottom swipe hint pill).
2. **`architecture` — Single-Column Flow + Direct Pan-X Viewport**:
   - JSON `layers`: forced single-column vertical flow (`grid-template-columns: 1fr`) on `<= 640px`, eliminating narrow 2-column squeezes and 2+1 orphan rows.
   - Wide presets (`aidr-architecture`, `squabble-architecture`): wrapped in `.avc-arch-pan-viewport` (`overflow-x: auto; touch-action: pan-x pan-y;`) whose inner `.avc-arch-pan-canvas` keeps `min-width: 720px` on `<= 640px`, accompanied by a mobile swipe hint strip (`← 左右滑动浏览完整架构图 →` + `免全屏直滑`).
3. **`metrics` — Compact 2×2 Grid**:
   - Keeps `grid-template-columns: repeat(2, minmax(0, 1fr))` down to `320px` (compact `10px` padding, `16.5px` mono value, wrapping badge cleanly), cutting vertical height nearly in half compared to 1-column stacking.
4. **`code` — End-Filename Priority + Wrap Toggle + Full-Width Highlight**:
   - Hides decorative macOS `.avc-code-dots` on `<= 640px` and formats `.avc-code-path` via `formatCompactFilePath` so the trailing filename stays legible.
   - Places `↩ 换行` soft-wrap toggle button directly in `.avc-code-bar` so the card title row never crowds.
   - Wraps code rows in `.avc-code-lines-inner` (`min-width: 100%; width: max-content;` when unwrapped) so `.avc-code-line.is-hl` fills 100% of scrolled width; toggling wrap switches to `white-space: pre-wrap; word-break: break-word; width: 100%`.
5. **`timeline` — Connected Vertical Spine**:
   - Draws continuous vertical rail connecting node dots down `.avc-tl-axis` and reduces mobile horizontal nesting padding.
6. **`jd_match` — Anti-Squeeze Banner**:
   - Top row pairs conclusion headline + `%` score cleanly; `subSummary` sits full-width beneath so narrow mobile screens never wrap prose into thin columns.

### 2.3 Mobile Expand Bottom-Sheet (`<= 640px`)
- `.avc-modal` anchors to bottom (`align-items: flex-end; padding: 0;`), rendering `.avc-modal-inner` as a `92dvh` rounded top sheet (`border-radius: 22px 22px 0 0`) with top drag indicator bar, sticky `.avc-head` (`position: sticky; top: 0;`), `40×40px` close button, scrollable body, and `env(safe-area-inset-bottom)` clearance.

## 3. Verification Criteria
- Unit tests in `tests/visual-cards.test.mjs` verify `shouldStackTableOnMobile`, `isNumericLikeCell`, and `formatCompactFilePath`.
- `npm run build` (`tsc --noEmit && vite build`) passes cleanly with zero errors.
- Browser E2E at `390×844` (Night & Day) verifies zero horizontal page overflow, stacked record card rendering for 4-col tables, compact 2×2 metrics, direct pan-x architecture viewport, code wrap toggle + full-width highlight, sticky 92dvh expand bottom-sheet, and `1440×900` desktop regression parity.
