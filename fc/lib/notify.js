"use strict";

const tls = require("node:tls");

function formatTime(ts) {
  return new Date(ts).toLocaleString("zh-CN", { hour12: false, timeZone: "Asia/Shanghai" });
}

async function serverchanPush(title, content) {
  const key = process.env.SERVERCHAN_SENDKEY ?? "";
  const res = await fetch(`https://sctapi.ftqq.com/${encodeURIComponent(key)}.send`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ title: title.slice(0, 32), desp: content.slice(0, 3000) }).toString(),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`serverchan http ${res.status}`);
  const data = await res.json();
  if (data.code !== 0) throw new Error(`serverchan code ${data.code}: ${data.message ?? ""}`);
}

async function pushplusPush(title, content) {
  const token = process.env.PUSHPLUS_TOKEN ?? "";
  const res = await fetch("https://www.pushplus.plus/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, title: title.slice(0, 100), content: content.slice(0, 3000), template: "txt" }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`pushplus http ${res.status}`);
  const data = await res.json();
  if (data.code !== 200) throw new Error(`pushplus code ${data.code}: ${data.msg ?? ""}`);
}

function smtpSend(subject, text) {
  const host = process.env.SMTP_HOST ?? "";
  const port = Number(process.env.SMTP_PORT ?? 465);
  const user = process.env.SMTP_USER ?? "";
  const pass = process.env.SMTP_PASS ?? "";
  const to = process.env.NOTIFY_EMAIL ?? "";
  return new Promise((resolve, reject) => {
    if (!host || !user || !pass || !to) {
      reject(new Error("smtp not configured"));
      return;
    }
    const socket = tls.connect({ host, port, servername: host }, () => {});
    let buffer = "";
    const timer = setTimeout(() => {
      socket.destroy();
      reject(new Error("smtp timeout"));
    }, 20000);
    const fail = (error) => {
      clearTimeout(timer);
      socket.destroy();
      reject(error);
    };
    const sendLine = (line) => socket.write(line + "\r\n");
    const expectCode = (code, next) => {
      pending = { code, next };
    };
    let pending = null;
    socket.setEncoding("utf8");
    socket.on("data", (chunk) => {
      buffer += chunk;
      let index;
      while ((index = buffer.indexOf("\r\n")) !== -1) {
        const line = buffer.slice(0, index);
        buffer = buffer.slice(index + 2);
        if (!pending) continue;
        if (!line.startsWith(String(pending.code))) continue;
        if (line.length > 3 && line[3] === "-") continue;
        const task = pending;
        pending = null;
        if (task.code === 354) {
          const headers = [
            `From: =?UTF-8?B?${Buffer.from("Lueyu Agent").toString("base64")}?= <${user}>`,
            `To: <${to}>`,
            `Subject: =?UTF-8?B?${Buffer.from(subject).toString("base64")}?=`,
            "MIME-Version: 1.0",
            "Content-Type: text/plain; charset=UTF-8",
            "Content-Transfer-Encoding: base64",
            `Date: ${new Date().toUTCString()}`,
            "",
          ].join("\r\n");
          const encoded = Buffer.from(text, "utf8").toString("base64").replace(/(.{76})/g, "$1\r\n");
          socket.write(headers + "\r\n" + encoded + "\r\n.\r\n");
          expectCode(250, () => {
            sendLine("QUIT");
            clearTimeout(timer);
            socket.end();
            resolve("sent");
          });
          continue;
        }
        if (task.next) task.next();
      }
    });
    socket.on("error", fail);
    expectCode(220, () => {
      sendLine("EHLO lueyu-agent");
      expectCode(250, () => {
        sendLine("AUTH LOGIN");
        expectCode(334, () => {
          sendLine(Buffer.from(user).toString("base64"));
          expectCode(334, () => {
            sendLine(Buffer.from(pass).toString("base64"));
            expectCode(235, () => {
              sendLine(`MAIL FROM:<${user}>`);
              expectCode(250, () => {
                sendLine(`RCPT TO:<${to}>`);
                expectCode(250, () => {
                  sendLine("DATA");
                  expectCode(354, () => {});
                });
              });
            });
          });
        });
      });
    });
  });
}

async function notifyNewMessage(record) {
  const title = `新留言 · ${record.name || "访客"}`;
  const content = [
    `时间：${formatTime(record.ts)}`,
    `称呼：${record.name || "（未填）"}`,
    `联系方式：${record.contact || "（未填）"}`,
    `IP 哈希：${record.ipHash}`,
    "",
    record.body,
  ].join("\n");
  const tasks = [];
  if (process.env.SERVERCHAN_SENDKEY) tasks.push(serverchanPush(title, content));
  if (process.env.PUSHPLUS_TOKEN) tasks.push(pushplusPush(title, content));
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.NOTIFY_EMAIL) {
    tasks.push(smtpSend(`【个人网站留言】${record.name || "访客"}`, content));
  }
  if (!tasks.length) throw new Error("no notify channel configured");
  const results = await Promise.allSettled(tasks);
  const errors = results.filter((r) => r.status === "rejected").map((r) => String(r.reason));
  if (errors.length === results.length) throw new Error(`all channels failed: ${errors.join(" | ")}`);
  if (errors.length) console.error(`partial notify failures: ${errors.join(" | ")}`);
}

module.exports = { notifyNewMessage };
