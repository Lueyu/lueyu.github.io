// 阿里云 OSS 自定义域名所有权验证（_dnsauth TXT）+ CNAME 绑定 + 云解析 CNAME 自动化脚本（幂等，可重复执行）。
import dns from "node:dns/promises";
import {
  BUCKET,
  CNAME_TARGET,
  DOMAINS,
  ROOT_DOMAIN,
  createDnsClient,
  createOssClient,
  recordRR,
  toRR,
} from "./common.mjs";

const log = (step, msg) => console.log(`[bind-domain ${step}] ${msg}`);

async function createToken(oss, domain) {
  const params = oss._bucketRequestParams("POST", BUCKET, { cname: "", comp: "token" }, {});
  params.content =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    `<BucketCnameConfiguration><Cname><Domain>${domain}</Domain></Cname></BucketCnameConfiguration>`;
  params.mime = "xml";
  params.successStatuses = [200];
  const res = await oss.request(params);
  const xml = Buffer.from(res.data).toString("utf8");
  const m = xml.match(/<Token><!\[CDATA\[(.+?)\]\]><\/Token>|<Token>(.+?)<\/Token>/);
  return m ? m[1] || m[2] : null;
}

async function bindCname(oss, domain) {
  const params = oss._bucketRequestParams("POST", BUCKET, { cname: "", comp: "add" }, {});
  params.content =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    `<BucketCnameConfiguration><Cname><Domain>${domain}</Domain></Cname></BucketCnameConfiguration>`;
  params.mime = "xml";
  params.successStatuses = [200];
  return oss.request(params);
}

async function ensureTxt(dnsCtx, domain, token) {
  const baseRR = toRR(domain);
  const rr = `_dnsauth${baseRR === "@" ? "" : "." + baseRR}`;
  const existing = await dnsCtx.client.describeDomainRecords(
    new dnsCtx.DescribeDomainRecordsRequest({
      domainName: ROOT_DOMAIN,
      RRKeyWord: rr,
      searchMode: "EXACT",
    }),
  );
  const records = (existing.body.domainRecords?.record || []).filter(
    (r) => recordRR(r) === rr && r.type === "TXT",
  );
  if (records.some((r) => r.value === token)) {
    log("1/2", `TXT ${rr} 已是最新，跳过`);
    return rr;
  }
  for (const rec of records) {
    await dnsCtx.client.deleteDomainRecord(
      new dnsCtx.DeleteDomainRecordRequest({ recordId: rec.recordId }),
    );
  }
  await dnsCtx.client.addDomainRecord(
    new dnsCtx.AddDomainRecordRequest({
      domainName: ROOT_DOMAIN,
      RR: rr,
      type: "TXT",
      value: token,
      TTL: 600,
    }),
  );
  log("1/2", `已写入 TXT ${rr}`);
  return rr;
}

async function waitTxt(rr, token) {
  const fqdn = `${rr}.${ROOT_DOMAIN}`;
  const resolver = new dns.Resolver();
  resolver.setServers(["223.5.5.5", "223.6.6.6"]);
  for (let i = 0; i < 24; i += 1) {
    try {
      const records = await resolver.resolveTxt(fqdn);
      if (records.flat().join("").includes(token)) {
        log("1/2", `TXT ${fqdn} 已生效（约 ${i * 10} 秒）`);
        return;
      }
    } catch {
      // 未就绪
    }
    await new Promise((r) => setTimeout(r, 10000));
  }
  throw new Error(`等待 TXT ${fqdn} 生效超时（请确认 ${ROOT_DOMAIN} 实名审核已通过且非 serverHold）`);
}

async function ensureCname(dnsCtx, domain) {
  const rr = toRR(domain);
  const existing = await dnsCtx.client.describeDomainRecords(
    new dnsCtx.DescribeDomainRecordsRequest({
      domainName: ROOT_DOMAIN,
      RRKeyWord: rr,
      searchMode: "EXACT",
    }),
  );
  const sameRR = (existing.body.domainRecords?.record || []).filter((r) => recordRR(r) === rr);
  if (sameRR.some((r) => r.type === "CNAME" && r.value === CNAME_TARGET)) {
    log("2/2", `CNAME ${rr} -> ${CNAME_TARGET} 已存在，跳过`);
    return;
  }
  if (sameRR.length > 0) {
    const detail = sameRR.map((r) => `${r.type} -> ${r.value}`).join("; ");
    throw new Error(`主机记录 ${rr} 存在冲突记录（${detail}），请人工核对后再执行。`);
  }
  await dnsCtx.client.addDomainRecord(
    new dnsCtx.AddDomainRecordRequest({
      domainName: ROOT_DOMAIN,
      RR: rr,
      type: "CNAME",
      value: CNAME_TARGET,
      TTL: 600,
    }),
  );
  log("2/2", `已添加 CNAME：${rr} -> ${CNAME_TARGET}`);
}

async function main() {
  const oss = createOssClient();
  const dnsCtx = createDnsClient();

  log("1/2", `验证并绑定域名到 ${BUCKET}：${DOMAINS.join("、")}`);
  for (const domain of DOMAINS) {
    let token;
    try {
      token = await createToken(oss, domain);
    } catch (err) {
      if (err.code === "NoNeedCreateCnameToken") {
        log("1/2", `${domain} 已完成 OSS 绑定，跳过所有权验证`);
        continue;
      }
      throw err;
    }
    if (!token) throw new Error(`${domain} 未获取到所有权验证 Token`);
    const rr = await ensureTxt(dnsCtx, domain, token);
    await waitTxt(rr, token);
    await bindCname(oss, domain);
    log("1/2", `${domain} OSS CNAME 绑定成功`);
  }

  log("2/2", "配置阿里云 DNS CNAME 记录...");
  for (const domain of DOMAINS) {
    await ensureCname(dnsCtx, domain);
  }

  console.log(`[bind-domain OK] ${DOMAINS.join("、")} -> ${CNAME_TARGET}`);
}

main().catch((err) => {
  console.error("[bind-domain ERROR]", err.code || err.name, err.message);
  process.exit(1);
});
