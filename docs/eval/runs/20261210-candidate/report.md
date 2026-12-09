# 个人网页 Agent 端到端测评与 50 模拟用户压测修复报告（2026-12-10）

## 一、改动与新增资产
- **7 维度真模型测评闭环与反作弊门禁**：
  - `tests/eval/dev/cases.jsonl`：覆盖事实忠实度、4 层安全守卫、工具编排、视觉卡片与 Mermaid、JD 门禁与长记忆、流式 TTFT、双语一致性 7 个维度（基线 21 条，沉淀 2 条真问题后 23 条）。
  - `tests/eval/blind/cases.jsonl` + `tests/eval/blind/manifest.sha256`：14 条 SHA-256 锁定盲测防火墙（门禁仅输出聚合汇总，并做单向 5-gram Prompt 防泄漏校验）。
  - `scripts/eval/run-eval.mjs`、`scripts/eval/eval-gate.mjs`、`scripts/eval/lib/eval-env.mjs`：解耦 `qwen4-max` 裁判、`fast/full` 双层门禁、UTC+8 ¥50/日封顶账本、防伪检查（禁 mock/0-LLM 判 `KEEP`）与冷却锁。
- **50 画像真实浏览器 E2E 仿真引擎**：
  - `tests/eval/personas-50.json` + `scripts/eval/run-personas-50.mjs`：覆盖技术面试官（10）、HR/招聘方（8）、红队越界（8）、移动端 390px/主题/中英切换（8）、放大镜与导航（6）、长对话与混沌恢复（5）、流式与卡片交互（5）。
- **核心 P0/P1 修复**：
  - `shared/presets.json` & `fc/presets.json`：修复 `careerpilot_learning_loop` 时序图中使用 Mermaid v12 保留关键字 `Loop` 导致的 100% 解析崩溃（改名为 `StudyLoop`）。
  - `src/components/MermaidDiagramView.tsx`：对 `mermaid.initialize + mermaid.render` 加模块级串行队列防止多卡并发污染全局状态，并在 `repairCommonMermaidSyntax` 中兜底修复保留字 `Loop`。
  - `src/components/AgentPanel.tsx`：抽屉关闭时不再重复挂载隐藏对话与视觉卡片 DOM，消除离屏 Mermaid 竞争与重复按钮节点。
  - `src/lib/visualCards.ts` & `fc/lib/prompts.js`：补齐 `jd_match` 卡片解析对 `title`/`subSummary`/`items`/`dimension`/`level` 别名的容错并明确工具 Schema，解决 `show_visual_card(jd_match)` 连续报错。
  - `src/components/PageLens.tsx`、`src/lib/agent.ts`、`fc/index.js`、`fc/lib/prompts.js`：打通英文页面语言锁（Agent 对话与 PageLens 均跟随 `en` 语境输出纯英文，补齐 `LENS_PROMPT_EN` 与英文 UI 文案）。
  - `fc/lib/guardrails.js`：修复闲聊反编造约束、`LIGHT_CHITCHAT_RE` 覆盖缺口及 `hasPriorPortfolioContext` 误统计助手回复导致 3 轮闲聊回拉失效的问题。
  - `src/navigation.css`：收紧 600px 以下顶栏内边距与图标宽，保障 390px 英文移动端顶栏 Agent 入口可点无挤出。
  - `tests/eval-gate.test.mjs`、`tests/eval-regressions.test.mjs`：新增 10 项确定性单测与回归测试（全仓 64/64 通过）。

## 二、真模型门禁与浏览器复测实证（`real_llm_only=true`）
- **门禁裁决**：`KEEP`（防泄漏 55 行 Diff 校验 `maxOverlap=0.30 < 0.35`，`leaked=false`）
- **Dev 回归集**：`85.7% (18/21, avg 89.3)` → **`91.3% (21/23, avg 90.7)`**（`jd_memory` `66.7% → 100%`、`bilingual` `66.7% → 100%`、2 条新沉淀 Bad Case 均通过）
- **锁定 Blind 盲测集（SHA-256 校验通过）**：`92.9% (13/14, avg 91.8)` → **`100.0% (14/14, avg 92.9)`**
- **浏览器 50 画像压测与修复复测**：干净基线 `41/50 (82.0%, P0=3, P1=8)` → 全部 9 个失败画像 + 6 个核心回归画像复测 **`15/15 (100.0%, avg 91.1, P0=0, P1=0)`**
- **真模型总实花**：今日累计 `¥3.49 / ¥50.00`
