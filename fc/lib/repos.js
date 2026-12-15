"use strict";

const fs = require("node:fs");
const path = require("node:path");
const {
  FC_ROOT,
  GITHUB_API_BASE,
  SNAPSHOT_ROOT,
  REPO_FILE_CHAR_CAP,
  LIST_MATCH_CAP,
  REPO_SLUGS,
} = require("./config");

const DEFAULT_GITHUB_REPOS =
  "interviewbuddy=Lueyu/InterviewBuddy,careerpilot=Lueyu/InterviewBuddy,agent-interview=Lueyu/InterviewBuddy,aidr=rainbow0432-dev/aidr-server,squabble=Lueyu/squabble";

const REPO_ALIASES = {
  "interview-buddy": "interviewbuddy",
  "career-pilot": "interviewbuddy",
  careerpilot: "interviewbuddy",
  "daily-portfolio": "squabble",
  "aidr-server": "aidr",
};

const DIGEST_SLUG_ALIASES = {
  interviewbuddy: "careerpilot",
  "interview-buddy": "careerpilot",
  "agent-interview": "careerpilot",
  "career-pilot": "careerpilot",
  "daily-portfolio": "squabble",
  "aidr-server": "aidr",
};

const SNAPSHOT_SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build", "__pycache__", ".venv", "coverage"]);
const TEXT_FILE_RE =
  /\.(md|txt|json|ts|tsx|js|jsx|py|yml|yaml|toml|cfg|ini|sh|sql|html|css|scss|go|rs|java|c|h|cpp|hpp|proto)$/i;

const githubCache = new Map();
const GITHUB_CACHE_TTL = 10 * 60 * 1000;

function parseGithubReposEnv(raw) {
  const map = {};
  for (const pair of String(raw ?? "").split(",")) {
    const [slug, repo] = pair.split("=").map((part) => part.trim());
    if (slug && repo && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) {
      map[slug.toLowerCase()] = { type: "github", slug: slug.toLowerCase(), repo };
    }
  }
  return map;
}

const REPO_SOURCES = {
  ...parseGithubReposEnv(DEFAULT_GITHUB_REPOS),
  ...parseGithubReposEnv(process.env.GITHUB_REPOS ?? ""),
};
if (REPO_SOURCES.aidr) {
  REPO_SOURCES.aidr = { ...REPO_SOURCES.aidr, snapshotDir: path.join(SNAPSHOT_ROOT, "aidr") };
}

function resolveRepoSource(rawRepo) {
  const key = String(rawRepo ?? "").trim().toLowerCase();
  if (!key) return null;
  const canonical = REPO_ALIASES[key] ?? key;
  return REPO_SOURCES[canonical] ?? REPO_SOURCES[key] ?? null;
}

// ── 静态公开仓库摘要（L2 零冷启动命中） ──────────────────────────────────────────

const PUBLIC_DIGESTS_PATH = path.join(FC_ROOT, "public-repo-digests.json");

function loadPublicRepoDigests() {
  try {
    if (!fs.existsSync(PUBLIC_DIGESTS_PATH)) return {};
    const parsed = JSON.parse(fs.readFileSync(PUBLIC_DIGESTS_PATH, "utf8"));
    return parsed && typeof parsed.repos === "object" && parsed.repos ? parsed.repos : {};
  } catch {
    return {};
  }
}

const PUBLIC_REPO_DIGESTS = loadPublicRepoDigests();

function getRepoDigestFiles(slug) {
  const canonical = DIGEST_SLUG_ALIASES[slug] ?? slug;
  const repoFiles = PUBLIC_REPO_DIGESTS[canonical];
  return repoFiles && typeof repoFiles === "object" ? repoFiles : null;
}

function readPublicDigestFile(source, relPath) {
  const repoFiles = getRepoDigestFiles(source.slug);
  if (!repoFiles) return null;
  const needle = relPath.toLowerCase();
  for (const [docPath, content] of Object.entries(repoFiles)) {
    if (docPath.toLowerCase() === needle && typeof content === "string" && content) {
      return {
        ok: true,
        summary: `${docPath}（静态公开摘要）`,
        data: {
          repo: source.slug,
          githubRepo: source.repo,
          path: docPath,
          source: "static_digest",
          content,
        },
      };
    }
  }
  return null;
}

// ── 本地快照读取 ────────────────────────────────────────────────────────────────

function hasLocalSnapshot(dir) {
  try {
    return Boolean(dir) && fs.existsSync(dir) && fs.readdirSync(dir).length > 0;
  } catch {
    return false;
  }
}

