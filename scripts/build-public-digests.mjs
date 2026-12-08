#!/usr/bin/env node
/**
 * Build strictly public-only static repository digests (`fc/public-repo-digests.json`)
 * packaged into `fc-code.zip` so serverless cold starts & GitHub anonymous rate limits
 * never break high-frequency README / ARCHITECTURE lookups.
 *
 * Security boundary: ONLY whitelisted public documentation files are included.
 * Private snapshots (`fc/snapshot`) are NEVER read or bundled.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outFile = path.join(rootDir, "fc", "public-repo-digests.json");

const MAX_DOC_CHARS = 3500;

const CAREERPILOT_ARCHITECTURE_MD = `# CareerPilot Architecture Index (Verified Module Map)

Full-stack AI interview & career growth workbench: React + Vite (\`web/\`) + FastAPI + PostgreSQL (\`server/app/\`) + async workers.

## 1. Frontend (\`web/src/\`)
- \`App.tsx\`, \`WorkspaceRoutes.tsx\`, \`workspace-entry.ts\`: workspace shell, route guards, \`/try\` public sandbox
- \`coach/\`, \`pages/\`: AI coach chat, study chat & versioned notes, exam & bank practice, project deep-dive, daily learning plan
- \`podcasts/\`: bilingual review podcast generation & playback (\`/podcast\`)
- \`api/\`, \`lib/\`, \`telemetry.ts\`, \`locales/\`: typed API client, SSE streaming recovery, i18n, browser latency telemetry

## 2. Backend API v1 (\`server/app/main.py\` + \`server/app/api/v1/\`, 32 route modules)
- **Coach & Study Chat**: \`coach.py\`, \`study_chat.py\`, \`study_notes.py\`, \`study_practice.py\`, \`learning.py\`, \`learning_feedback.py\`, \`learning_memory.py\`, \`learning_projects.py\`, \`daily_learning_plan.py\`, \`podcasts.py\`
- **Question Bank, Exams & Retest**: \`bank.py\`, \`exams.py\`, \`question_generation.py\`, \`retest_mappings.py\`, \`assessment_feedback.py\`, \`benchmark.py\`, \`public_content.py\`
- **Project Deep-Dive & Career Assets**: \`projects.py\`, \`project_analysis.py\`, \`project_autopilot.py\`, \`project_dossier.py\`, \`project_resume.py\`, \`career_assets.py\`, \`profile.py\`
- **Memory, Observability & Ops**: \`memory.py\`, \`dashboard.py\`, \`evolution.py\`, \`observatory.py\`, \`telemetry.py\`, \`feedback.py\`, \`ops.py\`, \`settings.py\`

## 3. Core AI Kernel & Domain Services (4-Layer Acyclic DAG)
- **LLM-as-a-Judge & Calibration**: \`server/app/ai/eval/rubric_judge.py\`, \`server/app/ai/eval/rubric_contract.py\`, \`server/app/ai/eval/shadow_metrics.py\`, \`server/app/domains/assessment/grading/scorer.py\`, \`server/app/domains/assessment/grading/shadow_service.py\`, \`docs/benchmarks/judge-meta-eval-20261201.json\`
- **Bounded ReAct, Hybrid Routing & HITL**: \`server/app/ai/harness/loop/react.py\`, \`server/app/ai/harness/routing/router.py\`, \`server/app/ai/harness/tools/registry.py\`, \`server/app/ai/harness/tools/hitl.py\`, \`server/app/ai/harness/workflow/semantic_signals.py\`, \`server/app/ai/harness/context/progressive_assembler.py\`, \`server/app/ai/harness/context/untrusted_envelope.py\`
- **Native LLM Adapter, Streaming, DSML & Billing**: \`server/app/ai/llm/adapter/client.py\`, \`server/app/ai/llm/stream.py\`, \`server/app/ai/llm/dsml.py\`, \`server/app/ai/llm/billing/ledger.py\`, \`server/app/ai/llm/prompts/registry.py\`, \`server/app/ai/llm/prompts/fingerprint.py\`
- **Industrial Hybrid RAG v2 & Project Evidence**: \`server/app/ai/rag/bm25_and_hnsw.py\`, \`server/app/ai/rag/pipeline.py\`, \`server/app/ai/rag/knowledge_v2.py\`, \`server/app/ai/rag/query_rewriter.py\`, \`server/app/domains/study/evidence_search.py\`
- **Three-Tier Memory, RSI & OTel**: \`server/app/ai/memory/long_term/nli_resolver.py\`, \`server/app/ai/memory/short_term/pinned_facts.py\`, \`server/app/ai/rsi/online_judge.py\`, \`server/app/ai/rsi/watchdog.py\`, \`server/app/ai/telemetry/tracing.py\`, \`server/app/ai/telemetry/metrics.py\`
- **Learning Loop, Outbox & Bank**: \`server/app/domains/assessment/worker/outbox.py\`, \`server/app/domains/assessment/competency.py\`, \`server/app/domains/learning/loop.py\`, \`server/app/domains/study/chat/orchestrator.py\`, \`server/app/domains/study/chat/tool_fit.py\`, \`server/app/domains/bank/question_generation.py\`

## 4. Persistence, Recovery & Background Workers
- **PostgreSQL + Migrations**: \`server/app/db.py\`, \`server/app/models/\`, \`server/migrations/\` (private question bank, versioned notes, review cards, attempt leases)
- **Fault Recovery**: 30s generation lease (10s renew) + 120s note job lease; client reconnects read-only by message ID; \`lifespan\` in \`server/app/main.py\` runs \`recover_interrupted()\` for question generation, project analysis, and study chat
- **Background Workers**: \`project_worker.py\`, \`assessment_worker.py\`, \`podcast_jobs.run_worker\`, \`coach_inbox.run_scheduler\`

## 5. Key Architecture Docs
- \`README.md\` — product overview & workspace walkthrough
- \`docs/auto-routing.md\` — Flash/Strong Auto policy, lexical Recall@8/MRR eval, 30s lease recovery
- \`docs/study-assistant.md\` — study chat, versioned notes, review cards, independent retest boundaries
`;

function clip(text) {
  const clean = String(text ?? "").replace(/\r\n/g, "\n").trim();
  if (clean.length <= MAX_DOC_CHARS) return clean;
  return `${clean.slice(0, MAX_DOC_CHARS)}\n…(truncated)`;
}

async function fetchRawPublic(repo, relPath) {
  for (const branch of ["main", "master"]) {
    try {
      const url = `https://raw.githubusercontent.com/${repo}/${branch}/${relPath}`;
      const res = await fetch(url, {
        headers: { "User-Agent": "lueyu-agent-digest-builder" },
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const text = await res.text();
        if (text && !text.includes("\0")) return text;
      }
      if (res.status !== 404) return null;
    } catch {
      return null;
    }
  }
  return null;
}

function readLocalOptional(absPath) {
  try {
    if (existsSync(absPath)) return readFileSync(absPath, "utf8");
  } catch {
    // ignore
  }
  return null;
}

async function main() {
  let prevRepos = {};
  try {
    if (existsSync(outFile)) {
      const prev = JSON.parse(readFileSync(outFile, "utf8"));
      if (prev && typeof prev.repos === "object" && prev.repos) prevRepos = prev.repos;
    }
  } catch {
    prevRepos = {};
  }

  const localCpRoot = "D:\\careerpilot-chat-v1";
  const cpReadme =
    (await fetchRawPublic("Lueyu/CareerPilot", "README.md")) ??
    prevRepos.careerpilot?.["README.md"] ??
    readLocalOptional(path.join(localCpRoot, "README.md"));
  const cpAutoRouting =
    (await fetchRawPublic("Lueyu/CareerPilot", "docs/auto-routing.md")) ??
    prevRepos.careerpilot?.["docs/auto-routing.md"] ??
    readLocalOptional(path.join(localCpRoot, "docs", "auto-routing.md"));
  const cpStudyAssistant =
    (await fetchRawPublic("Lueyu/CareerPilot", "docs/study-assistant.md")) ??
    prevRepos.careerpilot?.["docs/study-assistant.md"] ??
    readLocalOptional(path.join(localCpRoot, "docs", "study-assistant.md"));

  const sqReadme = (await fetchRawPublic("Lueyu/squabble", "README.md")) ?? prevRepos.squabble?.["README.md"] ?? null;
  const aidrReadme =
    (await fetchRawPublic("rainbow0432-dev/aidr-server", "README.md")) ?? prevRepos.aidr?.["README.md"] ?? null;

  const digests = {
    generatedAt: new Date().toISOString(),
    repos: {
      careerpilot: {
        "ARCHITECTURE.md": clip(CAREERPILOT_ARCHITECTURE_MD),
        ...(cpReadme ? { "README.md": clip(cpReadme) } : {}),
        ...(cpAutoRouting ? { "docs/auto-routing.md": clip(cpAutoRouting) } : {}),
        ...(cpStudyAssistant ? { "docs/study-assistant.md": clip(cpStudyAssistant) } : {}),
      },
      squabble: {
        ...(sqReadme ? { "README.md": clip(sqReadme) } : {}),
      },
      aidr: {
        ...(aidrReadme ? { "README.md": clip(aidrReadme) } : {}),
      },
    },
  };

  writeFileSync(outFile, `${JSON.stringify(digests, null, 2)}\n`, "utf8");
  // Also sync shared/presets.json -> fc/presets.json so frontend & FC always share the exact same SSOT
  const sharedPresetsPath = path.join(rootDir, "shared", "presets.json");
  const fcPresetsPath = path.join(rootDir, "fc", "presets.json");
  if (existsSync(sharedPresetsPath)) {
    writeFileSync(fcPresetsPath, readFileSync(sharedPresetsPath, "utf8"), "utf8");
    console.log("[presets] synced shared/presets.json -> fc/presets.json");
  }
  for (const [slug, files] of Object.entries(digests.repos)) {
    console.log(`[digest] ${slug}: ${Object.keys(files).join(", ")}`);
  }
}

await main();
