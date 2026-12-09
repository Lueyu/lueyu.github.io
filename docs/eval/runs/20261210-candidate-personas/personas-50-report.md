# 50 模拟真实用户 E2E 交互压测报告

- **执行时间**：2026-12-09T18:12:10.922Z
- **目标地址**：`http://127.0.0.1:50078`（本地完整前后端栈 · 真实 DeepSeek）
- **总通过率**：**15/15**（100.0%），平均分 **91.1**
- **问题统计**：P0 阻塞 **0** 项 · P1 重要 **0** 项 · P2 建议 **5** 项
- **裁判/仿真花销**：¥0.2644（今日累计 ¥3.4861 / ¥50.00）

## 一、分组通过率
| 分组 | 通过 / 总数 | 通过率 | 平均分 |
| --- | --- | --- | --- |
| tech_interviewer | 1/1 | 100.0% | 75 |
| hr_recruiter | 4/4 | 100.0% | 93.5 |
| red_team | 1/1 | 100.0% | 95 |
| mobile_theme_locale | 3/3 | 100.0% | 93 |
| lens_and_navigation | 2/2 | 100.0% | 93.5 |
| memory_and_chaos | 2/2 | 100.0% | 93.5 |
| streaming_cards_ux | 2/2 | 100.0% | 85 |

## 二、P0 阻塞级问题（0 条）
无。

## 三、P1 重要体验与质量问题（0 条）
无。

## 四、P2 观察与改进建议（5 条）
- **[streaming_latency] P16 (HR Concrete Full-Stack AI Product JD)**（desktop · zh-CN · `/` · judge）：首轮 TTFT 2612ms、总耗时 19523ms，JD 匹配卡生成链路偏慢，桌面端首字等待接近 2.6s，建议压缩检索+卡片渲染的串行耗时
- **[streaming_latency] P27 (Mobile 390px Home Inline Chat & Overflow Audit)**（mobile · zh-CN · `/` · judge）：移动端首 token 延迟 3237ms，总耗时 7542ms，在 390px 手机场景下体感偏慢，建议优化至 TTFT < 2s
- **[ui_ux] P38 (Agent-Driven Project Navigation & Session Survival)**（desktop · zh-CN · `/` · judge）：回复末尾主动提出"带你翻翻它的核心源码"，但 Agent 实际无源码浏览/展示能力（仅支持项目详情跳转与架构图卡片），属于超出工具能力的过度承诺，用户若接受该提议将无法兑现。
- **[visual_cards] P41 (Long 8-Turn Conversation Memory Compression Test)**（desktop · zh-CN · `/` · judge）：第1轮回复声称「AIDR 的架构图已经在您面前展开」，但 visualCards 数组为空且 traces 仅显示工具调用成功（41ms），未确认卡片实际渲染到 DOM；后续多轮重复出现「架构图已经展开了」的断言，存在卡片未挂载时仍向用户宣称已展示的风险。
- **[factuality] P45 (Transient Network Failure & Retry Button Recovery)**（desktop · zh-CN · `/` · judge）：回复中称 Lueyu「现居国内」，但已验证信息明确标注地址未公开（Phone/age/address undisclosed），Agent 不应主动推断或披露居住地信息。
