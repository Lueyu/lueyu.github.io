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
