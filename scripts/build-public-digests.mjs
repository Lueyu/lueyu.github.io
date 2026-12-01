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

## 3. Core Domain Services (\`server/app/services/\`)
- **Auto Dual-Tier Routing & Streaming**: \`study_routing.py\` (\`study-auto-v2.2\`, cross-role blind eval 19/24), \`llm.py\`, \`llm_stream.py\`, \`llm_endpoint_config.py\`, \`study_chat.py\`, \`study_chat_context.py\`, \`study_teaching.py\`
- **Content-Hash Evidence Search**: \`study_evidence_search.py\` (Recall@8 78%, MRR 0.761), \`study_project_evidence.py\`, \`project_analyzer.py\`, \`project_deep_analysis.py\`, \`project_autopilot_engine.py\`, \`project_claim_registry.py\`
- **Assessment & Learning Loop**: \`assessment_jobs.py\`, \`assessment_worker.py\`, \`assessment_rubric.py\`, \`scorer.py\`, \`llm_judge.py\`, \`competency.py\`, \`learning_loop.py\`, \`retest_targets.py\`, \`planner.py\`, \`followup.py\`
- **Question Generation & Review**: \`question_generation.py\`, \`question_review.py\`, \`bank_practice.py\`, \`bank_review_actions.py\`, \`content_validation.py\`, \`interview_import_text.py\`
- **Podcasts, Memory & Tracing**: \`podcast_content.py\`, \`podcast_voice.py\`, \`podcast_jobs.py\`, \`learning_memory.py\`, \`task_memory.py\`, \`evolution.py\`, \`tracing.py\`, \`workspaces.py\`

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
        signal: AbortSignal.timeout(12000),
      });
      if (res.ok) {
        const text = await res.text();
        if (text && !text.includes("\0")) return text;
      }
    } catch {
      // try next branch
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
  const localCpRoot = "D:\\careerpilot-chat-v1";
  const cpReadme =
    readLocalOptional(path.join(localCpRoot, "README.md")) ??
    (await fetchRawPublic("Lueyu/CareerPilot", "README.md"));
  const cpAutoRouting =
    readLocalOptional(path.join(localCpRoot, "docs", "auto-routing.md")) ??
    (await fetchRawPublic("Lueyu/CareerPilot", "docs/auto-routing.md"));
  const cpStudyAssistant =
    readLocalOptional(path.join(localCpRoot, "docs", "study-assistant.md")) ??
    (await fetchRawPublic("Lueyu/CareerPilot", "docs/study-assistant.md"));

  const sqReadme = await fetchRawPublic("Lueyu/squabble", "README.md");
  const aidrReadme = await fetchRawPublic("rainbow0432-dev/aidr-server", "README.md");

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
