"use strict";

const crypto = require("node:crypto");
const path = require("node:path");

const FC_ROOT = path.resolve(__dirname, "..");

const CHAT_DAILY_LIMIT = Number(process.env.CHAT_DAILY_LIMIT ?? 150);
const MESSAGE_DAILY_LIMIT = Number(process.env.MESSAGE_DAILY_LIMIT ?? 10);
const TOOL_DAILY_LIMIT = Number(process.env.TOOL_DAILY_LIMIT ?? 60);
const GLOBAL_DAILY_LIMIT = Number(process.env.GLOBAL_DAILY_LIMIT ?? 1200);
const GLOBAL_DAILY_TOKEN_BUDGET = Number(process.env.GLOBAL_DAILY_TOKEN_BUDGET ?? 1500000);
const RESPONSE_CACHE_TTL = 15 * 60 * 1000;
const MAX_RESPONSE_CACHE = 80;

const MAX_TOKENS = Number(process.env.MAX_TOKENS ?? 500);
const AGENT_MAX_TOKENS = Number(process.env.AGENT_MAX_TOKENS ?? 1400);
const SMALLTALK_MAX_TOKENS = 260;
const MAX_TOOL_ARGS_CHARS = 4500;
const ALLOWED_ORIGIN_RE = /^https?:\/\/(lueyu\.github\.io|(www\.)?lueyu\.me|localhost:\d+|127\.0\.0\.1:\d+)$/;

const MAX_HISTORY = 20;
const MAX_CONTENT_CHARS = 2000;
const MAX_AGENT_MESSAGES = 30;
const MAX_TOOL_MESSAGES = 20;
const MAX_TOOL_CALLS_PER_MSG = 4;
const MAX_TOOL_RESULT_CHARS = 8000;

const REPO_FILE_CHAR_CAP = 3500;
const LIST_MATCH_CAP = 150;

const MAX_TURN_LIST_CALLS = 2;
const MAX_TURN_READ_CALLS = 4;
const MAX_TURN_TOOL_ROUNDS = 5;
const MAX_TURN_TOOL_STEPS = 10;
const MAX_TURN_TOOL_CHARS = 24000;
const MAX_DIAGRAM_LINES = 80;
const MAX_DIAGRAM_NODES = 32;
const MAX_VISUAL_GUARD_RETRIES = 1;
const MAX_ARCH_LAYERS = 5;
const MAX_ARCH_NODES = 15;
const MAX_OUTPUT_EXTERNAL_CODE_LINES = 35;
const MAX_SMALLTALK_STREAK = 2;

const DEEPSEEK_BASE = (process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com").replace(/\/+$/, "");
const GITHUB_API_BASE = (process.env.GITHUB_API_BASE ?? "https://api.github.com").replace(/\/+$/, "");
const SNAPSHOT_ROOT = path.join(FC_ROOT, "snapshot");

const PROJECT_SLUGS = ["agent-interview", "interviewbuddy", "careerpilot", "aidr", "squabble"];
const REPO_SLUGS = ["interviewbuddy", "agent-interview", "careerpilot", "aidr", "squabble"];

function corsHeaders(req) {
  const origin = req.headers.origin ?? "";
  const headers = {
    "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,x-admin-token",
    Vary: "Origin",
  };
  if (origin) {
    let originHost = "";
    try {
      originHost = new URL(origin).host;
    } catch {
      originHost = "";
    }
    const host = req.headers.host ?? "";
    if (ALLOWED_ORIGIN_RE.test(origin) || (originHost !== "" && originHost === host)) {
      headers["Access-Control-Allow-Origin"] = origin;
    }
  }
  return headers;
}

function sendJson(response, status, data, cors) {
  const body = JSON.stringify(data);
  response.setStatusCode(status);
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  for (const name of Object.keys(cors)) {
    response.setHeader(name, cors[name]);
  }
  response.send(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > 1024 * 1024) {
        reject(new Error("body too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function clientIp(req) {
  const xff = req.headers["x-forwarded-for"];
  if (typeof xff === "string" && xff) return xff.split(",")[0].trim();
  return "unknown";
}

async function ipHashPrefix(ip) {
  return crypto.createHash("sha256").update(ip).digest("hex").slice(0, 12);
}

const buckets = new Map();

function today() {
  return new Date().toISOString().slice(0, 10);
}

function consume(key, limit) {
  const day = today();
  if (buckets.size > 10000) {
    for (const [k, b] of buckets) {
      if (b.day !== day) buckets.delete(k);
    }
  }
  let bucket = buckets.get(key);
  if (!bucket || bucket.day !== day) {
    bucket = { day, used: 0 };
    buckets.set(key, bucket);
  }
  if (bucket.used >= limit) return false;
  bucket.used += 1;
  return true;
}

function remaining(key, limit) {
  const bucket = buckets.get(key);
  if (!bucket || bucket.day !== today()) return limit;
  return Math.max(0, limit - bucket.used);
}

function cleanText(value, max) {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max) : "";
}

function cleanAgentText(value, max) {
  return typeof value === "string"
    ? value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim().slice(0, max)
    : "";
}

function normalizeHistory(input) {
  if (!Array.isArray(input)) return null;
  const out = [];
  for (const raw of input) {
    if (!raw || typeof raw !== "object") return null;
    const role = raw.role;
    const content = raw.content;
    if (role !== "user" && role !== "assistant") return null;
    if (typeof content !== "string") return null;
    const trimmed = content.trim();
    if (!trimmed || trimmed.length > MAX_CONTENT_CHARS) return null;
    out.push({ role, content: trimmed });
  }
  return out.slice(-MAX_HISTORY);
}

module.exports = {
  FC_ROOT,
  CHAT_DAILY_LIMIT,
  MESSAGE_DAILY_LIMIT,
  TOOL_DAILY_LIMIT,
  GLOBAL_DAILY_LIMIT,
  GLOBAL_DAILY_TOKEN_BUDGET,
  RESPONSE_CACHE_TTL,
  MAX_RESPONSE_CACHE,
  MAX_TOKENS,
  AGENT_MAX_TOKENS,
  SMALLTALK_MAX_TOKENS,
  MAX_TOOL_ARGS_CHARS,
  MAX_HISTORY,
  MAX_CONTENT_CHARS,
  MAX_AGENT_MESSAGES,
  MAX_TOOL_MESSAGES,
  MAX_TOOL_CALLS_PER_MSG,
  MAX_TOOL_RESULT_CHARS,
  REPO_FILE_CHAR_CAP,
  LIST_MATCH_CAP,
  MAX_TURN_LIST_CALLS,
  MAX_TURN_READ_CALLS,
  MAX_TURN_TOOL_ROUNDS,
  MAX_TURN_TOOL_STEPS,
  MAX_TURN_TOOL_CHARS,
  MAX_DIAGRAM_LINES,
  MAX_DIAGRAM_NODES,
  MAX_VISUAL_GUARD_RETRIES,
  MAX_ARCH_LAYERS,
  MAX_ARCH_NODES,
  MAX_OUTPUT_EXTERNAL_CODE_LINES,
  MAX_SMALLTALK_STREAK,
  DEEPSEEK_BASE,
  GITHUB_API_BASE,
  SNAPSHOT_ROOT,
  PROJECT_SLUGS,
  REPO_SLUGS,
  corsHeaders,
  sendJson,
  readBody,
  clientIp,
  ipHashPrefix,
  today,
  consume,
  remaining,
  cleanText,
  cleanAgentText,
  normalizeHistory,
};
