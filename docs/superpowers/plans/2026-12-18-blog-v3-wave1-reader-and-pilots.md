# Blog v3 Wave 1（极致阅读器底座 + 3 篇样板闭环）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete Blog v3 editorial index (`/blog`) and asymmetric reader engine (`/blog/<slug>`) matching the signed-off Figma frames (`f4Arj45aOrkVV2S3OHkUy3` Page `80:88`), and validate all three content workflows end-to-end on Wave 1 pilots: 1 new project panorama (`InterviewBuddySystemOverview`), 1 flagship refinement with interactive lab (`InterviewBuddyContextCache` + `KVCacheLab`), and 1 mid-era zero-figure rewrite (`CareerPilotHybridRoutingWorkflow`).

**Architecture:** Retain lightweight static Vite + React TSX components (zero MDX build-chain bloat) driven by three strongly typed metadata modules (`blogProjects.ts`, `blogGlossary.ts`, extended `blogPosts.ts`). Render desktop `220px` sticky TOC + `760px` golden prose column + `2px` progress bar + `30s ProjectContextStrip` + opaque `<BpTerm>` popovers/sheets + `<BpDeepDive>` disclosures + same-project series prev/next navigation, synced 100% with `modern-theme.css` tokens (`#F6F3EC` / `#11161F`).

**Tech Stack:** React 19, React Router 7, TypeScript 5.7, Vite 8, Node `node:test`, Figma MCP (4-piece dual-theme SVG export via `ResponsiveSvgFigure`).

---

## File Structure Map (Wave 1)

**Create:**
- `src/lib/blogProjects.ts` — 3-project blueprint registry (plain-language 1-liner, color tone, overview slug, subsystem nodes).
- `src/lib/blogGlossary.ts` — Centralized glossary dictionary (~38 recurring AI Agent / RAG / Distributed Systems terms).
- `src/components/blog/ProjectContextStrip.tsx` — 30-second project coordinate strip + highlighted mini subsystem bar + optional evolution banner.
- `src/components/blog/BlogToc.tsx` — Top `2px` reading progress hairline, desktop left `220px` sticky TOC, and mobile compact sticky TOC bar + opaque drawer.
- `src/components/blog/labs/KVCacheLab.tsx` — Pure client-side interactive Prefix KV-Cache invalidation simulator backed by real 30-turn benchmark measurements.
- `src/components/InterviewBuddyOverviewFigure.tsx` + `src/assets/interviewbuddy-overview/{desktop,mobile}-{light,dark}.svg` — 4-piece Figma panorama SVG for InterviewBuddy.
- `src/components/HybridRoutingFigure.tsx` + `src/assets/hybrid-routing/{desktop,mobile}-{light,dark}.svg` — 4-piece Figma architecture SVG for Three-Tier Hybrid Routing & Signal State Machine.
- `src/components/blog/InterviewBuddySystemOverview.tsx` — New flagship orientation article for InterviewBuddy.
- `src/blog-reader.css` — All Blog v3 reader layout, TOC, ProjectContextStrip, opaque `<BpTerm>` popover/sheet, `<BpDeepDive>`, `<BpBoundary>`, `KVCacheLab`, and equal-height roadmap styles.
- `tests/blog-v3-metadata.test.mjs` — Unit tests covering project blueprints, glossary integrity, post archetype/subsystem/lineage validation, same-project series ordering, and `vite.config.ts` static route coverage.

**Modify:**
- `src/lib/blogPosts.ts` — Add `kind`, `subsystemId`, `seriesOrder`, `lineage`, `keyTakeaways` to all posts; insert `interviewbuddy-system-overview`; add `getPostKindLabel`, `getSeriesNeighbors`, `getMainlinePosts`, `getEvolvedPosts`.
- `src/components/blog/bp.tsx` — Add stable `id` + `data-toc-section` to `BpSection`; add `<BpTerm>`, `<BpDeepDive>`, `<BpBoundary>`.
- `src/pages/BlogPage.tsx` & `src/content-pages.css` — Equal-height 3-project roadmap cards (bottom-aligned CTAs), mainline/evolution view switch, open Swiss hairline list, evolution lineage band, zero "含xx演示" labels.
- `src/pages/BlogPostPage.tsx` — Asymmetric `220px` TOC + `760px` prose stage, `ProjectContextStrip`, single `KeyTakeaways` card (replacing duplicate `ed-tldr` + `.bp-summary`), same-project prev/next cards.
- `src/components/blog/InterviewBuddyContextCache.tsx` — Polish opening (remove duplicate `.bp-summary`), wire `<BpTerm>`, `<BpDeepDive>`, `<BpBoundary>`, and embed `<KVCacheLab />`.
- `src/components/blog/CareerPilotHybridRoutingWorkflow.tsx` — Full v3 rewrite (zero first-person, zero `B2/B10/PR#`/filenames, intuition-first opening, `<HybridRoutingFigure />`, `<BpTerm>`, `<BpDeepDive>`, `<BpBoundary>`).
- `tests/blog-topics.test.mjs` — Update InterviewBuddy count from `17` to `18`.
- `vite.config.ts` — Register `'blog/interviewbuddy-system-overview'` in `github-pages-project-routes` (committed in separate Commit 2 per `writing-blog-posts` rule).

---

### Task 1: Create Project Blueprint Registry (`blogProjects.ts`) & Glossary (`blogGlossary.ts`) with TDD

**Files:**
- Create: `src/lib/blogProjects.ts`
- Create: `src/lib/blogGlossary.ts`
- Test: `tests/blog-v3-metadata.test.mjs`

- [ ] **Step 1: Write the failing unit tests for project blueprints and glossary**

Create `tests/blog-v3-metadata.test.mjs`:

