export interface InlineSegment {
  type: "text" | "bold" | "code";
  value: string;
}

const INLINE_TOKEN_RE = /(\*\*[^*\n]+?\*\*|`[^`\n]+?`)/g;

/**
 * Safe zero-HTML inline tokenizer for chat bubbles.
 * Parses only `**bold**` and `` `inline code` `` into plain typed segments.
 */
export function parseInlineRichText(text: string): InlineSegment[] {
  if (!text) return [];
  const out: InlineSegment[] = [];
  let last = 0;
  INLINE_TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = INLINE_TOKEN_RE.exec(text)) !== null) {
    if (match.index > last) {
      out.push({ type: "text", value: text.slice(last, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith("**") && raw.endsWith("**") && raw.length > 4) {
      out.push({ type: "bold", value: raw.slice(2, -2) });
    } else if (raw.startsWith("`") && raw.endsWith("`") && raw.length > 2) {
      out.push({ type: "code", value: raw.slice(1, -1) });
    } else {
      out.push({ type: "text", value: raw });
    }
    last = match.index + raw.length;
  }
  if (last < text.length) {
    out.push({ type: "text", value: text.slice(last) });
  }
  return out;
}

const REPO_LABELS: Record<string, string> = {
  interviewbuddy: "InterviewBuddy",
  "interview-buddy": "InterviewBuddy",
  careerpilot: "InterviewBuddy",
  "career-pilot": "InterviewBuddy",
  "agent-interview": "InterviewBuddy",
  aidr: "AIDR",
  "aidr-server": "AIDR",
  squabble: "Squabble",
  "daily-portfolio": "Squabble",
};

const CARD_KIND_LABELS: Record<string, string> = {
  table: "对比评测表",
  metrics: "量化指标卡",
  architecture: "架构链路图",
  diagram: "UML / 架构矢量图",
  code: "源码证据卡",
  timeline: "演进时间线",
  jd_match: "JD 匹配能力条卡",
};

const SECTION_LABELS: Record<string, string> = {
  home: "首页顶部",
  work: "代表项目",
  experience: "工作与教育经历",
  blog: "工程文章",
  contact: "联系方式与对话",
};

function parseJsonObject(raw: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw || "{}") as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Ignore malformed JSON
  }
  return {};
}

export function formatFriendlyToolTitle(name: string, argsJson: string): string {
  const args = parseJsonObject(argsJson);
  const repoKey = typeof args.repo === "string" ? args.repo.toLowerCase() : "";
  const repoName = REPO_LABELS[repoKey] ?? (typeof args.repo === "string" && args.repo ? args.repo : "项目仓库");

  switch (name) {
    case "read_page":
      return "查看当前页面位置";
    case "get_profile": {
      const field = typeof args.field === "string" ? args.field : "all";
      const map: Record<string, string> = {
        projects: "查阅项目档案",
        experience: "查阅工作履历",
        skills: "查阅技术栈档案",
        contact: "查阅联系方式",
        summary: "查阅个人简介",
        all: "查阅个人档案",
      };
      return map[field] ?? "查阅个人档案";
    }
    case "read_resume":
      return "核对完整简历资料";
    case "get_preset_asset": {
      const id = typeof args.asset_id === "string" ? args.asset_id : "";
      const presetTitles: Record<string, string> = {
        careerpilot_arch_overview: "调取 InterviewBuddy 全景架构图",
        interviewbuddy_arch_overview: "调取 InterviewBuddy 全景架构图",
        careerpilot_learning_loop: "调取 InterviewBuddy 学习闭环 UML 图",
        interviewbuddy_learning_loop: "调取 InterviewBuddy 学习闭环 UML 图",
        careerpilot_auto_routing: "调取 InterviewBuddy Auto 路由图",
        interviewbuddy_auto_routing: "调取 InterviewBuddy Auto 路由图",
        aidr_arch_overview: "调取 AIDR 站内原版架构图",
        squabble_arch_overview: "调取 Squabble 双引擎架构图",
        projects_benchmark_matrix: "调取三大项目对比评测表",
        careerpilot_module_index: "查阅 InterviewBuddy 模块路径索引",
        interviewbuddy_module_index: "查阅 InterviewBuddy 模块路径索引",
        profile_contact_and_social: "查阅公开联系渠道规范",
        blog_article_index: "查阅站内技术博客目录",
      };
      return presetTitles[id] ?? "调取预置架构图与资料库";
    }
    case "list_repo_files": {
      const filter = typeof args.filter === "string" && args.filter.trim() ? `（筛选 ${args.filter.trim()}）` : "";
      return `检索 ${repoName} 源码目录${filter}`;
    }
    case "read_repo_file": {
      const filePath = typeof args.path === "string" ? args.path : "";
      const fileName = filePath.split("/").pop() || filePath;
      const shortName = fileName.length > 26 ? `${fileName.slice(0, 25)}…` : fileName;
      return shortName ? `阅读 ${repoName} · ${shortName}` : `阅读 ${repoName} 源码文件`;
    }
    case "show_visual_card": {
      const kind = typeof args.kind === "string" ? args.kind : "";
      const kindLabel = CARD_KIND_LABELS[kind] ?? "视觉卡片";
      return `生成${kindLabel}`;
    }
    case "open_project": {
      const slug = typeof args.slug === "string" ? args.slug.toLowerCase() : "";
      return `打开 ${REPO_LABELS[slug] ?? slug} 项目页`;
    }
    case "open_section": {
      const sec = typeof args.section === "string" ? args.section : "";
      return `滚动至「${SECTION_LABELS[sec] ?? sec}」`;
    }
    case "highlight":
      return "高亮对应页面区块";
    case "show_message_form":
      return "打开留言联系表单";
    case "open_wechat":
      return "定位并打开微信联系弹窗";
    case "set_theme":
      return args.mode === "day" ? "切换浅色主题" : "切换深色主题";
    default:
      return name;
  }
}

export function formatDurationMs(ms?: number): string {
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms < 0) return "";
  if (ms < 1000) return `${Math.max(10, Math.round(ms))}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export interface TraceItemLike {
  key: string;
  kind: "trace";
  label: string;
  friendlyLabel: string;
  read: boolean;
  state: "run" | "ok" | "fail";
  summary?: string;
  durationMs?: number;
}

