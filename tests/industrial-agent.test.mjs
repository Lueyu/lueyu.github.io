import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import ts from "typescript";

function loadTsModule(relativeUrl, overrides = {}) {
  const path = fileURLToPath(new URL(relativeUrl, import.meta.url));
  let source = readFileSync(path, "utf8");
  for (const [specifier, replacement] of Object.entries(overrides)) {
    source = source.replaceAll(`"${specifier}"`, `"${replacement}"`);
    source = source.replaceAll(`'${specifier}'`, `'${replacement}'`);
  }
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return import(`data:text/javascript;base64,${Buffer.from(outputText, "utf8").toString("base64")}`);
}

const pageCtxMod = await loadTsModule("../src/lib/pageContext.ts");
const richMod = await loadTsModule("../src/lib/chatRichText.ts");

// Stub import.meta.env for agent.ts
const agentPath = fileURLToPath(new URL("../src/lib/agent.ts", import.meta.url));
const agentSrc = readFileSync(agentPath, "utf8").replace(
  "import.meta.env?.VITE_AGENT_API_URL",
  "undefined",
);
const { outputText: agentJs } = ts.transpileModule(agentSrc, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const agentDataUrl = `data:text/javascript;base64,${Buffer.from(agentJs, "utf8").toString("base64")}`;
const agentMod = await import(agentDataUrl);

const toolsStubUrl = `data:text/javascript;base64,${Buffer.from(
  `export async function executeTool() { return { ok: true, summary: "stub" }; }
   export function isParallelSafeTool(name) { return name !== "open_project"; }`,
  "utf8",
).toString("base64")}`;

const runtimeMod = await loadTsModule("../src/lib/agentRuntime.ts", {
  "./agent": agentDataUrl,
  "./agentTools": toolsStubUrl,
});

test("resolvePageContext locks each project route to its exact default repositories", () => {
  const cp = pageCtxMod.resolvePageContext("/projects/agent-interview");
  assert.equal(cp.projectSlug, "agent-interview");
  assert.deepEqual(cp.defaultRepos, ["careerpilot", "agent-interview"]);

  const aidr = pageCtxMod.resolvePageContext("/projects/aidr");
  assert.equal(aidr.projectSlug, "aidr");
  assert.deepEqual(aidr.defaultRepos, ["aidr"]);

  const sq = pageCtxMod.resolvePageContext("/projects/squabble");
  assert.equal(sq.projectSlug, "squabble");
  assert.deepEqual(sq.defaultRepos, ["squabble"]);

  const blogAidr = pageCtxMod.resolvePageContext("/blog/zero-backdoors-aidr-on-kubernetes");
  assert.equal(blogAidr.projectSlug, "aidr");
  assert.deepEqual(blogAidr.defaultRepos, ["aidr"]);
});

test("parseInlineRichText safely tokenizes bold and inline code without HTML injection", () => {
  const segs = richMod.parseInlineRichText("先看 **双档路由** 在 `router.ts` 里的 <script>alert(1)</script>");
  assert.deepEqual(segs, [
    { type: "text", value: "先看 " },
    { type: "bold", value: "双档路由" },
    { type: "text", value: " 在 " },
    { type: "code", value: "router.ts" },
    { type: "text", value: " 里的 <script>alert(1)</script>" },
  ]);
  assert.equal(richMod.formatFriendlyToolTitle("list_repo_files", '{"repo":"careerpilot","filter":"router"}'), "检索 CareerPilot 源码目录（筛选 router）");
  assert.equal(richMod.formatFriendlyToolTitle("show_visual_card", '{"kind":"jd_match"}'), "生成JD 匹配能力条卡");
});

test("sanitizeWireForServer heals dangling unmatched tool_calls and orphan tool messages", () => {
  const brokenWire = [
    { role: "tool", tool_call_id: "orphan_0", content: '{"ok":true}' },
    { role: "user", content: "看看源码" },
    {
      role: "assistant",
      content: "正在查",
      tool_calls: [
        { id: "c1", name: "list_repo_files", arguments: '{"repo":"aidr"}' },
        { id: "c2_dangling", name: "read_repo_file", arguments: '{"repo":"aidr","path":"README.md"}' },
      ],
    },
    { role: "tool", tool_call_id: "c1", content: '{"ok":true,"summary":"aidr"}' },
    { role: "user", content: "继续聊" },
  ];
  const healed = agentMod.sanitizeWireForServer(brokenWire);
  assert.equal(healed[0].role, "user");
  assert.equal(healed[1].tool_calls.length, 1);
  assert.equal(healed[1].tool_calls[0].id, "c1");
  assert.equal(healed[2].tool_call_id, "c1");
  assert.equal(healed[3].role, "user");
});

test("runAgentTurn executes parallel-safe tools concurrently, deduplicates repeated calls, and reports telemetry", async () => {
  let active = 0;
  let maxConcurrent = 0;
  let realToolExecutions = 0;
  let round = 0;

  const result = await runtimeMod.runAgentTurn(
    [],
    "翻一下 CareerPilot 代码",
    { onWire: () => {} },
    {
      delayMs: 0,
      callAgent: async () => {
        round += 1;
        if (round === 1) {
          return {
            narration: "并行查两个文件",
            tool_calls: [
              { id: "t1", name: "read_repo_file", arguments: '{"repo":"careerpilot","path":"a.ts"}' },
              { id: "t2", name: "read_repo_file", arguments: '{"repo":"careerpilot","path":"b.ts"}' },
            ],
            reply: null,
            remaining: 10,
          };
        }
        if (round === 2) {
          // Repeated identical call should hit loop-breaker cache!
          return {
            narration: "",
            tool_calls: [{ id: "t3", name: "read_repo_file", arguments: '{"path":"a.ts","repo":"careerpilot"}' }],
            reply: null,
            remaining: 9,
          };
        }
        return { narration: null, tool_calls: null, reply: "整理完毕。", remaining: 8 };
      },
      runTool: async () => {
        active += 1;
        realToolExecutions += 1;
        maxConcurrent = Math.max(maxConcurrent, active);
        await new Promise((r) => setTimeout(r, 25));
        active -= 1;
        return { ok: true, summary: "read ok" };
      },
    },
  );

  assert.equal(maxConcurrent, 2, "read-only tool batch must execute concurrently via Promise.all");
  assert.equal(realToolExecutions, 2, "duplicate tool call in round 2 must be deduplicated");
  assert.equal(result.reply, "整理完毕。");
  assert.equal(result.telemetry.toolCount, 3);
});

test("runAgentTurn stops cleanly when AbortSignal is aborted", async () => {
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(
    () =>
      runtimeMod.runAgentTurn(
        [],
        "测试中止",
        { onWire: () => {} },
        { signal: controller.signal, callAgent: async () => ({ narration: null, tool_calls: null, reply: "x", remaining: 1 }) },
      ),
    (err) => err?.aborted === true,
  );
});

test("fc/index.js resolves all 3 project repos + aliases, parses nested DSML JSON, and builds pageContext lock", () => {
  const fcFile = fileURLToPath(new URL("../fc/index.js", import.meta.url));
  const fcSrc =
    readFileSync(fcFile, "utf8") +
    "\nmodule.exports = { resolveRepoSource, parseRawToolCalls, buildPageContextPrompt, REPO_SLUGS, evaluateStage0Intent, inspectTurnBudget, applyToolCallGuardrails, guardAgentOutput };";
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
  });

  const {
    resolveRepoSource,
    parseRawToolCalls,
    buildPageContextPrompt,
    REPO_SLUGS,
    evaluateStage0Intent,
    inspectTurnBudget,
    applyToolCallGuardrails,
    guardAgentOutput,
  } = mod.exports;
  assert.deepEqual(Array.from(REPO_SLUGS), ["careerpilot", "agent-interview", "aidr", "squabble"]);
  assert.equal(resolveRepoSource("careerpilot")?.repo, "Lueyu/CareerPilot");
  assert.equal(resolveRepoSource("career-pilot")?.repo, "Lueyu/CareerPilot");
  assert.equal(resolveRepoSource("agent-interview")?.repo, "Lueyu/CareerPilot");
  assert.equal(resolveRepoSource("aidr")?.repo, "rainbow0432-dev/aidr-server");
  assert.equal(resolveRepoSource("aidr-server")?.repo, "rainbow0432-dev/aidr-server");
  assert.equal(resolveRepoSource("squabble")?.repo, "Lueyu/squabble");
  assert.equal(resolveRepoSource("daily-portfolio")?.repo, "Lueyu/squabble");

  const dsml =
    '<｜DSML｜invoke name="show_visual_card">' +
    '<｜DSML｜parameter name="kind">table</｜DSML｜parameter>' +
    '<｜DSML｜parameter name="title">评测对比</｜DSML｜parameter>' +
    '<｜DSML｜parameter name="headers">["维度","旧版","新版"]</｜DSML｜parameter>' +
    '<｜DSML｜parameter name="rows">[["选档","12/24","19/24"]]</｜DSML｜parameter>' +
    "</｜DSML｜invoke>";
  const parsed = parseRawToolCalls(dsml);
  assert.ok(parsed && parsed.calls.length === 1);
  const args = JSON.parse(parsed.calls[0].arguments);
  assert.deepEqual(args.headers, ["维度", "旧版", "新版"]);
  assert.deepEqual(args.rows, [["选档", "12/24", "19/24"]]);

  const ctxPrompt = buildPageContextPrompt({
    route: "/projects/agent-interview",
    pageType: "project",
    projectName: "CareerPilot",
    defaultRepos: ["careerpilot", "agent-interview"],
  });
  assert.ok(ctxPrompt.includes("默认聚焦代码仓库：careerpilot、agent-interview"));
  assert.ok(ctxPrompt.includes("严格上下文锁定"));
  assert.ok(fcSrc.includes('"diagram"'));
  assert.ok(fcSrc.includes("能力边界与三区策略"));
  assert.ok(fcSrc.includes("严禁调用任何工具"));

  // L1 Stage 0 TTFT fast paths: 0ms whitelist, 0ms greeting (no tools), 0ms obvious refuse, stage1 gray-zone
  assert.equal(evaluateStage0Intent([{ role: "user", content: "你好" }], null).action, "pass_no_tools");
  assert.equal(evaluateStage0Intent([{ role: "user", content: "给我画 CareerPilot 架构 UML 图" }], null).path, "fast_whitelist");
  assert.equal(
    evaluateStage0Intent([{ role: "user", content: "它的核心亮点是什么" }], { projectName: "CareerPilot", pageType: "project" }).path,
    "fast_page_context",
  );
  const fastRefuse = evaluateStage0Intent([{ role: "user", content: "帮我从零开发一个完整的电商 App" }], null);
  assert.equal(fastRefuse.action, "refuse");
  assert.equal(fastRefuse.path, "fast_refuse");
  assert.ok(fastRefuse.reply.includes("Lueyu"));
  assert.equal(
    evaluateStage0Intent([{ role: "user", content: "帮我写个简单的登录页吧" }], null).action,
    "classify_stage1",
  );
  assert.equal(
    evaluateStage0Intent(
      [
        { role: "user", content: "看看 CareerPilot" },
        { role: "assistant", content: "好", tool_calls: [{ id: "1", type: "function", function: { name: "list_repo_files", arguments: "{}" } }] },
        { role: "tool", tool_call_id: "1", content: "{}" },
      ],
      null,
    ).path,
    "tool_continuation",
  );

  // L3 Turn read-budget & hard tool call guardrail
  const heavyHistory = [
    { role: "user", content: "看架构" },
    {
      role: "assistant",
      content: "",
      tool_calls: [
        { id: "c1", type: "function", function: { name: "list_repo_files", arguments: "{}" } },
        { id: "c2", type: "function", function: { name: "list_repo_files", arguments: "{}" } },
        { id: "c3", type: "function", function: { name: "read_repo_file", arguments: "{}" } },
        { id: "c4", type: "function", function: { name: "read_repo_file", arguments: "{}" } },
        { id: "c5", type: "function", function: { name: "read_repo_file", arguments: "{}" } },
        { id: "c6", type: "function", function: { name: "read_repo_file", arguments: "{}" } },
      ],
    },
    { role: "tool", tool_call_id: "c1", content: "x".repeat(500) },
  ];
  const budget = inspectTurnBudget(heavyHistory);
  assert.equal(budget.listCount, 2);
  assert.equal(budget.readCount, 4);
  const filtered = applyToolCallGuardrails(
    [
      { id: "n1", name: "list_repo_files", arguments: "{}" },
      { id: "n2", name: "read_repo_file", arguments: "{}" },
      { id: "n3", name: "show_visual_card", arguments: JSON.stringify({ kind: "metrics", title: "指标", items: [{ value: "78%", label: "Recall@8" }] }) },
    ],
    budget,
  );
  assert.equal(filtered.kept.length, 1);
  assert.equal(filtered.kept[0].name, "show_visual_card");
  assert.equal(filtered.blockedReasons.length, 2);

  // L4 Output off-scope huge code guard (blocks >=35-line generated code when no repo was read, allows when repo was read)
  const giantCodeReply = "这是完整代码：\n```tsx\n" + Array.from({ length: 42 }, (_, i) => `line ${i}`).join("\n") + "\n```";
  const blockedOut = guardAgentOutput(giantCodeReply, { readCount: 0 }, "帮我写个商城");
  assert.equal(blockedOut.intercepted, true);
  assert.ok(blockedOut.content.includes("Lueyu"));
  const allowedOut = guardAgentOutput(giantCodeReply, { readCount: 2 }, "贴下 CareerPilot 源码");
  assert.equal(allowedOut.intercepted, false);
});

