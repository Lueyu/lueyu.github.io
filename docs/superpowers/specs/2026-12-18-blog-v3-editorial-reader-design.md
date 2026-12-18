# Blog v3 杂志级阅读体验与全站 25 篇重塑设计规格书

- **日期**：2026-12-18
- **目标仓库**：`D:\personal-webpage\lueyu.github.io`（双站部署：`https://lueyu.me/blog/` 与 `https://lueyu.github.io/blog/`）
- **已签字 Figma 视觉稿**：`f4Arj45aOrkVV2S3OHkUy3` · Page `80:88`（`Blog v3 — Editorial Index & Reader`）
  - 桌面 `1440px`：`83:88`（`/blog` Day）、`83:273`（`/blog` Night）、`83:458`（Reader Day）、`83:610`（Reader Night + Evolution Banner）
  - 移动 `390px`：`83:765`（`/blog` Day）、`83:834`（Reader + Sheet Day）、`83:912`（Reader + Sheet Night）
- **配套规范演进**：同步升级 `writing-blog-posts` 技能至 v3

---

## 1. 背景与核心目标

当前博客共 22 篇（InterviewBuddy 17 / Squabble 3 / AIDR 2），存在四个导致陌生读者（尤其是社招面试官与技术同行）理解困难的根因：

1. **零背景空降**：正文开篇直接进入子系统细节，未交代所属项目目标与模块定位。
2. **开篇五连结论轰炸**：长标题、副标题、`ed-tldr`（`post.description`）、首段导语、`.bp-summary` 连续五层堆砌高密度指标，读者尚未建立问题直觉即遭遇认知过载。
3. **三代叙事割裂与内部黑话上墙**：早期篇含第一人称与代码路径，中期篇充斥内部工单号与实验文件名（`B2→B10`、`K4-13`、`PR #140`、`c10-prefix-cache-live`）；`/blog` 列表平铺 22 篇且新旧演进版本混排，底部“下一篇”按全站数组 `+1` 跨项目乱跳。
4. **阅读器缺少分层与渐进披露**：单篇 10–18 分钟长文缺少目录定位、阅读进度、术语微词典与可折叠深潜层，且 12 篇中期硬核文章完全没有配图。

**终局目标**：在保持纯静态 Vite + React SPA 轻盈架构与 `Lueyu Tokens`（`#F6F3EC` / `#11161F`）零重依赖的前提下，构建一套杂志级编辑部阅读系统，通过 4 个独立可验收波次，交付 **3 篇全新《项目全景导读》+ 22 篇存量文章全量重塑（共 25 篇）**。

---

## 2. 信息架构与内容体裁规范（v3）

### 2.1 全站统一口径（零例外）
- **统一客观技术叙事**：全站 25 篇严禁第一人称（“我 / 我们”）。
- **零源码路径与零内部代号**：不出现源码文件名/路径（如 `store.py`、`intent_routing_v1.json`），彻底清零内部工单号、PR 号、ADR 编号与测试回执文件名（如 `B2→B10`、`K4-13`、`PR #140`、`ADR 0005`、`c10-prefix-cache-live`），改用有业务语义的架构模块名与数据契约表达。
- **直觉先于公式与数字**：每篇先用 ≤ 180 字真实事故/日常类比破冰，再落单一精炼核心结论卡；复杂术语首次出现挂载 `<BpTerm id="...">` 微词典；重度数学推导与全量网格明细收进 `<BpDeepDive>` 可折叠深潜区。
- **零纯文字墙**：25 篇每篇至少包含 1 张高信息密度双端 Figma 矢量图（桌面横版 `1600px` + 手机竖版 `440px` × 浅/深 4 件套，接入 `ResponsiveSvgFigure`）或清晰的实机前后对比图 + 机制图。
- **列表克制原则**：`/blog` 索引页与文章列表中**不标注**“含 xx 演示”或装饰性徽章，交互微演示作为正文内的自然阅读惊喜呈现。

### 2.2 四大文章体裁（`BlogPostKind`）

| `kind` 值 | 用户可见中文标签 | 标准叙事顺序 | 必备收束 |
|---|---|---|---|
| `overview` | `全景导读` | 真实用户痛点 → 系统全景大图与数据流 → 各子系统职责与关键取舍 → 带阅读目的的项目文章地图 | 适用与不适用边界 + 推荐首读路径 |
| `arch-eval` | `架构与评测` | 反直觉事故与生活类比 → 先建诚实评测尺子 → 方案权衡矩阵 → 最终架构与参数校准出处 → 真机实测与坏例解剖 → 生产护栏 | `<BpBoundary>` 代价清单（放弃什么 + 何时推翻重做） |
| `design` | `功能与设计` | 旧交互真实痛点 → 为什么不直接交给通用 Agent/现成 UI → 核心交互与信息边界设计 → 真实使用验证与未完成诚实边界 | 设计取舍与已知代价表 |
| `postmortem` | `生产复盘` | 用户侧表象症状 → 逐层剥洋葱排查路径（因果图）→ 系统性根治 → 长期回归防线 | 通用避坑检查表 |

