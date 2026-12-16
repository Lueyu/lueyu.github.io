import { callServerTool, type ToolResult } from "./agent";
import { getProfile, HOME_SECTIONS, PROJECT_SLUGS, type HomeSectionId } from "./siteProfile";
import { parseVisualCard, validateVisualCardGuardrail, visualCardSummary } from "./visualCards";

const HOME_SECTION_IDS: readonly string[] = HOME_SECTIONS.map((section) => section.id);

export type ToolKind = "read" | "act";

const READ_TOOLS = new Set(["read_page", "get_profile", "read_resume", "get_preset_asset", "list_repo_files", "read_repo_file"]);
const PARALLEL_SAFE_TOOLS = new Set([
  "read_page",
  "get_profile",
  "read_resume",
  "get_preset_asset",
  "list_repo_files",
  "read_repo_file",
  "show_visual_card",
]);

export function toolKind(name: string): ToolKind {
  return READ_TOOLS.has(name) ? "read" : "act";
}

export function isParallelSafeTool(name: string): boolean {
  return PARALLEL_SAFE_TOOLS.has(name);
}

type RouterLike = { navigate: (to: string) => void | Promise<unknown> };

let activeRouter: RouterLike | null = null;

export function registerRouter(router: RouterLike): void {
  activeRouter = router;
}

type FormLauncher = (draft?: string) => void;

let formLauncher: FormLauncher | null = null;

export function registerFormLauncher(launcher: FormLauncher | null): void {
  formLauncher = launcher;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function visibleHomeSection(): string | null {
  let best: { id: string; overlap: number } | null = null;
  for (const id of HOME_SECTION_IDS) {
    const el = document.getElementById(id);
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    const viewport = window.innerHeight;
    const overlap = Math.max(0, Math.min(rect.bottom, viewport) - Math.max(rect.top, 0));
    if (overlap > 0 && (!best || overlap > best.overlap)) best = { id, overlap };
  }
  return best ? best.id : null;
}

async function waitForElement(selector: () => HTMLElement | null, timeoutMs: number): Promise<HTMLElement | null> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const el = selector();
    if (el) return el;
    if (Date.now() >= deadline) return null;
    await sleep(80);
  }
}

function readPage(): ToolResult {
  const onHome = window.location.pathname === "/";
  const theme = document.documentElement.classList.contains("night") ? "night" : "day";
  const section = onHome ? visibleHomeSection() : null;
  const view = onHome
    ? `home · viewing #${section ?? "unknown"}`
    : window.location.pathname.startsWith("/projects/")
      ? `project page: ${window.location.pathname.slice("/projects/".length)}`
      : `route ${window.location.pathname}`;
  return {
    ok: true,
    summary: `${view} · ${theme}`,
    data: {
      route: `${window.location.pathname}${window.location.hash}`,
      view,
      section,
      theme,
      title: document.title,
      sections: HOME_SECTIONS.map((entry) => ({ id: entry.id, title: entry.title })),
      projects: PROJECT_SLUGS,
      availableUiActions: ["open_wechat", "show_message_form", "open_section", "open_project", "set_theme"],
      time: new Date().toISOString(),
    },
  };
}

async function openSection(section: string): Promise<ToolResult> {
  if (!HOME_SECTION_IDS.includes(section)) {
    return { ok: false, summary: `unknown section: ${section}`, data: { sections: HOME_SECTION_IDS } };
  }
  if (window.location.pathname !== "/") {
    if (!activeRouter) return { ok: false, summary: "导航暂时不可用" };
    await activeRouter.navigate("/");
  }
  const el = await waitForElement(() => document.getElementById(section), 2400);
  if (!el) return { ok: false, summary: `#${section} 不在当前页面上` };
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  return { ok: true, summary: `→ #${section}` };
}

const PROJECT_ALIAS_MAP: Record<string, string> = {
  interviewbuddy: "agent-interview",
  "interview-buddy": "agent-interview",
  careerpilot: "agent-interview",
  "career-pilot": "agent-interview",
  "daily-portfolio": "squabble",
  "aidr-server": "aidr",
};

async function openProject(rawSlug: string): Promise<ToolResult> {
  const normalized = PROJECT_ALIAS_MAP[rawSlug.toLowerCase()] ?? rawSlug;
  if (!PROJECT_SLUGS.includes(normalized)) {
    return { ok: false, summary: `unknown project: ${rawSlug}`, data: { projects: PROJECT_SLUGS } };
  }
  if (!activeRouter) return { ok: false, summary: "导航暂时不可用" };
  await activeRouter.navigate(`/projects/${normalized}`);
  return { ok: true, summary: `→ /projects/${normalized}` };
}

function resolveHighlightTarget(target: string): HTMLElement | null {
  if (HOME_SECTION_IDS.includes(target)) return document.getElementById(target);
  if (PROJECT_SLUGS.includes(target)) {
    return document.querySelector(`[data-project-slug="${CSS.escape(target)}"]`) as HTMLElement | null;
  }
  return null;
}

async function highlightTarget(target: string): Promise<ToolResult> {
  const el = resolveHighlightTarget(target);
  if (!el) return { ok: false, summary: `找不到要高亮的区块：${target}` };
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  el.classList.add("agent-spotlight");
  window.setTimeout(() => el.classList.remove("agent-spotlight"), 2400);
  return { ok: true, summary: `★ ${target}` };
}

