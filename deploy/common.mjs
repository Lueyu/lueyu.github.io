import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import OSS from "ali-oss";

const require = createRequire(import.meta.url);
const AlidnsPkg = require("@alicloud/alidns20150109");
const OpenApiCore = require("@alicloud/openapi-core");

export const DEPLOY_DIR = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(DEPLOY_DIR, "..");
export const DIST_DIR = path.join(REPO_ROOT, "dist");

function loadLocalEnvFile(filePath) {
  if (!existsSync(filePath)) return;
  const lines = readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

loadLocalEnvFile(path.join(DEPLOY_DIR, ".ali-env"));

export const REGION = process.env.ALI_REGION || "oss-cn-hongkong";
export const BUCKET = process.env.ALI_BUCKET || "lueyu-me-hk";
export const ROOT_DOMAIN = process.env.ALI_ROOT_DOMAIN || "lueyu.me";
export const DOMAINS = (process.env.ALI_DOMAINS || "lueyu.me,www.lueyu.me")
  .split(",")
  .map((d) => d.trim())
  .filter(Boolean);
export const CNAME_TARGET = `${BUCKET}.${REGION}.aliyuncs.com`;

export function requireAliCredentials() {
  const accessKeyId = process.env.ALI_ACCESS_KEY_ID;
  const accessKeySecret = process.env.ALI_ACCESS_KEY_SECRET;
  if (!accessKeyId || !accessKeySecret) {
    console.error("[ERROR] 缺少凭证：请设置环境变量 ALI_ACCESS_KEY_ID 和 ALI_ACCESS_KEY_SECRET（或本地放置 deploy/.ali-env）。");
    process.exit(1);
  }
  return { accessKeyId, accessKeySecret };
}

export function createOssClient() {
  const { accessKeyId, accessKeySecret } = requireAliCredentials();
  return new OSS({
    region: REGION,
    accessKeyId,
    accessKeySecret,
    bucket: BUCKET,
    secure: true,
    timeout: 600000,
  });
}

export function createDnsClient() {
  const { accessKeyId, accessKeySecret } = requireAliCredentials();
  const AlidnsClient = AlidnsPkg.default || AlidnsPkg;
  const Config = OpenApiCore.$OpenApiUtil?.Config || OpenApiCore.Config;
  return {
    client: new AlidnsClient(
      new Config({
        accessKeyId,
        accessKeySecret,
        endpoint: "alidns.cn-hangzhou.aliyuncs.com",
      }),
    ),
    AddDomainRecordRequest: AlidnsPkg.AddDomainRecordRequest,
    DeleteDomainRecordRequest: AlidnsPkg.DeleteDomainRecordRequest,
    DescribeDomainRecordsRequest: AlidnsPkg.DescribeDomainRecordsRequest,
  };
}

export function toRR(domain) {
  if (domain === ROOT_DOMAIN) return "@";
  if (domain.endsWith(`.${ROOT_DOMAIN}`)) {
    return domain.slice(0, -`.${ROOT_DOMAIN}`.length);
  }
  throw new Error(`域名 ${domain} 不属于根域 ${ROOT_DOMAIN}`);
}

export function recordRR(rec) {
  return rec.RR ?? rec.rR ?? "";
}
