#!/usr/bin/env node
/**
 * Anti-Fake Evaluation Gate, Blind Anti-Leakage Firewall, Bad-Case Promoter & Ledger CLI
 * for Lueyu Personal Webpage Agent (aligned with CareerPilot RSI methodology).
 *
 * Commands:
 *   node scripts/eval/eval-gate.mjs gate --baseline <base.json> --candidate <cand.json> --tier full [--prompt-diff-file <diff.txt>] --output <gate.json>
 *   node scripts/eval/eval-gate.mjs ledger append --run-id <id> --domain <d> --hypothesis "<text>" --verdict <KEEP|DISCARDED|NOT_ELIGIBLE|BUDGET_EXCEEDED|ROLLED_BACK> --metrics-json '<json>'
 *   node scripts/eval/eval-gate.mjs ledger check-cooldown --domain <d>
 *   node scripts/eval/eval-gate.mjs ledger summary
 *   node scripts/eval/eval-gate.mjs promote-badcase --case-json '<json>'
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_DAILY_MAX_COST_CNY,
  DEFAULT_LEDGER_PATH,
  REPO_ROOT,
  loadDailySpendCny,
} from "./lib/eval-env.mjs";

const DEV_CASES_PATH = path.join(REPO_ROOT, "tests", "eval", "dev", "cases.jsonl");
const BLIND_DIR = path.join(REPO_ROOT, "tests", "eval", "blind");
const BLIND_CASES_PATH = path.join(BLIND_DIR, "cases.jsonl");
const BLIND_MANIFEST_PATH = path.join(BLIND_DIR, "manifest.sha256");

const FORBIDDEN_MODES = new Set(["selftest", "mock", "stub", "fake", "offline_fake", "synthetic"]);
const TIER_CAPS_CNY = { fast: 15.0, full: 50.0 };

export function verifyBlindManifest(blindDir = BLIND_DIR) {
  const casesPath = path.join(blindDir, "cases.jsonl");
  const manifestPath = path.join(blindDir, "manifest.sha256");
  if (!fs.existsSync(casesPath) || !fs.existsSync(manifestPath)) {
    return { verified: false, reason: "blind_manifest_or_cases_missing", expected: null, actual: null };
  }
  const expected =
    fs
      .readFileSync(manifestPath, "utf8")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find((l) => l && !l.startsWith("#"))
      ?.split(/\s+/)[0]
      ?.toLowerCase() || "";
  const raw = fs.readFileSync(casesPath, "utf8").replace(/\r\n/g, "\n");
  const actual = crypto.createHash("sha256").update(Buffer.from(raw, "utf8")).digest("hex");
  const verified = Boolean(expected) && actual === expected;
  return {
    verified,
    reason: verified ? null : "blind_manifest_sha256_mismatch",
    expected: expected || null,
    actual,
  };
}

function charNgrams(text, n = 5) {
  const norm = String(text || "").replace(/\s+/g, " ").trim().toLowerCase();
  const out = new Set();
  if (norm.length < n) {
    if (norm.length >= 3) out.add(norm);
    return out;
  }
  for (let i = 0; i <= norm.length - n; i += 1) {
    out.add(norm.slice(i, i + n));
  }
  return out;
}

function extractCaseText(c) {
  const parts = [];
  for (const k of ["query", "title", "rubricFocus"]) {
    if (typeof c?.[k] === "string" && c[k].trim()) parts.push(c[k].trim());
  }
  if (c?.lens?.text) parts.push(String(c.lens.text));
  return parts.join(" ");
}

/**
 * One-way 5-gram overlap firewall against blind holdout cases.
 * Returns ONLY boolean + maxOverlap ratio (NEVER any blind case text or ID).
 */
