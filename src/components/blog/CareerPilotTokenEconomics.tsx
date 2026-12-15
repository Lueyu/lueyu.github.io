import { Link } from 'react-router'
import { BpCode, BpFlow, BpQuote, BpSection, BpTable } from './bp'

export default function CareerPilotTokenEconomics() {
  return (
    <div className="bp-article">
      <p>
        谈 Agent 性能优化和 Token 经济学时，最容易写出一份「纸面很漂亮、一追问账单就露馅」的报告。我自己在 Wave 4 就干过一次：用 <code>MockTransport</code> 测出热轮次 Prefix Cache 命中率 <code>85.69%</code>，用人工 <code>asyncio.sleep</code> 测出并发取证提速 <code>1.87x</code>。12 月复审源码时，我把那份 <code>synthetic_transport: true</code> 的报告扫进了 <code>archive_v1_synthetic/</code>，换真实公网模型 API 和灌满 2,083 个子块的真实 PG16 零假睡重跑。
      </p>
      <p>
        剥掉所有模拟水分之后，真正跑出来的数字反而更有意思：<strong>稳定前缀布局在真实上游 API 上确实能省下一半账单（最高省 53.11%）</strong>；而千块级数据库上的端到端 TTFT 拆解，则直接打破了我原本以为「并发查库能砍掉一半等待」的直觉——真正的 2.4 秒大头根本不在数据库并发，而在本地 CPU 跑 Cross-Encoder。这篇把 Prefix Caching 布局、千块级 TTFT 真相，以及防取消漏结的 <code>nano-CNY</code> 成本账本（含一次被思考模型击穿的线上事故）一起摊开讲清楚。
      </p>

      <div className="bp-summary">
        <strong>零 <code>MockTransport</code>、零 <code>sleep</code>，在真实上游 API 与 2,083 子块 PG16 上量到了什么</strong>
        <ul>
          <li>
            <strong>真实上游 Prefix Prompt Caching（C10，6 轮配对 A/B）</strong>：<code>qwen4-max</code> 稳定前缀热命中率 <strong><code>94.16%</code></strong>（输入账单 <strong><code>-56.50%</code></strong>、总账单 <strong><code>-49.09%</code></strong>）；<code>deepseek-v4-flash</code> 命中 <strong><code>67.37%</code></strong>（输入 <strong><code>-60.63%</code></strong>、总账单 <strong><code>-53.11%</code></strong>）；头部塞动态变量的对照组两家均为 <strong><code>0.00%</code></strong>。
          </li>
          <li>
            <strong>PG16 确定性评分缓存（C10）</strong>：同一考题冻结快照下，1 次真 <code>qwen4-max</code> 判分耗时 <code>20,349.44ms</code>，随后 5 次同键重放 P50 降至 <strong><code>7.38ms</code>（2,757x 提速、0.0% 分数漂移）</strong>。
          </li>
          <li>
            <strong>千块级真实负载 TTFT 拆解（E6，215 篇 / 2,083 子块 / 40 条记忆）</strong>：独立只读子会话 <code>asyncio.gather</code> 把 <code>project (15.29ms)</code> 和 <code>memory (25.75ms)</code> 完全隐藏进 <code>knowledge (2,386.93ms)</code>，额外调度开销仅 <code>0.07ms</code>、0 写库，端到端 TTFT P50 从 <code>3,481.68ms</code> 降至 <code>3,260.01ms</code>，<strong>诚实暴露真正瓶颈在本地 CPU 精排（~2.4s）与公网首字（~0.75–0.93s）</strong>。
          </li>
          <li>
            <strong>财务级预留-结算账本（ADR 0008）</strong>：联网前独立事务以整数 <code>nano-CNY</code> 冻结 <code>RESERVED</code> + <code>asyncio.shield</code> 防取消漏结；并记录了 12 月 2 日因思考模型 <code>reasoning_tokens</code> 触发单笔全天熔断后的线上修订。
          </li>
        </ul>
      </div>

      <BpSection number="01" title="背景：多轮 Agent 的成本和延迟为什么会呈平方级失控">
        <p>
          先看功能层：学习助手支持多轮追问、多步 ReAct 工具取证和考试自动批改。之前在 <Link to="/blog/careerpilot-streaming-polish">流式体验笔记</Link> 里，我解决了「让用户先看见思考过程」的感知问题；到了多轮工具循环和长对话阶段，新的瓶颈浮出了水面——<strong>Token 经济学与成本风控</strong>。
        </p>
        <p>
          一个 5 轮 ReAct 循环，每轮都要把系统指令、工具 Schema、常驻记忆和前面 4 轮对话全部再发给上游一遍。如果前缀里只要有一个字节在变（比如在系统提示词开头拼了当前时间戳、随机 trace ID 或每轮不同的检索结果），上游 Prefix KV-Cache 命中率就会瞬间归零，输入费用和 Prefill 计算量按轮数呈 O(N²) 增长。同时，私有部署一旦遇到前端断连取消或死循环，事后记账根本拦不住失控账单。
        </p>
        <p>
          因此这一轮的成功标准定在三个可验证的硬数字上：<strong>真实公网 API 的 <code>cached_tokens</code> 命中率与总费用降幅</strong>、<strong>真实千块级 PG16 负载下零 <code>sleep</code> 的阶段耗时拆解</strong>、以及<strong>断流/取消/崩溃时账本绝不丢账</strong>。
        </p>
      </BpSection>

      <BpSection number="02" title="设计层：把上下文按「变化频率」从静到动严格分层">
        <p>
          Prefix Caching 能不能命中，90% 取决于你装配 <code>messages</code> 时有没有守住「<strong>越静态越靠前，越动态越靠后</strong>」的纪律。我在 InterviewBuddy 里把跨模块的上下文装配收敛成了一条固定流水线：
        </p>
        <BpFlow
          label="KV-Cache 友好消息布局（C7 + C3 + C9 + B8）"
          steps={[
            '1. 静态 system 指令',
            '2. 确定性排序 tools Schema',
            '3. 常驻 <session_memory>',
            '4. 冻结 Epoch 摘要块',
            '5. 原生追加对话与 round=k 工具折叠',
            '6. 尾置动态 <context_materials> 与本轮提问',
          ]}
        />
        <p>
          这套布局和前面几篇专题是严丝合缝咬在一起的：
        </p>
        <ul>
          <li>
            <strong>固定 <code>round=k</code> 观测折叠（B8）</strong>：历史工具返回压缩后保留固定轮次标记，不倒回头改写更早轮次的字节；
          </li>
          <li>
            <strong>固定 6 轮 Epoch 摘要（C9）</strong>：同一个 Epoch 内的前 5 轮不重算摘要，保证前缀字节 <code>64/64</code> 恒定（详见 <Link to="/blog/careerpilot-three-tier-memory-and-long-context">三层记忆与长对话</Link>）；
          </li>
          <li>
            <strong>方言精确透传（C3）</strong>：<code>ai/llm/dialect.py</code> 按供应商协议注入 Anthropic <code>cache_control: ephemeral</code> 或 OpenAI <code>prompt_cache_key</code>，并把上游回传的 <code>cached_tokens</code> 与实际折扣节省额 <code>cache_savings_cny</code> 落入 <code>AgentMetric</code>；
          </li>
          <li>
            <strong>业务侧确定性评分缓存</strong>：考试批改在 <code>assessment_judge_cache</code> 按（题目冻结快照 + Rubric 版本 + Prompt SHA + 模型配置 + 规范化原答）五元组哈希命中即零调用直出。
          </li>
        </ul>
      </BpSection>

      <BpSection number="03" title="技术对比：Token 估算、上下文排布与预算账本的三组取舍">
        <BpTable
          headers={['决策维度', '备选方案对比', 'InterviewBuddy 的选择', '放弃了什么 / 付出的代价']}
          rows={[
            [
              'Token 计数（ADR 0004 → C1）',
              'UTF-8 字节估算 vs 运行期在线拉 tiktoken 词表 vs 本地 SHA-1 缓存核验 + 0ms 校准亚词降级',
              'C1 零外网模型感知 TokenCounter：命中本地词表走精确分词，第三方模型走校准亚词 + billing_ceiling 安全裕度',
              '废除 UTF-8 启发式（对英文/代码低估、对中文浪费）；放弃运行期联网拉词表以保离线/内网零阻塞，代价是中继模型计费预留仍偏保守',
            ],
            [
              '成本账本（ADR 0008）',
              '调用后在业务 Session 记账 vs Redis 原子扣减 vs PG 独立事务 Reserve + Shielded Settle',
              '发包前独立事务 pg_advisory_xact_lock 冻结 nano-CNY，返回后 asyncio.shield 结算，缺失 usage 留存 UNKNOWN',
              '不引入 Redis 新组件，且单笔冻结价与异常账全可 SQL 审计；代价是断流留下的 UNKNOWN 会保守占额度，且需维护价格表',
            ],
            [
              '多源取证并发（E4 → E6）',
              '共享单 AsyncSession 串行查库 vs 派生独立只读子会话 asyncio.gather 并行查',
              '_readonly_gather_session 派生独立只读连接并行拉 knowledge / project / memory',
              'SQLAlchemy AsyncSession 不能跨协程并发；独立子会话换来零写库与并行隐藏短查询，代价是单次请求瞬间多占 2 条短连接',
            ],
          ]}
        />
      </BpSection>

      <BpSection number="04" title="工程层：联网前预留、防取消结算与线上被思考模型击穿后的修订">
        <p>
          早期账本我只在业务事务里用 <code>total_tokens * 2e-6</code> 粗算费用，结果踩出三个财务黑洞：业务回滚把已花的钱抹掉了、客户端中途点停止触发 <code>CancelledError</code> 直接跳过结算、没有部署级硬上限。
        </p>
        <p>
          在 E2（ADR 0008，<code>server/app/ai/llm/billing/ledger.py</code>）里，我把计费改造成了彻底脱离业务级联删除的独立双阶段账本：
        </p>
        <BpCode label="ledger.py 联网前预留 + asyncio.shield 防取消结算">{`# 阶段 1：建立任何 DNS/TCP 连接之前（零外网风险）
with independent_session() as s:
    pg_advisory_xact_lock(2026112802)       # 仅覆盖毫秒级账本事务，网络 I/O 不持锁
    # 以 10^9 nano-CNY 整数精度冻结单价与输出上限 -> 写入 private_model_calls(status='RESERVED')
    # 累计超 PRIVATE_LLM_DAILY_BUDGET_CNY (UTC+8 日顶) 直接抛 BudgetPolicyError(429)

# 阶段 2：模型返回或流式中断后，在 finally 保护结算落库
settlement_task = asyncio.create_task(settle(call_id, actual_usage))
try:
    await asyncio.shield(settlement_task)
except asyncio.CancelledError:
    await settlement_task                   # 客户端取消也必须等结算写完再重抛取消
    raise
# usage 缺失或矛盾一律标 UNKNOWN 并保守保留预留额，绝不自动退款防止取消刷额`}</BpCode>
        <p>
          <strong>2026-12-02 真实线上踩坑修订</strong>：这套账本上线后很快撞上了一个始料未及的现实——像 <code>deepseek-v4-flash</code> 这类推理模型，会把隐藏思考链 <code>reasoning_tokens</code> 一起算进 <code>usage.completion_tokens</code>，导致一次完全正常的调用就触发 <code>actual_nano_cny &gt; reserved_nano_cny</code>。旧规则一旦抓到超预留，会触发 <code>RESERVATION_EXCEEDED</code> 直接锁死全站到次日零点；同时未录价格表的新中转模型直接 503 拒连，把正常可用性误杀了。
        </p>
        <p>
          修订方案守住了不漏账底线，同时恢复了可用性：移除单笔超预留全天锁站，改为按供应商实报金额如实结算并异步写 <code>system_diagnostics(category=&quot;billing_overrun&quot;)</code> 供开发者校准系数，硬停机只认日总额上限；未匹配预设价的新中转平滑退化为 <code>billing_mode=&quot;token_only&quot;</code> 如实记 Token，既不 503 阻断也不编造假单价。
        </p>
      </BpSection>

      <BpSection number="05" title="结果：真实上游缓存账单（C10）与零假睡千块级 TTFT 拆解（E6）">
        <p>
          12 月 6 日，我跑了两套彻底禁掉 <code>MockTransport</code> 和 <code>asyncio.sleep</code> 的真实评测。先看真实公网 API 的 6 轮配对 A/B（首轮 ~3,900 tokens，对比稳定前缀 vs 头部注入时间戳与检索 nonce 的易变前缀，回执 <code>docs/benchmarks/c10-prefix-cache-live-20261207.json</code>）：
        </p>
        <BpTable
          headers={['真实上游模型 / 缓存', '稳定前缀热命中率', '易变前缀热命中率', '输入账单降幅', '总账单降幅 / 加速比']}
          rows={[
            ['qwen4-max（Turn 2–6 配对）', '94.16%（19,968 / 21,206 tok）', '0.00%（0 / 20,672）', '-56.50%', '总费用 -49.09%'],
            ['deepseek-v4-flash（Turn 2–6 配对）', '67.37%（15,232 / 22,611 tok）', '0.00%（0 / 22,388）', '-60.63%', '总费用 -53.11%'],
            ['PG16 assessment_judge_cache（qwen4-max）', '100%（5 / 5 零漂移重放）', '冷调 20,349.44 ms', '外部调用 -83.33%', '热重放 P50 7.38 ms（2,757x）'],
          ]}
        />
        <p>
          再看真实隔离 PG16 灌入 <strong>215 篇文档 / 1,085 父块 / 2,083 个 512d HNSW 子块 / 40 条记忆 + 真实项目快照</strong> 后，配对 6 轮 AB/BA + 真实 <code>deepseek-v4-flash</code> 流式首字的端到端耗时拆解（回执 <code>docs/benchmarks/e6-ttft-live-20261207.json</code>）：
        </p>
        <BpTable
          headers={['阶段 P50 耗时（ms，零 sleep）', '旧版串行 + 同步检查', '新版只读并发 gather', '真实工程解读']}
          rows={[
            ['legacy_sync_ms（旧版热路径指纹检查）', '25.65 ms', '0.00 ms（已解耦）', '彻底消灭读路径写检查'],
            ['project_ms / memory_ms', '5.48 ms / 18.06 ms', '15.29 ms / 25.75 ms（并行）', '两路短查完全藏进最慢的 knowledge 窗口内'],
            ['knowledge_ms（含 CPU ONNX 精排）', '2,557.11 ms', '2,386.93 ms', '占端到端 TTFT 超 70%，是绝对头号瓶颈'],
            ['gather_total_ms', '2,592.30 ms', '2,387.00 ms（1.09x）', '并发调度净开销仅 0.07 ms，0 写库'],
            ['llm_ttft_ms（公网模型首字）', '748.73 ms', '926.54 ms', '公网抖动区间 ~0.75–0.93s'],
            ['e2e_ttft_ms（端到端首字）', '3,481.68 ms', '3,260.01 ms（-221.67 ms）', '证明优化主战场应切去远端精排，而非继续抠 DB'],
          ]}
        />
        <BpQuote tone="ok">
          <p>
            如果没有做零 <code>sleep</code> 的真实千块级拆解，看着旧版假跑出来的 <code>1.87x</code> 提速，我很可能会误以为数据库并发是银弹；真实数据一眼把问题指到了本地 CPU Cross-Encoder 的 <code>2.4 秒</code> 上——这才直接指导了后续线上切远端 HTTP Rerank 与 <Link to="/blog/careerpilot-rsi-self-improvement-flywheel">RSI 96% TTFT 优化</Link>。
          </p>
        </BpQuote>
      </BpSection>

      <BpSection number="06" title="代价清单与复核条件">
        <div className="bp-boundary">
          <p>
            <strong>1. 前缀稳定性极其脆弱：</strong> 只要某处新代码不小心在系统提示词前面塞了一个动态字段，或在多轮工具续写时过早把 <code>tool_choice</code> 切成 <code>&quot;none&quot;</code>（我们在 <Link to="/blog/careerpilot-chat19-harness-postmortem">/chat/19 线上事故</Link> 里果然踩了一次），缓存命中率会立刻从 95% 掉到 0%。必须靠可观测面板盯紧 <code>cached_tokens</code> 比例。
          </p>
          <p>
            <strong>2. 账本 <code>UNKNOWN</code> 暂无自动冲正页：</strong> 异常断流留下的 <code>UNKNOWN</code> 记录会保守占当日额度直至次日清零，目前仍依赖人工查表核对供应商真实账单。
          </p>
          <p>
            <strong>3. 复核条件：</strong> 当接入多模态分段计价或支持自动拉取供应商账单 API 对账时，扩展 <code>private_model_calls</code> 的单价模型与核销状态机。
          </p>
        </div>
      </BpSection>

      <BpSection number="07" title="反思：省钱和提速的第一步，是把「假数据」从报告里删干净">
        <p>
          <strong>Prefix Caching 不是开一个开关，是一套贯穿架构的纪律。</strong> 从消息协议、工具排序、常驻记忆、Epoch 摘要到观察折叠，任何一个环节破了前缀字节恒定，一半账单就白花。
        </p>
        <p>
          <strong>性能测试一旦加了人工 <code>sleep</code> 或假 Transport，就会给出错误的方向盘。</strong> E6 真实拆解看起来只快了 <code>1.09x</code>，远不如假数据的 <code>1.87x</code> 刺激，但它指出了真正值钱的 2.4 秒瓶颈。
        </p>
        <p>
          <strong>面向真实花钱的 API，账本要按财务事务写，不要按日志写。</strong> 先预留再发包、防取消结算、缺失标 <code>UNKNOWN</code>，这三步是线上敢放开私有密钥的最低底线。
        </p>
        <p className="bp-em">
          Token 经济学不是事后算省了多少钱，而是从设计消息结构的第一天起，就决定好哪段字节值得被缓存、哪笔调用必须先记账。
        </p>
      </BpSection>
    </div>
  )
}
