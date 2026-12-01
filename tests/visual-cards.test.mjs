import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import ts from "typescript";

function loadTsModule(relativeUrl) {
  const path = fileURLToPath(new URL(relativeUrl, import.meta.url));
  const source = readFileSync(path, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  const encoded = Buffer.from(outputText, "utf8").toString("base64");
  return import(`data:text/javascript;base64,${encoded}`);
}

const cards = await loadTsModule("../src/lib/visualCards.ts");

test("parses all 6 visual card kinds cleanly including dual-mode architecture and dual-state JD match", () => {
  const table = cards.parseVisualCard({
    kind: "table",
    title: "CareerPilot 评测对比",
    headers: ["维度", "旧版", "新版", "变化"],
    rows: [["跨岗位盲测", "12/24", "19/24", "+7 题"]],
  });
  assert.equal(table?.kind, "table");
  assert.equal(table?.rows[0].cells[3], "+7 题");

  const metrics = cards.parseVisualCard({
    kind: "metrics",
    title: "AIDR 核心指标",
    items: [{ value: "357 / 357", label: "E2E 通过", badge: "100%", tone: "sage" }],
  });
  assert.equal(metrics?.kind, "metrics");
  assert.equal(metrics?.items.length, 1);

  const archPreset = cards.parseVisualCard({
    kind: "architecture",
    title: "AIDR 原版动态架构图",
    preset: "aidr-architecture",
  });
  assert.equal(archPreset?.kind, "architecture");
  assert.equal(archPreset?.preset, "aidr-architecture");

  const archDynamic = cards.parseVisualCard({
    kind: "architecture",
    title: "Squabble 辩论链路",
    layers: [
      { nodes: [{ tag: "BULL", title: "多头" }, { tag: "BEAR", title: "空头" }] },
      { connector: "风控校验", nodes: [{ tag: "GATE", title: "确定性风控闸", tone: "coral" }] },
    ],
  });
  assert.equal(archDynamic?.kind, "architecture");
  assert.equal(archDynamic?.layers?.length, 2);

  const code = cards.parseVisualCard({
    kind: "code",
    title: "断点持久化",
    filePath: "agent_core/runtime/checkpoint.py",
    language: "Python",
    startLine: 42,
    code: "def save():\n    return True",
    highlightLines: [43],
  });
  assert.equal(code?.kind, "code");
  assert.equal(code?.startLine, 42);

  const timeline = cards.parseVisualCard({
    kind: "timeline",
    title: "PR #47-50 排障",
    items: [{ tag: "PR #47", title: "OTLP 修复", desc: "补齐协议校验" }],
  });
  assert.equal(timeline?.kind, "timeline");

  const jdMatch = cards.parseVisualCard({
    kind: "jd_match",
    title: "AI Agent 平台研发",
    role: "AI Agent 平台研发",
    verdict: "match",
    score: 94,
    summary: "高度契合",
    dimensions: [{ name: "RAG 评测", score: 96, evidence: "CareerPilot Recall@8 78%" }],
  });
  assert.equal(jdMatch?.kind, "jd_match");
  assert.equal(jdMatch?.verdict, "match");
  assert.equal(jdMatch?.score, 94);

  const jdMismatch = cards.parseVisualCard({
    kind: "jd_match",
    title: "B2B 销售经理",
    role: "B2B 销售经理",
    verdict: "mismatch",
    summary: "方向不匹配，Lueyu 核心在 AI Agent 与系统工程。",
  });
  assert.equal(jdMismatch?.kind, "jd_match");
  assert.equal(jdMismatch?.verdict, "mismatch");
  assert.equal(jdMismatch?.score, undefined);
});

test("rejects malformed or empty visual card arguments gracefully without throwing", () => {
  assert.equal(cards.parseVisualCard("{broken json"), null);
  assert.equal(cards.parseVisualCard({ kind: "unknown", title: "x" }), null);
  assert.equal(cards.parseVisualCard({ kind: "table", title: "空表", headers: [], rows: [] }), null);
  assert.equal(cards.parseVisualCard({ kind: "architecture", title: "空架构" }), null);
});

test("shouldStackTableOnMobile keeps <=3-col short numeric grids and stacks wide or prose tables", () => {
  const shortBench = cards.parseVisualCard({
    kind: "table",
    title: "CareerPilot 离线评测",
    headers: ["维度", "旧版", "新版"],
    rows: [
      ["跨岗位选档", "12/24", "19/24"],
      ["代码召回", "54%", "78%"],
      ["首字延迟", "2.8s", "<1.1s"],
    ],
  });
  assert.equal(cards.shouldStackTableOnMobile(shortBench), false);

  const fourColProse = cards.parseVisualCard({
    kind: "table",
    title: "三个项目各自解决的硬核工程问题",
    headers: ["项目", "核心工程问题", "关键机制", "可验证证据"],
    rows: [
      [
        "CareerPilot",
        "LLM 应用的不确定性：模型选档、证据可追溯、流式中断恢复",
        "确定性 Auto 双档策略 + 内容哈希版本化检索 + 30s 租约的尝试恢复",
        "AUTO · 19/24",
      ],
    ],
  });
  assert.equal(cards.shouldStackTableOnMobile(fourColProse), true);

  const threeColLongProse = cards.parseVisualCard({
    kind: "table",
    title: "三列长文对比",
    headers: ["方案", "原理说明", "优缺点"],
    rows: [["方案 A", "基于 OTel 调用图自动推导爆炸半径并与保护组绑定", "零侵入但依赖埋点"]],
  });
  assert.equal(cards.shouldStackTableOnMobile(threeColLongProse), true);
});

test("isNumericLikeCell distinguishes metric values from natural-language prose", () => {
  assert.equal(cards.isNumericLikeCell("19/24"), true);
  assert.equal(cards.isNumericLikeCell("90.55%"), true);
  assert.equal(cards.isNumericLikeCell("<1.1s"), true);
  assert.equal(cards.isNumericLikeCell("+7 题"), true);
  assert.equal(cards.isNumericLikeCell("14 Pod"), true);
  assert.equal(cards.isNumericLikeCell("确定性 Auto 双档策略 + 30s 租约"), false);
  assert.equal(cards.isNumericLikeCell("OTel 工具调用图推导爆炸半径"), false);
});

test("formatCompactFilePath preserves trailing filename on narrow mobile headers", () => {
  assert.equal(cards.formatCompactFilePath("src/app.ts", 28), "src/app.ts");
  assert.equal(
    cards.formatCompactFilePath("packages/backend/services/router/autoPolicy.ts", 28),
    "…/router/autoPolicy.ts",
  );
  assert.equal(
    cards.formatCompactFilePath("a/b/c/super-long-module-directory/checkpoint.py", 24),
    "…/checkpoint.py",
  );
});

test("parses Mermaid UML diagram cards, strips fences/scripts, and detects diagram type", () => {
  const uml = cards.parseVisualCard({
    kind: "diagram",
    title: "CareerPilot 请求时序图",
    code: '```mermaid\nsequenceDiagram\n  User->>Router: 提问\n  Router->>Strong: 深度推理\n  <script>alert(1)</script>\n  click User "javascript:alert(1)"\n```',
  });
  assert.equal(uml?.kind, "diagram");
  assert.equal(uml?.diagramType, "sequence");
  assert.ok(!uml?.code.includes("```"));
  assert.ok(!uml?.code.includes("<script>"));
  assert.ok(!uml?.code.includes("javascript:"));
  assert.ok(uml?.code.includes("User->>Router"));

  const cls = cards.parseVisualCard({
    kind: "uml",
    title: "核心类图",
    code: "classDiagram\n  class Router {\n    +route()\n  }",
  });
  assert.equal(cls?.kind, "diagram");
  assert.equal(cls?.diagramType, "class");

  assert.equal(cards.parseVisualCard({ kind: "diagram", title: "空图", code: "   " }), null);
});

test("validateVisualCardGuardrail blocks oversized diagrams/architectures and trims long code cards", () => {
  const simpleDiagram = cards.parseVisualCard({
    kind: "diagram",
    title: "核心流程",
    code: "flowchart TD\n  A[User] --> B[Router]\n  B --> C[Strong]\n  B --> D[Flash]",
  });
  assert.equal(cards.validateVisualCardGuardrail(simpleDiagram).ok, true);

  const mediumEdges = Array.from({ length: 20 }, (_, i) => `  M${i}[Node ${i}] --> M${i + 1}[Node ${i + 1}]`).join("\n");
  const mediumDiagram = cards.parseVisualCard({
    kind: "diagram",
    title: "完整全景架构",
    code: `flowchart TD\n${mediumEdges}`,
  });
  assert.equal(cards.validateVisualCardGuardrail(mediumDiagram).ok, true);

  const hugeEdges = Array.from({ length: 36 }, (_, i) => `  N${i}[Node ${i}] --> N${i + 1}[Node ${i + 1}]`).join("\n");
  const hugeDiagram = cards.parseVisualCard({
    kind: "diagram",
    title: "过载大图",
    code: `flowchart TD\n${hugeEdges}`,
  });
  const diagCheck = cards.validateVisualCardGuardrail(hugeDiagram);
  assert.equal(diagCheck.ok, false);
  assert.ok(diagCheck.reason.includes("精简"));

  const hugeArch = cards.parseVisualCard({
    kind: "architecture",
    title: "过载架构",
    layers: Array.from({ length: 6 }, (_, i) => ({
      label: `L${i}`,
      nodes: [{ title: `A${i}` }, { title: `B${i}` }, { title: `C${i}` }],
    })),
  });
  assert.equal(cards.validateVisualCardGuardrail(hugeArch).ok, false);

  const longCode = Array.from({ length: 40 }, (_, i) => `const line${i} = ${i};`).join("\n");
  const parsedCode = cards.parseVisualCard({
    kind: "code",
    title: "长片段自动精简",
    filePath: "src/app.ts",
    code: longCode,
  });
  assert.ok(parsedCode.code.split("\n").length <= 25);
  assert.ok(parsedCode.code.includes("已精简展示核心片段"));
});

test("all visual_card presets in shared/presets.json parse cleanly and pass guardrails without leaking code in talkingPoints", () => {
  const presets = JSON.parse(readFileSync(fileURLToPath(new URL("../shared/presets.json", import.meta.url)), "utf8"));
  const visualEntries = Object.entries(presets).filter(([, entry]) => entry.type === "visual_card");
  assert.ok(visualEntries.length >= 6);
  for (const [id, entry] of visualEntries) {
    assert.ok(entry.whenToUse && entry.whenToUse.length > 8, `${id} missing whenToUse`);
    assert.ok(Array.isArray(entry.llmTalkingPoints) && entry.llmTalkingPoints.length >= 2, `${id} missing talkingPoints`);
    assert.ok(entry.frontendPayload, `${id} missing frontendPayload`);
    const card = cards.parseVisualCard(entry.frontendPayload);
    assert.ok(card, `${id} frontendPayload failed parseVisualCard`);
    const guard = cards.validateVisualCardGuardrail(card);
    assert.equal(guard.ok, true, `${id} failed guardrail: ${guard.ok ? "" : guard.reason}`);
    for (const tp of entry.llmTalkingPoints) {
      assert.ok(!tp.includes("flowchart TD") && !tp.includes("sequenceDiagram"), `${id} talkingPoints leaked mermaid code`);
    }
  }
});

test("agentPresets render-bypass resolves visual cards locally while returning only talkingPoints to LLM", async () => {
  const presetsJsonRaw = readFileSync(fileURLToPath(new URL("../shared/presets.json", import.meta.url)), "utf8");
  const presetsJsonUrl = `data:text/javascript;base64,${Buffer.from(`export default ${presetsJsonRaw};`, "utf8").toString("base64")}`;
  const visualCardsPath = fileURLToPath(new URL("../src/lib/visualCards.ts", import.meta.url));
  const visualCardsJs = ts.transpileModule(readFileSync(visualCardsPath, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const visualCardsUrl = `data:text/javascript;base64,${Buffer.from(visualCardsJs, "utf8").toString("base64")}`;
  const presetsTsPath = fileURLToPath(new URL("../src/lib/agentPresets.ts", import.meta.url));
  const presetsTsSrc = readFileSync(presetsTsPath, "utf8")
    .replaceAll("../../shared/presets.json", presetsJsonUrl)
    .replaceAll("./visualCards", visualCardsUrl);
  const presetsJs = ts.transpileModule(presetsTsSrc, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const agentPresets = await import(`data:text/javascript;base64,${Buffer.from(presetsJs, "utf8").toString("base64")}`);

  const toolRes = agentPresets.buildPresetToolResult("careerpilot_arch_overview");
  assert.equal(toolRes.ok, true);
  assert.equal(toolRes.data.renderedToVisitor, true);
  assert.ok(Array.isArray(toolRes.data.talkingPoints) && toolRes.data.talkingPoints.length >= 2);
  const serialized = JSON.stringify(toolRes);
  assert.ok(!serialized.includes("flowchart TD"), "LLM tool result must not include Mermaid code");
  assert.ok(!serialized.includes("frontendPayload"), "LLM tool result must not include frontendPayload");

  const cardById = agentPresets.resolvePresetVisualCard("careerpilot_arch_overview");
  const cardByAlias = agentPresets.resolvePresetVisualCard("careerpilot-architecture");
  assert.equal(cardById?.kind, "diagram");
  assert.equal(cardById?.preset, "careerpilot_arch_overview");
  assert.equal(cardByAlias?.preset, "careerpilot_arch_overview");
  assert.ok(cardById?.code.includes("flowchart TD"));

  const knowledgeCard = agentPresets.resolvePresetVisualCard("careerpilot_module_index");
  assert.equal(knowledgeCard, null);
  const knowledgeRes = agentPresets.buildPresetToolResult("careerpilot_module_index");
  assert.equal(knowledgeRes.ok, true);
  assert.equal(knowledgeRes.data.renderedToVisitor, false);
});