function showMessageForm(draft: unknown): ToolResult {
  const draftText = typeof draft === "string" ? draft.slice(0, 600) : undefined;
  if (!formLauncher) return { ok: false, summary: "留言表单还没准备好" };
  formLauncher(draftText);
  return { ok: true, summary: draftText ? "表单已打开（含草稿）" : "表单已打开" };
}

async function openWechatModal(): Promise<ToolResult> {
  if (window.location.pathname !== "/") {
    if (!activeRouter) return { ok: false, summary: "导航暂时不可用，请前往首页底部「联系」区点「微信 WeChat」查看" };
    await activeRouter.navigate("/");
  }
  const el = await waitForElement(() => document.getElementById("contact"), 2400);
  if (!el) return { ok: false, summary: "首页联系区尚未加载，请稍后点「微信 WeChat」按钮查看" };
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  window.dispatchEvent(new CustomEvent("lueyu-agent:open-wechat"));
  await sleep(160);
  return { ok: true, summary: "已定位至联系区并展开微信弹窗（访客可直接一键复制）" };
}

async function setTheme(mode: unknown): Promise<ToolResult> {
  if (mode !== "day" && mode !== "night") return { ok: false, summary: "mode 只能是 day 或 night" };
  window.dispatchEvent(new CustomEvent("lueyu-agent:set-theme", { detail: mode }));
  await sleep(250);
  const applied = document.documentElement.classList.contains("night") ? "night" : "day";
  return applied === mode
    ? { ok: true, summary: `theme → ${mode}` }
    : { ok: false, summary: "主题切换没有生效" };
}

async function readResume(section: unknown): Promise<ToolResult> {
  const {
    RESUME_EXPERIENCE,
    RESUME_HONORS,
    RESUME_META,
    RESUME_PROJECTS,
    RESUME_SKILLS,
    RESUME_SUMMARY,
  } = await import("./resume");
  const all = {
    meta: RESUME_META,
    summary: RESUME_SUMMARY,
    experience: RESUME_EXPERIENCE,
    projects: RESUME_PROJECTS,
    skills: RESUME_SKILLS,
    honors: RESUME_HONORS,
  };
  const field = typeof section === "string" ? section : "all";
  const key = field as keyof typeof all;
  if (field !== "all" && !(key in all)) {
    return { ok: false, summary: `unknown resume section: ${field}`, data: { sections: ["summary", "experience", "projects", "skills", "all"] } };
  }
  const data = field === "all" ? all : { [key]: all[key] };
  return { ok: true, summary: `resume: ${field}`, data };
}

function parseArgs(argsJson: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(argsJson || "{}") as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed as Record<string, unknown>;
  } catch {
    return {};
  }
  return {};
}

export async function executeTool(name: string, argsJson: string, signal?: AbortSignal): Promise<ToolResult> {
  const args = parseArgs(argsJson);
  switch (name) {
    case "read_page":
      return readPage();
    case "get_profile": {
      const field = typeof args.field === "string" ? args.field : "all";
      return getProfile(field);
    }
    case "read_resume":
      return readResume(args.section);
    case "get_preset_asset": {
      const { buildPresetToolResult } = await import("./agentPresets");
      return buildPresetToolResult(args.asset_id);
    }
    case "open_section":
      return openSection(typeof args.section === "string" ? args.section : "");
    case "open_project":
      return openProject(typeof args.slug === "string" ? args.slug : "");
    case "highlight":
      return highlightTarget(typeof args.target === "string" ? args.target : "");
    case "show_message_form":
      return showMessageForm(args.draft);
    case "open_wechat":
      return openWechatModal();
    case "show_visual_card": {
      let presetCard = null;
      if (typeof args.preset === "string" && args.preset.trim()) {
        const { resolvePresetVisualCard } = await import("./agentPresets");
        presetCard = resolvePresetVisualCard(args.preset, {
          title: typeof args.title === "string" ? args.title : undefined,
          kicker: typeof args.kicker === "string" ? args.kicker : undefined,
          footnote: typeof args.footnote === "string" ? args.footnote : undefined,
        });
      }
      const card = presetCard ?? parseVisualCard(args);
      if (!card) return { ok: false, summary: "视觉卡片参数不完整" };
      const guard = validateVisualCardGuardrail(card);
      if (!guard.ok) return { ok: false, summary: guard.reason };
      return { ok: true, summary: visualCardSummary(card) };
    }
    case "set_theme":
      return setTheme(args.mode);
    case "list_repo_files":
    case "read_repo_file":
      return callServerTool(name, args, signal);
    default:
      return { ok: false, summary: `unknown tool: ${name}` };
  }
}

export function formatToolCall(name: string, argsJson: string): string {
  const args = parseArgs(argsJson);
  if (name === "show_visual_card") {
    const kind = typeof args.kind === "string" ? args.kind : "card";
    const title = typeof args.title === "string" ? args.title : "";
    const shortTitle = title.length > 20 ? `${title.slice(0, 19)}…` : title;
    return shortTitle ? `show_visual_card(${kind} · "${shortTitle}")` : `show_visual_card(${kind})`;
  }
  const rendered = Object.values(args)
    .map((value) => {
      if (typeof value === "string") {
        const shown = value.length > 18 ? `${value.slice(0, 17)}…` : value;
        return `"${shown}"`;
      }
      return JSON.stringify(value);
    })
    .join(", ");
  return `${name}(${rendered.slice(0, 44)})`;
}