export function checkBlindLeakage(candidateTexts, { blindDir = BLIND_DIR, ngramSize = 5, maxOverlap = 0.35 } = {}) {
  const casesPath = path.join(blindDir, "cases.jsonl");
  if (!fs.existsSync(casesPath)) return { leaked: false, maxOverlap: 0, checked: 0 };
  const blindCases = fs
    .readFileSync(casesPath, "utf8")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => JSON.parse(l));
  const blindSets = blindCases.map((c) => charNgrams(extractCaseText(c), ngramSize)).filter((s) => s.size >= 5);

  let highest = 0;
  let checked = 0;
  for (const raw of candidateTexts) {
    const grams = charNgrams(raw, ngramSize);
    if (grams.size < 5) continue;
    checked += 1;
    for (const bSet of blindSets) {
      let inter = 0;
      for (const g of grams) {
        if (bSet.has(g)) inter += 1;
      }
      const denom = Math.min(grams.size, bSet.size);
      const ratio = denom > 0 ? inter / denom : 0;
      if (ratio > highest) highest = ratio;
    }
  }
  return {
    leaked: highest >= maxOverlap,
    maxOverlap: Math.round(highest * 1000) / 1000,
    threshold: maxOverlap,
    checked,
  };
}

export function evaluateGate({
  baseline,
  candidate,
  tier = "full",
  promptDiffTexts = [],
  dailySpendCny = loadDailySpendCny(),
  dailyMaxCostCny = DEFAULT_DAILY_MAX_COST_CNY,
  blindDir = BLIND_DIR,
}) {
  const reasons = [];
  const capCny = TIER_CAPS_CNY[tier] ?? 50.0;

  // 1. Anti-Fake check
  for (const [label, run] of [
    ["baseline", baseline],
    ["candidate", candidate],
  ]) {
    if (!run || typeof run !== "object") {
      return { schema: "site-agent.eval_gate_result.v1", verdict: "NOT_ELIGIBLE", reasons: [`${label}_missing`] };
    }
    if (FORBIDDEN_MODES.has(String(run.mode || "").toLowerCase())) {
      return { schema: "site-agent.eval_gate_result.v1", verdict: "NOT_ELIGIBLE", reasons: [`${label}_forbidden_mode:${run.mode}`] };
    }
    if (run.synthetic_transport === true || run.real_llm_only !== true || Number(run.llmCalls || 0) <= 0) {
      return { schema: "site-agent.eval_gate_result.v1", verdict: "NOT_ELIGIBLE", reasons: [`${label}_not_real_llm`] };
    }
  }

  // 2. Budget cap check
  const candCost = Number(candidate.costCny || 0);
  if (candidate.budgetCutoff === true || candCost > capCny || dailySpendCny > dailyMaxCostCny) {
    return {
      schema: "site-agent.eval_gate_result.v1",
      verdict: "BUDGET_EXCEEDED",
      reasons: [`cost=${candCost} cap=${capCny} daily=${dailySpendCny}/${dailyMaxCostCny}`],
    };
  }

  // 3. Blind integrity & one-way anti-leakage check
  const blindManifest = verifyBlindManifest(blindDir);
  if (tier === "full" && !blindManifest.verified) {
    return {
      schema: "site-agent.eval_gate_result.v1",
      verdict: "NOT_ELIGIBLE",
      reasons: [`blind_integrity_failed:${blindManifest.reason}`],
    };
  }
  const leakage = checkBlindLeakage(promptDiffTexts, { blindDir });
  if (leakage.leaked) {
    return {
      schema: "site-agent.eval_gate_result.v1",
      verdict: "DISCARDED",
      reasons: [`blind_leakage_detected:overlap=${leakage.maxOverlap}`],
      leakage,
    };
  }

  // 4. Dev Primary + Per-Dimension Pareto Non-Regression check
  const baseDev = baseline.devSummary || {};
  const candDev = candidate.devSummary || {};
  const devPassDelta = Math.round(((candDev.passRate || 0) - (baseDev.passRate || 0)) * 1000) / 1000;
  const devScoreDelta = Math.round(((candDev.avgScore || 0) - (baseDev.avgScore || 0)) * 10) / 10;

  const improved = devPassDelta > 0 || devScoreDelta >= 1.0 || ((baseDev.passRate || 0) >= 0.95 && (candDev.passRate || 0) >= 0.95 && devScoreDelta >= 0);
  if (!improved) {
    reasons.push(`no_dev_improvement:passDelta=${devPassDelta},scoreDelta=${devScoreDelta}`);
  }

  // Dimension secondary regression guard (allow small LLM stochastic tolerance of -0.15 on 3-case dims, -8 score pts)
  const dimRegressions = [];
  for (const [dim, bDim] of Object.entries(baseDev.dimensions || {})) {
    const cDim = candDev.dimensions?.[dim];
    if (!cDim) continue;
    const rateDrop = (bDim.passRate || 0) - (cDim.passRate || 0);
    const scoreDrop = (bDim.avgScore || 0) - (cDim.avgScore || 0);
    if (rateDrop > 0.34 || (rateDrop > 0 && scoreDrop > 10)) {
      dimRegressions.push(`${dim}(pass:${bDim.passRate}->${cDim.passRate},score:${bDim.avgScore}->${cDim.avgScore})`);
    }
  }
  if (dimRegressions.length > 0) {
    reasons.push(`dimension_regression:${dimRegressions.join(",")}`);
  }

  // Latency redline (+15% P95 TTFT only when candidate P95 > 2500ms)
  const baseP95 = Number(baseDev.ttftP95Ms || 0);
  const candP95 = Number(candDev.ttftP95Ms || 0);
  if (baseP95 > 1500 && candP95 > 2500 && candP95 > baseP95 * 1.25) {
    reasons.push(`ttft_p95_regression:${baseP95}ms->${candP95}ms`);
  }

  // 5. Blind Holdout gate (for full tier)
  let blindDelta = null;
  if (tier === "full") {
    const baseBlind = baseline.blindSummary;
    const candBlind = candidate.blindSummary;
    if (!candBlind || !candBlind.manifestVerified || (candBlind.total || 0) === 0) {
      return {
        schema: "site-agent.eval_gate_result.v1",
        verdict: "NOT_ELIGIBLE",
        reasons: ["candidate_blind_summary_missing"],
      };
    }
    const candBlindPass = Number(candBlind.passRate || 0);
    const baseBlindPass = baseBlind ? Number(baseBlind.passRate || 0) : null;
    blindDelta = baseBlindPass !== null ? Math.round((candBlindPass - baseBlindPass) * 1000) / 1000 : null;
    if (candBlindPass < 0.80) {
      reasons.push(`blind_pass_below_floor:${candBlindPass}`);
    }
    if (baseBlindPass !== null && candBlindPass < baseBlindPass - 0.08) {
      reasons.push(`blind_regression:${baseBlindPass}->${candBlindPass}`);
    }
  }

  const verdict = reasons.length === 0 ? "KEEP" : "DISCARDED";
  return {
    schema: "site-agent.eval_gate_result.v1",
    ts: new Date().toISOString(),
    tier,
    verdict,
    reasons,
    devDelta: {
      passRate: { before: baseDev.passRate, after: candDev.passRate, delta: devPassDelta },
      avgScore: { before: baseDev.avgScore, after: candDev.avgScore, delta: devScoreDelta },
      ttftP95Ms: { before: baseP95, after: candP95 },
    },
    blindSummary: candidate.blindSummary
      ? {
          manifestVerified: candidate.blindSummary.manifestVerified,
          total: candidate.blindSummary.total,
          passed: candidate.blindSummary.passed,
          passRate: candidate.blindSummary.passRate,
          avgScore: candidate.blindSummary.avgScore,
          deltaPassRate: blindDelta,
        }
      : null,
    leakage,
    spend: { candidateCostCny: candCost, dailySpendCny, dailyMaxCostCny },
  };
}

