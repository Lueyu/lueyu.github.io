# Industrial-Grade Agent & Three-Project Code Access Upgrade (Approach A)

- **Date:** 2026-11-30
- **Status:** Approved ("用方案A设计并开工")
- **Target Repo:** `d:\personal-webpage\lueyu.github.io`

## Goals
1. **Complete Code Access Across All 3 Flagship Projects**: Enable live GitHub API browsing for CareerPilot (`Lueyu/CareerPilot` + `Lueyu/agent-interview`), AIDR (`rainbow0432-dev/aidr-server`), and Squabble (`Lueyu/squabble`), with alias normalization (`daily-portfolio`, `career-pilot`, `aidr-server`), optional `GITHUB_TOKEN`, file content LRU caching, and automatic `raw.githubusercontent.com` fallback against anonymous API 403 rate limits.
2. **Active Page Context Lock & Zero-Round TTFT Reduction**: Pass structured `pageContext` (`route`, `pageType`, `projectSlug`, `projectName`, `defaultRepos`) on every `/api/agent` turn so the Agent automatically focuses on the currently viewed project's repository without wasting Round 1 on `read_page()`, while still allowing cross-project inspection whenever explicitly requested.
3. **Proactive Three-Surface Visualization**: Surface the 6 Agent visual cards (`table`, `metrics`, `architecture`, `code`, `timeline`, `jd_match`) prominently via (a) project detail hero visual trigger pills, (b) route-aware dynamic quick chips in the floating panel & homepage, and (c) strong default-on visual-card System Prompt instructions + nested DSML JSON parsing repair.
4. **Production-Grade Agent Runtime & Observability**:
   - Parallel tool execution (`Promise.all`) for read-only and visual-card tool batches.
   - Duplicate `(toolName, normalizedArgs)` loop breaker & `MAX_TOOL_ROUNDS = 6`.
   - Client & server timeout budgets + single transient retry with backoff (502/503/504/network).
   - `AbortController` stop button (`■ 停止`), one-click retry (`↻ 重试`) on failed turns, and self-healing wire sanitization (strips dangling unmatched `tool_calls` before sending).
   - Human-friendly expandable tool trace pills with elapsed latency (`✓ 检索 CareerPilot 源码 · 0.4s`), safe zero-XSS inline rich text (`**bold**` and `` `code` ``), per-turn latency/tool telemetry, and a live `当前聚焦` badge in the 500px floating panel header.
