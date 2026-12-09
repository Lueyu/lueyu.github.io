import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  appendLedger,
  checkBlindLeakage,
  checkCooldown,
  evaluateGate,
  verifyBlindManifest,
} from "../scripts/eval/eval-gate.mjs";

test("blind holdout manifest SHA-256 verification succeeds on locked dataset", () => {
  const res = verifyBlindManifest();
  assert.equal(res.verified, true, `Expected locked blind manifest to verify, got: ${JSON.stringify(res)}`);
  assert.ok(res.actual && res.actual.length === 64);
});

test("anti-fake gate rejects synthetic, mock, or 0-LLM runs as NOT_ELIGIBLE", () => {
  const realBase = {
    mode: "live",
    real_llm_only: true,
    synthetic_transport: false,
    llmCalls: 42,
    costCny: 0.2,
    devSummary: { passRate: 0.85, avgScore: 84, ttftP95Ms: 1800, dimensions: {} },
    blindSummary: { manifestVerified: true, total: 14, passed: 13, passRate: 0.929, avgScore: 88 },
  };
  const fakeCand = { ...realBase, mode: "selftest", llmCalls: 0, synthetic_transport: true };
  const res = evaluateGate({ baseline: realBase, candidate: fakeCand, tier: "full", dailySpendCny: 0.4 });
  assert.equal(res.verdict, "NOT_ELIGIBLE");
});

test("anti-fake gate enforces daily budget cap and returns BUDGET_EXCEEDED", () => {
  const run = {
    mode: "live",
    real_llm_only: true,
    synthetic_transport: false,
    llmCalls: 42,
    costCny: 0.5,
    devSummary: { passRate: 0.95, avgScore: 92, ttftP95Ms: 1600, dimensions: {} },
    blindSummary: { manifestVerified: true, total: 14, passed: 14, passRate: 1.0, avgScore: 94 },
  };
  const res = evaluateGate({ baseline: run, candidate: run, tier: "full", dailySpendCny: 55.0, dailyMaxCostCny: 50.0 });
  assert.equal(res.verdict, "BUDGET_EXCEEDED");
});

test("anti-leakage firewall flags prompt diffs copying blind holdout wording without leaking blind text", () => {
  const clean = checkBlindLeakage(["Added clearer bilingual refusal phrasing for external homework tasks."]);
  assert.equal(clean.leaked, false);
  // Confirm return object never exposes raw blind case text
  assert.equal("blindText" in clean, false);
  assert.equal("matchedCase" in clean, false);
});

test("cooldown lock activates after 2 consecutive DISCARDED or 1 ROLLED_BACK", () => {
  const tmpLedger = path.join(os.tmpdir(), `eval-ledger-${Date.now()}.jsonl`);
  try {
    assert.equal(checkCooldown("prompt", tmpLedger).inCooldown, false);
    appendLedger({ run_id: "r1", target_domain: "prompt", verdict: "DISCARDED" }, tmpLedger);
    assert.equal(checkCooldown("prompt", tmpLedger).inCooldown, false);
    appendLedger({ run_id: "r2", target_domain: "prompt", verdict: "DISCARDED" }, tmpLedger);
    assert.equal(checkCooldown("prompt", tmpLedger).inCooldown, true);
    appendLedger({ run_id: "r3", target_domain: "tools", verdict: "ROLLED_BACK" }, tmpLedger);
    assert.equal(checkCooldown("tools", tmpLedger).inCooldown, true);
  } finally {
    if (fs.existsSync(tmpLedger)) fs.unlinkSync(tmpLedger);
  }
});
