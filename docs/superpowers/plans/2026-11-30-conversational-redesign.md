# Conversational Non-Pixel Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign `lueyu.github.io` from a pixel-art two-column layout into a modern, non-pixel conversational stream inspired by `jinghuangsu.com/zh-cn` with optimized slate-navy + warm-coral aesthetics, smooth spring motion, custom hand-drawn sticker/avatar art, seamless in-thread live AI Agent continuation, CareerPilot as #1 flagship project, Huawei `open-eBackup` / `OceanProtect` documented strictly on `/projects` & `/resume` (omitted from `/`), and full sitewide de-pixelization.

**Architecture:** Extract a shared reactive Agent session store (`src/lib/useAgentSession.ts`) so both the Homepage's inline conversational Agent thread and the subpages' frosted-glass Agent drawer share state, tool execution, and message submission without altering the backend (`fc/index.js`). Introduce a clean global modern theme stylesheet (`src/modern-theme.css`) imported in `src/main.tsx` that removes `Pixelify Sans` and hard pixel shadows sitewide while layering modern tokens, `::selection`, and `6px` custom scrollbar styles across every route.

**Tech Stack:** React 19, TypeScript 5.7, React Router 7, Vite 8, Node native `node:test`, CSS Custom Properties + `IntersectionObserver`.

---

## File Structure Map

- **Assets (Create):**
  - `public/images/hero-sticker.png` — Transparent white-outline hand-drawn sticker illustration
  - `public/images/avatar.png` — Matching bust avatar for circular navbar & Agent drawer
- **Core Theme & Entry (Modify / Create):**
  - `index.html` — Update first-paint background (`#11161f` / `#f6f3ec`), remove `pixelify-sans` preload, update title/description
  - `src/lib/theme.ts` — Update theme background & meta `theme-color` (`#11161f` / `#f6f3ec`)
  - `src/modern-theme.css` (Create) — Global modern tokens, typography (`--sans`, `--mono`, override `--pixel`), `::selection`, `6px` scrollbar, sitewide de-pixelization overrides for `/resume`, project/blog detail pages, `InterviewTour`, and `PageLens`
  - `src/main.tsx` — Import `./modern-theme.css`
  - `tests/theme.test.mjs` — Align asserted hex values with `#11161f` / `#f6f3ec`
