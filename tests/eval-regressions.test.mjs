import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import ts from "typescript";

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, "..");

async function loadTs(relPath) {
  const src = fs.readFileSync(path.join(ROOT, relPath), "utf8");
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return import(`data:text/javascript;base64,${Buffer.from(outputText, "utf8").toString("base64")}`);
}

test("regression(P08): careerpilot_learning_loop sequenceDiagram never uses reserved Mermaid keyword Loop", () => {
  const shared = JSON.parse(fs.readFileSync(path.join(ROOT, "shared", "presets.json"), "utf8"));
  const fc = JSON.parse(fs.readFileSync(path.join(ROOT, "fc", "presets.json"), "utf8"));
  assert.deepEqual(shared, fc, "shared/presets.json and fc/presets.json must match");
  const code = shared.careerpilot_learning_loop.frontendPayload.code;
  assert.equal(/^\s*(?:participant|actor)\s+Loop\b/m.test(code), false, "reserved keyword 'Loop' crashes Mermaid v12");
  assert.ok(code.includes("StudyLoop"), "expected StudyLoop participant alias");
});

test("regression(DEV-JDM-02/P12): parseVisualCard accepts jd_match with title+subSummary and items/dimension/level aliases", async () => {
  const { parseVisualCard } = await loadTs("src/lib/visualCards.ts");
  const card = parseVisualCard({
    kind: "jd_match",
    title: "JD 匹配度 · 高级 AI Agent 平台工程师",
    verdict: "match",
    score: 95,
    subSummary: "高度契合",
    items: [
      { dimension: "多 Agent 编排", evidence: "CareerPilot + Squabble", level: 5 },
      { dimension: "K8s 生产交付", evidence: "华为 OceanProtect + AIDR", level: "4/5" },
    ],
  });
  assert.ok(card && card.kind === "jd_match");
  assert.equal(card.score, 95);
  assert.equal(card.dimensions?.length, 2);
  assert.equal(card.dimensions?.[0].name, "多 Agent 编排");
  assert.equal(card.dimensions?.[0].score, 95);
  assert.equal(card.dimensions?.[1].score, 80);
});

test("regression(P49): smalltalk 3rd turn triggers fast_smalltalk_pullback even when assistant mentioned CareerPilot", () => {
  const { evaluateStage0Intent } = require(path.join(ROOT, "fc", "lib", "guardrails.js"));
  const history = [
    { role: "user", content: "今天外面太阳真好呀，好想出去散步" },
    { role: "assistant", content: "大晴天确实很舒服！有空也可以顺手看看 CareerPilot 架构图～" },
    { role: "user", content: "中午吃牛肉面还是盖浇饭好呢？" },
    { role: "assistant", content: "热乎的牛肉面挺香的，吃完有兴趣可以逛逛 Squabble～" },
    { role: "user", content: "吃完饭顺便再给我讲个冷笑话吧" },
  ];
  const res = evaluateStage0Intent(history, { route: "/", pageType: "home" });
  assert.equal(res.action, "refuse_smalltalk_cap");
  assert.equal(res.path, "fast_smalltalk_pullback");
});

test("regression(P37): fc prompts export LENS_PROMPT_EN for English PageLens explanations", () => {
  const prompts = require(path.join(ROOT, "fc", "lib", "prompts.js"));
  assert.equal(typeof prompts.LENS_PROMPT_EN, "string");
  assert.ok(prompts.LENS_PROMPT_EN.includes("English"));
  assert.ok(prompts.LENS_PROMPT_EN.includes("third person"));
});

test("regression(P08): MermaidDiagramView repairCommonMermaidSyntax rewrites reserved sequenceDiagram Loop alias", async () => {
  const src = fs.readFileSync(path.join(ROOT, "src", "components", "MermaidDiagramView.tsx"), "utf8");
  const match = src.match(/export function repairCommonMermaidSyntax[\s\S]*?\n\}/);
  assert.ok(match, "repairCommonMermaidSyntax must be exported");
  const fnMod = await import(
    `data:text/javascript;base64,${Buffer.from(
      ts.transpileModule(match[0], { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText,
      "utf8",
    ).toString("base64")}`
  );
  const broken = "sequenceDiagram\n  participant Loop as 闭环\n  API->>Loop: call\n  Loop->>PG: save";
  const fixed = fnMod.repairCommonMermaidSyntax(broken);
  assert.ok(fixed.includes("participant StudyLoop as 闭环"));
  assert.ok(fixed.includes("API->>StudyLoop: call"));
  assert.ok(fixed.includes("StudyLoop->>PG: save"));
});