```js
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import ts from 'typescript'

function loadTs(url) {
  const source = readFileSync(url, 'utf8')
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText
  const context = vm.createContext({
    exports: {},
    require: (specifier) => loadTs(new URL(`${specifier}.ts`, url)),
  })
  vm.runInContext(compiled, context)
  return context.exports
}

const projects = loadTs(new URL('../src/lib/blogProjects.ts', import.meta.url))
const glossary = loadTs(new URL('../src/lib/blogGlossary.ts', import.meta.url))

test('all 3 project blueprints define plain-language summary, overview metadata, and subsystem coordinates', () => {
  for (const group of ['InterviewBuddy', 'AIDR', 'Squabble']) {
    const bp = projects.getBlogProjectBlueprint(group)
    assert.ok(bp, `Missing blueprint for ${group}`)
    assert.ok(bp.oneLiner.length >= 16, `Too short oneLiner for ${group}`)
    assert.ok(bp.subsystems.length >= 3, `Too few subsystems for ${group}`)
    assert.ok(bp.projectPagePath.startsWith('/projects/'))
  }
  assert.equal(projects.getBlogProjectBlueprint('InterviewBuddy').subsystems.length, 6)
  assert.equal(projects.getBlogProjectBlueprint('AIDR').subsystems.length, 3)
  assert.equal(projects.getBlogProjectBlueprint('Squabble').subsystems.length, 4)
})

test('glossary contains core cross-post terms with analogy and engineering explanation', () => {
  for (const id of ['prefix-kv-cache', 'ttft', 'rrf', 'mrl', 'nli', 'ece', 'tpr-fpr5', 'sim-to-real', 'hitl', 'outbox', 'react', 'strict-schema']) {
    const entry = glossary.getGlossaryEntry(id)
    assert.ok(entry, `Missing glossary entry: ${id}`)
    assert.ok(entry.term.length > 0)
    assert.ok(entry.analogy.length >= 12)
    assert.ok(entry.meaning.length >= 12)
  }
  assert.equal(glossary.getGlossaryEntry('does-not-exist'), undefined)
})
```

- [ ] **Step 2: Run the new test to verify it fails**

Run: `Set-Location "d:\personal-webpage\lueyu.github.io"; node --test tests/blog-v3-metadata.test.mjs`
Expected: FAIL with `ENOENT` for `src/lib/blogProjects.ts`.

- [ ] **Step 3: Implement `src/lib/blogProjects.ts`**

Create `src/lib/blogProjects.ts`:

```ts
export type BlogProjectGroup = 'InterviewBuddy' | 'AIDR' | 'Squabble'

export interface ProjectSubsystemNode {
  id: string
  label: string
  shortLabel: string
}

export interface BlogProjectBlueprint {
  group: BlogProjectGroup
  displayName: string
  badgeLabel: string
  tone: 'blue' | 'coral' | 'green'
  oneLiner: string
  overviewSlug?: string
  overviewReady: boolean
  overviewCta: string
  projectPagePath: string
  repoUrl: string
  subsystems: ProjectSubsystemNode[]
}

export const BLOG_PROJECT_BLUEPRINTS: Record<BlogProjectGroup, BlogProjectBlueprint> = {
  InterviewBuddy: {
    group: 'InterviewBuddy',
    displayName: 'InterviewBuddy',
    badgeLabel: '主力旗舰',
    tone: 'blue',
    oneLiner: '生产级 AI 面试准备 Agent：整合个人资料检索、多轮模拟面试、上下文缓存与自动复盘闭环。',
    overviewSlug: 'interviewbuddy-system-overview',
    overviewReady: true,
    overviewCta: '先读全景导读（8 分钟建立全局） →',
    projectPagePath: '/projects/agent-interview',
    repoUrl: 'https://github.com/Lueyu/InterviewBuddy',
    subsystems: [
      { id: 'product', label: '1. 产品工作台', shortLabel: '产品' },
      { id: 'orchestration', label: '2. 编排与路由', shortLabel: '路由' },
      { id: 'rag', label: '3. 混合检索 RAG', shortLabel: 'RAG' },
      { id: 'context', label: '4. 上下文与缓存', shortLabel: '上下文' },
      { id: 'eval', label: '5. 评测与自进化', shortLabel: '评测' },
      { id: 'reliability', label: '6. 可靠与可观测', shortLabel: '可观测' },
    ],
  },
  AIDR: {
    group: 'AIDR',
    displayName: 'AIDR',
    badgeLabel: '安全与底座',
    tone: 'coral',
    oneLiner: '从真实工具调用图推导 AI Agent 爆炸半径的数据韧性平台，以及 11 规则轨迹风险评测基准。',
    overviewSlug: undefined,
    overviewReady: false,
    overviewCta: '查看项目主页与架构全貌 →',
    projectPagePath: '/projects/aidr',
    repoUrl: 'https://github.com/Lueyu/AIDR-trace-dataset',
    subsystems: [
      { id: 'graph', label: '1. 观测与保护图', shortLabel: '保护图' },
      { id: 'k8s', label: '2. 零后门 K8s 底座', shortLabel: 'K8s 底座' },
      { id: 'guard', label: '3. 风险基准与判官', shortLabel: '风险判官' },
    ],
  },
  Squabble: {
    group: 'Squabble',
    displayName: 'Squabble',
    badgeLabel: '多 Agent 投研',
    tone: 'green',
    oneLiner: '把多空辩论收敛进可追溯研报的自托管投研工作台，内置双语财报 RAG 与风控硬门。',
    overviewSlug: undefined,
    overviewReady: false,
    overviewCta: '查看项目主页与架构全貌 →',
    projectPagePath: '/projects/squabble',
    repoUrl: 'https://github.com/Lueyu/squabble',
    subsystems: [
      { id: 'contract', label: '1. 辩论与发布契约', shortLabel: '发布契约' },
      { id: 'workbench', label: '2. 日常工作台', shortLabel: '工作台' },
      { id: 'fin-rag', label: '3. 双语财报 RAG', shortLabel: '财报 RAG' },
      { id: 'risk', label: '4. 风控与模拟盘', shortLabel: '风控门' },
    ],
  },
}

export const BLOG_PROJECT_ORDER: readonly BlogProjectGroup[] = ['InterviewBuddy', 'AIDR', 'Squabble']

export function getBlogProjectBlueprint(group: BlogProjectGroup): BlogProjectBlueprint {
  return BLOG_PROJECT_BLUEPRINTS[group]
}
```

- [ ] **Step 4: Implement `src/lib/blogGlossary.ts`**

Create `src/lib/blogGlossary.ts` with ~25–38 curated high-frequency terms (covering Wave 1–4 posts), each with `id`, `term`, `zhName`, `analogy`, `meaning`:

