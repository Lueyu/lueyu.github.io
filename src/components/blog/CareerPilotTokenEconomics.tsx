import { Link } from 'react-router'
import IbTokenEconFigure from '../IbTokenEconFigure'
import { BpBoundary, BpDeepDive, BpFlow, BpQuote, BpSection, BpTable, BpTakeaways, BpTerm } from './bp'

export default function CareerPilotTokenEconomics() {
  return (
    <div className="bp-article">
      <p>
        早期用模拟传输桩与人工休眠跑出的 85.69% 缓存命中和 1.87 倍提速极具误导性；换用真实公网接口与千块级数据库重测后，账单与瓶颈全盘反转。
      </p>
      <p>
        下文复盘 InterviewBuddy 如何靠静动分层前缀省下半数费用、以零假睡拆解锁定 2.4 秒精排主瓶颈，并落地纳元精度预留结算账本。
      </p>

      <BpTakeaways
        note="零模拟传输、零人工休眠 · 真实公网双厂商 API + 2,083 子块隔离 PostgreSQL 16 实测"
        items={[
          { value: '94.16%', label: 'qwen4-max 热前缀命中率', tone: 'blue' },
          { value: '-53.11%', label: 'deepseek-v4-flash 总账单降幅', tone: 'green' },
          { value: '2,757×', label: '冻结评分重放提速（7.38 ms）', tone: 'green' },
          { value: '2.39 s', label: '千块实测锁定本地精排主瓶颈', tone: 'coral' },
        ]}
        bullets={[
          <>
            <strong>双厂商公网真实省半价</strong>：6 轮配对 A/B 中，<code>qwen4-max</code> 稳定前缀命中 <strong><code>94.16%</code></strong>（输入 <code>-56.50%</code>、总账单 <strong><code>-49.09%</code></strong>）；<code>deepseek-v4-flash</code> 命中 <strong><code>67.37%</code></strong>（输入 <code>-60.63%</code>、总账单 <strong><code>-53.11%</code></strong>）；头部塞入动态变量的对照组两家均为 <strong><code>0.00%</code></strong>。
          </>,
          <>
            <strong>确定性评分缓存零漂移</strong>：同一考题冻结快照下，真实 <code>qwen4-max</code> 冷评耗时 <code>20,349.44 ms</code>，随后 5 次同键重放 P50 降至 <strong><code>7.38 ms</code>（2,757× 提速、0.0% 分数漂移）</strong>。
          </>,
          <>
            <strong>打破“并发查库能砍半等待”的错觉</strong>：215 篇文档 / 2,083 子块 / 40 条记忆实测中，并行调度仅增 <code>0.07 ms</code> 就把项目（<code>15.29 ms</code>）与记忆（<code>25.75 ms</code>）藏进知识库检索（<code>2,386.93 ms</code>），端到端 P50 仅从 <code>3,481.68 ms</code> 降至 <code>3,260.01 ms</code>，直接锁定 2.4 秒真元凶在本地 CPU 精排。
          </>,
          <>
            <strong>财务级预留-结算账本与线上修订</strong>：联网前独立事务冻结整数纳元额度并加取消保护盾，同时复盘 12 月 2 日推理模型隐形思考 Token 触发单笔全天熔断后的可用性修复。
          </>,
        ]}
      />

      <BpSection number="01" title="去伪存真：为什么多轮 Agent 成本会呈平方级失控？">
        <p>
          谈性能优化与 Token 经济学时，最容易陷入 <BpTerm id="spec-gaming">指标投机</BpTerm>：早期评测曾用模拟传输桩测出 <code>85.69%</code> 前缀缓存命中率，用人工休眠模拟查库测出 <code>1.87×</code> 并发提速。复审源码时，这类脱离真实网络与真实磁盘负载的合成报告被全数封存，所有基线改在真实公网大模型接口与灌满 2,083 个子块的 PostgreSQL 16 上零假睡重跑。
        </p>
        <p>
          此前在 <Link to="/blog/careerpilot-streaming-polish">流式体验笔记</Link> 中已解决“让用户先看见思考过程”的感知问题；而进入多轮追问与多步工具取证后，新的成本与延迟墙浮出水面：一个 5 轮循环每次都需重复发送系统指令、工具定义、常驻记忆与历史对话。只要前缀头部混入 1 个变动字节（例如时间戳、随机追踪号或当轮检索结果），上游 <BpTerm id="prefix-kv-cache">Prefix KV-Cache</BpTerm> 即刻归零，输入费用与 <BpTerm id="prefill">Prefill</BpTerm> 算力按轮数呈平方级膨胀。同时，面向私有密钥部署，如果仅在请求结束后事后记账，前端断连取消或死循环随时可能击穿预算。
        </p>
        <p>
          本轮优化因此锚定三条不可造假的验收尺子：<strong>真实公网接口的缓存命中率与账单降幅</strong>、<strong>真实千块级数据库零休眠的 <BpTerm id="ttft">TTFT</BpTerm> 阶段拆解</strong>，以及<strong>断流/取消/崩溃下零丢账的财务事务账本</strong>。
        </p>
      </BpSection>

      <BpSection number="02" title="架构设计：按变化频率从静到动严格分层的上下文布局">
        <p>
          前缀缓存能否稳定命中，绝大多数取决于消息装配是否遵守一条朴素纪律：<strong>越静态的字节越靠前，越动态的字节越靠后</strong>。InterviewBuddy 将跨模块上下文装配收敛为六段顺序流水线，同时配套千块级只读并发取证与发包前预留账本：
        </p>

        <IbTokenEconFigure caption="图 1：InterviewBuddy 前缀缓存静动分层布局、千块级 TTFT 真实耗时拆解与整数纳元预留防漏结账本全景（自动适配浅/深主题与手机竖屏）。" />

        <BpFlow
          label="前缀缓存友好六段消息布局"
          steps={[
            '1. 静态系统指令',
            '2. 确定性排序工具定义',
            '3. 常驻核心会话记忆',
            '4. 冻结分代摘要块',
            '5. 原生追加对话与固定轮次工具折叠',
            '6. 尾置动态检索材料与本轮提问',
          ]}
        />

        <ul>
          <li>
            <strong>固定轮次观测折叠与分代冻结摘要</strong>：多步工具返回折叠后保留固定轮次标识，绝不回头改写更早轮次字节；长对话按固定 6 轮分代固化摘要，同一分代内前 5 轮前缀字节 <code>64/64</code> 完全恒定（详见{' '}
            <Link to="/blog/careerpilot-three-tier-memory-and-long-context">三层记忆与长对话专题</Link>）。
          </li>
          <li>
            <strong>多供应商缓存方言精确透传</strong>：发包适配层按供应商协议分别注入 Anthropic 临时缓存标记或 OpenAI 前缀缓存键，并将上游实报的命中 Token 数与实际折扣节省额写入遥测指标。
          </li>
          <li>
            <strong>业务侧五元组确定性评分缓存</strong>：考试自动批改按“题目冻结快照 + 评分细则版本 + 提示词指纹 + 模型配置 + 规范化原答”五元组哈希建索引，命中即零模型调用、零分数漂移直出。
          </li>
        </ul>
      </BpSection>

      <BpSection number="03" title="核心取舍：Token 计数、并行只读会话与纳元预留账本">
        <p>
          围绕离线无阻塞计数、多源并发取证安全以及防漏账风控，系统在三组方案中做出明确工程取舍：
        </p>
        <BpTable
          headers={['决策维度', '备选方案对比', '最终落地方案', '放弃的能力 / 真实代价']}
          rows={[
            [
              '离线 Token 计数',
              'UTF-8 字节粗估 vs 运行期联网拉词表 vs 本地 SHA-1 词表核验 + 0 ms 校准亚词降级',
              '零外网模型感知计数器：命中本地词表走精确分词，第三方模型走校准亚词与计费安全裕度',
              '废除对代码低估、对中文浪费的粗估；放弃运行期联网拉词表保内网零阻塞，代价是中转模型预留略偏保守',
            ],
            [
              '成本风控账本',
              '业务事务事后记账 vs Redis 原子扣减 vs PG 独立事务预留 + 取消保护盾结算',
              '联网前独立事务加咨询锁冻结整数纳元额度，结束时屏蔽取消信号完成结算，缺账单标未知',
              '不引入 Redis 新组件，异常账单全可 SQL 审计；代价是断流留下的未知账单保守占用当日额度且需维护价目表',
            ],
            [
              '多源取证并发',
              '共享单异步会话串行查库 vs 派生独立只读子会话并行拉取',
              '为知识库、项目与记忆各派生独立只读连接并发查询',
              '规避异步 ORM 会话不可跨协程并发的雷区并保零写库，代价是单次请求瞬时多占 2 条短连接',
            ],
          ]}
        />

        <BpDeepDive
          title="展开账本状态机与 12 月 2 日事故复盘 · 纳元预留如何应对推理模型隐形思考 Token"
          subtitle="联网前两阶段事务、客户端取消保护盾，以及单笔超预留误锁全站后的线上修订"
        >
          <p>
            早期仅在业务事务内按总 Token 乘固定系数粗算，暴露出三类财务黑洞：业务回滚抹掉已花费用、客户端点停止触发取消异常跳过结算、缺少部署级硬上限。重构后的独立双阶段账本彻底脱离业务级联删除：
          </p>
          <ol>
            <li>
              <strong>阶段一 · 联网前独立事务预留</strong>：在发起任何 DNS 或 TCP 连接之前，开启毫秒级独立数据库事务并施加 PG 事务级咨询锁（绝不在网络 I/O 期间持锁），以 <code>10^9</code> 纳元整数精度（<code>nano-CNY</code>）按单价与输出上限冻结预留记录；若当日（UTC+8）累计触及硬上限，直接拦截返回 429 限流错误。
            </li>
            <li>
              <strong>阶段二 · 取消保护盾结算落库</strong>：上游返回或流式中断后，在收尾块中将结算任务包裹在取消保护盾内——即便客户端中途断连抛出取消信号，服务端也必须等待结算写库完成后再向上传播取消；若供应商未返回用量或字段自相矛盾，一律标记为“未知”并保守保留预留额度，杜绝借频繁取消刷额度的漏洞。
            </li>
          </ol>
          <p>
            <strong>12 月 2 日真实线上事故与修订</strong>：账本上线后很快撞上推理模型的计费特性——<code>deepseek-v4-flash</code> 等模型会把隐藏思考链 Token 计入输出用量，导致一次完全正常的调用出现实耗超过预留。旧版风控抓到超预留即触发全站锁死至次日零点；同时未录入价目表的新中转模型直接返回 503 拒连，误杀正常可用性。修订方案在守住零漏账底线的前提下恢复可用性：<strong>移除单笔超预留全天熔断</strong>，改为按上游实报金额如实结算并异步写入超额诊断事件供校准预估系数，硬停机仅认日总额上限；未匹配预设单价的新中转平滑降级为“仅记 Token 模式”，既不阻断服务也不编造虚假单价。
          </p>
        </BpDeepDive>
      </BpSection>

      <BpSection number="04" title="实测结果：真实公网缓存账单与千块级零假睡 TTFT 拆解">
        <p>
          彻底禁用模拟传输桩与人工休眠后，首先在真实公网双厂商模型上运行 6 轮配对 A/B（首轮约 3,900 tokens，对比稳定前缀与头部注入时间戳/随机串的易变前缀），并同步实测 PG16 确定性评分缓存：
        </p>
        <BpTable
          headers={['真实上游模型 / 缓存对照', '稳定前缀热命中率', '易变前缀热命中率', '输入账单降幅', '总账单降幅 / 加速比']}
          rows={[
            ['qwen4-max（第 2–6 轮配对）', '94.16%（19,968 / 21,206 tok）', '0.00%（0 / 20,672）', '-56.50%', '总费用 -49.09%'],
            ['deepseek-v4-flash（第 2–6 轮配对）', '67.37%（15,232 / 22,611 tok）', '0.00%（0 / 22,388）', '-60.63%', '总费用 -53.11%'],
            ['PG16 确定性评分缓存（qwen4-max）', '100%（5 / 5 零漂移重放）', '冷调 20,349.44 ms', '外部调用 -83.33%', '热重放 P50 7.38 ms（2,757×）'],
          ]}
        />
        <p>
          随后在隔离 PostgreSQL 16 灌入 <strong>215 篇文档、1,085 个父块、2,083 个 512 维 HNSW 子块、40 条记忆与真实项目快照</strong>，配合真实 <code>deepseek-v4-flash</code> 流式首字做 6 轮 AB/BA 配对实测，拆解每一毫秒去向：
        </p>

        <BpDeepDive
          title="展开千块级真实负载 TTFT 全阶段耗时拆解表（零人工休眠）"
          subtitle="对比旧版串行检查与新版独立只读并发，定位 2.4 秒本地 CPU 精排主瓶颈"
          defaultOpen
        >
          <BpTable
            headers={['阶段 P50 耗时（零休眠实测）', '旧版串行 + 同步检查', '新版独立只读并发', '工程解读']}
            rows={[
              ['旧版热路径指纹同步检查', '25.65 ms', '0.00 ms（已解耦）', '彻底消灭读路径写检查'],
              ['项目 / 记忆检索', '5.48 ms / 18.06 ms', '15.29 ms / 25.75 ms（并行）', '两路短查询完全藏进知识库检索窗口内'],
              ['知识库检索（含本地 CPU 精排）', '2,557.11 ms', '2,386.93 ms', '占端到端 TTFT 超 70%，绝对头号瓶颈'],
              ['多源并行取证总耗时', '2,592.30 ms', '2,387.00 ms（1.09×）', '并发调度净开销仅 0.07 ms，0 写库'],
              ['公网模型首字耗时', '748.73 ms', '926.54 ms', '公网抖动区间 ~0.75–0.93 s'],
              ['端到端首字延迟（TTFT）', '3,481.68 ms', '3,260.01 ms（-221.67 ms）', '证明优化主战场在精排迁移，而非继续抠数据库'],
            ]}
          />
        </BpDeepDive>

        <BpQuote tone="ok">
          <strong>零休眠拆解的价值在于纠正方向盘</strong>：如果轻信早期人工休眠拼出的 <code>1.87×</code> 提速，研发重心很可能继续浪费在微调数据库并发上；真实数据仅给出 <code>1.09×</code> 的取证压缩，却一眼钉死了 <strong>2.4 秒本地 CPU <BpTerm id="cross-encoder">Cross-Encoder 精排</BpTerm></strong> 与 <strong>0.75–0.93 秒公网首字</strong>两块真正大头——直接指引了后续切远端精排与{' '}
          <Link to="/blog/careerpilot-rsi-self-improvement-flywheel">离线自进化 96% TTFT 压降</Link>。
        </BpQuote>
      </BpSection>

      <BpSection number="05" title="代价清单、演进路径与结语">
        <BpBoundary title="代价清单 · 已知脆弱点与向四区异步压缩的演进">
          <ul>
            <li>
              <strong>前缀稳定性极其脆弱</strong>：只要新代码在系统提示词前塞入一个动态字段，或在多轮工具续写中途改动工具选择参数（后续{' '}
              <Link to="/blog/careerpilot-chat19-harness-postmortem">线上全链路事故复盘</Link> 中确实踩中一次），热缓存命中率会瞬间从 95% 跌回 0%。此外，本阶段未覆盖超过 12 轮的滑窗左移与同步压缩阻塞问题——这些更深层的多轮缓存击穿已在下一代{' '}
              <Link to="/blog/interviewbuddy-context-cache-and-async-compaction">
                四区冻结前缀布局与回答流后异步单次合并压缩架构
              </Link>{' '}
              中彻底收口。
            </li>
            <li>
              <strong>未知状态账单暂缺自动对账冲正</strong>：异常断流留下的未知账单会保守占用当日额度直至次日清零，当前仍依赖人工核对供应商真实账单。
            </li>
            <li>
              <strong>账本演进复核条件</strong>：当系统接入多模态分段计价或支持自动拉取供应商账单接口对账时，再扩展单价模型与自动核销状态机。
            </li>
          </ul>
        </BpBoundary>

        <p className="bp-em">
          Token 经济学不是事后复盘省了多少钱，而是从排布消息第一个字节开始，就想清楚哪段内容值得缓存、哪笔调用必须先落账。
        </p>
      </BpSection>
    </div>
  )
}
