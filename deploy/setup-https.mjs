// 全自动 HTTPS：Let's Encrypt (ACME DNS-01) + 阿里云云解析 + OSS PutCname 证书绑定。
// 支持 --if-expiring=30（若线上证书覆盖全部域名且剩余有效期 >= 30 天则直接跳过，适合 GitHub Actions 每月自动续期）。
import dns from "node:dns/promises";
import tls from "node:tls";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import acme from "acme-client";
import {
  BUCKET,
  DEPLOY_DIR,
  DOMAINS,
  ROOT_DOMAIN,
  createDnsClient,
  createOssClient,
  recordRR,
  toRR,
} from "./common.mjs";

const CERTS_DIR = path.join(DEPLOY_DIR, "certs");
const USE_STAGING = process.env.ACME_STAGING === "1";
const log = (m) => console.log(`[https] ${m}`);

function parseIfExpiringDays() {
  const arg = process.argv.find((a) => a.startsWith("--if-expiring"));
  if (!arg) return null;
  const [, raw] = arg.split("=");
  const days = Number(raw || 30);
  return Number.isFinite(days) && days > 0 ? days : 30;
}

async function inspectLiveCert(hostname) {
  return new Promise((resolve) => {
    const socket = tls.connect(
      { host: hostname, port: 443, servername: hostname, rejectUnauthorized: false, timeout: 10000 },
      () => {
        const cert = socket.getPeerCertificate();
        const authorized = socket.authorized;
        socket.end();
        if (!cert || !cert.valid_to) {
          resolve(null);
          return;
        }
        const expiresAt = new Date(cert.valid_to);
        const daysLeft = (expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
        const sanRaw = String(cert.subjectaltname || "");
        const sans = sanRaw
          .split(",")
          .map((s) => s.trim().replace(/^DNS:/i, "").toLowerCase())
          .filter(Boolean);
        resolve({ authorized, expiresAt, daysLeft, sans });
      },
    );
    socket.on("error", () => resolve(null));
    socket.on("timeout", () => {
      socket.destroy();
      resolve(null);
    });
  });
}

async function getAccountKey() {
  const keyPath = path.join(DEPLOY_DIR, ".acme-account-key.pem");
  try {
    const existing = await readFile(keyPath);
    log("复用本地 ACME 账户密钥");
    return existing;
  } catch {
    const key = await acme.crypto.createPrivateKey(2048);
    try {
      await writeFile(keyPath, key, { mode: 0o600 });
    } catch {
      // CI 无持久化需求时忽略写入失败
    }
    log("已生成新 ACME 账户密钥");
    return key;
  }
}

async function waitTxtReady(fqdn, expectValue) {
  const resolver = new dns.Resolver();
  resolver.setServers(["223.5.5.5", "223.6.6.6", "8.8.8.8"]);
  for (let i = 0; i < 24; i += 1) {
    try {
      const records = await resolver.resolveTxt(fqdn);
      if (records.flat().join("").includes(expectValue)) {
        await new Promise((r) => setTimeout(r, 5000));
        return;
      }
    } catch {
      // 未就绪
    }
    await new Promise((r) => setTimeout(r, 5000));
  }
  throw new Error(`等待 ${fqdn} TXT 生效超时`);
}

async function bindCertificate(oss, domain, fullchainPem, privateKeyPem) {
  const params = oss._bucketRequestParams("POST", BUCKET, { cname: "", comp: "add" }, {});
  params.content =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    "<BucketCnameConfiguration><Cname>" +
    `<Domain>${domain}</Domain>` +
    "<CertificateConfiguration>" +
    `<Certificate>${fullchainPem}</Certificate>` +
    `<PrivateKey>${privateKeyPem}</PrivateKey>` +
    "<Force>true</Force>" +
    "</CertificateConfiguration></Cname></BucketCnameConfiguration>";
  params.mime = "xml";
  params.successStatuses = [200];
  return oss.request(params);
}

async function main() {
  const minDays = parseIfExpiringDays();
  if (minDays !== null) {
    const live = await inspectLiveCert(DOMAINS[0]);
    const coversAll =
      live && DOMAINS.every((d) => live.sans.includes(d.toLowerCase()));
    if (live && live.authorized && coversAll && live.daysLeft >= minDays) {
      log(
        `当前线上证书有效（覆盖 ${DOMAINS.join("、")}，剩余 ${live.daysLeft.toFixed(1)} 天 >= ${minDays} 天），无需续签。`,
      );
      return;
    }
    log(
      live
        ? `线上证书需要签发/续签（authorized=${live.authorized}, daysLeft=${live.daysLeft.toFixed(1)}, sans=${live.sans.join(",")}）`
        : `未检测到 ${DOMAINS[0]} 现有有效 HTTPS 证书，开始签发...`,
    );
  }

  const oss = createOssClient();
  const dnsCtx = createDnsClient();
  const recordIds = new Map();

  async function challengeCreate(authz, challenge, keyAuthorization) {
    if (challenge.type !== "dns-01") throw new Error(`仅支持 dns-01，收到 ${challenge.type}`);
    const domain = authz.identifier.value;
    const baseRR = toRR(domain);
    const rr = `_acme-challenge${baseRR === "@" ? "" : "." + baseRR}`;

    // 清理可能残留的旧 TXT
    const existing = await dnsCtx.client.describeDomainRecords(
      new dnsCtx.DescribeDomainRecordsRequest({
        domainName: ROOT_DOMAIN,
        RRKeyWord: rr,
        searchMode: "EXACT",
      }),
    );
    for (const rec of existing.body.domainRecords?.record || []) {
      if (recordRR(rec) === rr && rec.type === "TXT") {
        await dnsCtx.client.deleteDomainRecord(
          new dnsCtx.DeleteDomainRecordRequest({ recordId: rec.recordId }),
        );
      }
    }

    const res = await dnsCtx.client.addDomainRecord(
      new dnsCtx.AddDomainRecordRequest({
        domainName: ROOT_DOMAIN,
        RR: rr,
        type: "TXT",
        value: keyAuthorization,
        TTL: 600,
      }),
    );
    recordIds.set(domain, res.body.recordId);
    log(`已添加验证 TXT ${rr}，等待 DNS 生效...`);
    await waitTxtReady(`${rr}.${ROOT_DOMAIN}`, keyAuthorization);
    log(`${domain} 验证 TXT 已生效`);
  }

  async function challengeRemove(authz) {
    const domain = authz.identifier.value;
    const recordId = recordIds.get(domain);
    if (recordId) {
      await dnsCtx.client.deleteDomainRecord(
        new dnsCtx.DeleteDomainRecordRequest({ recordId }),
      );
      recordIds.delete(domain);
      log(`已清理 ${domain} 的验证 TXT`);
    }
  }

  const accountKey = await getAccountKey();
  const client = new acme.Client({
    directoryUrl: USE_STAGING
      ? acme.directory.letsencrypt.staging
      : acme.directory.letsencrypt.production,
    accountKey,
  });

  const [keyPem, csrPem] = await acme.crypto.createCsr({
    commonName: DOMAINS[0],
    altNames: DOMAINS,
    keySize: 2048,
  });

  log(`向 Let's Encrypt (${USE_STAGING ? "staging" : "production"}) 申请 SAN 证书：${DOMAINS.join("、")}`);
  const fullchain = await client.auto({
    csr: csrPem,
    challengeCreateFn: challengeCreate,
    challengeRemoveFn: challengeRemove,
    challengePriority: ["dns-01"],
    skipChallengeVerification: true,
    termsOfServiceAgreed: true,
    email: process.env.ALI_CERT_EMAIL || undefined,
  });
  const leaf = acme.crypto.splitPemChain(fullchain)[0];
  log("证书签发成功");

  try {
    await mkdir(CERTS_DIR, { recursive: true });
    await writeFile(path.join(CERTS_DIR, "fullchain.pem"), fullchain, { mode: 0o600 });
    await writeFile(path.join(CERTS_DIR, "private-key.pem"), keyPem, { mode: 0o600 });
    await writeFile(path.join(CERTS_DIR, "certificate.pem"), leaf, { mode: 0o600 });
  } catch {
    // CI 临时目录不影响远端绑定
  }

  for (const domain of DOMAINS) {
    await bindCertificate(oss, domain, fullchain, keyPem);
    log(`已通过 PutCname 为 ${domain} 绑定证书`);
  }

  const info = acme.crypto.readCertificateInfo(fullchain);
  log(`完成，证书有效期至 ${info.notAfter.toISOString()}`);
}

main().catch((err) => {
  console.error("[https ERROR]", err.code || err.name, err.message);
  process.exit(1);
});