export type GroupedPanelEntry<T extends { key: string; kind: string }> =
  | { type: "item"; item: T }
  | {
      type: "trace_group";
      key: string;
      traces: TraceItemLike[];
      state: "run" | "ok" | "partial";
      totalDurationMs?: number;
      failedCount: number;
    };

/**
 * Collapses 2+ consecutive trace steps into a single expandable summary bar so
 * multi-step tool turns never flood mobile viewports with stacked pills.
 */
export function groupAgentPanelItems<T extends { key: string; kind: string }>(
  items: T[],
): Array<GroupedPanelEntry<T>> {
  const result: Array<GroupedPanelEntry<T>> = [];
  let i = 0;
  while (i < items.length) {
    if (items[i].kind !== "trace") {
      result.push({ type: "item", item: items[i] });
      i += 1;
      continue;
    }
    const bucket: TraceItemLike[] = [];
    while (i < items.length && items[i].kind === "trace") {
      bucket.push(items[i] as unknown as TraceItemLike);
      i += 1;
    }
    if (bucket.length === 1) {
      result.push({ type: "item", item: bucket[0] as unknown as T });
    } else {
      const hasRun = bucket.some((t) => t.state === "run");
      const failedCount = bucket.filter((t) => t.state === "fail").length;
      const durations = bucket
        .map((t) => t.durationMs)
        .filter((d): d is number => typeof d === "number" && Number.isFinite(d) && d >= 0);
      const totalDurationMs = durations.length > 0 ? durations.reduce((a, b) => a + b, 0) : undefined;
      result.push({
        type: "trace_group",
        key: `tg-${bucket[0].key}-${bucket.length}`,
        traces: bucket,
        state: hasRun ? "run" : failedCount > 0 ? "partial" : "ok",
        totalDurationMs,
        failedCount,
      });
    }
  }
  return result;
}
