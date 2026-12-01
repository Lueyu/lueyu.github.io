# 4-Layer Agent Guardrails & TTFT Optimization Spec

**Date:** 2026-12-01  
**Status:** Approved for implementation

## 1. Architecture Principle
Relying solely on System Prompts fails to enforce capability boundaries because LLMs default to helpfulness and partial fulfillment. At the same time, adding heavy local embedding/ONNX models to our `22 KB` Aliyun FC serverless function would destroy cold-start latency and false-reject recruiter queries.

Therefore, we implement **4-Layer Defense-in-Depth Guardrails** designed specifically to **improve (never degrade) TTFT**:

### Layer 1 · Hybrid Two-Stage Input Gate (`classifyInputGuardrail`)
- **Stage 0 — Deterministic Fast Path (`0ms`, `0 tokens`)**:
  - **Tool continuation turns (`last.role === "tool"`)**: bypass immediately (`0ms`).
  - **Fast Greeting Path** (short hi/thanks/identity queries without technical asks): bypasses heavy 11-tool JSON schema (`allowTools = false`), saving ~1,500 input tokens and speeding up DeepSeek TTFT.
  - **Portfolio Whitelist Instant Pass** (mentions Lueyu, CareerPilot, AIDR, Squabble, Huawei, resume, JD, interview, source code, UML/architecture, benchmarks, message form, theme, OR demonstrative reference while viewing a project/resume/blog page, OR active multi-turn portfolio conversation): **`0ms` straight to main Agent**.
  - **High-Confidence Off-Scope Instant Block** (explicit external dev/chores requests like building an external app/mini-program/ecommerce site/graduation project, fixing visitor company bugs, writing papers/weekly reports/essays, live weather/stock lookup with zero portfolio entities): **`<1ms`, `0 tokens`** warm refusal + portfolio guidance reply!
- **Stage 1 — Gray-Zone Mini Classifier (fires ONLY on cold ambiguous first turns ~5%)**:
  - Single ultra-short `max_tokens: 32, temperature: 0` JSON call with strict `4.5s` timeout and **fail-open** behavior on timeout/error.
  - Classifies into `portfolio_qa | greeting | readonly_limit | off_topic_refuse`:
    - `off_topic_refuse` → warm refusal + guided portfolio follow-ups (never enters main Agent loop).
    - `greeting` → routes with `allowTools: false` (faster TTFT).
    - `readonly_limit` → appends 1-line read-only reminder.
    - `portfolio_qa` → routes directly to main Agent.

### Layer 2 · Prompt Anti-Partial-Fulfillment Hardening
- Explicitly bans partial fulfillment of off-scope requests (no "let me give you a quick skeleton/pseudocode first") and locks warm refusal + portfolio redirect templates in `fc/index.js`, `shared/prompts.ts`, and `worker/src/prompts/persona.ts`.

### Layer 3 · Hard Tool Guardrails (Server + Client)
- **Server Turn Read-Budget (`inspectTurnBudget`)**:
  - Tracks per-turn calls since the last `user` message: `list_repo_files <= 2`, `read_repo_file <= 4`.
  - Pre-injects a compact budget reminder once `listCount >= 1` or `readCount >= 3` so DeepSeek transitions directly to `show_visual_card` + answer without wasting a rejected round!
  - Hard-filters over-quota `list_repo_files` / `read_repo_file` tool calls if the model still exceeds quota.
- **Visual Card Complexity Guardrail (`validateVisualCardGuardrail`)**:
  - `diagram` (Mermaid): rejects `> 40` lines or `> 18` estimated nodes with actionable shrink hint (`8~14` core nodes).
  - `architecture` (JSON layers): rejects `> 5` layers or `> 15` nodes with actionable shrink hint.
  - `code`: auto-trims snippets `> 28` lines to `24` core lines with trailing comment (no retry round wasted).

### Layer 4 · Turn Budget Circuit Breaker & Output Code Guard
- **Turn Hard Circuit Breaker**: once a turn hits `toolSteps >= 6` OR cumulative tool result chars `>= 16,000`, forces `allowTools = false` with synthesis directive to guarantee rapid convergence.
- **Output Off-Scope Code Guard (`guardAgentOutput`)**: `<0.1ms` scan on final text replies — if no repository file was read in the turn yet the reply emits a massive fenced code block (`>= 35` lines), intercepts and replaces with the warm refusal + portfolio guidance template.
- **Response Telemetry**: attaches non-breaking `guardrail: { path, ms }` metadata on `/api/agent` JSON responses for observability.
