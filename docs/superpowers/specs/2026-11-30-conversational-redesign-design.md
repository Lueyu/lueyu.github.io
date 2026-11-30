# Conversational Non-Pixel Site Redesign Design Spec

**Date:** 2026-11-30  
**Target Repository:** `lueyu.github.io` (`https://lueyu.github.io/`)  
**Visual & Motion Reference:** `https://www.jinghuangsu.com/zh-cn` (adapted to Lueyu's optimized slate-navy + warm-coral palette, with zero pixel-art styling)

---

## 1. Goals & Core Constraints

1. **Reduce homepage cognitive overload through a guided thought chain:** Replace the asymmetric two-column layout (3 heavy projects left vs. 8 full-excerpt blog posts right) with a narrow centered single-column conversational stream (`max-width: 672px`) that walks visitors naturally from identity → flagship work → background → writing → contact & live AI conversation.
2. **Complete visual modernization (zero pixel style sitewide):** Remove `Pixelify Sans`, hard offset pixel shadows, boxed Mario `PixelWorld`, and boxy pixel UI chrome across the entire site. Replace with modern sans-serif typography, smooth generous radii (`14px–20px` cards, `20px` directional chat bubbles, `999px` pills), frosted-glass chrome, tactile subtle hover lifts, custom warm-coral `::selection` highlight, and a `6px` low-contrast custom scrollbar.
3. **Preserve and refine Lueyu's signature palette (Dark default + Light toggle):**
   - **Night (default):** Deep velvety slate `#11161f`, soft card `#18202c`, hover `#1d2736`, prompt bubble `#1c2533`, neutral reply bubble `#222d3e`, warm cream ink `#f3ecde`, muted slate `#98a5b6`, subtle metadata `#667385`, warm coral accent `#ef735d` (opening/closing author bubbles with dark ink `#12171f`), secondary sage `#78a584` and steel `#7ba3c9`.
   - **Day (toggle):** Warm archival ivory `#f6f3ec`, pure-warm card `#fdfcf9` with layered soft shadow, prompt bubble `#eae4d8`, neutral reply `#ffffff`, charcoal ink `#1c2026`, muted `#5e6773`, subtle `#8b939e`, refined coral terracotta `#d95843` (white ink `#fffdf9` on accent bubbles).
4. **Project Priority & Work-Project Boundary (CRITICAL):**
   - **Homepage (`/`):** Features **CareerPilot** (formerly Agent Interview) as the #1 flagship full-width highlight card at top, followed by **AIDR** and **Squabble** as a 2-up pair below.
   - **Huawei company project (`open-eBackup` / Huawei `OceanProtect`):** Documented ONLY on `/projects` (as an Enterprise/Infrastructure work section/card with public links `https://gitcode.com/eBackup/open-eBackup` and `https://e.huawei.com/cn/products/storage/oceanprotect`) and `/resume` (under Huawei experience & project detail: backend + Kubernetes, install/deploy/upgrade pipelines, middleware provisioning, infrastructure delivery). **MUST NOT be mentioned or linked on the Homepage (`/`).**
5. **Turn the Personal AI Agent into the Signature Highlight:**
   - Remove the generic bottom-right floating pixel robot widget completely.
   - On `/`, the curated conversational stream transitions seamlessly at the bottom composer into a **live in-thread AI Agent conversation** powered by the existing backend (`runAgentTurn`, `agentTools`, `leaveMessage`, `InterviewTour`), complete with high-signal action chips (`现场翻他仓库源码`, `3 分钟面试官导览`, `给 Lueyu 留言`), typing dots, live tool-call trace pills, and inline message form.
   - On non-home routes, clicking the `Agent` button in the sticky frosted-glass pill navbar opens a modern frosted-glass slide-over drawer sharing the exact same persisted conversation (`loadWire` / `saveWire`).
   - `PageLens` (magnifying glass) is hidden on `/` and remains available on project/blog detail pages with modernized non-pixel styling.
6. **Future i18n Slot:** Extract homepage and shared chrome labels into a typed `src/lib/siteCopy.ts` dictionary (`Locale = 'zh-CN'`) and reserve a subtle `简 / EN` language indicator in the closing turn without fabricating untranslated English pages.

---

## 2. Homepage Information Architecture (`src/App.tsx`)

Centered single-column stream (`max-width: 672px`), 5 concise conversational turns, preserving anchors `#home`, `#work`, `#experience`, `#blog`, `#contact` for `agentTools.ts` & `InterviewTour`:

1. **Sticky Frosted-Glass Pill Navbar (`SiteHeader`):**
   - Left: circular custom hand-drawn avatar (`public/images/avatar.png`) linking to `/`.
   - Nav links: `项目` (`/projects`), `博客` (`/blog`), `简历` (`/resume`).
   - Right actions: `Agent` pill button (scrolls to & focuses inline composer on `/`; opens modern slide-over drawer on subpages), Search icon button (`/` or `⌘K`), Day/Night icon toggle.
2. **Hero (`#home`) & Opening Accent Bubble:**
   - Left: `H1` `Lueyu` + concise 1-line subtitle (`AI Agent & 系统工程师，现居中国`).
   - Right: transparent white-outline hand-drawn sticker illustration (`public/images/hero-sticker.png`) floating borderless with gentle spring hover tilt.
   - Centered live formatted timestamp + right-aligned warm-coral accent intro bubble (3-sentence human intro, zero mention of OceanProtect/open-eBackup).
3. **Turn 1 — Featured Work (`#work`, `最近在忙什么？`):**
   - Left prompt bubble → Right brief reply bubble.
   - **Lead Full-Width Card (Flagship #1):** `CareerPilot` (`原 Agent Interview` · AI 面试工作台与开源题库) — custom soft vector header icon, concise 1–2 line summary, key metrics/tags, direct link to `/projects/agent-interview`.
   - **2-up Side-by-Side Cards (#2 & #3):** `AIDR` (AI 数据保护) and `Squabble` (开源投研工作台) — each with custom soft vector atmospheric visual header, concise 1–2 line summary, compact footer meta + link.
   - Subtle interactive emoji reaction pill (`👏 回应这条消息`) persisted to `localStorage`.
4. **Turn 2 — Background & Experience (`#experience`, `目前的公司和背景是？`):**
   - Left prompt bubble → Right concise reply bubble (generic Huawei infrastructure & Subaru R&D mention — NO OceanProtect/open-eBackup mention).
   - Compact 3-row timeline card: `华为 · Huawei` (`工程师A · 基础平台 PL`, `2024 — 至今`), `Subaru R&D` (`ADAS 工程师 · 底特律`, `2023 — 2024`), `密歇根大学安娜堡分校` (`ECE 硕士 4.0 & CS 本科 3.73`, `2019 — 2023`), footer link `查看完整简历 →` (`/resume`).
5. **Turn 3 — Writing (`#blog`, `你也会写文章吗？`):**
   - Left prompt bubble → Right concise reply bubble.
   - Single compact card: top row of topic count pills (`CareerPilot 4`, `Squabble 3`, `AIDR 1`) linking straight to `/blog?topic=<group>`, followed by **latest 4 posts strictly as single-line `Title + Date` rows** (zero excerpts, zero `"已发布"` pills), footer `全部 8 篇文章 →` (`/blog`).
   - Subtle interactive emoji reaction pill (`❤️ 回应这条消息`).
6. **Turn 4 — Social Links & Live AI Agent Continuation (`#contact`):**
   - Left prompt `还能在哪里找到你？` → horizontal row of sleek pill buttons (`GitHub`, `LinkedIn`, interactive `微信` copy popover, `Email`).
   - Left prompt `想继续深聊，或者看你的代码可以吗？` → reserved language pill (`简` active / subtle `EN` placeholder) → right warm-coral closing bubble introducing the live AI Agent handoff.
   - **Inline Live Agent Thread (`InlineAgentThread`):** Renders any live user messages, typing indicator dots, real tool-call trace pills (`list_repo_files`, `read_repo_file`, `read_resume`, `open_project`, `highlight`, `set_theme`), Agent replies, inline message form (`leaveMessage`), 3 high-signal action chips (`✦ 现场翻他仓库源码`, `▶ 3 分钟面试官导览`, `✉ 给 Lueyu 留言`), and rounded bottom composer bar (`继续问点什么，或来建立联系吧…`).
   - Minimal single-line footer (`© 2026 Lueyu. Built with care.` + `回到顶部 ↑`).

---

## 3. Motion & Micro-Craft System

- **Scroll-triggered spring reveals (`ChatReveal`):** `IntersectionObserver` triggers subtle translate + scale + opacity reveals (`cubic-bezier(0.22, 1, 0.36, 1)`), with slight directional entry (`from-left` for visitor prompts, `from-right` for author replies) and 80–160ms stagger. Immediately visible and non-animated when `prefers-reduced-motion: reduce`.
- **Interactive craft:** Sticker spring tilt on hover, card subtle `-3px` elevation lift + soft shadow expansion, bouncy emoji reaction pop (`cubic-bezier(0.34, 1.56, 0.64, 1)`), smooth typing dots, warm-coral `::selection`, `6px` transparent-track slim scrollbar warming to coral on hover, crisp `tabular-nums`, smooth theme transitions.

---

## 4. Subpages & Sitewide De-Pixelization

1. **`/projects` (`ProjectsPage.tsx`):**
   - Single-column modern rounded showcase cards (`max-width: 720px`) with category filter pills (`全部` / `Agent 应用` / `基础设施`).
   - Lists the 3 featured personal/AI projects in new priority order (`CareerPilot` → `AIDR` → `Squabble`) with full engineering highlights & stack tags trimmed from Home.
   - Adds a dedicated **企业级基础设施实践** card for **Huawei OceanProtect / open-eBackup** (under `基础设施` & `全部`): clearly states Lueyu's infrastructure ownership (后端 + Kubernetes、安装部署升级、中间件供应与集群基础平台交付) with external links to `https://gitcode.com/eBackup/open-eBackup` and `https://e.huawei.com/cn/products/storage/oceanprotect`.
2. **`/blog` (`BlogPage.tsx`):**
   - Topic filter pills synced with URL `?topic=` via `useSearchParams` (`全部 8`, `CareerPilot 4`, `Squabble 3`, `AIDR 1`).
   - Year-grouped (`2026`) modern rounded directory cards showing crisp title, reading time, and tabular date (matching `jinghuangsu.com/zh-cn/writing`).
3. **`/resume` (`ResumePage.tsx` & `src/lib/resume.ts`):**
   - Updates Huawei experience entry & `RESUME_PROJECTS` with accurate infrastructure scope on **Huawei OceanProtect / open-eBackup** (后端 + K8s、安装部署升级、中间件供应) + public links, and reorders featured projects with `CareerPilot` first.
   - Visual polish: inherits modern non-pixel fonts, rounded surfaces, soft borders, and print/PDF readability.
4. **Detail Pages (`/projects/aidr`, `/projects/squabble`, `/projects/agent-interview`, `/projects/careerpilot`, `/blog/:slug`):**
   - Preserve full rich case-study content & architecture diagrams.
   - Add `/projects/careerpilot` route alias redirecting to `/projects/agent-interview`, update `ProjectDetailPage` for `CareerPilot (原 Agent Interview)`, and add `projects/agent-interview` & `projects/careerpilot` to `vite.config.ts` static route copies.
   - Modernize shared typography & shadows via `src/modern-theme.css` so no `Pixelify Sans` or hard black pixel shadows remain anywhere.
5. **Search (`SiteSearch.tsx`), `InterviewTour.tsx`, `PageLens.tsx`:**
   - Reskinned to match modern dark/light frosted-glass rounded UI; `PageLens` renders only when `pathname !== '/'`.

---

## 5. Architecture, Error Handling & Verification

- **Shared Agent State (`src/lib/useAgentSession.ts`):** Extracts `wire`, `isSending`, `phase`, `toolTraces`, `notes`, `showForm`, `form`, `formError`, `ask()`, `submitForm()`, `clearHistory()`, `openTour()`, `openMessageForm()` from `AgentPanel.tsx` into a single hook/store synchronized across Home's `InlineAgentThread` and subpages' `AgentDrawer` via lightweight module store + `localStorage` (`loadWire`/`saveWire`).
- **Error Handling:** Guards against empty submits and concurrent sends, preserves existing `AgentError` / rate-limit fallback messages and retry behavior, handles clipboard fallback cleanly for WeChat ID copy, and preserves `agentTools.ts` DOM hooks (`#home`, `#work`, `#experience`, `#blog`, `#contact`, `[data-project-slug]`).
- **Verification:**
  1. `node --test tests/theme.test.mjs tests/search.test.mjs` (update `theme.test.mjs` for new refined hex colors `#11161f` / `#f6f3ec`, ensure `search.test.mjs` stays green, add blog topic grouping test).
  2. `npm run build` (`tsc --noEmit && vite build`) zero errors.
  3. Live visual verification via local `vite preview` across Desktop (`1280×800`) and Mobile (`390×844`) in both Dark and Light themes on `/`, `/projects`, `/blog?topic=CareerPilot`, `/resume`, and `/projects/aidr`, explicitly confirming zero mention of `open-eBackup`/`OceanProtect` on `/` and full presence on `/projects` & `/resume`.