```ts
export interface GlossaryEntry {
  id: string
  term: string
  zhName: string
  analogy: string
  meaning: string
}

export const BLOG_GLOSSARY: Record<string, GlossaryEntry> = {
  'prefix-kv-cache': {
    id: 'prefix-kv-cache',
    term: 'Prefix KV-Cache',
    zhName: '前缀键值缓存',
    analogy: '就像开卷考试把算过的草稿纸贴在黑板上直接复用——只要开头一字未改就能按 1–4 折计费；一旦开头改了 1 个字，后面整张草稿瞬间作废重算。',
    meaning: '大模型推理引擎按块缓存从第 0 个 Token 开始连续一致的注意力键值状态，前缀字节完全恒定即可跳过重复 Prefill 计算。',
  },
  ttft: {
    id: 'ttft',
    term: 'TTFT',
    zhName: '首字响应延迟（Time To First Token）',
    analogy: '就像去餐厅点单后，从下单到第一道菜端上桌的等待时间——决定用户觉得系统是“秒回”还是“卡死了”。',
    meaning: '从用户发出请求到客户端收到大模型第一个流式输出字符之间的总耗时，涵盖路由、检索、压缩阻塞与 Prefill。',
  },
  prefill: {
    id: 'prefill',
    term: 'Prefill',
    zhName: '预填充阶段',
    analogy: '就像答卷前先把整张试卷和参考材料通读一遍记在脑子里，读完才开始落笔写第一个字。',
    meaning: '推理引擎一次性并行计算所有输入提示词与历史上下文的 KV 状态的过程，直接决定首字延迟与输入算力成本。',
  },
  rrf: {
    id: 'rrf',
    term: 'Weighted RRF',
    zhName: '加权倒数排名融合',
    analogy: '就像两位评委（一个擅长精准抠字眼、一个擅长懂口语语义）分别排座次，再按可靠程度给权重折算总名次，避免弱选手把强选手拉下水。',
    meaning: 'Reciprocal Rank Fusion 的加权变体：按 1 / (k + rank) 将词法检索与向量检索的离散名次融合，消除跨路打分尺度不一致问题。',
  },
  bm25: {
    id: 'bm25',
    term: 'Okapi BM25',
    zhName: '经典词法相关性打分',
    analogy: '像查字典索引：精准核对关键词出现频次与稀缺度，专业术语和参数名一找一个准，但遇到换说法的口语就容易漏掉。',
    meaning: '基于词频饱和度、文档长度归一化与逆文档频率（IDF）的精确词法排序算法，计算耗时仅毫秒级。',
  },
  mrl: {
    id: 'mrl',
    term: 'MRL 降维',
    zhName: '俄罗斯套娃表征学习（Matryoshka Representation Learning）',
    analogy: '像把最重要的摘要写在每张卡片前 5 行——急用时只看前 512 维就能保留绝大部分含义，既省空间又提速。',
    meaning: '训练时让向量的前部子维度独立保持高语义质量，允许生产按预算安全截断高维向量（如 2560d → 512d）而不显著掉召回。',
  },
  nli: {
    id: 'nli',
    term: 'NLI',
    zhName: '自然语言推理（Natural Language Inference）',
    analogy: '像逻辑校对员：给你一段证据和一句结论，判断两者是“完全支撑（蕴含）”、“互相打架（矛盾）”还是“毫不相干（中立）”。',
    meaning: '用于核验生成答案是否忠实于检索证据，或判定新写入记忆与旧记忆是否存在事实覆盖与冲突。',
  },
  ece: {
    id: 'ece',
    term: 'ECE',
    zhName: '期望校准误差（Expected Calibration Error）',
    analogy: '天气预报说“80% 概率下雨”的日子里，如果实际上有 80% 真下了雨，就叫校准极佳；老是喊 99% 却一半没下，就是严重盲目自信。',
    meaning: '衡量模型输出的置信度概率与真实命中率之间的偏差，越小说明分数越能可靠用于线上分流阈值。',
  },
  'tpr-fpr5': {
    id: 'tpr-fpr5',
    term: 'TPR@FPR5',
    zhName: '5% 误报上限下的真风险检出率',
    analogy: '安检门每放过 100 个好人最多只允许错拦 5 个的前提下，到底能抓出多少真正带违禁品的人。',
    meaning: '生产安全拦截最关键的实用指标：在严控误扰正常用户的硬约束下衡量安全模型的真实拦截上限。',
  },
  'sim-to-real': {
    id: 'sim-to-real',
    term: 'Sim-to-Real 鸿沟',
    zhName: '仿真数据与真实环境的表现落差',
    analogy: '驾校科目二标准场地考 100 分，一上晚高峰真实路口却频繁熄火——干净合成考题往往隐藏了真实环境的噪音与伪装。',
    meaning: '模型在合成数据上取得极高指标，落回真实隔离沙箱或生产轨迹时性能大幅跳水的系统性偏差。',
  },
  hitl: {
    id: 'hitl',
    term: 'HITL',
    zhName: '人在回路审批（Human-in-the-Loop）',
    analogy: '实习生可以随便翻资料、写修改建议，但凡是要真往生产数据库落笔写入，必须提交审批单等负责人点确认。',
    meaning: '对 Agent 高危写操作实施物理权限隔离与显式人工确认机制，防止模型幻觉直接篡改持久状态。',
  },
  outbox: {
    id: 'outbox',
    term: '事务性 Outbox',
    zhName: '发件箱模式（Transactional Outbox）',
    analogy: '就像寄重要挂号信前先把回执和信件内容写进同一本账本——即便邮差中途晕倒（进程被强杀），换人接着发也不会重寄或漏寄。',
    meaning: '将业务状态写入与待执行的异步外部任务放在同一数据库事务提交，由后台 Worker 幂等认领执行，杜绝崩溃重复扣费。',
  },
  react: {
    id: 'react',
    term: 'ReAct 循环',
    zhName: '推理-行动交替循环（Reason + Act）',
    analogy: '像侦探办案：先根据线索想下一步查什么（推理），再去查档案或问人（调工具），拿到新证据再决定继续查还是结案。',
    meaning: 'Agent 在单轮任务中多步自主调用外部工具、吸收观测结果并收敛出最终回答的执行范式。',
  },
  'strict-schema': {
    id: 'strict-schema',
    term: 'Strict Schema',
    zhName: '受约束结构化输出',
    analogy: '像填标准机读答题卡：只允许在规定格子里涂枚举值，彻底杜绝模型自由发挥写散文导致程序解析崩溃。',
    meaning: '通过 JSON Schema 约束采样空间，确保大模型返回严格符合字段类型与枚举契约的结构化信号。',
  },
  'macro-f1': {
    id: 'macro-f1',
    term: 'Macro-F1',
    zhName: '宏平均 F1 分数',
    analogy: '不管大类还是冷门小类，每个类别在成绩单上占同等话语权——靠只猜高频大类混高分的“偏科生”立刻原形毕露。',
    meaning: '对每个类别单独计算 F1 后再取算术平均的分类指标，专门用来暴露长尾意图召回短板。',
  },
  'observation-masking': {
    id: 'observation-masking',
    term: '观察屏蔽',
    zhName: '工具返回折叠（Observation Masking）',
    analogy: '查完一本 500 页的厚手册后，只把关键页码和结论记进笔记本，不再每说一句话都把整本手册重新念一遍。',
    meaning: '在多步 ReAct 循环中对超长历史工具输出做批量占位折叠，但需成批按阈值触发而非逐轮原地改写，以免击穿前缀缓存。',
  },
  'heterogeneous-judge': {
    id: 'heterogeneous-judge',
    term: '跨家族异构裁判',
    zhName: '异源模型评测（Cross-Family Judge）',
    analogy: '写作文的考生绝不能自己批自己的卷子——请完全不同学校的阅卷老师来打分，才能杜绝“自夸式”偏见。',
    meaning: '使用与被测主生成模型完全不同模型家族的大模型作为评测裁判，消除同源偏好与幻觉共谋。',
  },
  'optimistic-lock': {
    id: 'optimistic-lock',
    term: '乐观锁',
    zhName: '版本号并发控制',
    analogy: '多人改同一份文档时先核对版本号——如果有人在你保存前抢先改过，系统拒绝静默覆盖并提示重试。',
    meaning: '基于版本字段的轻量并发防冲突机制，保证状态机推进在并发请求下不会越步或错乱覆盖。',
  },
}

export function getGlossaryEntry(id: string): GlossaryEntry | undefined {
  return BLOG_GLOSSARY[id]
}
```