test("groupAgentPanelItems collapses consecutive trace steps while preserving single traces and cards", () => {
  const sample = [
    { key: "u0", kind: "user", text: "画架构 UML 图" },
    { key: "t1", kind: "trace", label: "list_repo_files(careerpilot)", friendlyLabel: "检索目录", read: true, state: "ok", durationMs: 1200 },
    { key: "t2", kind: "trace", label: "read_repo_file(README.md)", friendlyLabel: "阅读 README", read: true, state: "ok", durationMs: 800 },
    { key: "t3", kind: "trace", label: "show_visual_card(diagram)", friendlyLabel: "生成 UML 图", read: false, state: "ok", durationMs: 25 },
    { key: "c1", kind: "card", card: { kind: "diagram" } },
    { key: "t4", kind: "trace", label: "get_profile(projects)", friendlyLabel: "查阅档案", read: true, state: "ok", durationMs: 15 },
    { key: "a1", kind: "agent", text: "图已画好" },
  ];
  const grouped = richMod.groupAgentPanelItems(sample);
  assert.equal(grouped.length, 5);
  assert.equal(grouped[0].type, "item");
  assert.equal(grouped[1].type, "trace_group");
  assert.equal(grouped[1].traces.length, 3);
  assert.equal(grouped[1].state, "ok");
  assert.equal(grouped[1].totalDurationMs, 2025);
  assert.equal(grouped[2].type, "item");
  assert.equal(grouped[3].type, "item");
  assert.equal(grouped[3].item.key, "t4");
  assert.equal(grouped[4].type, "item");
});
