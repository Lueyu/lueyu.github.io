// 将 ../dist 同步到阿里云香港 OSS 静态网站桶（支持子目录 index.html，安全缓存策略，先传资源后传 HTML/SW）。
import { readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { BUCKET, CNAME_TARGET, DIST_DIR, REGION, createOssClient } from "./common.mjs";

const SKIP_PRUNE = process.argv.includes("--no-prune");
const CONCURRENCY = Number(process.env.OSS_UPLOAD_CONCURRENCY || 8);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".pdf": "application/pdf",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

const log = (step, msg) => console.log(`[oss-sync ${step}] ${msg}`);

async function collectFiles(dir, base = dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(full, base)));
    } else {
      files.push([full, path.relative(base, full).split(path.sep).join("/")]);
    }
  }
  return files;
}

function cacheControlFor(objectName) {
  if (objectName.endsWith(".html") || objectName === "sw.js") {
    return "public, max-age=0, must-revalidate";
  }
  if (objectName.startsWith("assets/")) {
    return "public, max-age=31536000, immutable";
  }
  if (objectName.startsWith("fonts/")) {
    return "public, max-age=604800";
  }
  return "public, max-age=86400";
}

async function disablePublicAccessBlock(client) {
  const params = client._bucketRequestParams("PUT", BUCKET, "publicAccessBlock", {});
  params.content =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    "<PublicAccessBlockConfiguration><BlockPublicAccess>false</BlockPublicAccess></PublicAccessBlockConfiguration>";
  params.mime = "xml";
  params.successStatuses = [200];
  return client.request(params);
}

// 显式开启 SupportSubDir=true + Type=0，使 /blog/ 返回 200 (blog/index.html)、/blog 302 到 /blog/，与 GitHub Pages 路由行为一致
async function configureStaticWebsite(client) {
  const params = client._bucketRequestParams("PUT", BUCKET, "website", {});
  params.content =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    "<WebsiteConfiguration>\n" +
    "  <IndexDocument>\n" +
    "    <Suffix>index.html</Suffix>\n" +
    "    <SupportSubDir>true</SupportSubDir>\n" +
    "    <Type>0</Type>\n" +
    "  </IndexDocument>\n" +
    "  <ErrorDocument>\n" +
    "    <Key>404.html</Key>\n" +
    "    <HttpStatus>404</HttpStatus>\n" +
    "  </ErrorDocument>\n" +
    "</WebsiteConfiguration>";
  params.mime = "xml";
  params.successStatuses = [200];
  return client.request(params);
}

async function uploadBatch(client, items, concurrency) {
  let cursor = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (cursor < items.length) {
      const idx = cursor++;
      const [absPath, objectName] = items[idx];
      const ext = path.extname(absPath).toLowerCase();
      const mime = MIME[ext] || "application/octet-stream";
      const cacheControl = cacheControlFor(objectName);
      await client.put(objectName, absPath, {
        mime,
        headers: { "Cache-Control": cacheControl },
      });
    }
  });
  await Promise.all(workers);
}

async function listAllObjects(client) {
  const names = [];
  let marker = undefined;
  while (true) {
    const res = await client.list({ "max-keys": 1000, marker });
    for (const obj of res.objects || []) {
      names.push(obj.name);
    }
    if (!res.isTruncated) break;
    marker = res.nextMarker;
  }
  return names;
}

async function main() {
  if (!existsSync(path.join(DIST_DIR, "index.html"))) {
    throw new Error(`找不到 ${path.join(DIST_DIR, "index.html")}，请先运行 npm run build。`);
  }

  const files = await collectFiles(DIST_DIR);
  if (files.length < 5) {
    throw new Error(`dist 文件数异常（仅 ${files.length} 个），中止同步以防误清线上桶。`);
  }

  const client = createOssClient();

  log("1/5", `检查 Bucket ${BUCKET}（${REGION}）...`);
  try {
    await client.getBucketInfo(BUCKET);
    log("1/5", "Bucket 已存在，复用。");
  } catch (err) {
    if (err.code !== "NoSuchBucket") throw err;
    log("1/5", "Bucket 不存在，开始创建（Standard + public-read）...");
    await client.putBucket(BUCKET, { acl: "public-read" });
  }

  log("2/5", "确保公共读与静态网站子目录索引配置（SupportSubDir=true）...");
  await disablePublicAccessBlock(client);
  await client.putBucketACL(BUCKET, "public-read");
  await configureStaticWebsite(client);

  const entryFiles = [];
  const assetFiles = [];
  for (const item of files) {
    const [, objectName] = item;
    if (objectName.endsWith(".html") || objectName === "sw.js") {
      entryFiles.push(item);
    } else {
      assetFiles.push(item);
    }
  }

  log("3/5", `先上传 ${assetFiles.length} 个静态资源（并发 ${CONCURRENCY}）...`);
  await uploadBatch(client, assetFiles, CONCURRENCY);

  log("4/5", `后上传 ${entryFiles.length} 个 HTML 入口与 sw.js...`);
  await uploadBatch(client, entryFiles, CONCURRENCY);

  if (SKIP_PRUNE) {
    log("5/5", "已传 --no-prune，跳过清理过期对象。");
  } else {
    const keepSet = new Set(files.map(([, name]) => name));
    const existing = await listAllObjects(client);
    const stale = existing.filter((name) => !keepSet.has(name));
    if (stale.length === 0) {
      log("5/5", "无过期对象需要清理。");
    } else {
      log("5/5", `清理 ${stale.length} 个过期对象...`);
      for (let i = 0; i < stale.length; i += 500) {
        await client.deleteMulti(stale.slice(i, i + 500), { quiet: true });
      }
    }
  }

  console.log(`[oss-sync OK] 已同步 ${files.length} 个文件到 ${CNAME_TARGET}`);
}

main().catch((err) => {
  console.error("[oss-sync ERROR]", err.code || err.name, err.message);
  process.exit(1);
});