- [ ] **Step 5: Run tests to verify Task 1 passes**

Run: `Set-Location "d:\personal-webpage\lueyu.github.io"; node --test tests/blog-v3-metadata.test.mjs`
Expected: PASS (2/2 tests pass).

- [ ] **Step 6: Commit Task 1**

```powershell
Set-Location "d:\personal-webpage\lueyu.github.io"
git add src/lib/blogProjects.ts src/lib/blogGlossary.ts tests/blog-v3-metadata.test.mjs
git commit -m "feat(blog): add project blueprints and glossary registries with unit tests"
```

---

### Task 2: Extend `blogPosts.ts` with Archetypes, Subsystems, Lineage, Takeaways & Same-Project Series Ordering

**Files:**
- Modify: `src/lib/blogPosts.ts`
- Modify: `tests/blog-topics.test.mjs`
- Modify: `tests/blog-v3-metadata.test.mjs`

- [ ] **Step 1: Extend `tests/blog-v3-metadata.test.mjs` with failing tests for new `blogPosts` contracts**

Append to `tests/blog-v3-metadata.test.mjs`:

```js
const blog = loadTs(new URL('../src/lib/blogPosts.ts', import.meta.url))

test('every blog post declares valid kind, subsystemId, seriesOrder, and human-readable kind label', () => {
  const validKinds = new Set(['overview', 'arch-eval', 'design', 'postmortem'])
  const slugs = new Set(blog.BLOG_POSTS.map((p) => p.slug))

  for (const post of blog.BLOG_POSTS) {
    assert.ok(validKinds.has(post.kind), `Invalid kind on ${post.slug}: ${post.kind}`)
    const label = blog.getBlogPostKindLabel(post.kind)
    assert.ok(label && !/overview|arch-eval|design|postmortem/i.test(label), `Raw enum leaked for ${post.kind}`)

    const group = blog.getBlogTopicGroup(post)
    const bp = projects.getBlogProjectBlueprint(group)
    const validSubs = new Set(['overview', ...bp.subsystems.map((s) => s.id)])
    assert.ok(validSubs.has(post.subsystemId), `Invalid subsystemId ${post.subsystemId} on ${post.slug}`)
    assert.equal(typeof post.seriesOrder, 'number', `Missing seriesOrder on ${post.slug}`)

    if (post.lineage?.supersededBy) {
      assert.ok(slugs.has(post.lineage.supersededBy), `Broken supersededBy on ${post.slug}: ${post.lineage.supersededBy}`)
    }
  }
})

test('same-project series navigation never jumps across projects', () => {
  for (const post of blog.BLOG_POSTS) {
    const group = blog.getBlogTopicGroup(post)
    const { prev, next } = blog.getSeriesNeighbors(post.slug)
    if (prev) assert.equal(blog.getBlogTopicGroup(prev), group, `Cross-project prev on ${post.slug}`)
    if (next) assert.equal(blog.getBlogTopicGroup(next), group, `Cross-project next on ${post.slug}`)
  }
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `Set-Location "d:\personal-webpage\lueyu.github.io"; node --test tests/blog-v3-metadata.test.mjs`
Expected: FAIL because `kind`, `subsystemId`, `seriesOrder`, `getBlogPostKindLabel`, `getSeriesNeighbors` do not exist yet.

- [ ] **Step 3: Update `src/lib/blogPosts.ts`**

Add types and helpers:

```ts
export type BlogPostKind = 'overview' | 'arch-eval' | 'design' | 'postmortem'

export interface BlogPostLineage {
  status: 'current' | 'evolved'
  supersededBy?: string
  note?: string
}

export interface BlogKeyTakeaway {
  value: string
  label: string
  tone: 'green' | 'blue' | 'coral'
}

export const BLOG_POST_KIND_LABELS: Record<BlogPostKind, string> = {
  overview: '全景导读',
  'arch-eval': '架构与评测',
  design: '功能与设计',
  postmortem: '生产复盘',
}

export function getBlogPostKindLabel(kind: BlogPostKind, locale: 'zh-CN' | 'en' = 'zh-CN'): string {
  if (locale === 'en') {
    const enMap: Record<BlogPostKind, string> = {
      overview: 'Overview',
      'arch-eval': 'Architecture & Eval',
      design: 'Design Rationale',
      postmortem: 'Postmortem',
    }
    return enMap[kind]
  }
  return BLOG_POST_KIND_LABELS[kind]
}
```

Add `kind`, `subsystemId`, `seriesOrder`, `lineage`, `keyTakeaways` to `BlogPostMeta` and add `'system-overview'` to `BlogVisualKind`.
Insert the new Wave 1 overview entry `interviewbuddy-system-overview` at the top of `BLOG_POSTS` (`seriesOrder: 1`, `kind: 'overview'`, `subsystemId: 'overview'`, `featured: true`, `isNew: true`), populate `kind`, `subsystemId`, `seriesOrder`, and `lineage` for all existing 22 posts per Section 4 of the Design Spec (`RAG v2` → `supersededBy: 'interviewbuddy-rag-v3-ablation-and-production-architecture'`, `Auto Routing` → `supersededBy: 'careerpilot-hybrid-routing-and-semantic-workflow'`, `Token Economics` & `Three-Tier Memory` → `supersededBy: 'interviewbuddy-context-cache-and-async-compaction'`, `Agent Workspace` → `supersededBy: 'careerpilot-product-redesign'`), and populate `keyTakeaways` for the 3 Wave 1 pilot posts.
Add series & partition helper functions:

```ts
export function isEvolvedPost(post: BlogPostMeta): boolean {
  return post.lineage?.status === 'evolved'
}

