import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(__dirname, "..", "..", "..");
export const DEFAULT_SPEND_LOG = path.join(REPO_ROOT, "docs", "eval", "spend-ledger.jsonl");
export const DEFAULT_LEDGER_PATH = path.join(REPO_ROOT, "docs", "eval", "ledger.jsonl");
export const DEFAULT_DAILY_MAX_COST_CNY = 50.0;

/**
 * Conservative per-1M-token pricing table (CNY) so cost accounting never underestimates.
 */
const MODEL_PRICE_CNY_PER_1M = {
  "deepseek-chat": { input: 2.0, cacheHit: 0.2, output: 3.0 },
  "deepseek-v4-flash": { input: 0.6, cacheHit: 0.1, output: 2.0 },
  "deepseek-v4-pro": { input: 2.5, cacheHit: 0.3, output: 8.0 },
  "deepseek-reasoner": { input: 4.0, cacheHit: 1.0, output: 16.0 },
  "qwen4-max": { input: 2.5, cacheHit: 0.5, output: 10.0 },
  default: { input: 2.5, cacheHit: 0.5, output: 10.0 },
};

export function parseEnvFile(filePath) {
  const out = {};
  if (!filePath || !fs.existsSync(filePath)) return out;
  const raw = fs.readFileSync(filePath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key && val) out[key] = val;
  }
  return out;
}

/**
 * Load runtime credentials strictly in memory without ever printing secret values.
 */
export function loadEvalSecrets() {
  const workerDevVars = parseEnvFile(path.join(REPO_ROOT, "worker", ".dev.vars"));
  const localEvalEnv = parseEnvFile(path.join(REPO_ROOT, ".eval-secrets.local.env"));
  const siblingRsiEnv = parseEnvFile(
    process.env.EVAL_SHARED_SECRETS_FILE || "d:\\agent-interview\\personal\\rsi-secrets.local.env",
  );
  const serverEnv = parseEnvFile("d:\\agent-interview\\server\\.env");

  const rawDsKey =
    process.env.DEEPSEEK_API_KEY || localEvalEnv.DEEPSEEK_API_KEY || workerDevVars.DEEPSEEK_API_KEY || "";
  const isPlaceholderKey = /^sk-fake|^placeholder|^test-key/i.test(rawDsKey);
  const directDeepseekKey = isPlaceholderKey ? "" : rawDsKey;
  const deepseekBaseUrl = (
    process.env.DEEPSEEK_BASE_URL ||
    localEvalEnv.DEEPSEEK_BASE_URL ||
    "https://api.deepseek.com"
  ).replace(/\/+$/, "");

  const githubToken = process.env.GITHUB_TOKEN || localEvalEnv.GITHUB_TOKEN || serverEnv.GITHUB_TOKEN || "";

  const simBaseUrl = (
    process.env.EVAL_SIM_BASE_URL ||
    process.env.LLM_BASE_URL ||
    localEvalEnv.LLM_BASE_URL ||
    siblingRsiEnv.LLM_BASE_URL ||
    deepseekBaseUrl
  ).replace(/\/+$/, "");
  const simApiKey =
    process.env.EVAL_SIM_API_KEY ||
    process.env.LLM_API_KEY ||
    localEvalEnv.LLM_API_KEY ||
    siblingRsiEnv.LLM_API_KEY ||
    directDeepseekKey;
  const simModel =
    process.env.EVAL_SIM_MODEL ||
    process.env.LLM_MODEL ||
    localEvalEnv.LLM_MODEL ||
    siblingRsiEnv.LLM_MODEL ||
    "deepseek-chat";

  const judgeBaseUrl = (
    process.env.EVAL_JUDGE_BASE_URL ||
    process.env.RSI_JUDGE_BASE_URL ||
    localEvalEnv.RSI_JUDGE_BASE_URL ||
    siblingRsiEnv.RSI_JUDGE_BASE_URL ||
    simBaseUrl
  ).replace(/\/+$/, "");
  const judgeApiKey =
    process.env.EVAL_JUDGE_API_KEY ||
    process.env.RSI_JUDGE_API_KEY ||
    localEvalEnv.RSI_JUDGE_API_KEY ||
    siblingRsiEnv.RSI_JUDGE_API_KEY ||
    simApiKey;
  const judgeModel =
    process.env.EVAL_JUDGE_MODEL ||
    process.env.RSI_JUDGE_MODEL ||
    localEvalEnv.RSI_JUDGE_MODEL ||
    siblingRsiEnv.RSI_JUDGE_MODEL ||
    "qwen4-max";

  const agentModel = process.env.EVAL_AGENT_MODEL || (directDeepseekKey ? "deepseek-chat" : simModel);
  const deepseekApiKey = directDeepseekKey || simApiKey;

  return {
    deepseekApiKey,
    deepseekBaseUrl: directDeepseekKey ? deepseekBaseUrl : simBaseUrl,
    usesGatewayProxy: !directDeepseekKey && Boolean(simApiKey),
    agentModel,
    githubToken,
    judge: { baseUrl: judgeBaseUrl, apiKey: judgeApiKey, model: judgeModel },
    simulator: { baseUrl: simBaseUrl, apiKey: simApiKey, model: simModel },
  };
}

/**
 * When local fc/index.js targets OpenAI-compatible gateway models (e.g. deepseek-v4-flash)
 * without mutating production fc/ code, transparently rewrite model="deepseek-chat" on loopback.
 */