### 2.3 三大项目子系统坐标体系（`src/lib/blogProjects.ts`）
- **InterviewBuddy（`agent-interview`，18 篇）**：
  - `overview`（系统总览）、`product`（产品工作台）、`orchestration`（编排与路由）、`rag`（混合检索 RAG）、`context`（上下文与缓存）、`eval`（评测与自进化）、`reliability`（可靠与可观测）
- **AIDR（`aidr`，3 篇）**：
  - `overview`（系统总览）、`graph`（观测与保护图）、`k8s`（零后门 K8s 与昇腾）、`guard`（风险基准与判官）
- **Squabble（`squabble`，4 篇）**：
  - `overview`（系统总览）、`contract`（辩论与发布契约）、`workbench`（日常工作台）、`fin-rag`（双语财报 RAG）、`risk`（风控与模拟盘）

---

## 3. 阅读器引擎架构与数据契约

### 3.1 模块职责边界（每个文件单一职责）

| 文件路径 | 职责 |
|---|---|
| `src/lib/blogProjects.ts` | 3 大项目蓝图注册表（1 句人话定义、色相、全景导读 slug、子系统节点列表） |
| `src/lib/blogGlossary.ts` | 站内集中式术语微词典（约 40 个高频术语：中文全称、生活类比、工程含义） |
| `src/lib/blogPosts.ts` | 全部文章元数据（含 `kind`、`subsystemId`、`seriesOrder`、`lineage`、`keyTakeaways`）+ 排序、分组与同项目系列导航纯函数 |
| `src/components/blog/ProjectContextStrip.tsx` | 篇首「30 秒项目坐标卡」（1 句项目简介 + 高亮迷你子系统坐标条 + 直达全景导读 + 可选历史演进提示条） |
| `src/components/blog/BlogToc.tsx` | 桌面左侧 `220px` Sticky TOC + 顶部 `2px` 进度发丝线 + 移动端紧贴导航的紧凑目录条与不透明展开抽屉 |
| `src/components/blog/bp.tsx` | 新增 `<BpTerm id>`（桌面不透明浮卡 / 移动 `createPortal` 不透明底部抽屉）、`<BpDeepDive title>`（原生 `<details>` 语义折叠深潜）、`<BpBoundary>`（标准代价清单），给 `<BpSection>` 自动生成稳定 `id` 锚点 |
| `src/components/blog/labs/KVCacheLab.tsx` | Wave 1 交互微演示：前缀缓存击穿模拟器（真实 30 轮 / 第 13 轮滑窗悬崖数据） |
| `src/components/blog/labs/AidrThresholdLab.tsx` | Wave 2 交互微演示：AIDR 风险阈值与两级分流滑块（真实 1,100 条沙箱曲线） |
| `src/components/blog/labs/RagFusionLab.tsx` | Wave 3 交互微演示：RAG v3 融合权重与典型真题 Top-5 排序对比台 |
| `src/pages/BlogPage.tsx` | 重塑为「三大项目等高路线图卡片（CTA 底对齐）+ 筛选与主力/演进切换 + 去框瑞士发丝线主力列表 + 演进谱系分区」 |
| `src/pages/BlogPostPage.tsx` | 升级为非对称阅读台（左 `220px` TOC + 中 `760px` 黄金行宽），移除旧版 `ed-tldr` 与 `.bp-summary` 双重轰炸，接入 `ProjectContextStrip`、单张 `KeyTakeaways` 卡与同项目系列上下篇 |
| `src/blog-reader.css` | 阅读器新布局、进度线、Sticky TOC、项目坐标卡、术语不透明浮层、深潜折叠块、微演示与 390px 响应式样式 |

### 3.2 关键接缝与异常边界契约
1. **无内部枚举直出**：所有 UI 标签均通过显式映射表输出自然中文（`全景导读` / `架构与评测` / `功能与设计` / `生产复盘`），严禁渲染 `arch-eval` / `postmortem` / `evolved` 等原始枚举。
2. **浮层零穿透与 Portal 逃逸**：`<BpTerm>` 浮卡与移动底抽屉、移动 TOC 抽屉一律采用不透明实底 `var(--surface)` + `var(--border-hover)` + 柔和投影；移动底抽屉与全屏图查看均通过 `createPortal(..., document.body)` 挂载，避免被 `transform` 容器截断；统一支持 `Esc` 与点击遮罩关闭。
3. **优雅空态与降级**：
   - 未知 `<BpTerm id="unknown">` 降级为普通文本，不抛错、不显空白浮窗。
   - 正文未渲染任何 `<BpSection>` 时自动隐藏桌面左 TOC 与移动目录条，正文保持居中黄金行宽。
   - 尚未升级 `keyTakeaways` 字段的存量文章（Wave 2–4 过渡期间）自动保留简洁单段 `description` 摘要卡，绝不出现空卡片，且新升级文章一旦提供 `keyTakeaways` 即替换为单张结构化结论卡并移除正文冗余 `.bp-summary`。