export function getSortedProjectPosts(group: BlogTopicGroup, posts: readonly BlogPostMeta[] = BLOG_POSTS): BlogPostMeta[] {
  return posts
    .filter((post) => getBlogTopicGroup(post) === group)
    .sort((a, b) => a.seriesOrder - b.seriesOrder)
}

export function getSeriesNeighbors(
  slug: string,
  posts: readonly BlogPostMeta[] = BLOG_POSTS,
): { prev?: BlogPostMeta; next?: BlogPostMeta; index: number; total: number } {
  const current = posts.find((p) => p.slug === slug)
  if (!current) return { index: -1, total: 0 }
  const ordered = getSortedProjectPosts(getBlogTopicGroup(current), posts)
  const index = ordered.findIndex((p) => p.slug === slug)
  return {
    prev: index > 0 ? ordered[index - 1] : undefined,
    next: index >= 0 && index < ordered.length - 1 ? ordered[index + 1] : undefined,
    index,
    total: ordered.length,
  }
}
```

Also update `tests/blog-topics.test.mjs` expected count for InterviewBuddy from `17` to `18`.
*(Note: `vite.config.ts` static route registration test will remain our final reminder until Task 9's dedicated `vite.config.ts` commit, or register `'blog/interviewbuddy-system-overview'` in Task 9 right before build verification.)*

- [ ] **Step 4: Run metadata & topic unit tests**

Run: `Set-Location "d:\personal-webpage\lueyu.github.io"; node --test tests/blog-topics.test.mjs tests/blog-v3-metadata.test.mjs`
Expected: All tests pass except the `vite.config.ts` static-route check if deferred to Task 9 (or pass 100% once Task 9 adds the route).

- [ ] **Step 5: Commit Task 2**

```powershell
Set-Location "d:\personal-webpage\lueyu.github.io"
git add src/lib/blogPosts.ts tests/blog-topics.test.mjs tests/blog-v3-metadata.test.mjs
git commit -m "feat(blog): extend blogPosts metadata with archetypes, subsystems, lineage, and series helpers"
```

---

### Task 3: Build Reader Primitives (`bp.tsx`), `ProjectContextStrip`, `BlogToc`, and `blog-reader.css`

**Files:**
- Modify: `src/components/blog/bp.tsx`
- Create: `src/components/blog/ProjectContextStrip.tsx`
- Create: `src/components/blog/BlogToc.tsx`
- Create: `src/blog-reader.css`

- [ ] **Step 1: Upgrade `src/components/blog/bp.tsx`**

Update `BpSection` to auto-generate stable anchor IDs (`id={sectionId}` using `number ? 'sec-' + number : slugify(title)`) and `data-toc-title={title}` + `data-toc-number={number ?? ''}` so `BlogToc` discovers every section automatically with zero manual TOC duplication.
Add three new primitives:
1. `<BpTerm id="prefix-kv-cache" label?: string>`:
   - Looks up `getGlossaryEntry(id)`; if missing, renders plain `label ?? id` safely.
   - Renders an inline `<button type="button" className="bp-term-trigger">` with crisp subtle dotted coral underline.
   - Desktop (`>= 821px`): opens an **opaque** solid-surface floating popover (`var(--surface)`, `var(--border-hover)`, soft elevation shadow, never translucent) anchored cleanly below/above the trigger, dismissible via `Esc`, close button, or outside click.
   - Mobile (`<= 820px`): mounts an **opaque** bottom sheet into `document.body` via `createPortal` with dark backdrop + `Esc` / tap-outside dismiss.
2. `<BpDeepDive title: string; summary?: string; defaultOpen?: boolean; children: React.ReactNode>`:
   - Native `<details className="bp-deep-dive" open={defaultOpen}>` with clean hairline bar, rotating chevron, and smooth inner spacing for math derivations & raw benchmark tables.
3. `<BpBoundary title?: string; children: React.ReactNode>`:
   - Standardized honest tradeoff & "when NOT to use this architecture" container matching Figma `BpBoundary`.

- [ ] **Step 2: Create `src/components/blog/ProjectContextStrip.tsx`**

Renders the signed-off 30-second Project Context & Subsystem Coordinate card:
- Header row: `30 秒项目坐标` + right-aligned link to `overviewReady ? /blog/${bp.overviewSlug} : bp.projectPagePath` (hidden if current post IS the project's overview post).
- Plain-language 1-sentence project summary (`bp.oneLiner`) + current post's role.
- Horizontal wrapping mini subsystem strip (`bp.subsystems`) highlighting `subsystemId` as `· 本文坐标` (when `subsystemId === 'overview'`, highlights all subsystems as `全系统总览`).
- Optional Evolution Lineage Banner when `post.lineage?.status === 'evolved'` with direct `<Link to={/blog/${supersededBy}}>直达最新主力方案 →</Link>`.

- [ ] **Step 3: Create `src/components/blog/BlogToc.tsx`**

- Scans `#blog-article-body section[data-toc-title]` after `<Body />` mounts (using `MutationObserver` on `#blog-article-body` to handle React `lazy`/`Suspense` mount cleanly!).
- Computes smooth scroll progress (`0% → 100%`) driving the top `2px` hairline bar `.br-progress-bar`.
- Tracks active section via `IntersectionObserver` (`rootMargin: '-96px 0px -65% 0px'`).
- Desktop (`>= 1120px`): renders left `220px` sticky `<aside className="br-toc-rail">` with numbered vertical accent line (`2px` coral on active item), project overview shortcut, reading progress %, and `↑ 回到顶部`.
- Mobile (`< 1120px`): renders compact sticky bar under `SiteHeader` (`≡ 目录 · 01 节名` + `36% ▾`), clicking toggles an **opaque** `createPortal` drawer listing all sections + `Esc` / tap-outside close.
- If `sections.length === 0`, hides TOC gracefully and adds no empty rail.

- [ ] **Step 4: Create `src/blog-reader.css`**