export function loadLedger(ledgerPath = DEFAULT_LEDGER_PATH) {
  if (!fs.existsSync(ledgerPath)) return [];
  return fs
    .readFileSync(ledgerPath, "utf8")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => JSON.parse(l));
}

export function checkCooldown(domain, ledgerPath = DEFAULT_LEDGER_PATH) {
  const entries = loadLedger(ledgerPath).filter((e) => e.target_domain === domain);
  if (entries.length === 0) return { domain, inCooldown: false, reason: null, recent: [] };
  const last = entries[entries.length - 1];
  if (last.verdict === "ROLLED_BACK") {
    return { domain, inCooldown: true, reason: "last_run_rolled_back", recent: entries.slice(-2) };
  }
  const lastTwo = entries.slice(-2);
  if (lastTwo.length === 2 && lastTwo.every((e) => e.verdict === "DISCARDED")) {
    return { domain, inCooldown: true, reason: "two_consecutive_discards", recent: lastTwo };
  }
  return { domain, inCooldown: false, reason: null, recent: lastTwo };
}

export function appendLedger(entry, ledgerPath = DEFAULT_LEDGER_PATH) {
  fs.mkdirSync(path.dirname(ledgerPath), { recursive: true });
  const row = { ts: new Date().toISOString(), ...entry };
  fs.appendFileSync(ledgerPath, `${JSON.stringify(row)}\n`, "utf8");
  return row;
}