- **Data & Routing Layer (Modify / Create):**
  - `src/lib/siteCopy.ts` (Create) — Typed `zh-CN` copy registry with reserved `Locale` union for future i18n
  - `src/lib/siteProfile.ts` — Reorder `FEATURED_PROJECTS` (`CareerPilot` #1, `AIDR` #2, `Squabble` #3), add `WORK_PROJECTS` (`open-eBackup / OceanProtect` for `/projects` only — NEVER imported by `App.tsx`), add `experience` to `HOME_SECTIONS`
  - `src/lib/blogPosts.ts` — Add `BlogTopicGroup`, `getBlogTopicGroup()`, `getBlogTopicCounts()`, `getPostsByYear()` helpers
  - `src/lib/resume.ts` — Add `open-eBackup` / `OceanProtect` infrastructure details & public links under Huawei experience & resume projects; reorder featured projects with `CareerPilot` first
  - `src/SiteRoutes.tsx` — Add `/projects/careerpilot` redirect alias, hide `PageLens` on `/`, keep `AgentPanel` mounted as modern subpage drawer (and global event listener)
  - `vite.config.ts` — Add `projects/agent-interview` and `projects/careerpilot` to GitHub Pages route copies
  - `tests/blog-topics.test.mjs` (Create) — Unit tests for blog topic grouping, counts, and year grouping
- **Shared Agent & Chrome Components (Create / Modify):**
  - `src/lib/useAgentSession.ts` (Create) — Shared singleton store + React hook wrapping `loadWire`, `saveWire`, `runAgentTurn`, `leaveMessage`, `registerFormLauncher`, and CustomEvent hooks
  - `src/components/SiteHeader.tsx` & `src/navigation.css` — Sticky frosted-glass pill nav with circular `avatar.png`, `项目`/`博客`/`简历`, `Agent` button, Search icon, modern `ThemeToggle`
  - `src/components/ThemeToggle.tsx` — Crisp modern stroke Sun/Moon icons (no pixel rects)
  - `src/components/AgentPanel.tsx` & `src/agent-drawer.css` (Create) — Modern frosted-glass slide-over drawer triggered from navbar on subpages (removes bottom-right floating pixel robot)
  - `src/components/SiteSearch.tsx` & `src/search.css` — Modern dark/light rounded search modal
- **Conversational Homepage (Create / Modify):**
  - `src/components/ChatReveal.tsx` (Create) — `IntersectionObserver` scroll-triggered spring reveal wrapper honoring `prefers-reduced-motion`
  - `src/components/ProjectVisual.tsx` (Create) — Custom non-pixel soft vector graphics for `CareerPilot`, `AIDR`, `Squabble`
  - `src/components/InlineAgentThread.tsx` (Create) — Seamless in-thread live AI Agent messages, typing dots, tool traces, inline leave-message card, 3 high-signal action chips, and rounded composer bar
  - `src/App.tsx` & `src/home.css` — Full 5-turn conversational homepage with Hero sticker, CareerPilot #1 lead card + AIDR/Squabble 2-up, 3-row timeline card (no OceanProtect/open-eBackup on `/`), 4-post writing card with topic pills, emoji reactions, social pills + inline WeChat copy, reserved `简 / EN` pill, and `InlineAgentThread`
- **Subpages (Modify):**
  - `src/pages/ProjectsPage.tsx` & `src/content-pages.css` — Modern rounded showcase cards with `CareerPilot` #1, `AIDR`, `Squabble`, plus dedicated Huawei `open-eBackup / OceanProtect` infrastructure card with external links
  - `src/pages/BlogPage.tsx` — URL-synced `?topic=` filter pills + year-grouped (`2026`) modern rounded directory
  - `src/pages/ResumePage.tsx` — Render optional external links on experience/project items for `open-eBackup` & `OceanProtect`
  - `src/pages/ProjectDetailPage.tsx` — Update `agent-interview` metadata to `CareerPilot` (`原 Agent Interview`)

---

### Task 1: Copy Illustrated Assets & Update Theme Foundation

**Files:**
- Create: `public/images/hero-sticker.png`, `public/images/avatar.png`
- Create: `src/modern-theme.css`
- Modify: `index.html`, `src/lib/theme.ts`, `src/main.tsx`, `tests/theme.test.mjs`

- [ ] **Step 1: Copy transparent `hero-sticker.png` and cropped `avatar.png` into `public/images/`.**
- [ ] **Step 2: Update `tests/theme.test.mjs` expectations to `#11161f` (night) and `#f6f3ec` (day), run `node --test tests/theme.test.mjs` to confirm failure before implementation.**
- [ ] **Step 3: Update `index.html` and `src/lib/theme.ts` to `#11161f` / `#f6f3ec` and remove `pixelify-sans` preload.**
- [ ] **Step 4: Create `src/modern-theme.css` with refined dark/light CSS variables, modern sans/mono font stacks (overriding `--pixel`), warm-coral `::selection`, `6px` custom scrollbar, and sitewide de-pixelization overrides for `/resume`, detail pages, `InterviewTour`, and `PageLens`. Import it in `src/main.tsx`.**
- [ ] **Step 5: Run `node --test tests/theme.test.mjs` and verify PASS.**

### Task 2: Update Data Layer, `CareerPilot` Lead Priority, `open-eBackup` Company Work & Blog Helpers

**Files:**
- Create: `src/lib/siteCopy.ts`, `tests/blog-topics.test.mjs`
- Modify: `src/lib/siteProfile.ts`, `src/lib/blogPosts.ts`, `src/lib/resume.ts`, `src/SiteRoutes.tsx`, `vite.config.ts`

- [ ] **Step 1: Write `tests/blog-topics.test.mjs` testing `getBlogTopicGroup`, `getBlogTopicCounts`, and `getPostsByYear`, plus checking `FEATURED_PROJECTS[0].slug === 'agent-interview'` (`CareerPilot`) and `WORK_PROJECTS` contains `open-eBackup`. Run to verify failure.**
- [ ] **Step 2: Implement helpers in `src/lib/blogPosts.ts`, update `src/lib/siteProfile.ts` (CareerPilot #1, AIDR #2, Squabble #3; `HOME_SECTIONS` includes `experience`; `WORK_PROJECTS` holds Huawei `open-eBackup / OceanProtect` infrastructure entry for `/projects` only), update `src/lib/resume.ts`, and create `src/lib/siteCopy.ts`.**
- [ ] **Step 3: Update `src/SiteRoutes.tsx` (add `/projects/careerpilot` redirect, hide `PageLens` on `/`) and `vite.config.ts` (add `projects/agent-interview` and `projects/careerpilot` static route copies).**
- [ ] **Step 4: Run `node --test tests/theme.test.mjs tests/search.test.mjs tests/blog-topics.test.mjs` and verify ALL PASS.**

### Task 3: Extract Shared Agent Session & Modernize Global Chrome (`SiteHeader`, `ThemeToggle`, `AgentPanel`, `SiteSearch`)

**Files:**
- Create: `src/lib/useAgentSession.ts`, `src/agent-drawer.css`
- Modify: `src/components/SiteHeader.tsx`, `src/navigation.css`, `src/components/ThemeToggle.tsx`, `src/components/AgentPanel.tsx`, `src/components/SiteSearch.tsx`, `src/search.css`

- [ ] **Step 1: Implement `src/lib/useAgentSession.ts` with a shared module-level store (`useSyncExternalStore`) synchronizing `wire`, `isSending`, `phase`, `toolTraces`, `notes`, `showForm`, `form`, `formError`, `ask()`, `submitForm()`, `clearHistory()`, `startTour()`, and `openMessageForm()`.**
- [ ] **Step 2: Refactor `src/components/AgentPanel.tsx` into a modern frosted-glass slide-over drawer (`src/agent-drawer.css`) opened via `lueyu-agent:open-drawer` (no bottom-right floating pixel robot), sharing `useAgentSession`.**
- [ ] **Step 3: Modernize `src/components/ThemeToggle.tsx` (crisp vector Sun/Moon), `src/components/SiteHeader.tsx` & `src/navigation.css` (sticky frosted-glass pill with `avatar.png`, `项目`/`博客`/`简历`, `Agent` button, Search icon, ThemeToggle), and `src/search.css` / `SiteSearch.tsx`.**

### Task 4: Build Conversational Homepage (`App.tsx`, `ChatReveal`, `ProjectVisual`, `InlineAgentThread`, `home.css`)

**Files:**
- Create: `src/components/ChatReveal.tsx`, `src/components/ProjectVisual.tsx`, `src/components/InlineAgentThread.tsx`
- Modify: `src/App.tsx`, `src/home.css`

- [ ] **Step 1: Create `ChatReveal.tsx` (`IntersectionObserver` spring reveal with `prefers-reduced-motion` fallback) and `ProjectVisual.tsx` (non-pixel soft vector graphics for `CareerPilot`, `AIDR`, `Squabble`).**
- [ ] **Step 2: Create `InlineAgentThread.tsx` rendering live user/agent chat bubbles, typing dots, tool-call trace pills, inline leave-message form, 3 high-signal action chips (`现场翻他仓库源码`, `3 分钟面试官导览`, `给 Lueyu 留言`), and rounded bottom composer.**
- [ ] **Step 3: Rewrite `src/App.tsx` and `src/home.css` with the exact 5-turn conversational stream: Hero + `hero-sticker.png`, Opening coral bubble, Q1 (`CareerPilot` flagship lead card + `AIDR`/`Squabble` 2-up + emoji reaction), Q2 (3-row timeline card without OceanProtect/open-eBackup), Q3 (topic pills + latest 4 single-line titles + emoji reaction), Q4 (social pills + inline WeChat popover + reserved `简 / EN` pill + closing coral bubble + `InlineAgentThread`), and minimal footer.**

### Task 5: Rebuild `/projects`, `/blog`, and Polish `/resume` & `ProjectDetailPage`

**Files:**
- Modify: `src/pages/ProjectsPage.tsx`, `src/pages/BlogPage.tsx`, `src/pages/ResumePage.tsx`, `src/pages/ProjectDetailPage.tsx`, `src/content-pages.css`

- [ ] **Step 1: Rebuild `ProjectsPage.tsx` with modern rounded cards (`CareerPilot`, `AIDR`, `Squabble` + dedicated Huawei `open-eBackup / OceanProtect` enterprise infrastructure card linking to GitCode & Huawei product page) and category filters.**
- [ ] **Step 2: Rebuild `BlogPage.tsx` with `useSearchParams` `?topic=` filter pills (`全部` / `CareerPilot` / `Squabble` / `AIDR`) and year-grouped (`2026`) modern single-line directory rows.**
- [ ] **Step 3: Update `ResumePage.tsx` to render public links for `open-eBackup` / `OceanProtect` under Huawei experience & projects, and update `ProjectDetailPage.tsx` (`CareerPilot · 原 Agent Interview`).**

### Task 6: Verification, Build, Visual QA & Commit

- [ ] **Step 1: Run `node --test tests/theme.test.mjs tests/search.test.mjs tests/blog-topics.test.mjs` — expect 100% PASS.**
- [ ] **Step 2: Run `npm run build` (`tsc --noEmit && vite build`) — expect exit code 0.**
- [ ] **Step 3: Verify rendered live site (`vite preview`) across Desktop & Mobile, Dark & Light themes on `/`, `/projects`, `/blog?topic=CareerPilot`, `/resume`, and `/projects/aidr`; confirm zero mention of `open-eBackup`/`OceanProtect` on `/` and full visibility on `/projects` & `/resume`.**
- [ ] **Step 4: Review `git status` and commit cleanly.**