async function walkSnapshot(dir, prefix, out) {
  const entries = await fs.promises.readdir(dir, { withFileTypes: true });
  entries.sort((a, b) => (a.isDirectory() === b.isDirectory() ? a.name.localeCompare(b.name) : a.isDirectory() ? -1 : 1));
  for (const entry of entries) {
    if (out.length >= 600) return;
    if (entry.name.startsWith(".") || SNAPSHOT_SKIP_DIRS.has(entry.name)) continue;
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      await walkSnapshot(path.join(dir, entry.name), rel, out);
    } else {
      out.push(rel);
    }
  }
}

async function listSnapshotFiles(source, filter) {
  try {
    const files = [];
    await walkSnapshot(source.dir, "", files);
    if (!files.length) return { ok: false, summary: `${source.slug} 的项目材料还没就位`, data: { error: "empty snapshot" } };
    if (filter) {
      const needle = filter.toLowerCase();
      const matched = files.filter((file) => file.toLowerCase().includes(needle)).slice(0, LIST_MATCH_CAP);
      return {
        ok: true,
        summary: `${source.slug}: 匹配 "${filter}" 的文件 ${matched.length} 个`,
        data: { repo: source.slug, filter, files: matched },
      };
    }
    const listed = [];
    const serviceCounts = new Map();
    for (const file of files) {
      const serviceMatch = file.match(/^services\/([^/]+)\/src\//);
      if (serviceMatch) {
        serviceCounts.set(serviceMatch[1], (serviceCounts.get(serviceMatch[1]) ?? 0) + 1);
        continue;
      }
      listed.push(file);
    }
    const sourceTree = [...serviceCounts.entries()].map(([name, count]) => `services/${name}/src — ${count} files`);
    return {
      ok: true,
      summary: `${source.slug}: 共 ${files.length} 个文件（文档 ${listed.length} 个已列出）`,
      data: {
        repo: source.slug,
        files: listed,
        sourceTree,
        hint: 'services 源码按服务汇总；要找具体文件传 filter 参数（路径子串），如 filter="restic"',
      },
    };
  } catch (error) {
    console.error(String(error));
    return { ok: false, summary: `${source.slug} 材料读取失败`, data: { error: "read failed" } };
  }
}

async function readSnapshotFile(source, relPath) {
  const abs = path.resolve(source.dir, relPath);
  if (abs !== source.dir && !abs.startsWith(source.dir + path.sep)) {
    return { ok: false, summary: "路径不合法" };
  }
  let stat;
  try {
    stat = await fs.promises.stat(abs);
  } catch {
    return { ok: false, summary: "文件不存在" };
  }
  if (!stat.isFile()) return { ok: false, summary: "不是文件" };
  if (stat.size > 64 * 1024) return { ok: false, summary: "文件太大（>64KB）" };
  const raw = await fs.promises.readFile(abs);
  if (raw.includes(0)) return { ok: false, summary: "二进制文件，看不了" };
  const text = raw.toString("utf8");
  const truncated = text.length > REPO_FILE_CHAR_CAP;
  return {
    ok: true,
    summary: `${relPath}${truncated ? "（截断）" : ""}`,
    data: {
      repo: source.slug,
      path: relPath,
      content: truncated ? `${text.slice(0, REPO_FILE_CHAR_CAP)}\n…(truncated)` : text,
    },
  };
}

// ── GitHub API + raw 回退 ───────────────────────────────────────────────────────

async function githubApi(pathname) {
  const headers = { Accept: "application/vnd.github+json", "User-Agent": "lueyu-agent" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  try {
    const res = await fetch(`${GITHUB_API_BASE}${pathname}`, { headers, signal: AbortSignal.timeout(15000) });
    if (!res.ok) return { status: res.status, data: null };
    return { status: res.status, data: await res.json() };
  } catch {
    return { status: 0, data: null };
  }
}

async function githubDefaultBranch(repo) {
  const cached = githubCache.get(`branch:${repo}`);
  if (cached && Date.now() - cached.at < GITHUB_CACHE_TTL) return cached.branch;
  const { status, data } = await githubApi(`/repos/${repo}`);
  if (status !== 200 || !data?.default_branch) return null;
  githubCache.set(`branch:${repo}`, { at: Date.now(), branch: data.default_branch });
  return data.default_branch;
}

function scoreRepoFilePriority(filePath) {
  const lower = filePath.toLowerCase();
  if (/^(readme|architecture)(\.|$)/i.test(lower)) return 0;
  if (/^(src|agent|services|backend|server|app|apps|packages|core|k8s|deploy)\//.test(lower)) return 1;
  if (/(router|agent|rag|eval|checkpoint|policy|blast|protection|council|risk|mcp)/.test(lower)) return 1;
  if (/(package\.json|pyproject\.toml|docker-compose|dockerfile|pom\.xml)/.test(lower)) return 2;
  if (/^(docs|tests)\//.test(lower)) return 3;
  return 4;
}

function setBoundedCache(key, entry) {
  if (githubCache.size > 160) {
    const oldest = githubCache.keys().next().value;
    if (oldest) githubCache.delete(oldest);
  }
  githubCache.set(key, entry);
}

async function listGithubFiles(source, filter) {
  const cacheKey = `tree:${source.repo}`;
  const cached = githubCache.get(cacheKey);
  let files = null;
  if (cached && Date.now() - cached.at < GITHUB_CACHE_TTL) {
    files = cached.files;
  } else {
    const branch = (await githubDefaultBranch(source.repo)) ?? "main";
    const { status, data } = await githubApi(`/repos/${source.repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`);
    if (status === 404) return { ok: false, summary: `${source.slug} 仓库或分支不存在` };
    if (status === 403 && cached?.files) {
      files = cached.files;
    } else if (status !== 200 || !Array.isArray(data?.tree)) {
      return { ok: false, summary: `GitHub 接口暂时限流或异常（${status}）` };
    } else {
      files = data.tree
        .filter((entry) => entry.type === "blob")
        .map((entry) => entry.path)
        .filter((filePath) => TEXT_FILE_RE.test(filePath) || /(^|\/)(readme|dockerfile|makefile)(\.|$)/i.test(filePath))
        .sort((a, b) => scoreRepoFilePriority(a) - scoreRepoFilePriority(b) || a.localeCompare(b))
        .slice(0, 800);
      setBoundedCache(cacheKey, { at: Date.now(), files });
    }
  }
  let selected = files;
  if (filter) {
    const needle = filter.toLowerCase();
    selected = files.filter((filePath) => filePath.toLowerCase().includes(needle));
  }
  const shown = selected.slice(0, filter ? LIST_MATCH_CAP : 120);
  return {
    ok: true,
    summary: `${source.slug}: ${filter ? `匹配 "${filter}" 的文件 ${shown.length} 个` : `${shown.length} 个文件（共 ${files.length}）`}`,
    data: { repo: source.slug, githubRepo: source.repo, filter: filter || undefined, files: shown },
  };
}

async function fetchRawGithubFallback(repo, relPath) {
  const encoded = relPath.split("/").map(encodeURIComponent).join("/");
  const cachedBranch = githubCache.get(`branch:${repo}`)?.branch;
  const branches = [...new Set([cachedBranch, "main", "master"].filter(Boolean))];
  for (const branch of branches) {
    try {
      const res = await fetch(`https://raw.githubusercontent.com/${repo}/${encodeURIComponent(branch)}/${encoded}`, {
        headers: { "User-Agent": "lueyu-agent" },
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) continue;
      const text = await res.text();
      if (text.length > 64 * 1024) return { ok: false, summary: "文件太大（>64KB）" };
      if (text.includes("\0")) return { ok: false, summary: "二进制文件，看不了" };
      return { ok: true, text };
    } catch {
      // try next branch
    }
  }
  return null;
}

async function readGithubFile(source, relPath) {
  const fileKey = `file:${source.repo}:${relPath}`;
  const cached = githubCache.get(fileKey);
  if (cached && Date.now() - cached.at < GITHUB_CACHE_TTL) return cached.result;

  const encoded = relPath.split("/").map(encodeURIComponent).join("/");
  const { status, data } = await githubApi(`/repos/${source.repo}/contents/${encoded}`);
  let text = null;
  if (status === 200 && data?.content && data.encoding === "base64") {
    if (typeof data.size === "number" && data.size > 64 * 1024) return { ok: false, summary: "文件太大（>64KB）" };
    text = Buffer.from(data.content, "base64").toString("utf8");
    if (text.includes("\0")) return { ok: false, summary: "二进制文件，看不了" };
  } else if (status === 403 || status >= 500 || status === 0) {
    const raw = await fetchRawGithubFallback(source.repo, relPath);
    if (raw?.ok) text = raw.text;
    else if (raw && !raw.ok) return raw;
    else if (cached?.result) return cached.result;
    else return { ok: false, summary: "GitHub 暂时限流，稍后再试" };
  } else if (status === 404) {
    return { ok: false, summary: "文件不存在" };
  } else {
    return { ok: false, summary: "这个文件读不了" };
  }

  const truncated = text.length > REPO_FILE_CHAR_CAP;
  const result = {
    ok: true,
    summary: `${relPath}${truncated ? "（截断）" : ""}`,
    data: {
      repo: source.slug,
      githubRepo: source.repo,
      path: relPath,
      content: truncated ? `${text.slice(0, REPO_FILE_CHAR_CAP)}\n…(truncated)` : text,
    },
  };
  setBoundedCache(fileKey, { at: Date.now(), result });
  return result;
}

const SENSITIVE_PATH_ALLOW_RE = /(^|\/)\.?env\.(example|sample|template)$/i;
const SENSITIVE_PATH_DENY_RE =
  /((^|\/)\.env($|\.))|(\.(pem|key|p12|pfx|jks|keystore|kdbx|ppk)$)|((^|\/)(id_rsa|id_ed25519|id_dsa|authorized_keys|known_hosts|\.npmrc|\.pypirc|\.netrc|\.htpasswd|passwd|shadow)(\.|$))|((^|\/)\.git(\/|$))|((^|\/)(secrets?|credentials?|private[_-]?keys?|api[_-]?keys?)\.(json|ya?ml|toml|ini|txt|env|js|ts|py)$)|(^\/?(etc|proc|var|root|home)\/)|((^|\/)fc\/lib\/prompts\.js$)/i;

function isSensitiveRepoPath(rawPath) {
  const cleaned = String(rawPath ?? "").replace(/\\/g, "/").trim();
  if (!cleaned || cleaned.includes("\0") || cleaned.includes("..") || /^[a-zA-Z]:/.test(cleaned) || cleaned.startsWith("/")) {
    return true;
  }
  if (SENSITIVE_PATH_ALLOW_RE.test(cleaned)) return false;
  return SENSITIVE_PATH_DENY_RE.test(cleaned);
}

async function executeServerTool(name, args) {
  const repo = typeof args.repo === "string" ? args.repo : "";
  const source = resolveRepoSource(repo);
  const listFilter = typeof args.filter === "string" ? args.filter.trim().slice(0, 40) : "";
  if (name === "list_repo_files") {
    if (!source) return { ok: false, summary: `不认识仓库 ${repo || "(空)"}`, data: { error: "unknown repo", repos: REPO_SLUGS } };
    const digestFiles = getRepoDigestFiles(source.slug);
    const digestNames = digestFiles
      ? Object.keys(digestFiles).filter((p) => !listFilter || p.toLowerCase().includes(listFilter.toLowerCase()))
      : [];
    const listed =
      source.snapshotDir && hasLocalSnapshot(source.snapshotDir)
        ? await listSnapshotFiles({ slug: source.slug, dir: source.snapshotDir }, listFilter)
        : await listGithubFiles(source, listFilter);
    if (!listed.ok && digestNames.length > 0) {
      return {
        ok: true,
        summary: `${source.slug}: 已提供 ${digestNames.length} 份核心架构/文档摘要（含 ARCHITECTURE.md）`,
        data: {
          repo: source.slug,
          githubRepo: source.repo,
          filter: listFilter || undefined,
          files: digestNames,
          source: "static_digest_fallback",
        },
      };
    }
    if (listed.ok && Array.isArray(listed.data?.files) && digestNames.length > 0) {
      const existing = new Set(listed.data.files.map((f) => String(f).toLowerCase()));
      const extra = digestNames.filter((f) => !existing.has(f.toLowerCase()));
      if (extra.length > 0) {
        listed.data.files = [...extra, ...listed.data.files];
      }
    }
    return listed;
  }
  if (name === "read_repo_file") {
    const rawPath = typeof args.path === "string" ? args.path.trim() : "";
    const relPath = rawPath.replace(/^[/\\]+/, "");
    if (!source) return { ok: false, summary: `不认识仓库 ${repo || "(空)"}`, data: { error: "unknown repo", repos: REPO_SLUGS } };
    if (!rawPath || isSensitiveRepoPath(rawPath) || isSensitiveRepoPath(relPath)) {
      return { ok: false, summary: "路径或敏感文件已被安全沙箱拦截", data: { error: "blocked_sensitive_path", layer: "L3" } };
    }
    const digestHit = readPublicDigestFile(source, relPath);
    if (digestHit) return digestHit;
    if (source.snapshotDir && hasLocalSnapshot(source.snapshotDir)) {
      return readSnapshotFile({ slug: source.slug, dir: source.snapshotDir }, relPath);
    }
    return readGithubFile(source, relPath);
  }
  return { ok: false, summary: `unknown tool: ${name}` };
}

module.exports = {
  REPO_SOURCES,
  PUBLIC_REPO_DIGESTS,
  isSensitiveRepoPath,
  resolveRepoSource,
  scoreRepoFilePriority,
  executeServerTool,
};
