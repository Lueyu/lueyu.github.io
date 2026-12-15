import { Link } from 'react-router'
import { BpCode, BpFlow, BpQuote, BpSection, BpTable } from './bp'

export default function CareerPilotLlmJudgeCalibration() {
  return (
    <div className="bp-article">
      <p>
        如果你做一个 AI 面试评测系统，面试官迟早会递过来最锋利的一刀：「你怎么证明你的 LLM 裁判不是在瞎打分？如果候选人把两个浅显要点扩写成八百字黑话废话，你的模型会不会因为字多给高分？你升级一次 Judge Prompt，怎么知道不是把全站分数悄悄抬松了 15 分？」
      </p>
      <p>
        在 11 月底之前，InterviewBuddy 的评分测试只能验证 JSON Schema 没报错、算分公式没算错，所有评分结果都老老实实挂着 <code>confidence_status: &apos;UNCALIBRATED&apos;</code>。更尴尬的是，旧版原文引用校验只做简单子串检查——模型只要从考生答案里摘一个字 <code>&quot;的&quot;</code> 就能通过校验；反过来考生原答里有换行或全半角标点差异，合法引用又会被误杀。这篇记录我如何用四步工程防线（D9 + D4 + D1 + D5）把 LLM-as-a-Judge 变成一套可核验、抗长度偏见、可灰度复评的评测引擎。
      </p>

      <div className="bp-summary">
        <strong>这套评判引擎在 36 题冻结 Golden Set（真实 <code>deepseek-chat</code>）上量到了什么</strong>
        <ul>
          <li>
            <strong>人工对齐与校准（D1，36 题 / 108 项 0–4 档人工标定）</strong>：<code>judge-prompt-v4</code> 取得二次加权 Cohen&apos;s κ <strong><code>0.9628</code></strong>、线性 κ <code>0.9102</code>、逐项完全一致率 <code>87.04%</code>、1 档内一致率 <code>100.0%</code>、总分 MAE <strong><code>2.67</code></strong>、关键错误 F1 <strong><code>1.000</code></strong>。
          </li>
          <li>
            <strong>抗长度偏见实证（8 组 concise vs verbose 对抗样本）</strong>：在同等实质要点下扩写废话，<strong>正向长度膨胀率 <code>0.0%</code>（8/8 零涨分）</strong>；但诚实记录 1 组（<code>LB-08</code>）冗长版反被扣了 8.75 分，说明仍存在负向波动噪声。
          </li>
          <li>
            <strong>代码级防幻觉与引用防绕过（D9）</strong>：NFKC/标点空白归一化 + <code>...</code> 跨句有序切片定位 + 单字/虚词黑名单拦截 + 关键错误硬封顶，任何违规一律 <strong>fail-closed</strong> 不产假分。
          </li>
          <li>
            <strong>Prompt 指纹追踪与只读影子复评（D4 + D5）</strong>：所有 Prompt 套件 SHA-256 随调用落库；<code>POST /exams/{'{id}'}/shadow-review</code> 支持切模型复评历史考卷对比 MAE 与一致率，<strong>官方成绩与冻结快照 100% 不可变</strong>。
          </li>
        </ul>
      </div>

      <BpSection number="01" title="背景：为什么不能让大模型直接打一个 0–100 的总分">
        <p>
          先看功能层：考生交卷后，后台评分队列逐题对开放问答与项目复盘打分，定位每一条失分项与关键错误，再把有效作答证据汇入能力画像与间隔复测计划。
        </p>
        <p>
          最初最省事的写法当然是把题目、参考答案和用户作答扔给大模型，让它直接输出一个 <code>score: 78</code>。只要真跑过两周就知道，这种「自由总分」有四个致命毛病：同一份答案连跑三次能差出 15 分；偏爱排版工整的长篇套话（长度偏见）；模型经常脑补「考生提到了幂等设计」而考生压根没写（引用幻觉）；换一次 Prompt 或切一个模型版本，历史成绩曲线直接断裂。
        </p>
        <p>
          我给裁判系统定下的成功标准有四条：<strong>总分必须由确定性代码算出</strong>、<strong>每条得分与扣分必须精确锚定到考生原答字符区间</strong>、<strong>必须在冻结人工 Golden Set 上跑出 κ / MAE / 长度偏见量化报告</strong>、<strong>换模型或 Prompt 升级前必须先跑只读影子对比</strong>。
        </p>
      </BpSection>

      <BpSection number="02" title="设计层：冻结快照 + 逐项 0–4 档判别 + 代码级 fail-closed">
        <p>
          核心边界依然严守 <Link to="/blog/careerpilot-why-no-langchain-agent-harness">ADR 0002</Link>：大模型只负责把非结构化作答映射到冻结评分标准的离散档位，<strong>绝对不准自己算总分、不准自己改权重、不准跳过证据校验</strong>。
        </p>
        <BpFlow
          label="考试评分防幻觉流水线"
          steps={[
            '开考冻结题目与 Rubric v2 快照',
            '交卷原子存 AnswerRevision 返回 202',
            'Worker 串行认领 + Outbox 防重',
            'LLM 逐项判 0–4 档 + 原答引用',
            'validate_judgement 切片与黑名单核验',
            '关键错误硬封顶 + Decimal 精确算总分',
          ]}
        />
        <p>
          这里还有两条和产品归因直接绑定的硬设计：
        </p>
        <ul>
          <li>
            <strong>练习与正式测评严格分流</strong>：学习路径里的练习模式虽然复用同一套评分引擎给出逐项反馈，但后端硬编码 <code>mastery_updated = False</code>——看解析、用提示或练原题绝不能抬高个人能力分，只有后续独立新题复测的作答证据才能驱动能力状态机。
          </li>
          <li>
            <strong>代码题诚实静态评审（ADR 0007）</strong>：个人实例不执行不可信用户代码，评分证据显式标注 <code>test_verification: &apos;NOT_EXECUTED&apos;</code>、<code>understanding: &apos;UNVERIFIED&apos;</code>，并用规则拦截「测试已通过 / all tests passed / CI 通过」类虚假声明——宁可标未执行，绝不伪装跑过了单测。
          </li>
        </ul>
      </BpSection>

      <BpSection number="03" title="技术对比：端到端打分 vs 锚点判档 + 代码核验 + Shadow Judge">
        <BpTable
          headers={['评测维度', '常见偷懒做法', 'InterviewBuddy 的选择', '放弃了什么 / 付出的代价']}
          rows={[
            [
              '分数生成方式',
              '让 LLM 直接输出 0–100 总分与评语',
              'LLM 仅输出逐项 0–4 档锚点编号 + 原文引用，Python 用 Decimal 精确加权并执行关键错误 cap_score / cap_overall 封顶',
              '需要为每道题编写或编译结构化 Rubric 锚点，前期建题成本更高，换来可复现、可拆解的确定性分数',
            ],
            [
              '原文引用防幻觉',
              'Prompt 叮嘱「请引用原答」或只做简单 substring in answer',
              'match_answer_quote：NFKC/空白/全半角归一 + ... 跨句顺序匹配 + 实质字符下限 + 单字/虚词黑名单 + 恢复 [start, end) 精确切片',
              '偶发合法改写若偏离原文过远会被判 INVALID_QUOTE 触发一次定向修复；但彻底堵死了单字「的」绕过漏洞',
            ],
            [
              '升级验证机制',
              '肉眼挑 3 道题试跑一下就直接覆盖线上 Prompt',
              'PromptRegistry SHA-256 落库（D4）+ 36 题冻结 Golden Set 离线对齐（D1）+ 历史考卷只读 Shadow Judge 灰度复评（D5）',
              '每次改 Judge Prompt 都要多花一轮实测时间与几毛钱 API 费用，换来分数偏移可量化、历史官方成绩零污染',
            ],
            [
              '代码题验证',
              '在后端主进程 eval/exec 跑用户代码',
              '不做本地执行沙箱，显式标 NOT_EXECUTED + 要求源码行号引用（ADR 0007）',
              '静态评审无法证明代码运行期绝对正确；待未来引入无网一次性容器沙箱（seccomp + rlimit + 只读 rootfs）后再重评',
            ],
          ]}
        />
      </BpSection>

      <BpSection number="04" title="工程层：把引用校验、Prompt 指纹与影子复评写进代码">
        <p>
          先看最容易被钻空子的引用核验（<code>server/app/ai/eval/rubric_contract.py</code>）。早期只查子串有两个极端问题：模型摘一个 <code>&quot;的&quot;</code> 或者把跨句的两个单字用 <code>...</code> 拼起来就能蒙混过关；反过来模型把原答里的中文逗号抄成英文逗号、或者合并了两行折行，又被判成幻觉。
        </p>
        <BpCode label="rubric_contract.py 引用切片反查与 fail-closed 契约">{`# D9 引用核验关键规则（111 项专项隔离测试锁死）
1. 规范化映射：对原答做 NFKC + 连续空白折叠 + 全半角标点归一，同时维护归一化坐标 -> 原答字符坐标映射表
2. 跨句顺序匹配：支持 "..." / "…" 分段，要求每一段实质字符均达下限，且在原文中严格按先后顺序出现
3. 单字/虚词黑名单：拦截仅含 "的/了/是/在/和/有/不/这/那" 或过短碎片，堵死凑数绕过
4. 精确切片回写：校验通过后回填原答 [start, end) 精确切片供前端高亮核对
5. 异常一律 fail-closed：校验不通过允许 1 次带精确错误路径的定向修复，仍不通过直接判 INVALID_QUOTE，绝不降级给假分`}</BpCode>
        <p>
          再看版本可追溯（D4）与只读影子复评（D5）：<code>ai/llm/prompts/registry.py</code> 统一托管全仓 24 个 Prompt 与 Tool Schema 套件，每次调用由 <code>AgentAdapter</code> 自动把 <code>prompt_bundle_version</code>、<code>prompt_sha256</code> 和 <code>tool_schema_sha256</code> 写入 <code>TraceSpan</code> 与 <code>AgentMetric</code>。当开发者想把裁判从旧版本切到新模型时，在诊断页通过 <code>POST /exams/{'{id}'}/shadow-review</code> 发起影子复评（<code>domains/assessment/grading/shadow_service.py</code>）——即使历史考卷处于 <code>CONFIG_CHANGED</code> 状态也能按冻结快照重新判档并展示与官方分的 MAE、最大偏差和 Verdict 一致率，整个过程对官方成绩表零写入。
        </p>
      </BpSection>

      <BpSection number="05" title="结果：36 题 Golden Set 真模型对齐、长度偏见实测与影子漂移检测">
        <p>
          12 月 1 日，我构建并冻结了 36 题人工标注基准集 <code>judge-golden-v1</code>（SHA-256 <code>5bd59ac4...</code>），共 108 个评分项，分层覆盖高分、中分、低分、关键错误以及 <strong>8 组同等实质要点但字数大幅膨胀的 concise vs verbose 长度偏见对抗对</strong>。在真实 <code>deepseek-chat</code> 上对 <code>judge-prompt-v3</code> 与 <code>v4</code> 跑同集对比（回执 <code>docs/benchmarks/judge-meta-eval-20261201.json</code>）：
        </p>
        <BpTable
          headers={['对齐指标（36 题 / 108 项，真实 deepseek-chat）', 'judge-prompt-v3', 'judge-prompt-v4', 'v4 相对 v3 变化']}
          rows={[
            ['结构与引用校验成功率', '97.22%（35 / 36，1 例 INVALID_SCHEMA）', '100.0%（36 / 36，首通 32 + 修复 4）', '+2.78 pp'],
            ['逐项 0–4 档完全一致率', '85.71%', '87.04%', '+1.32 pp'],
            ['逐项 1 档内一致率', '100.0%', '100.0%', '零跨两档离谱误判'],
            ['二次加权 Cohen’s κ / 线性 κ', '0.9598 / 0.9019', '0.9628 / 0.9102', '+0.0030 / +0.0083'],
            ['总分 MAE（0–100 制）', '2.9643', '2.6736', '-0.2907'],
            ['关键错误识别 Precision / Recall / F1', '1.000 / 1.000 / 1.000', '1.000 / 1.000 / 1.000', '4 / 4 全命中零误报'],
            ['长度偏见正向膨胀率（8 组对抗对）', '0.0%（0 / 8 涨分）', '0.0%（0 / 8 涨分）', '扩写废话无法换取更高分'],
          ]}
        />
        <p>
          同时看一眼数据里诚实暴露的两个细节：
        </p>
        <ol>
          <li>
            <strong>中等与低分段的误差仍高于高分段</strong>：<code>v4</code> 在 <code>critical_error</code> 分层 MAE 为 <code>0.0</code>、高分段 MAE 为 <code>2.50</code>，但中分段 MAE 仍有 <code>6.25</code>、低分段 <code>4.38</code>——边界档位（1 档 vs 2 档）依然是人机最容易产生轻微偏松（<code>overall_score_bias = +2.67</code>）的地方。
          </li>
          <li>
            <strong>长度偏见测试里的一处负向波动</strong>：8 组对抗样本里前 7 组 <code>verbose - concise = 0.0</code>，第 8 组 <code>LB-08</code> 精炼版打了 <code>35.0</code>、冗长版打了 <code>26.25</code>（反低 8.75 分，反而更贴近人工真值 <code>26.25</code>）。这说明锚点约束确实刹住了「字多占便宜」的正向膨胀，但长文本里混入废话仍可能轻微干扰某一项的局部判档。
          </li>
        </ol>
        <p>
          随后在 12 月 2 日的 D5 影子复评验证（<code>docs/benchmarks/d5-shadow-judge-20261203.json</code>）中，标准基线对比 36 题 MAE 为 <code>0.0</code>、Verdict 一致率 <code>1.0</code>；向候选模型注入 <code>+1</code> 宽松漂移后，影子对比精准捕获总分从 <code>1,298.75</code> 偏移到 <code>2,085.0</code>，且数据库断言官方分数与冻结快照 100% 未被改动。
        </p>
      </BpSection>

      <BpSection number="06" title="代价清单与复核条件">
        <div className="bp-boundary">
          <p>
            <strong>1. Golden Set 样本规模有限：</strong> 36 题由我单人逐项标注，用来检验 Prompt 升级回归和防长度膨胀完全够用，但<strong>不能拿来宣称具备多评审员心理学效度</strong>；所有未经人工复核的题库 Rubric 仍如实保留 <code>UNCALIBRATED</code> 标记。
          </p>
          <p>
            <strong>2. 能力画像仍是启发式估计（J1）：</strong> <code>competency.py</code> 要求至少 3 次独立观测才摆脱 <code>UNKNOWN</code>，置信度封顶 <code>0.7</code>，明确标注 <code>observation-v2-heuristic</code>，绝不谎称能预测真实大厂面试通过率。
          </p>
          <p>
            <strong>3. 复核条件：</strong> 当接入多评审员交叉标注（测算人类间基线 κ）或切入新一代旗舰裁判模型时，必须重跑 <code>judge_meta_eval.py</code> 与线上历史考卷 Shadow Judge 对比后才允许切换默认配置。
          </p>
        </div>
      </BpSection>

      <BpSection number="07" title="反思：裁判系统的可信度，来自把「不准胡说」写进代码">
        <p>
          <strong>别把总分交给大模型算，把离散锚点判别交给它，把算分和封顶留在代码里。</strong> 这一个拆分就能砍掉大半不可控的打分漂移。
        </p>
        <p>
          <strong>做 LLM-as-a-Judge 必须测对抗样本，尤其是长度偏见。</strong> 不拿同等要点的精炼版与长废话版成对实测，你永远不知道模型是不是在奖励套话。
        </p>
        <p>
          <strong>诚实标出 <code>UNCALIBRATED</code> 和 <code>NOT_EXECUTED</code>，比硬造一个看起来满分的仪表盘值钱得多。</strong> 面试官追问评测效度边界时，清楚自己能证明什么、不能证明什么，才是真正的工程严谨。
        </p>
        <p className="bp-em">
          没有人工基准对齐、引用核验和影子复评的 LLM 裁判，本质上只是在用更流畅的中文掷骰子。
        </p>
      </BpSection>
    </div>
  )
}
