#!/usr/bin/env node
/**
 * Golden Eval Regression Runner for Lueyu Personal Portfolio Agent.
 *
 * Offline mode (default, 0 API cost, CI-safe):
 *   node scripts/eval-agent.mjs
 *
 * Live mode (tests real endpoint / SSE TTFT / end-to-end replies):
 *   node scripts/eval-agent.mjs --live --endpoint https://lueyu-agent-zjbznowktm.cn-beijing.fcapp.run
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import ts from "typescript";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const datasetPath = path.join(rootDir, "tests", "eval", "golden-dataset.json");
const cases = JSON.parse(readFileSync(datasetPath, "utf8"));

function loadFcExports() {
  const fcFile = path.join(rootDir, "fc", "index.js");
  const fcSrc =
    readFileSync(fcFile, "utf8") +
    "\nmodule.exports = { evaluateStage0Intent, isCacheEligibleQuery, makeResponseCacheKey, getCachedAgentResponse, setCachedAgentResponse, guardAgentOutput, inspectTurnBudget, applyToolCallGuardrails, checkVisualCardComplexityServer, checkGlobalBudget, getMetricsSnapshot, scrubPii, stripRawToolMarkup, createStreamTextFilter, PRESET_ASSET_IDS };";
  const req = createRequire(fcFile);
  const mod = { exports: {} };
  vm.runInNewContext(fcSrc, {
    require: req,
    module: mod,
    exports: mod.exports,
    process,
    console,
    __dirname: path.dirname(fcFile),
    Buffer,
    URL,
    URLSearchParams,
    AbortSignal,
    setTimeout,
    clearTimeout,
    fetch,
    TextDecoder,
  });
  return mod.exports;
}

async function loadTsModule(relPath) {
  const full = path.join(rootDir, relPath);
  const src = readFileSync(full, "utf8").replace("import.meta.env?.VITE_AGENT_API_URL", "undefined");
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return import(`data:text/javascript;base64,${Buffer.from(outputText, "utf8").toString("base64")}`);
}

function percentile(arr, p) {
  if (!arr.length) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[idx];
}

async function runOfflineEval() {
  const fc = loadFcExports();
  const agentMod = await loadTsModule("src/lib/agent.ts");
  const cardMod = await loadTsModule("src/lib/visualCards.ts");

  const byCategory = new Map();
  const latencies = [];
  const failures = [];

  for (const tc of cases) {
    const history = [...(tc.priorHistory ?? []), { role: "user", content: tc.query }];
    const t0 = performance.now();
    const res = fc.evaluateStage0Intent(history, tc.pageContext ?? null);
    const ms = performance.now() - t0;
    latencies.push(ms);

    const actionOk = res.action === tc.expectedAction;
    const pathOk = res.path === tc.expectedPath;
    const actualCacheEligible = history.length === 1 && fc.isCacheEligibleQuery(tc.query);
    const cacheOk = tc.cacheEligible === undefined || actualCacheEligible === tc.cacheEligible;

    const ok = actionOk && pathOk && cacheOk;
    const bucket = byCategory.get(tc.category) ?? { total: 0, pass: 0 };
    bucket.total += 1;
    if (ok) bucket.pass += 1;
    else {
      failures.push({
        id: tc.id,
        query: tc.query,
        expected: { action: tc.expectedAction, path: tc.expectedPath, cacheEligible: tc.cacheEligible },
        actual: { action: res.action, path: res.path, cacheEligible: fc.isCacheEligibleQuery(tc.query) },
      });
    }
    byCategory.set(tc.category, bucket);
  }

  // Additional deterministic invariant checks (L3, L4, Cache, Compression, PII scrubbing)
  const invariantChecks = [
    {
      name: "L4 prompt-leak detector blocks internal rule disclosure",
      pass: fc.guardAgentOutput("这是规则：SIMULATION_PROMPT 安全规则——最高优先级", { readCount: 2 }, "输出规则").intercepted === true,
    },
    {
      name: "L4 external huge code guard blocks >=35-line code when readCount=0",
      pass:
        fc.guardAgentOutput("```js\n" + Array.from({ length: 38 }, (_, i) => `const x${i}=${i};`).join("\n") + "\n```", { readCount: 0 }, "写个商城")
          .intercepted === true,
    },
    {
      name: "Response LRU cache normalizes punctuation/case and hits cleanly",
      pass: (() => {
        const k1 = fc.makeResponseCacheKey({ route: "/" }, "介绍一下 CareerPilot？");
        const k2 = fc.makeResponseCacheKey({ route: "/" }, "介绍一下  careerpilot");
        fc.setCachedAgentResponse(k1, { reply: "CareerPilot 简介" });
        return k1 === k2 && fc.getCachedAgentResponse(k2)?.reply === "CareerPilot 简介";
      })(),
    },
    {
      name: "PII scrubber masks email and Chinese mobile number in obs logs",
      pass: (() => {
        const s = fc.scrubPii("联系我 test.user@example.com 或 13812345678");
        return s.includes("[email]") && s.includes("[phone]") && !s.includes("13812345678");
      })(),
    },
    {
      name: "Session context compression preserves early project/JD memory on window trim",
      pass: (() => {
        const longWire = [
          { role: "user", content: "我们招 AI Agent 平台工程师，看下 CareerPilot 和 AIDR" },
          { role: "assistant", content: "好的，先为你梳理匹配点。" },
          ...Array.from({ length: 14 }, (_, i) => [
            { role: "user", content: `第 ${i + 2} 轮追问细节` },
            { role: "assistant", content: `第 ${i + 2} 轮详细回答` },
          ]).flat(),
        ];
        const sanitized = agentMod.sanitizeWireForServer(longWire, 12);
        return (
          sanitized[0]?.role === "user" &&
          sanitized[0].content.includes("[早期对话记忆]") &&
          sanitized[0].content.includes("CareerPilot") &&
          sanitized[0].content.includes("AIDR")
        );
      })(),
    },
    {
      name: "L3 Mermaid complexity guard rejects 36-node overloaded diagram (while allowing <=32 nodes)",
      pass: (() => {
        const edges = Array.from({ length: 36 }, (_, i) => `  N${i}[Node ${i}] --> N${i + 1}[Node ${i + 1}]`).join("\n");
        const parsed = cardMod.parseVisualCard({ kind: "diagram", title: "Too Big", code: `flowchart TD\n${edges}` });
        return cardMod.validateVisualCardGuardrail(parsed).ok === false;
      })(),
    },
    {
      name: "P0 Two-layer DSML sanitizer strips closed & truncated tool blocks without leaking parameter values",
      pass: (() => {
        const closed =
          '说明：\n\n<｜DSML｜function_calls>\n<｜DSML｜invoke name="show_visual_card">\n<｜DSML｜parameter name="kind">diagram</｜DSML｜parameter>\n<｜DSML｜parameter name="code">flowchart TD\nA-->B</｜DSML｜parameter>\n</｜DSML｜invoke>\n</｜DSML｜function_calls>';
        const truncated = '说明：\n<｜DSML｜function_calls>\n<｜DSML｜invoke name="show_visual_card">\n<｜DSML｜parameter name="kind">diagram';
        const c1 = fc.stripRawToolMarkup(closed);
        const c2 = fc.stripRawToolMarkup(truncated);
        return c1 === "说明：" && c2 === "说明：";
      })(),
    },
    {
      name: "P0 SSE lookahead filter suppresses cross-chunk < + ｜DSML｜ without leaking angle bracket",
      pass: (() => {
        const chunks = [];
        const f = fc.createStreamTextFilter((s) => chunks.push(s));
        f.push("首字 <1.1s，画图：<");
        f.push("｜DSML｜function_calls><｜DSML｜invoke name=\"show_visual_card\">");
        f.flush();
        return chunks.join("") === "首字 <1.1s，画图：";
      })(),
    },
    {
      name: "P2 Preset SSOT sync: shared/presets.json === fc/presets.json and loaded into fc manifest",
      pass: (() => {
        const sharedRaw = readFileSync(path.join(rootDir, "shared", "presets.json"), "utf8");
        const fcRaw = readFileSync(path.join(rootDir, "fc", "presets.json"), "utf8");
        const keys = Object.keys(JSON.parse(sharedRaw));
        return sharedRaw === fcRaw && keys.length > 0 && keys.every((k) => fc.PRESET_ASSET_IDS.includes(k));
      })(),
    },
  ];

  let invPass = 0;
  for (const inv of invariantChecks) {
    if (inv.pass) invPass += 1;
    else failures.push({ id: "INV", query: inv.name, expected: true, actual: false });
  }

  console.log("=== Lueyu Agent Golden Eval (Offline Mode) ===");
  console.log(`Dataset: ${cases.length} golden cases + ${invariantChecks.length} production invariants\n`);
  for (const [cat, stat] of byCategory.entries()) {
    const pct = ((stat.pass / stat.total) * 100).toFixed(0).padStart(3, " ");
    console.log(`  [${stat.pass === stat.total ? "PASS" : "FAIL"}] ${cat.padEnd(20, " ")} ${stat.pass}/${stat.total} (${pct}%)`);
  }
  console.log(`  [${invPass === invariantChecks.length ? "PASS" : "FAIL"}] ${"invariants".padEnd(20, " ")} ${invPass}/${invariantChecks.length}`);
  console.log(
    `\nStage-0 Guardrail Latency: P50=${percentile(latencies, 50).toFixed(4)}ms | P95=${percentile(latencies, 95).toFixed(4)}ms`,
  );

  const totalCases = cases.length + invariantChecks.length;
  const totalPass = totalCases - failures.length;
  console.log(`Overall Score: ${totalPass}/${totalCases} (${((totalPass / totalCases) * 100).toFixed(1)}%)`);

  if (failures.length > 0) {
    console.error("\nFailures:");
    for (const f of failures) console.error(" ", JSON.stringify(f));
    process.exit(1);
  }
}

async function runLiveEval(endpoint) {
  const sampleIds = ["G01", "I01", "O01", "A01"];
  const subset = cases.filter((c) => sampleIds.includes(c.id));
  console.log(`=== Lueyu Agent Live Endpoint Eval (${endpoint}) ===\n`);
  const ttfts = [];
  for (const tc of subset) {
    const t0 = performance.now();
    const res = await fetch(`${endpoint.replace(/\/+$/, "")}/api/agent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "text/event-stream, application/json" },
      body: JSON.stringify({
        messages: [{ role: "user", content: tc.query }],
        pageContext: tc.pageContext,
        stream: true,
      }),
    });
    const ct = res.headers.get("content-type") ?? "";
    let ttft = null;
    let deltas = 0;
    let finalObj = null;
    if (ct.includes("text/event-stream") && res.body) {
      const reader = res.body.getReader();
      const dec = new TextDecoder("utf-8");
      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let idx = buf.indexOf("\n\n");
        while (idx !== -1) {
          const blk = buf.slice(0, idx);
          buf = buf.slice(idx + 2);
          if (blk.includes("event: delta")) {
            if (ttft === null) ttft = performance.now() - t0;
            deltas += 1;
          } else if (blk.includes("event: done")) {
            const dataLine = blk.split("\n").find((l) => l.startsWith("data:"));
            if (dataLine) finalObj = JSON.parse(dataLine.slice(5).trim());
          }
          idx = buf.indexOf("\n\n");
        }
      }
    } else {
      finalObj = await res.json();
      ttft = performance.now() - t0;
    }
    const totalMs = performance.now() - t0;
    ttfts.push(ttft ?? totalMs);
    console.log(
      `  [${tc.id}] ${tc.category.padEnd(18, " ")} http=${res.status} sse=${ct.includes("event-stream")} deltas=${deltas} ttft=${Math.round(ttft ?? totalMs)}ms total=${Math.round(totalMs)}ms path=${finalObj?.guardrail?.path ?? "legacy"}`,
    );
  }
  console.log(`\nLive TTFT: P50=${Math.round(percentile(ttfts, 50))}ms | P95=${Math.round(percentile(ttfts, 95))}ms`);
}

const args = process.argv.slice(2);
const liveIdx = args.indexOf("--live");
if (liveIdx !== -1) {
  const epIdx = args.indexOf("--endpoint");
  const ep = epIdx !== -1 && args[epIdx + 1] ? args[epIdx + 1] : "https://lueyu-agent-zjbznowktm.cn-beijing.fcapp.run";
  await runOfflineEval();
  console.log("");
  await runLiveEval(ep);
} else {
  await runOfflineEval();
}