Implement exact tokens and spacing from Figma frames `83:88`, `83:273`, `83:458`, `83:610`, `83:765`, `83:834`, `83:912`:
- Asymmetric desktop stage (`max-width: 1120px`, `grid-template-columns: 220px minmax(0, 760px)`, `gap: 56px`, centered).
- Single refined `KeyTakeaways` card (`border: 1px solid var(--border-soft)` + `4px` inner coral accent bar, 4-col metric strip on desktop / 2×2 on mobile).
- Opaque `<BpTerm>` popover & mobile portal bottom-sheet (`background: var(--surface)` — 100% solid, zero `backdrop-filter` bleed).
- Mobile `390px` rules enforcing `overflow-x: clip` and `scrollWidth <= 392`.

- [ ] **Step 5: Verify TypeScript compilation**

Run: `Set-Location "d:\personal-webpage\lueyu.github.io"; npx tsc --noEmit`
Expected: Exit code 0.

- [ ] **Step 6: Commit Task 3**

```powershell
Set-Location "d:\personal-webpage\lueyu.github.io"
git add src/components/blog/bp.tsx src/components/blog/ProjectContextStrip.tsx src/components/blog/BlogToc.tsx src/blog-reader.css
git commit -m "feat(blog): add Blog v3 reading primitives, ProjectContextStrip, Sticky TOC, and reader CSS"
```

---

### Task 4: Redesign `/blog` Index (`BlogPage.tsx` & `content-pages.css`) to Match Signed-Off Figma

**Files:**
- Modify: `src/pages/BlogPage.tsx`
- Modify: `src/content-pages.css`

- [ ] **Step 1: Implement `/blog` v3 Index in `src/pages/BlogPage.tsx`**

Replace the flat card wall with the signed-off editorial index:
1. Clean editorial header (`ENGINEERING NOTES · N 篇深度复盘`, H1 `工程博客与系统演进手记`, 1-line lead).
2. **「从这里读起 · 三大项目全景路线图」**: 3 equal-height cards (`InterviewBuddy`, `AIDR`, `Squabble`) rendered from `BLOG_PROJECT_BLUEPRINTS`:
   - Top content group: colored vertical bar + title + dynamic post count badge + 1-line summary + subsystem chips;
   - Bottom pinned footer group (`margin-top: auto`): hairline divider + primary CTA (`overviewReady` links to `/blog/${overviewSlug}`, otherwise `/projects/...`).
3. **Filter & Lineage Controls**: Project pills (`全部` / `InterviewBuddy` / `Squabble` / `AIDR`) + right-side scope switch (`主力架构` vs `含历史演进`, defaulting to showing Mainline first + Evolution Lineage band cleanly separated underneath so all posts are discoverable).
4. **Open Swiss Editorial List（主力架构与专题实录）**: Hairline horizontal rows (`1px solid var(--border-soft)`), left project dot + subsystem label (`185px`), center bold title + crisp 1-line subtitle/takeaway, right archetype pill (`全景导读` / `架构与评测` / `功能与设计` / `生产复盘`) + `readingTime · dateLabel`. **Zero "含xx演示" or `✦` badges anywhere.**
5. **演进谱系分区**: Clean nested surface strips for `lineage.status === 'evolved'` posts, each tagged `演进史` with a direct link to its `supersededBy` flagship post (`后续已升级至 ... →`).

- [ ] **Step 2: Add equal-height roadmap & Swiss hairline list styles in `src/content-pages.css`**

Ensure `.blog-roadmap-grid` uses `display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: stretch; gap: 18px;` and `.blog-roadmap-card` uses `display: flex; flex-direction: column; justify-content: space-between; height: 100%;` so all 3 cards align to identical height on desktop (`>= 960px`) and stack cleanly on mobile (`< 960px`).

- [ ] **Step 3: Build & test**

Run: `Set-Location "d:\personal-webpage\lueyu.github.io"; npm run build; node --test tests/blog-topics.test.mjs tests/blog-v3-metadata.test.mjs`
Expected: Typecheck and Vite build succeed cleanly.

- [ ] **Step 4: Commit Task 4**

```powershell
Set-Location "d:\personal-webpage\lueyu.github.io"
git add src/pages/BlogPage.tsx src/content-pages.css
git commit -m "feat(blog): redesign /blog index with equal-height project roadmap and Swiss editorial list"
```

---

### Task 5: Upgrade `/blog/<slug>` Reader (`BlogPostPage.tsx`)

**Files:**
- Modify: `src/pages/BlogPostPage.tsx`

- [ ] **Step 1: Wire the asymmetric reader stage, `BlogToc`, `ProjectContextStrip`, single `KeyTakeaways`, and same-project series nav**

