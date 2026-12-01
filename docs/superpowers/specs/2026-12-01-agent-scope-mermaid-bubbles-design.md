# Agent Scope Gate, Lazy Mermaid UML Card & Trace Pill Redesign Spec

**Date:** 2026-12-01  
**Status:** Approved for implementation

## 1. Problems Addressed
1. **Multi-line pill distortion & vertical trace spam (Mobile & Desktop)**:
   - `.inline-tool-trace` and `.drawer-trace` used `border-radius: 999px` with `flex-wrap: wrap` and centered button text, turning 2–3 line trace pills into bloated oval eggs while 6–8 consecutive tool calls flooded the entire mobile viewport.
2. **Missing standard UML / vector diagram capability**:
   - Requests like "给我画架构 UML 图" forced `show_visual_card(kind="architecture")` to stack 18+ flat boxes vertically and still apologize for lacking UML notation.
3. **Unbounded Agent scope & excessive multi-round file reads**:
   - Without an explicit capability boundary, the read-only portfolio Agent attempted off-scope external tasks ("build me an app", "debug my company bug") and burned 6–8 sequential repository reads for simple overview diagrams.

## 2. Design Specification

### 2.1 Trace Pill Geometry & Automatic Multi-Step Grouping (Q1)
- Replace `border-radius: 999px` on wrapping trace pills (`.inline-tool-trace`, `.drawer-trace`) with `border-radius: 12px`, `text-align: left`, and aligned flex/grid layout (`mark | wrapping label | duration | chevron`). Also soften wrapping quick chips to `border-radius: 14px`.
- Add `groupAgentPanelItems` in `src/lib/chatRichText.ts`:
  - Single isolated `trace` renders as a crisp `FriendlyToolTrace` rounded bar.
  - Two or more consecutive `trace` items collapse automatically into one `<ToolTraceGroup />` summary bar (`✓ 已完成 N 步检索与生成 · X.Xs ▾`, or live `… 正在执行第 N 步：...` while running). Clicking expands the ordered list of individual step pills, each still expandable to raw `tool(args)` + summary.

### 2.2 Lazy Mermaid Vector Diagram Card (`kind: "diagram"`) (Q2)
- Extend `VisualCardSpec` with `DiagramVisualCard` (`kind: "diagram"`, `title`, `kicker?`, `diagramType?`, `code`, `footnote?`).
- Add pure helpers `sanitizeMermaidCode` (strips markdown fences, blocks `<script>` / `javascript:`, normalizes newlines) and `detectMermaidType` (`classDiagram` → `UML · 类图`, `sequenceDiagram` → `UML · 时序图`, `stateDiagram` → `UML · 状态图`, `erDiagram` → `ER · 数据模型`, `flowchart`/`graph` → `MERMAID · 架构流程图`).
- Lazy-load `MermaidDiagramView` + `mermaid` only when a `diagram` card renders (zero impact on initial JS bundle).
- Render SVG with `securityLevel: "strict"` and dynamic Night/Day theme tokens synced to `<html class="night">`.
- Mobile (`<= 640px`): direct horizontal pan-scroll viewport (`min-width: 560px`) + swipe hint strip, plus `⧉ 复制 Mermaid` button and `⤢` 92dvh full-screen expand sheet.
- Graceful syntax fallback: if `mermaid.render` throws, run one safe sanitization retry; if still invalid, render a clean fallback code view with copy support rather than an error bomb SVG.

### 2.3 Three-Zone Agent Capability Boundary & Onboarding (Q3)
- **Zone 1 (Core Portfolio Home Turf — 5 Golden Flows)**:
  1. Project architecture & standard UML/Mermaid diagrams (`diagram` / `architecture`)
  2. Real GitHub source-code inspection (`list_repo_files` / `read_repo_file` + `code` card)
  3. Cross-project comparisons, benchmarks & PR troubleshooting (`table` / `metrics` / `timeline`)
  4. Job Description matching (`jd_match` dual-state advocacy + honest non-tech mismatch)
  5. Guided site tour & direct message forwarding (`open_project` / `show_message_form`)
- **Zone 2 (Read-Only Boundary — Transparent Downgrade)**:
  - No code execution sandbox, no live web search, no private/internal Huawei code access → state boundary in 1 sentence and offer the best on-site evidence or message form.
- **Zone 3 (Off-Scope External Requests — 0-Tool Polite Refusal)**:
  - Requests to build external apps/websites, write/debug visitor business code, write papers/reports, act as a generic ChatGPT/translator/roleplay → invoke **0 tools**, politely refuse in 2–3 concise sentences explaining the Agent exclusively represents Lueyu's personal portfolio, and offer the message form if the visitor wants to discuss collaboration with Lueyu.
- Update Agent welcome copy in `AgentPanel.tsx` and `siteCopy.ts` to clearly communicate the 5 core capabilities up front.

### 2.4 Read-Budget Convergence & Diagram Restraint (Q4)
- Overview/architecture/UML requests: at most **1 `list_repo_files` + 2–3 parallel key `read_repo_file` calls** before immediately rendering the diagram; drill deeper only when the visitor asks follow-up implementation questions.
- Single diagram restrained to **8–14 core nodes** with quoted labels for special punctuation/Chinese text.
