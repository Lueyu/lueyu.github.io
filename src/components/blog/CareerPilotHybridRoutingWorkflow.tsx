import { Link } from 'react-router'
import { BpCode, BpFlow, BpQuote, BpSection, BpTable } from './bp'

export default function CareerPilotHybridRoutingWorkflow() {
  return (
    <div className="bp-article">
      <p>
        做模拟面试工作流时，我踩过一个让我当场冒冷汗的「正则伪智能」坑。早期为了根据候选人回答动态决定「继续追问底层机制」还是「推进下一关」，我写了一组正则去扫回答里有没有「锁 / 幂等 / 事务 / 权衡 / 代价」这些词。结果一测对抗样本，候选人只要写一句：「我不懂幂等和事务，也不知道有什么权衡和代价」，正则精准命中机制词和权衡词——<strong>直接判定回答深刻、触发通关！</strong> 5 道对抗否定题里，旧代码居然放行了 4 道。
      </p>
      <p>
        另一边，聊天入口的意图路由也有一样的病：前后端各自维护一套正则，JS 和 Python 的 <code>\b</code> 对中文词边界语义还不一样；用户只要用自然口语问一句「帮我把这份 JD 和我项目对一对，看看差哪块」，旧路由的口语长尾召回率直接是 <code>0.0%</code>。这篇记录我如何把这两块里的伪智能正则连根拔起，落定「三级混合意图路由（B2 → B10）」和「结构化语义信号 + 确定性条件状态机（B3/B4 → B9）」，并在 108 + 28 道跨行业真模型盲测题上交出实测数据。
      </p>

      <div className="bp-summary">
        <strong>去正则化后，在真实 <code>deepseek-v4-flash</code> 盲测集上量到了什么</strong>
        <ul>
          <li>
            <strong>三级混合意图路由（B10，108 题跨行业盲测）</strong>：总体准确率 <strong><code>97.22%（105/108）</code></strong>，Macro-F1 从旧正则 <code>0.3206</code> 跳升至 <strong><code>0.9677</code>（+0.6471）</strong>；58 道口语长尾题从 <code>0.0%</code> 提到 <code>100.0%</code>；Tier-1 规则 P50 <code>0.02ms</code>，Tier-2 缓存命中 P50 <code>0.05ms</code>。
          </li>
          <li>
            <strong>语义信号驱动条件状态机（B9，28 题跨行业 + 对抗否定盲测）</strong>：状态转移准确率从旧正则 <code>46.43%（13/28）</code> 提到 <strong><code>96.43%（27/28）</code>（+50.0pp）</strong>；非后端岗位强答从 <code>3/7</code> 升到 <code>7/7</code>；对抗否定陷阱从 <code>0/5</code>（4 例误通关）修到 <strong><code>5/5</code> 零误通关</strong>。
          </li>
          <li>
            <strong>显式会话模式（B4）</strong>：用带数据库 <code>CHECK</code> 约束的 <code>StudySession.active_mode</code> 替代脆弱的排除词对话粘性，彻底根治候选人说「我解释一下思路」被误踢出面试态的事故。
          </li>
          <li>
            <strong>诚实暴露的边界错例</strong>：路由仍有 3 道技术解释题被分到了 <code>why</code> 而非 <code>explain</code>（<code>B89 / B92 / B98</code>）；状态机仍有 1 道金融风控题 <code>fin_02_mech_only</code> 被提前放行。
          </li>
        </ul>
      </div>

      <BpSection number="01" title="背景：为什么正则一碰跨行业与口语就全线崩盘">
        <p>
          先交代功能层：InterviewBuddy 的聊天框是统一入口，既要分清用户此刻是想自由提问、查题库、开模拟面试还是深挖项目；进入模拟面试后，又要像真实面试官一样——候选人没听懂题意就澄清，卡壳就给脚手架提示，只背概念没讲机制就定向追问，答透了或追满轮次再推进下一关。
        </p>
        <p>
          早期为了省模型调用，这两块都靠关键词正则硬撑，结果撞上三面墙：
        </p>
        <ol>
          <li>
            <strong>前后端词边界分叉</strong>：前端 TypeScript 和后端 Python 各自抄了一套路由正则，但 Python <code>re</code> 的 <code>\b</code> 把汉字算 word char，JavaScript 的 <code>\b</code> 只认 ASCII，导致同一句中英混排在前端高亮的意图和后端实际走的分支完全不同。
          </li>
          <li>
            <strong>垂直黑话锁死跨行业能力</strong>：把 InterviewBuddy 推广给算法、前端、产品、金融风控求职者时，后端黑话正则彻底失明——一道金融 VaR 建模答得再透彻，因为没出现「分布式锁/幂等」，状态机死活卡在追问态。
          </li>
          <li>
            <strong>反义表达轻松欺骗关键词匹配</strong>：「我不懂幂等和权衡」里明明包含正向关键词，正则却分不出肯定和否定；而面试中说一句「我想先解释一下我的假设」，又因为命中「解释」被对话粘性排除词一脚踢回普通讲解模式。
          </li>
        </ol>
        <p>
          因此这轮升级的成功标准定得很死：<strong>全行业泛化</strong>（覆盖后端、算法、前端、产品、金融）、<strong>零对抗误通关</strong>、<strong>显式口令保持毫秒级延迟</strong>，以及最关键的一条——<strong>绝对不让 LLM 直接篡改工作流状态</strong>。
        </p>
      </BpSection>

      <BpSection number="02" title="设计层：三级混合路由 + 「LLM 判信号，确定性代码管转移」">
        <p>
          如果为了消灭正则，把所有路由和状态跳转全塞进一个大 Prompt 让 LLM 自由决定，马上会掉进另一个坑：延迟暴涨、状态死循环、越步跳过必答环节、数据库乐观锁无从校验。我采用的架构是<strong>把「语义感知」和「状态裁决」彻底拆成两层</strong>：
        </p>
        <BpFlow
          label="三级混合意图路由（B2 → B10）"
          steps={[
            '双端共享 intent_routing_v1.json',
            'Tier-1 确定性规则 (0.02ms)',
            'Tier-2 Flash Strict Schema + LRU/TTL 缓存',
            '离线诚实回退 ONNX 原型',
            'Tier-3 <0.55 低置信澄清反问',
          ]}
        />
        <div className="bp-layers">
          <div className="bp-layer">
            <span className="bp-layer-name">
              模型负责：结构化语义信号 <small>全行业中立 · 只读判别</small>
            </span>
            <p>调用 <code>complete_structured</code> 输出 <code>MockAnswerSemanticSignals</code>：</p>
            <p><code>is_clarifying_question</code> / <code>is_stuck_or_asking_hint</code></p>
            <p><code>core_mechanism_depth</code>（none / surface / deep）</p>
            <p><code>tradeoff_awareness</code>（none / mentioned / quantified）</p>
            <p><code>missing_angle_hint</code>（具体缺失视角）</p>
          </div>
          <div className="bp-layer bp-layer-channel">
            <span className="bp-layer-name">
              Python 负责：确定性状态机 <small>有界回环 · 乐观锁护栏</small>
            </span>
            <p>澄清保持 <code>&lt;= 1</code> 次，脚手架提示 <code>&lt;= 1</code> 次，定向追问 <code>&lt;= 2</code> 次</p>
            <p>达上限强制 <code>CAP -&gt; ADVANCE</code>，严防死循环卡关</p>
            <p>强答直达 <code>READY_NEXT_STAGE</code>，跨关满足证据条件触发 <code>converge</code></p>
            <p>模式切换只认显式 <code>PATCH /active_mode</code> 或全句锚定退出口令</p>
          </div>
        </div>
        <p>
          前后端路由一致性问题，我用了一份双端共享的 <code>intent_routing_v1.json</code> 解决：单测直接校验前后端文件 SHA-256 字节一致，所有英文词边界全部改写为引擎无关的 ASCII 环视 <code>(?&lt;![A-Za-z0-9_])...(?![A-Za-z0-9_])</code>，彻底抹平 JS 与 Python 正则引擎差异。
        </p>
      </BpSection>

      <BpSection number="03" title="技术对比：纯正则 vs 全量 LLM vs 三级混合与信号解耦">
        <p>
          这两块的设计都可以归结为同一个经典 Agent 权衡——延迟、成本、泛化性与确定性怎么兼得：
        </p>
        <BpTable
          headers={['方案', '准确率与泛化', '延迟与成本', '可控性与审计', '取舍结论']}
          rows={[
            [
              '纯关键词正则',
              '口语长尾 0%、跨行业失效、对抗否定 4/5 误通关',
              '0.02 ms / ¥0',
              '完全确定，但规则越叠越脆',
              '仅保留作 Tier-1 高置信显式口令快路径（如 /mock、显式命令）',
            ],
            [
              '全量 LLM 端到端控状态',
              '语义理解强',
              '每轮必付模型延迟与费用',
              '可能越步、绕圈、破坏乐观锁与终局报告证据绑定',
              '放弃：不可控的状态跃迁会直接击穿面试评估的公平性',
            ],
            [
              'v1 假原型向量路由（embed_text_256）',
              '依赖自指词表，未在真模型测过',
              '离线极快，但实为自欺欺人',
              '面试追问即露馅',
              'B10 彻底删除 embed_text_256（全仓零残留）',
            ],
            [
              '三级混合路由 + 语义信号驱动确定性状态机',
              '路由 97.22% / 状态转移 96.43% / 对抗否定 5/5 零误通',
              '显式 0.02ms，重复语义缓存 0.05ms，冷调 Flash 1.2–2.0s',
              '每次路由写 DecisionRecord；状态转移 100% 由纯 Python 规则与乐观锁收口',
              '最终方案：用小模型关思考（thinking=disabled）换取跨行业真语义 + 零越界状态机',
            ],
          ]}
        />
      </BpSection>

      <BpSection number="04" title="工程层：防阻塞审计落库、缓存控制与双角色脱敏">
        <p>
          把设计落地到生产代码（<code>ai/harness/routing/router.py</code> 与 <code>ai/harness/workflow/semantic_signals.py</code>），有四个工程细节直接决定了稳定性和体验：
        </p>
        <BpCode label="router.py & session_mode.py 核心工程约束">{`# 1. Tier-2 路由调用强约束：必须关思考 + 有界 TTL/LRU RouteDecisionCache
route_result = await adapter.complete_structured(
    messages=route_prompt,
    schema=RouteClassificationSchema,
    thinking="disabled",      # 严防推理模型吐几千字思考链把路由拖到 20 秒
    timeout_s=2.8,
    max_tokens=120,
)
# 离线无网或上游熔断时：回退 BAAI/bge-small-zh-v1.5 ONNX 原型
# 并诚实落盘 route_mode="offline_onnx_fallback"（绝不伪装成 live_llm）

# 2. 审计记录无阻塞落库：将工作区行锁从 FOR UPDATE 降为 FOR NO KEY UPDATE
# 避免写 DecisionRecord 时与同会话并发读/写入锁互相卡死

# 3. 会话模式数据库级不变量（migrations/20261202_b4_session_active_mode.sql）
ALTER TABLE study_sessions
  ADD COLUMN active_mode VARCHAR(24) NOT NULL DEFAULT 'free'
  CHECK (active_mode IN ('free', 'interview', 'mock', 'project'));`}</BpCode>
        <p>
          前端呈现上同样遵循双角色隔离（H9）：普通求职者在 <code>ConditionalWorkflowBanner.tsx</code> 只看到自然的面试官引导文案（例如「可以再补充一下故障恢复时的边界条件」），绝不暴露 <code>CAP-&gt;ADVANCE</code> 或 <code>core_mechanism_depth: surface</code> 这类内部枚举码；而持开发者令牌的账号则在深色 <code>Developer Lens</code> 里能完整查看语义信号 JSON、路由命中层级、缓存是否命中与转移原因。
        </p>
      </BpSection>

      <BpSection number="05" title="结果：108 题路由盲测 + 28 题对抗状态机盲测与真实错例">
        <p>
          12 月 6 日，我在真实 <code>deepseek-v4-flash</code>（关闭思考）上跑完了两套 SHA-256 锁定的跨行业盲测集（回执分别位于 <code>docs/benchmarks/routing-b10-live-20261207.json</code> 与 <code>b9-workflow-signals-20261207.json</code>）：
        </p>
        <BpTable
          headers={['评测项目', '旧版正则基线', '新版（真模型实测）', '关键延迟 / 分布']}
          rows={[
            ['B10 路由总准确率（108 题）', '26.85%（29 / 108）', '97.22%（105 / 108）', 'Tier-1 22 例 / Tier-2 72 例 / 澄清门 14 例'],
            ['B10 路由 Macro-F1', '0.3206', '0.9677（+0.6471）', 'Tier-1 P50 0.02ms，Tier-2 冷调 1,210ms'],
            ['B10 口语长尾子集（58 题）', '0.00%（0 / 58）', '100.00%（58 / 58）', '缓存二次命中 72/72，P50 0.05ms'],
            ['B9 状态转移总准确率（28 题）', '46.43%（13 / 28）', '96.43%（27 / 28）', 'LLM 结构化 27 例 + 结构兜底 1 例，P50 2,043ms'],
            ['B9 非后端岗位强答（7 题）', '42.86%（3 / 7）', '100.00%（7 / 7）', '覆盖算法、产品、金融、前端'],
            ['B9 对抗否定陷阱（5 题）', '0.00%（4 / 5 误通关）', '100.00%（0 误通关）', '彻底识破「我不懂幂等和权衡」类陷阱'],
          ]}
        />
        <p>
          同样，把没满分的 <strong>4 个真实错例</strong> 摊开看，比报总分更有信息量：
        </p>
        <ul>
          <li>
            <strong>路由 3 例细粒度动作偏差（<code>B89 / B92 / B98</code>）</strong>：三题全落在 <code>technical_negative</code>（比如「长上下文外推时 RoPE 线性插值与 YaRN 缩放各自适用什么条件？」「What causes layout thrashing...?」）。角色（<code>coach</code>）和工作流（<code>none</code>）全判对了，只是把动作从金标 <code>explain</code> 判成了 <code>why</code>——说明「原理对比」和「原因剖析」的标签边界本身在语义上高度重叠，后续可以合并这两个细粒度动作标签。
          </li>
          <li>
            <strong>状态机唯一错例（<code>fin_02_mech_only</code>）</strong>：一道金融风险 VaR 题，候选人讲清了历史模拟与蒙特卡洛机制但未展开模型风险与回测验证。Flash 已经准确写出了 <code>missing_angle_hint: &quot;历史模拟法与蒙特卡洛的模型风险、参数假设及回测/压力测试验证&quot;</code>，却同时把 <code>tradeoff_awareness</code> 标成了 <code>mentioned</code>，导致确定性状态机放行到 <code>READY_NEXT_STAGE</code>。这也指明了改法：当 <code>missing_angle_hint</code> 明确指出核心权衡缺口时，状态机应要求 <code>tradeoff_awareness == &quot;quantified&quot;</code> 才直接放行。
          </li>
        </ul>
      </BpSection>

      <BpSection number="06" title="顺带抓到的标签失真：禁用本地 ONNX 却还标着 onnx_prototype_fallback">
        <p>
          这套路由上线到 ECS 后，我在 <Link to="/blog/careerpilot-chat19-harness-postmortem">/chat/19 生产排查</Link> 中抓到一个很有意思的观测 Bug：线上 <code>.env</code> 明明配了 <code>RAG_DISABLE_LOCAL_ONNX=1</code> 并改走远端 HTTP Embedding，结果数据库 <code>DecisionRecord</code> 里降级路径还是硬编码写着 <code>route_mode: &quot;offline_onnx_fallback&quot;</code>。原因就是写回退分支时把日志标签写死了。后来立刻按真实 Provider 拆清了 <code>http_prototype_fallback</code> 与 <code>offline_onnx_fallback</code>，确保观测数据和真实运行路径一一对应。
        </p>
      </BpSection>

      <BpSection number="07" title="代价清单与复核条件">
        <div className="bp-boundary">
          <p>
            <strong>1. 冷请求增加了 1.2s–2.0s 判别开销：</strong> Tier-2 路由冷调 P50 约 <code>1.21s</code>、模拟面试语义信号提取 P50 约 <code>2.04s</code>（P95 <code>3.01s</code>）。这是用真实语义理解替代零延迟伪正则必须付的延迟税——前者靠显式 Tier-1 快路径和 LRU/TTL 缓存摊薄，后者只在用户真正提交面试作答后触发一次，不在闲聊路径运行。
          </p>
          <p>
            <strong>2. 路由与状态机评测仍偏中小样本：</strong> 路由 108 题、状态机 28 题已覆盖跨行业和对抗样本，但随着真实用户口语语料积累，仍需按月把线上 <code>DecisionRecord</code> 中的低置信样本抽回盲测集做回归。
          </p>
          <p>
            <strong>3. 复核条件：</strong> 当 <code>explain</code> 与 <code>why</code> 在下游 Prompt 模板里不再有实质差异时，合并路由动作枚举以消除 <code>B89/B92/B98</code> 类标签歧义。
          </p>
        </div>
      </BpSection>

      <BpSection number="08" title="反思：把正则关回它该待的地方，把模型关回它擅长的事">
        <p>
          <strong>正则只配做高置信确定性快路径，不配假装理解语义。</strong> 任何靠词频猜回答深度的正则，遇到跨行业和否定句都会当场露馅。
        </p>
        <p>
          <strong>让模型输出「信号」，而不是直接输出「状态跳转指令」。</strong> 这样既拿到了大模型的跨领域理解力，又保住了状态机有界回环、乐观锁和可测试性。
        </p>
        <p>
          <strong>跨端共享规则必须用同一份 JSON + 引擎无关语法 + SHA-256 锁死。</strong> 只要前后端各写一份正则，不出两周必然漂移。
        </p>
        <p className="bp-em">
          好的 Agent 编排不是把逻辑全交给大模型，而是让模型做它最擅长的语义判断，让确定性代码守住系统绝不能错的边界。
        </p>
      </BpSection>
    </div>
  )
}
