import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { Readable } from "node:stream";
import test from "node:test";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const reqFromTests = createRequire(import.meta.url);
const fcModule = reqFromTests("../fc/index.js");

const agentPath = fileURLToPath(new URL("../src/lib/agent.ts", import.meta.url));
const agentSrc = readFileSync(agentPath, "utf8").replace(
  "import.meta.env?.VITE_AGENT_API_URL",
  "undefined",
);
const { outputText: agentJs } = ts.transpileModule(agentSrc, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const agentMod = await import(
  `data:text/javascript;base64,${Buffer.from(agentJs, "utf8").toString("base64")}`
);

async function invokeFcMessage(payload, ip = "203.0.113.10") {
  const raw = typeof payload === "string" ? payload : JSON.stringify(payload);
  const req = Readable.from([Buffer.from(raw, "utf8")]);
  req.method = "POST";
  req.url = "/api/message";
  req.headers = {
    "content-type": "application/json",
    origin: "https://lueyu.github.io",
    "x-forwarded-for": ip,
  };

  let statusCode = 0;
  const headers = {};
  let bodyText = "";
  const response = {
    setStatusCode(code) {
      statusCode = code;
    },
    setHeader(name, value) {
      headers[name] = String(value);
    },
    send(chunk) {
      bodyText += String(chunk ?? "");
    },
  };

  await fcModule.handler(req, response);
  return { statusCode, headers, json: bodyText ? JSON.parse(bodyText) : null };
}

test("fc POST /api/message accepts short non-empty messages like '123' and rejects empty bodies", async () => {
  const savedEnv = {
    SERVERCHAN_SENDKEY: process.env.SERVERCHAN_SENDKEY,
    PUSHPLUS_TOKEN: process.env.PUSHPLUS_TOKEN,
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_USER: process.env.SMTP_USER,
    SMTP_PASS: process.env.SMTP_PASS,
    NOTIFY_EMAIL: process.env.NOTIFY_EMAIL,
  };
  const origFetch = globalThis.fetch;
  const delivered = [];

  process.env.SERVERCHAN_SENDKEY = "test-sendkey";
  delete process.env.PUSHPLUS_TOKEN;
  delete process.env.SMTP_HOST;
  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASS;
  delete process.env.NOTIFY_EMAIL;

  globalThis.fetch = async (url, init) => {
    delivered.push({ url: String(url), body: String(init?.body ?? "") });
    return new Response(JSON.stringify({ code: 0 }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  try {
    const shortRes = await invokeFcMessage({ name: "", contact: "", body: "123" }, "203.0.113.11");
    assert.equal(shortRes.statusCode, 200);
    assert.deepEqual(shortRes.json, { ok: true });
    assert.equal(delivered.length, 1);
    assert.match(decodeURIComponent(delivered[0].body), /123/);

    const singleCharRes = await invokeFcMessage({ name: "访客", contact: "", body: "好" }, "203.0.113.12");
    assert.equal(singleCharRes.statusCode, 200);
    assert.deepEqual(singleCharRes.json, { ok: true });
    assert.equal(delivered.length, 2);

    const emptyRes = await invokeFcMessage({ name: "", contact: "", body: "   " }, "203.0.113.13");
    assert.equal(emptyRes.statusCode, 400);
    assert.deepEqual(emptyRes.json, { error: "message empty" });
    assert.equal(delivered.length, 2);
  } finally {
    globalThis.fetch = origFetch;
    for (const [key, val] of Object.entries(savedEnv)) {
      if (val === undefined) delete process.env[key];
      else process.env[key] = val;
    }
  }
});

test("leaveMessage maps message-specific HTTP errors accurately instead of chat length errors", async () => {
  const origFetch = globalThis.fetch;
  const cases = [
    {
      status: 400,
      body: { error: "message too short" },
      expectMatch: /太短/,
      forbidMatch: /有点长/,
    },
    {
      status: 400,
      body: { error: "message empty" },
      expectMatch: /写点内容/,
      forbidMatch: /有点长/,
    },
    {
      status: 400,
      body: { error: "invalid body" },
      expectMatch: /格式/,
      forbidMatch: /有点长/,
    },
    {
      status: 429,
      body: { error: "daily limit reached" },
      expectMatch: /留言次数/,
      forbidMatch: /对话次数/,
    },
    {
      status: 502,
      body: { error: "delivery failure" },
      expectMatch: /发送失败/,
      forbidMatch: /重试/,
    },
  ];

  try {
    for (const c of cases) {
      globalThis.fetch = async () =>
        new Response(JSON.stringify(c.body), {
          status: c.status,
          headers: { "Content-Type": "application/json" },
        });
      await assert.rejects(
        () => agentMod.leaveMessage({ name: "", contact: "", body: "123" }),
        (err) => {
          assert.equal(err.status, c.status);
          assert.match(err.message, c.expectMatch);
          assert.doesNotMatch(err.message, c.forbidMatch);
          return true;
        },
      );
    }

    globalThis.fetch = async () =>
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    await agentMod.leaveMessage({ name: "", contact: "", body: "123" });
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("fc corsHeaders allows lueyu.github.io, lueyu.me, www.lueyu.me and rejects lookalike origins", () => {
  const { corsHeaders } = reqFromTests("../fc/lib/config.js");

  for (const origin of [
    "https://lueyu.github.io",
    "https://lueyu.me",
    "https://www.lueyu.me",
    "http://localhost:5173",
  ]) {
    const headers = corsHeaders({ headers: { origin, host: "example.fcapp.run" } });
    assert.equal(headers["Access-Control-Allow-Origin"], origin, `should allow ${origin}`);
  }

  for (const origin of [
    "https://evil-lueyu.me",
    "https://lueyu.me.evil.com",
    "https://sub.lueyu.me",
    "https://lueyuXme",
  ]) {
    const headers = corsHeaders({ headers: { origin, host: "example.fcapp.run" } });
    assert.equal(headers["Access-Control-Allow-Origin"], undefined, `should reject ${origin}`);
  }
});