Update `src/pages/BlogPostPage.tsx`:
- Import `../blog-reader.css`, `BlogToc`, `ProjectContextStrip`, `getBlogPostKindLabel`, `getSeriesNeighbors`, `getBlogTopicGroup`, `getBlogProjectBlueprint`.
- Register `interviewbuddy-system-overview` in `POST_BODIES`.
- Layout:
  - Render `<BlogToc post={post} />` providing the top `2px` progress bar, desktop left `220px` sticky rail, and mobile sticky TOC bar.
  - Main golden column (`max-width: 760px`):
    - Compact breadcrumb (`← 全部文章` · human-readable archetype pill · `Project · Subsystem` · date & GitHub link).
    - Calm editorial Hero (`h1` + `subtitle`).
    - `<ProjectContextStrip post={post} />` (30-second project coordinate card + mini subsystem highlight + optional evolution banner).
    - **Eliminate duplicate TL;DR**: If `post.keyTakeaways?.length`, render the single refined `KeyTakeawaysCard` (4px inner coral accent strip + 3–4 tabular metric chips) cleanly *after* the article's intuition opening or right at top before `<Body />`? Wait — per our signed-off Figma (`83:458`), **Intuition Opening (2 short paragraphs) sits BEFORE the Single Key Takeaways Card**, so let's expose a `<BpTakeaways items={...} note={...} />` component in `bp.tsx` for v3 articles (so the author places it right after the 2-paragraph intuition hook, matching Figma 1:1!), while legacy non-v3 articles (Wave 2–4 transition) fall back cleanly to the single `ed-tldr` card ONLY when `post.keyTakeaways` is not yet migrated! Zero double summary on v3 posts, zero empty box on legacy posts!
    - Wrap `<Suspense fallback={<BlogBodySkeleton />}><Body /></Suspense>` inside `<div id="blog-article-body">`.
    - Replace cross-project `DetailNextCard` with **Same-Project Series Navigation** (`getSeriesNeighbors(post.slug)`): left `← 同项目上一篇`, right `同项目下一篇 →` (falling back gracefully to the project's `全景导读` or `/blog` at boundaries).

- [ ] **Step 2: Run build & tests**

Run: `Set-Location "d:\personal-webpage\lueyu.github.io"; npx tsc --noEmit`
Expected: Exit code 0 (after Task 7 creates `InterviewBuddySystemOverview.tsx`, or scaffold stub import in Task 7).

- [ ] **Step 3: Commit Task 5**

```powershell
Set-Location "d:\personal-webpage\lueyu.github.io"
git add src/pages/BlogPostPage.tsx src/components/blog/bp.tsx
git commit -m "feat(blog): upgrade BlogPostPage to asymmetric editorial reader with series nav"
```

---

### Task 6: Build `KVCacheLab` Micro-Demo & Polish Pilot #1 (`InterviewBuddyContextCache.tsx`)

**Files:**
- Create: `src/components/blog/labs/KVCacheLab.tsx`
- Modify: `src/components/blog/InterviewBuddyContextCache.tsx`

- [ ] **Step 1: Build `src/components/blog/labs/KVCacheLab.tsx`**

Pure React interactive micro-demo backed strictly by the article's real 30-turn benchmark measurements:
- Mode toggle: `旧版：固定滑窗同步压缩` vs `新版：四区冻结异步压缩`.
- Turn slider (`第 1 轮 → 第 30 轮`, default `第 20 轮`, with visible marker at `第 13 轮滑窗悬崖`).
- Interactive fault button: `模拟修改 Zone 1 工具列表` (toggles instant prefix invalidation from Zone 1 onward, turning Zones 1–4 coral with live hit-rate dropping to `0%` so any stranger physically feels what "1-byte prefix mutation invalidates everything after it" means!).
- Live tabular readouts: `前缀缓存命中率`, `等效输入单价倍率`, `边界同步阻塞`, `累计 30 轮预估账单`.
- Responsive stacked bar layout on `390px` mobile matching Figma `83:834` / `83:912`.

- [ ] **Step 2: Refine `src/components/blog/InterviewBuddyContextCache.tsx` to v3 standard**

- Replace the dense metric-heavy intro with a crisp 2-paragraph zero-jargon opening (mounting `<BpTerm id="prefix-kv-cache" />` and `<BpTerm id="ttft" />`).
- Replace `.bp-summary` wall-of-text with `<BpTakeaways>` (4 tabular metrics + 3 crisp single-sentence bullets).
- Embed `<KVCacheLab />` inside Section 01 right after explaining Prefix KV-Cache physics.
- Wrap the equivalent per-turn cost math formula and full 16-row DEV grid search breakdown inside `<BpDeepDive title="展开深入推导 · 等效轮均成本公式与隔离开发集网格校准明细">` so the main prose stays effortless while interviewers get full rigor on click.
- Mount `<BpTerm>` on first occurrence of `prefill`, `react`, `observation-masking`, `heterogeneous-judge`, and replace closing boundary paragraph with `<BpBoundary>`.
- Audit: zero "我/我们", zero source filenames, zero internal ticket codes.

- [ ] **Step 3: Verify compile & commit Task 6**

Run: `Set-Location "d:\personal-webpage\lueyu.github.io"; npx tsc --noEmit`
Commit: `feat(blog): add KVCacheLab interactive micro-demo and upgrade context-cache post to v3`

---

### Task 7: Author Pilot #2 — New Flagship `InterviewBuddySystemOverview` + 4-Piece Figma Panorama SVG

**Files:**
- Create: `src/assets/interviewbuddy-overview/{desktop-light,desktop-dark,mobile-light,mobile-dark}.svg`
- Create: `src/components/InterviewBuddyOverviewFigure.tsx`
- Create: `src/components/blog/InterviewBuddySystemOverview.tsx`
- Modify: `src/pages/BlogPostPage.tsx` (mount lazy import)

- [ ] **Step 1: Build & inspect InterviewBuddy 6-Subsystem Panorama SVG in Figma (`1600px` desktop + `440px` mobile × Light/Dark)**

Following `writing-blog-posts/references/figma-svg-guide.md`:
- Draw graphical 6-subsystem end-to-end architecture diagram (`产品工作台 → 编排与路由状态机 → 混合检索 RAG v3 ∥ 上下文四区缓存 → 评测与自进化飞轮 → 可靠 Outbox 与 OTel 可观测`), with clear user journey flow, data stores (`PostgreSQL 16 + pgvector`), and LLM vs Deterministic boundaries.
- Visually inspect all 4 frames via `get_screenshot`, export with `{ format: 'SVG_STRING', svgOutlineText: false, svgIdAttribute: false }` (chunking if > 58KB), and verify valid XML via Python `xml.etree.ElementTree.fromstring`.

- [ ] **Step 2: Create `src/components/InterviewBuddyOverviewFigure.tsx`**

Wrap `ResponsiveSvgFigure` with lazy `?raw` loaders for all 4 SVGs.

- [ ] **Step 3: Author `src/components/blog/InterviewBuddySystemOverview.tsx` (Body of `overview` archetype)**

Strict v3 `overview` arc:
- 2-paragraph stranger-friendly problem hook (why scattered interview notes + generic ChatGPT fail during systematic prep) + `<BpTakeaways>` (6 subsystems, key verified outcomes).
- Section 01: 整体定位与典型使用动线（陌生人 2 分钟看懂用户怎么用 + 系统在背后跑了哪几步）。
- Section 02: 系统全景架构图（`<InterviewBuddyOverviewFigure />`）与 6 大子系统职责边界表（含“为什么放弃 LangChain / LlamaIndex 自建内核”的顶层权衡）。
- Section 03: 按专题深潜的完整阅读地图（用清晰分区卡片/表格把 InterviewBuddy 其余 12 篇主力架构与 5 篇历史演进串联成「按需选读指南」，每条给出“解决什么问题 + 适合谁看 + 直达链接”）。
- Section 04: `<BpBoundary>`（这套架构刻意放弃了什么 + 什么规模下不适合照搬）。
- Zero "我/我们", zero filenames, zero internal ticket codes.

- [ ] **Step 4: Commit Task 7**

```powershell
Set-Location "d:\personal-webpage\lueyu.github.io"
git add src/assets/interviewbuddy-overview src/components/InterviewBuddyOverviewFigure.tsx src/components/blog/InterviewBuddySystemOverview.tsx src/pages/BlogPostPage.tsx
git commit -m "feat(blog): add InterviewBuddy system overview flagship post with 4-piece Figma panorama SVG"
```

---

### Task 8: Rewrite Pilot #3 — Mid-Era Zero-Figure Post (`CareerPilotHybridRoutingWorkflow.tsx`) + 4-Piece Figma SVG

**Files:**
- Create: `src/assets/hybrid-routing/{desktop-light,desktop-dark,mobile-light,mobile-dark}.svg`
- Create: `src/components/HybridRoutingFigure.tsx`
- Modify: `src/components/blog/CareerPilotHybridRoutingWorkflow.tsx`

- [ ] **Step 1: Build & export Three-Tier Hybrid Routing & Signal-Decoupled State Machine 4-piece SVG in Figma**

Draw clean graphical pipeline showing:
- Left: Three-Tier Hybrid Intent Router (`Tier-1 确定性显式口令 0.02ms` → `Tier-2 轻量 Strict Schema + 缓存 0.05ms` → `Tier-3 <0.55 低置信澄清反问`);
- Right: Semantic Perception vs Deterministic State Machine split (`模型只读输出结构化语义信号` → `确定性状态机 + 有界回环 + 乐观锁裁决转移`).
Inspect all 4 frames via `get_screenshot`, export & XML-validate into `src/assets/hybrid-routing/`.

- [ ] **Step 2: Create `src/components/HybridRoutingFigure.tsx`**

Wrap `ResponsiveSvgFigure` for the 4 SVGs.

- [ ] **Step 3: Full v3 rewrite of `src/components/blog/CareerPilotHybridRoutingWorkflow.tsx`**

- Eliminate ALL first-person pronouns ("我/我们"), ALL filenames (`intent_routing_v1.json`, `StudySession.active_mode`, `embed_text_256`), and ALL internal codes (`B2→B10`, `B3/B4→B9`, `B89/B92/B98`, `fin_02_mech_only`, `routing-b10-live`).
- Open with the visceral adversarial failure story ("候选人写‘我不懂幂等和权衡’，旧正则却直接判定通关！"), followed by `<BpTakeaways>` (97.22% 准确率、Macro-F1 0.3206→0.9677、对抗否定误通关 4/5→0/5、0.05ms 缓存命中).
- Mount `<BpTerm>` on `strict-schema`, `macro-f1`, `optimistic-lock`; embed `<HybridRoutingFigure />`; put the ASCII lookahead regex contract & per-bucket boundary error breakdown inside `<BpDeepDive>`; close with `<BpBoundary>`.
- Update `blogPosts.ts` title/subtitle/description/footerNote for `careerpilot-hybrid-routing-and-semantic-workflow` to remove `B2/B10` internal codes from index cards too.

- [ ] **Step 4: Commit Task 8**

```powershell
Set-Location "d:\personal-webpage\lueyu.github.io"
git add src/assets/hybrid-routing src/components/HybridRoutingFigure.tsx src/components/blog/CareerPilotHybridRoutingWorkflow.tsx src/lib/blogPosts.ts
git commit -m "feat(blog): rewrite hybrid-routing post to v3 standard with 4-piece Figma architecture SVG"
```

---

### Task 9: Register Static Route, Upgrade `writing-blog-posts` Skill to v3 & Run Full Dual-Viewport Verification

**Files:**
- Modify: `vite.config.ts` (dedicated separate commit per `writing-blog-posts` rule)
- Modify: `C:\Users\97956\.agents\skills\writing-blog-posts\SKILL.md` (upgrade to v3)

- [ ] **Step 1: Register `'blog/interviewbuddy-system-overview'` in `vite.config.ts` and add static-route guard test**

Add `'blog/interviewbuddy-system-overview'` to the `github-pages-project-routes` array in `vite.config.ts`, and append the route-coverage assertion (`every blog post slug is registered in vite.config.ts static sub-routes`) to `tests/blog-v3-metadata.test.mjs`.

- [ ] **Step 2: Run full build, static route verification, and full unit test suite**

```powershell
Set-Location "d:\personal-webpage\lueyu.github.io"
npm run build
node --test tests/*.test.mjs
Test-Path "dist\blog\interviewbuddy-system-overview\index.html"
```

Expected: `npm run build` exits 0, all `tests/*.test.mjs` pass (0 fail), `dist\blog\interviewbuddy-system-overview\index.html` is `True`.

- [ ] **Step 3: Local Dual-Viewport Live Browser Verification (`1440×900` & `390×844`, Day & Night)**

Start `npx vite preview --port 4173 --strictPort`, and verify via browser subagent (zero API shortcuts, real click-through):
- `/blog` Desktop `1440×900` Day/Night: 3 project roadmap cards equal height (`Math.abs(h1 - h2) <= 1`), zero "含xx演示" labels, clicking `仅看主力` / `含历史演进` filters cleanly, clicking `InterviewBuddy 全景导读` navigates smoothly.
- `/blog/interviewbuddy-context-cache-and-async-compaction` Desktop `1440×900` & Mobile `390×844`: `scrollWidth <= 392`, left TOC highlights active section on scroll, mobile sticky TOC bar opens opaque drawer, `<BpTerm>` opens opaque popover/sheet (`Esc` closes), `<KVCacheLab />` mode switch + turn slider + Zone-1 fault click update live hit rate & cost, `<BpDeepDive>` expands/collapses, series prev/next links stay inside InterviewBuddy, Figma SVG lightbox fills viewport via `createPortal`.
- `/blog/careerpilot-hybrid-routing-and-semantic-workflow`: zero "我", zero `B2`/`B10`/`PR#`, dual-theme SVG renders cleanly on both `1440px` and `390px`.

- [ ] **Step 4: Upgrade `C:\Users\97956\.agents\skills\writing-blog-posts\SKILL.md` to v3**

Codify the 4 archetypes (`overview` / `arch-eval` / `design` / `postmortem`), zero-internal-ticket-ID rule, `ProjectContextStrip` + `blogProjects.ts` + `blogGlossary.ts` + `<BpTerm>` / `<BpDeepDive>` / `<BpBoundary>` usage, single `KeyTakeaways` rule, and Wave 2–4 checklists so future articles automatically obey v3.

- [ ] **Step 5: Commit `vite.config.ts` separately (keeping dirty `docs/eval/spend-ledger.jsonl` untouched)**

```powershell
Set-Location "d:\personal-webpage\lueyu.github.io"
git add vite.config.ts
git commit -m "chore(routes): register static sub-route for interviewbuddy-system-overview"
```
