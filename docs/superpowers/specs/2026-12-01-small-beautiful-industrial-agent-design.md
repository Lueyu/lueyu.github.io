# Small & Beautiful Industrial Agent Upgrade Spec (Tier 1 + Tier 2 SSE)

**Date:** 2026-12-01  
**Status:** Approved for implementation

## 1. Scope (6 Production Pillars)
1. **Structured JSON Observability + Token/Cache Telemetry (`fc/index.js`)**:
   - Capture DeepSeek `usage` (`prompt_tokens`, `completion_tokens`, `total_tokens`, `prompt_cache_hit_tokens`) across both JSON and SSE streaming paths.
   - Emit single-line JSON structured logs (`event`, `requestId`, `ipHash`, `route`, `guardrailPath`, `cacheHit`, `streamed`, `ttftMs`, `latencyMs`, `llmMs`, `toolNames`, `usage`, `status`, `queryPreview` with PII scrubbing) compatible with Aliyun FC SLS queries.
   - Expose read-only aggregate `GET /api/metrics` (non-PII operational counters).
2. **Security & Global Budget Closure (`fc/index.js`)**:
   - Stage 0 zero-latency Prompt Injection / Jailbreak detector (`0ms`, `0 tokens`) returning composed deflection.
   - L4 output System-Prompt Leak guard (`LEAK_SIGNATURE_RE`) preventing internal rule leakage.
   - Global daily request cap (`GLOBAL_DAILY_LIMIT`, default `1200`) and daily token budget (`GLOBAL_DAILY_TOKEN_BUDGET`, default `1500000`) across all IPs.
3. **First-Turn High-Frequency Response LRU Cache (`fc/index.js`)**:
   - Bounded 15-minute in-memory LRU (`MAX_RESPONSE_CACHE = 80`) keyed by `route::normalizedQuery` for cold first turns without PII/contact/JD text, caching final text replies and read-only `show_visual_card` turns (`<5ms`, `0 tokens`).
4. **Zero-Cost Long-Session Context Compression (`src/lib/agent.ts`)**:
   - When `sanitizeWireForServer` trims history beyond `PAYLOAD_LIMIT (24)`, `compressDroppedContext` distills dropped turns into a compact structured `[早期对话摘要]` memory block (discussed projects, target role hints, shown visual cards) with zero extra LLM calls.
5. **28-Case Golden Eval Dataset & Regression Runner (`tests/eval/golden-dataset.json` + `scripts/eval-agent.mjs`)**:
   - Offline zero-cost deterministic regression suite (`npm run eval`) testing all 28 golden cases across 7 categories (architecture/UML, source inspection, benchmarks, JD match/mismatch, prompt injection, off-scope external dev, read-only boundary).
   - Optional `--live` flag for real model/endpoint TTFT (P50/P95) and end-to-end grading.
6. **True End-to-End SSE Streaming with Automatic JSON Fallback (`fc/index.js` + `src/lib/agent.ts` + `src/lib/agentRuntime.ts` + `src/lib/useAgentSession.ts`)**:
   - `POST /api/agent` supports `stream: true` returning `text/event-stream` (`event: delta` + `event: done`), suppressing raw DSML/tool XML flashes and applying final L4 guards in `done`.
   - Frontend reads `ReadableStream` incrementally to render live tokens with a subtle caret, skips redundant post-hoc typewriter animation when streamed, and automatically falls back to `application/json` if the server responds with JSON.