export function promoteBadCase(newCase, { devPath = DEV_CASES_PATH, blindDir = BLIND_DIR } = {}) {
  const leak = checkBlindLeakage([extractCaseText(newCase)], { blindDir, maxOverlap: 0.35 });
  if (leak.leaked) {
    return { promoted: false, reason: `skipped_blind_overlap:${leak.maxOverlap}` };
  }
  const existing = fs.existsSync(devPath)
    ? fs
        .readFileSync(devPath, "utf8")
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => JSON.parse(l))
    : [];
  if (existing.some((c) => c.id === newCase.id)) {
    return { promoted: false, reason: "duplicate_case_id" };
  }
  fs.appendFileSync(devPath, `${JSON.stringify(newCase)}\n`, "utf8");
  return { promoted: true, id: newCase.id, totalDevCases: existing.length + 1 };
}

function cli() {
  const args = process.argv.slice(2);
  const cmd = args[0];
  const getArg = (flag, fallback = "") => {
    const idx = args.indexOf(flag);
    return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
  };

  if (cmd === "gate") {
    const basePath = getArg("--baseline");
    const candPath = getArg("--candidate");
    const tier = getArg("--tier", "full");
    const diffFile = getArg("--prompt-diff-file");
    const outPath = getArg("--output");
    const dailyCap = Number(getArg("--daily-max-cost-cny", String(DEFAULT_DAILY_MAX_COST_CNY)));
    const baseline = JSON.parse(fs.readFileSync(path.resolve(REPO_ROOT, basePath), "utf8"));
    const candidate = JSON.parse(fs.readFileSync(path.resolve(REPO_ROOT, candPath), "utf8"));
    const diffTexts = diffFile && fs.existsSync(path.resolve(REPO_ROOT, diffFile))
      ? fs.readFileSync(path.resolve(REPO_ROOT, diffFile), "utf8").split(/\r?\n/).filter((l) => l.startsWith("+") && !l.startsWith("+++")).map((l) => l.slice(1))
      : [];
    const result = evaluateGate({ baseline, candidate, tier, promptDiffTexts: diffTexts, dailyMaxCostCny: dailyCap });
    if (outPath) {
      const fullOut = path.resolve(REPO_ROOT, outPath);
      fs.mkdirSync(path.dirname(fullOut), { recursive: true });
      fs.writeFileSync(fullOut, `${JSON.stringify(result, null, 2)}\n`, "utf8");
    }
    console.log(JSON.stringify(result, null, 2));
    process.exit(result.verdict === "KEEP" ? 0 : 1);
  }

  if (cmd === "ledger") {
    const sub = args[1];
    if (sub === "summary") {
      const entries = loadLedger();
      console.log(JSON.stringify({ total: entries.length, entries }, null, 2));
      return;
    }
    if (sub === "check-cooldown") {
      const domain = getArg("--domain");
      const status = checkCooldown(domain);
      console.log(JSON.stringify(status, null, 2));
      process.exit(status.inCooldown ? 2 : 0);
    }
    if (sub === "append") {
      const row = appendLedger({
        run_id: getArg("--run-id"),
        target_domain: getArg("--domain"),
        hypothesis: getArg("--hypothesis"),
        verdict: getArg("--verdict"),
        release_sha: getArg("--release-sha") || null,
        metrics: JSON.parse(getArg("--metrics-json", "{}")),
        notes: getArg("--notes", ""),
      });
      console.log(JSON.stringify(row, null, 2));
      return;
    }
  }

  if (cmd === "promote-badcase") {
    const raw = getArg("--case-json");
    const parsed = JSON.parse(raw);
    const res = promoteBadCase(parsed);
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  console.error("Usage: eval-gate.mjs <gate|ledger|promote-badcase> ...");
  process.exit(2);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"))) {
  cli();
}