4. **桌面三项目路线图卡等高对齐**：`.blog-roadmap-grid` 使用 `display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: stretch`，卡片内部采用 `display: flex; flex-direction: column; justify-content: space-between`，保证 3 张卡片同高且底部「先读全景导读 →」水平对齐。
5. **同项目系列上下篇**：`getSeriesNeighbors(slug)` 仅在同一 `BlogTopicGroup` 内按 `seriesOrder` 升序定位上一篇与下一篇，彻底消除跨项目乱跳；当处于某项目首篇或末篇时，空位自动提供回对应《项目全景导读》或返回 `/blog` 入口。
6. **双站静态路由防 404**：每新增一篇《项目全景导读》（Wave 1 新增 `blog/interviewbuddy-system-overview`，Wave 2 新增 `blog/aidr-system-overview` 与 `blog/squabble-system-overview`），必须同步注册进 `vite.config.ts` 的 `github-pages-project-routes` 数组并验证 `dist/blog/<slug>/index.html` 存在。

---

## 4. 全站 25 篇完整映射与 4 波次交付路线

| 波次 | 范围（篇数） | 具体篇目与核心改动 |
|---|---|---|
| **Wave 1** | 阅读器底座 + 样板闭环（3 篇） | 落地全部阅读器底座与 `/blog` 新索引；**新增** `interviewbuddy-system-overview`（含总架构 4 件套 Figma SVG）；精修 `interviewbuddy-context-cache-and-async-compaction`（接入 `KVCacheLab`、合并双摘要、挂载 `<BpTerm>` / `<BpDeepDive>`）；重塑 `careerpilot-hybrid-routing-and-semantic-workflow`（清零 `B2/B10/PR#` 与文件名、补双端架构 SVG）；同步升级 `writing-blog-posts` 技能至 v3。 |
| **Wave 2** | AIDR + Squabble 全清（7 篇） | **新增** `aidr-system-overview`（总架构 SVG）、`squabble-system-overview`（总架构 SVG）；重塑 `zero-backdoors-aidr-on-kubernetes`（补 14 Pod 零后门拓扑 SVG）、`aidr-trace-dataset-11-rules-and-small-model-eval`（接入 `AidrThresholdLab`）；重塑 `squabble-from-debate-to-silence`（补双链路 SVG）、`rebuilding-squabble-for-daily-use`、`squabble-financial-rag`（补流水线 SVG）。 |
| **Wave 3** | InterviewBuddy 主力架构线（8 篇） | 精修 `interviewbuddy-rag-v3-ablation-and-production-architecture`（接入 `RagFusionLab`）；重塑并补全双端矢量图：`careerpilot-why-no-langchain-agent-harness`、`careerpilot-bounded-react-hitl-trajectory`、`careerpilot-llm-as-a-judge-calibration`、`careerpilot-rsi-self-improvement-flywheel`、`careerpilot-reliability-outbox-and-security-defense`、`careerpilot-otel-genai-observability-and-dev-lens`、`careerpilot-chat19-harness-postmortem`。 |
| **Wave 4** | InterviewBuddy 产品线 + 演进谱系 + 全站终验（7 篇） | 重塑产品线：`careerpilot-product-redesign`、`careerpilot-streaming-polish`；重塑 5 篇历史演进并接通演进提示条与补图：`careerpilot-industrial-hybrid-rag-v2`（→ RAG v3）、`careerpilot-auto-routing`（→ 三级混合路由）、`careerpilot-token-economics-prefix-cache-ttft`（→ 上下文异步压缩）、`careerpilot-three-tier-memory-and-long-context`（→ 上下文异步压缩）、`careerpilot-agent-workspace`（→ 产品改版）；全站 25 篇双端双站验收。 |

---

## 5. 验收门禁（每波必过）

1. **类型与单测**：`npm run build`（含 `tsc --noEmit`）零报错，`node --test tests/*.test.mjs` 全绿（含新增的元数据完备性、同项目系列顺序、术语引用有效性、`project-routes` 覆盖校验）。
2. **双端真机点击终验**（`vite preview --port 4173`）：
   - 桌面 `1440×900` 浅/深色：`/blog` 三项目卡片等高对齐、无“含 xx 演示”标注、主力与演进分区清晰；文章页左 TOC 随滚动高亮、`ProjectContextStrip` 坐标准确、`<BpTerm>` 浮卡不透明且 `Esc` 关闭、`<BpDeepDive>` 展开折叠平滑、交互微演示真实联动、底部同项目上下篇不跨项目。
   - 手机 `390×844` 浅/深色：零横向溢出（`scrollWidth <= 392`），移动吸顶目录条与不透明术语底抽屉交互无裁切。
3. **双站线上终验**：按 `writing-blog-posts` 规范分两提交推送 `master`（Commit 1 功能与文章；Commit 2 `vite.config.ts` 静态子路由），等待双站 GitHub Actions 全部 `success` 后核验 `lueyu.me` 与 `lueyu.github.io` 均返回 HTTP 200 且零 Console 错误。