export async function startAgentLlmProxyIfNeeded(secrets) {
  if (!secrets.usesGatewayProxy) {
    return {
      baseUrl: secrets.deepseekBaseUrl,
      apiKey: secrets.deepseekApiKey,
      agentModel: secrets.agentModel,
      close: async () => {},
    };
  }
  const upstreamUrl = `${secrets.deepseekBaseUrl.replace(/\/+$/, "")}/chat/completions`;
  const targetModel = secrets.agentModel || "deepseek-v4-flash";

  const server = http.createServer(async (req, res) => {
    try {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const bodyStr = Buffer.concat(chunks).toString("utf8");
      const body = JSON.parse(bodyStr || "{}");
      body.model = targetModel;
      if (!body.thinking) body.thinking = { type: "disabled" };

      const upstreamRes = await fetch(upstreamUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${secrets.deepseekApiKey}`,
        },
        body: JSON.stringify(body),
      });
      res.writeHead(upstreamRes.status, {
        "Content-Type": upstreamRes.headers.get("content-type") || "application/json",
      });
      if (upstreamRes.body) {
        const reader = upstreamRes.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          res.write(Buffer.from(value));
        }
        res.end();
      } else {
        res.end(await upstreamRes.text());
      }
    } catch (err) {
      if (!res.headersSent) {
        res.writeHead(502, { "Content-Type": "application/json" });
      }
      res.end(JSON.stringify({ error: { message: String(err?.message || err) } }));
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    apiKey: secrets.deepseekApiKey,
    agentModel: targetModel,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

export function estimateCostCny(model, usage) {
  if (!usage || typeof usage !== "object") return 0;
  const key = String(model || "").toLowerCase();
  const pricing = MODEL_PRICE_CNY_PER_1M[key] || MODEL_PRICE_CNY_PER_1M.default;
  const prompt = Math.max(0, Number(usage.prompt_tokens ?? 0) || 0);
  const cacheHit = Math.min(prompt, Math.max(0, Number(usage.cache_hit_tokens ?? usage.prompt_cache_hit_tokens ?? 0) || 0));
  const cacheMiss = Math.max(0, prompt - cacheHit);
  const completion = Math.max(0, Number(usage.completion_tokens ?? 0) || 0);
  const cny =
    (cacheMiss * pricing.input + cacheHit * pricing.cacheHit + completion * pricing.output) / 1_000_000;
  return Math.round(cny * 1_000_000) / 1_000_000;
}

export function utc8DayString(date = new Date()) {
  const shifted = new Date(date.getTime() + 8 * 60 * 60 * 1000);
  return shifted.toISOString().slice(0, 10);
}

export function loadDailySpendCny(spendLogPath = DEFAULT_SPEND_LOG) {
  if (!fs.existsSync(spendLogPath)) return 0;
  const today = utc8DayString();
  let total = 0;
  for (const line of fs.readFileSync(spendLogPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const row = JSON.parse(trimmed);
      if (row.day_utc8 === today) total += Math.max(0, Number(row.cost_cny || 0));
    } catch {
      // ignore malformed line
    }
  }
  return Math.round(total * 1_000_000) / 1_000_000;
}

export function recordSpendCny(costCny, meta = {}, spendLogPath = DEFAULT_SPEND_LOG) {
  if (!Number.isFinite(costCny) || costCny <= 0) return;
  fs.mkdirSync(path.dirname(spendLogPath), { recursive: true });
  const entry = {
    ts: new Date().toISOString(),
    day_utc8: utc8DayString(),
    cost_cny: Math.round(costCny * 1_000_000) / 1_000_000,
    ...meta,
  };
  fs.appendFileSync(spendLogPath, `${JSON.stringify(entry)}\n`, "utf8");
}

/**
 * Call an OpenAI-compatible Chat Completions endpoint (for Judge or Persona Simulator).
 */
export async function callChatJson({ baseUrl, apiKey, model, messages, temperature = 0.2, maxTokens = 800, timeoutMs = 45000 }) {
  if (!apiKey) throw new Error(`Missing API key for model ${model}`);
  const endpoint = baseUrl.endsWith("/chat/completions") ? baseUrl : `${baseUrl}/chat/completions`;
  let lastErr = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          thinking: { type: "disabled" },
          messages,
          temperature,
          max_tokens: maxTokens,
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if ((res.status === 429 || res.status >= 500) && attempt < 2) {
        await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
        continue;
      }
      if (!res.ok) {
        const bodySnippet = (await res.text().catch(() => "")).slice(0, 200);
        throw new Error(`HTTP ${res.status} from ${model}: ${bodySnippet}`);
      }
      const data = await res.json();
      const text = String(data.choices?.[0]?.message?.content ?? "").trim();
      const rawUsage = data.usage || {};
      const usage = {
        prompt_tokens: Number(rawUsage.prompt_tokens ?? 0) || 0,
        completion_tokens: Number(rawUsage.completion_tokens ?? 0) || 0,
        total_tokens: Number(rawUsage.total_tokens ?? 0) || 0,
        cache_hit_tokens: Number(rawUsage.prompt_cache_hit_tokens ?? rawUsage.prompt_tokens_details?.cached_tokens ?? 0) || 0,
      };
      const costCny = estimateCostCny(model, usage);
      return { text, usage, costCny, model };
    } catch (err) {
      lastErr = err;
      if (attempt < 2) await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    }
  }
  throw lastErr || new Error(`LLM call failed for ${model}`);
}

export function extractFirstJsonObject(raw) {
  const s = String(raw || "").trim();
  const fenced = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : s;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch {
    return null;
  }
}
