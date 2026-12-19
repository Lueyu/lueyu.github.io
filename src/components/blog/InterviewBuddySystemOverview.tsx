import { Link } from 'react-router'
import { BpBoundary, BpDeepDive, BpFlow, BpQuote, BpSection, BpTable, BpTakeaways, BpTerm } from './bp'
import InterviewBuddyOverviewFigure from '../InterviewBuddyOverviewFigure'

export default function InterviewBuddySystemOverview() {
  return (
    <div className="bp-article">
      <p>
        准备技术面试最耗神的往往不是缺资料，而是笔记、简历与面经散落各处；丢进通用聊天框，聊久既会失忆，也分不清“背过的参考答案”和“真正掌握的能力”。
      </p>
      <p>
        若想做成生产级垂直面试 Agent，简陋原型会在检索、成本、延迟与幻觉上接连失控。下文用 8 分钟建立{' '}
        <a href="https://interview-buddy.com/" target="_blank" rel="noopener noreferrer">
          InterviewBuddy
        </a>{' '}
        的全景心智模型，并给出 20 篇专题的阅读地图。
      </p>

      <BpTakeaways
        note="单库 PostgreSQL 16 + pgvector · 阿里云 2C2G 生产架构实测汇总"
        items={[
          { value: '6 大子系统', label: '全栈单库协同', tone: 'blue' },
          { value: '97.5%', label: 'RAG v3 盲测召回 · P50 0.54s', tone: 'green' },
          { value: '85.6%', label: '热前缀缓存 · 边界 +0ms', tone: 'blue' },
          { value: '97.2%', label: '混合路由 · 对抗 0 误通关', tone: 'coral' },
        ]}
        bullets={[
          <>
            <strong>看清产品边界</strong>：完整还原备考者从上传资料到模拟考复盘的真实闭环，解释为何垂直面试 Agent 不能退化为通用聊天框加提示词模板。
          </>,
          <>
            <strong>抓牢架构红线</strong>：拆解六大子系统如何统一遵循“大模型只负责语义感知与生成，确定性代码掌管状态转移、写权限与计费账本”的顶层分工。
          </>,
          <>
            <strong>按意图直达深潜</strong>：提供覆盖全部 15 篇现行主力专题与 5 篇历史演进记录的阅读地图，按检索、编排、上下文、评测或生产运维精准跳转。
          </>,
        ]}
      />

      <BpSection number="01" title="问题域与使用动线：普通用户打开它到底怎么用？">
        <p>
          对于首次接触 InterviewBuddy 的读者，最快建立直觉的方式不是先看技术栈，而是顺着一位备考工程师的真实使用动线走一遍。系统把分散在不同网页、文档与聊天窗口里的零碎动作，收敛进了一条首尾相连的备考闭环：
        </p>

        <BpFlow
          label="InterviewBuddy 端到端备考与数据回流闭环"
          steps={[
            '1. 导入简历 / 项目文档 / 面经',
            '2. 选定目标岗位生成能力矩阵',
            '3. 进入统一工作台练习与模拟考',
            '4. 区分参考与真实作答并结构化点评',
            '5. 薄弱项证据回流驱动下轮追问',
          ]}
        />

        <ol>
          <li>
            <strong>个人资料入库与结构化整理</strong>：用户导入简历、项目架构文档、技术笔记与面经题卡，系统在后台自动完成版面感知切块、双路索引构建与来源血缘标记，让后续每一轮追问都直接绑定本人的真实项目经历。
          </li>
          <li>
            <strong>岗位对标与能力缺口定位</strong>：选定目标岗位与考察维度后，工作台将岗位要求与当前已验证的作答证据并排呈现，一眼标出“尚未作答”“表达含糊”与“已过关”的知识盲区。
          </li>
          <li>
            <strong>统一对话工作台高频演练</strong>：无论是概念深挖、项目追问、专项刷题还是全真模拟面试，全部在同一对话工作台内通过自然语言、快捷口令或任务卡片触发；面对需要深度思考的复杂追问，界面先实时亮起思考过程，再以 60ms 级平滑流式吐出正文。
          </li>
          <li>
            <strong>真作答沉淀与定向复盘</strong>：作答提交后由校准过的评分链路逐项给出分档点评与原文引用依据，经确认的真实作答自动回写个人能力矩阵与复习队列，下一轮练习直接瞄准暴露出的薄弱环节。
          </li>
        </ol>

        <p>
          这套动线回答了一个最核心的产品拷问：<strong>既然可以直接把简历和问题粘贴进通用大模型聊天框，为什么还要专门构建垂直面试 Agent？</strong> 关键分水岭不在提示词长短，而在三条通用聊天框天然缺失的工程契约：
        </p>

        <ul>
          <li>
            <strong>持久化证据账本（物理区分“看过参考答案”与“本人真实掌握”）</strong>：通用聊天框把参考解析、随口提问与正式作答混在同一段上下文里，极易制造“看懂了就等于会讲了”的错觉。InterviewBuddy 在存储与交互层严格隔离参考材料与已验收的本人作答，复盘报告只消费经验证的真实作答记录。
          </li>
          <li>
            <strong>确定性面试阶段推进</strong>：技术面试存在破冰、深挖边界、压力追问与总结收口的明确节奏。纯靠提示词驱动的通用聊天很容易在候选人打太极或直言“不太懂”时误判放行；系统将阶段状态转移、追问轮次上限与防误通关规则交由确定性代码裁决。
          </li>
          <li>
            <strong>成本与延迟可控的长程记忆</strong>：一轮求职准备往往横跨数周与数十轮长对话。通用窗口要么在十余轮后遗忘早期项目背景与隐式偏好，要么反复全量重算导致账单飙升与首字卡顿；系统必须在长程记忆不失真与前缀缓存高命中之间取得可验证的平衡。
          </li>
        </ul>
      </BpSection>

      <BpSection number="02" title="系统全景架构与六大子系统边界">
        <p>
          把上述备考闭环拆到工程实现层，InterviewBuddy 由六个职责正交的子系统拼装而成，共用同一套数据底座与质量门禁。下方全景蓝图展示了请求如何从产品工作台流经编排内核、混合检索、上下文缓存与评测飞轮，最终落盘到单库生产底座：
        </p>

        <InterviewBuddyOverviewFigure caption="InterviewBuddy 六大子系统全景蓝图：LLM 只负责语义感知与生成，确定性代码掌管状态转移、写权限与计费账本（桌面横版 / 手机竖版自动适配，支持点击放大）。" />

        <BpTable
          headers={['子系统', '解决什么核心问题', '核心工程方案', '已验证关键指标']}
          rows={[
            [
              '01 · 产品工作台',
              '消除多页面割裂与推理模型 30–60 秒空白假流式体验',
              '对话工作台统一入口、结构化资料库区分参考与真实作答、暴露推理思考流与 60ms 级平滑渲染',
              '思考面板先亮 · 60ms 级流式 · 零假作答污染',
            ],
            [
              '02 · 编排内核、路由与 ReAct',
              '消灭正则伪智能、否定句误通关与工具死循环越权写库',
              '弃用重框架自建四层无环原生 Harness；三级混合意图路由 + 信号解耦状态机 + 四重硬预算有界 ReAct 与双锁 HITL',
              '108 题盲测 97.22% 准（Macro-F1 0.9677）· 对抗否定 0 误通关 · 26 任务 92.31% 通关且 0 越权',
            ],
            [
              '03 · 混合检索 RAG v3',
              '扭转弱向量拖垮词法检索与本地 CPU 精排 10.4 秒卡顿',
              '父子切块 + 精确 BM25 (0.35) ∥ 512d MRL 向量 (0.65) 加权 RRF + 远程 Top-12 精排；云端/本地无 Key 双轨分治',
              'Recall@5 97.5% · P50 精排 0.54s · 口语改写 95.0% · 异构 NLI 忠实度 100% / 拒答 100%',
            ],
            [
              '04 · 上下文与长期记忆',
              '根治滑窗左移击穿前缀缓存、18.6 秒首字尖峰与多跳记忆高成本依赖外部图库',
              '四区缓存优先冻结布局 + 回答流后异步单次合并压缩 + 零 ORM 单库长期记忆（3,888 组消融剪枝与置信度门控）',
              '热前缀命中 85.6% · 边界 +0ms · 账单 -77.7% · LongMemEval-S 81.0% · 多跳费用 -50.8% · BLIND 100%',
            ],
            [
              '05 · 评测校准与离线飞轮',
              '杜绝裁判吹彩虹屁、离线假满分与在线自动改提示词失控',
              '确定性代码管总分折算与引用切片防绕过；脱敏遥测 + 单变量分支 + 跨家族异构裁判门禁 + 24h 自动回滚',
              '人工对齐二次加权 κ=0.9628 · 0% 长度偏见 · ¥0.35 离线门禁将 TTFT P95 压降 96%（35.1s → 1.39s）',
            ],
            [
              '06 · 生产底座与端侧混沌',
              '解决崩溃重付、跨语言取证造假、不可信外部输入与线上异常自愈盲区',
              '单库 PostgreSQL 16 + pgvector；事务性 Outbox、单调栅栏令牌、零源码上云四语言零索引端侧取证、5 项混沌注入与看门狗自愈、OTel 与严格 CSP',
              '强杀 0 重付 · 四语言盲测 28/28（182/182 引用零伪造）· 看门狗 5/5 自动回滚 · 全仓 ≤550 行零豁免',
            ],
          ]}
        />

        <p>
          贯穿上述全部六个子系统的，只有一条一以贯之的顶层架构原则：<strong>严守“大模型自主”与“确定性代码”的职责红线</strong>。
        </p>

        <p>
          这也是项目明确放弃 LangChain、LlamaIndex、Dify 与重型厂商编排框架，转而把 134 个平铺模块重构成<strong>四层单向无环原生 Harness</strong>的根本原因。重框架擅长在演示阶段快速拼出原型，却会把提示词拼接、消息裁剪与异常重试埋进黑盒封装里——一旦进入生产优化，哪怕只是为了守住 <BpTerm id="prefix-kv-cache">前缀缓存（Prefix KV-Cache）</BpTerm> 的零字节漂移、压缩 <BpTerm id="ttft">首字延迟（TTFT）</BpTerm>，或者在多步 <BpTerm id="react">ReAct 循环</BpTerm> 中对写库动作执行严格的 <BpTerm id="hitl">人在回路审批（HITL）</BpTerm>，框架抽象本身就会成为最大的阻力。
        </p>

        <ul>
          <li>
            <strong>大模型只做高价值语义计算</strong>：包括混合路由中的受约束意图分类、口语查询改写与 <BpTerm id="mrl">MRL 降维</BpTerm> 语义召回、开放式追问生成、结构化 0–4 档评分判别，以及回答结束后的单次合并摘要。
          </li>
          <li>
            <strong>确定性代码死守状态、权限与账本</strong>：词法 <BpTerm id="bm25">Okapi BM25</BpTerm> 与 <BpTerm id="rrf">加权 RRF</BpTerm> 权重配比、基于 <BpTerm id="optimistic-lock">乐观锁</BpTerm> 的状态机跃迁、四重物理预算与双锁审批账本、总分折算封顶、字节级前缀冻结，全部由可单测、可复现的确定性代码掌管。
          </li>
          <li>
            <strong>评测防作弊与单库底座兜底上线</strong>：所有核心迭代都由 <BpTerm id="heterogeneous-judge">跨家族异构裁判</BpTerm> 与 <BpTerm id="quadratic-kappa">二次加权 Kappa</BpTerm> 校准门禁把关；生产层将业务表、向量 <BpTerm id="hnsw">HNSW 索引</BpTerm>、<BpTerm id="outbox">事务性 Outbox</BpTerm> 队列、防 <BpTerm id="ssrf">SSRF</BpTerm> 边界与 <BpTerm id="otel">OpenTelemetry（OTel）</BpTerm> 跨进程指标桶全部收敛到单套 PostgreSQL 16 + pgvector 实例中，在阿里云 2C2G 主机上零额外中间件债稳定运行。
          </li>
        </ul>

        <BpQuote>
          <strong>一句话记住整套系统的设计哲学</strong>：凡是语义模糊、需要理解与表达的环节交给大模型；凡是涉及状态推进、数据写入、成本账单与安全边界的环节，一律收归确定性代码与真实盲测门禁。
        </BpQuote>
      </BpSection>

      <BpSection number="03" title="专题阅读地图：其余 20 篇应该按什么顺序读？">
        <p>
          建立全局坐标之后，不必按发布时间从头读到尾。下面按读者最关心的工程方向拆出三条快读路径，随后给出全部 <strong>15 篇现行主力架构专题</strong> 与 <strong>5 篇历史演进记录</strong> 的直达索引：
        </p>

        <ul>
          <li>
            <strong>关注检索、长上下文与长期记忆</strong>：优先连读「RAG v3 消融重构」→「四区前缀缓存与异步压缩」→「单库零图库长期记忆与多跳架构」，覆盖系统召回、延迟与跨会话记忆的核心热路径。
          </li>
          <li>
            <strong>关注 Agent 编排与安全可控</strong>：优先连读「为什么弃用 LangChain」→「三级混合路由与状态机」→「有界 ReAct 与双锁 HITL」，完整看清原生 Harness 的控制边界。
          </li>
          <li>
            <strong>关注评测体系、端侧取证与混沌韧性</strong>：优先连读「LLM 裁判校准」→「离线自进化飞轮」→「事务性 Outbox 与纵深安全」→「端侧四语言取证与混沌自愈」→「OTel 可观测」→「全链路生产尸检」。
          </li>
        </ul>

        <h3>核心架构主线（15 篇现行主力专题 · 覆盖全部 6 大子系统）</h3>

        <div className="bp-table-wrap">
          <table className="bp-table">
            <thead>
              <tr>
                <th scope="col">所属子系统</th>
                <th scope="col">专题入口</th>
                <th scope="col">解决什么坑 · 最值得看的亮点</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">03 · 混合检索 RAG</th>
                <td>
                  <Link to="/blog/interviewbuddy-rag-v3-ablation-and-production-architecture">
                    RAG v3 消融重构与生产收口
                  </Link>
                </td>
                <td>
                  解决弱向量 1:1 拖垮 BM25 与本地 CPU 精排 10.4s 卡顿；亮点是隔离开发集调权、4 套方案盲测 PK（97.5% / 0.54s）、云端/本地双轨分治与 30 题异构 NLI 忠实度 100%。
                </td>
              </tr>
              <tr>
                <th scope="row">04 · 上下文与缓存</th>
                <td>
                  <Link to="/blog/interviewbuddy-context-cache-and-async-compaction">
                    四区前缀缓存与异步压缩重构
                  </Link>
                </td>
                <td>
                  解决固定滑窗逐轮击穿前缀缓存、18.6s 首字尖峰与 6.4×–7.3× 成本倒挂；亮点是四区字节冻结、流后异步合并、交互式缓存沙盘，以及 PrefEval / MultiChallenge 国际公开基准验证。
                </td>
              </tr>
              <tr>
                <th scope="row">04 · 长期记忆与多跳</th>
                <td>
                  <Link to="/blog/interviewbuddy-long-term-memory-ablation-and-multihop">
                    单库零图库长期记忆：3,888 组消融剪枝与多跳逆转
                  </Link>
                </td>
                <td>
                  解决长期记忆强耦合 ORM、冗余特征拖累与多跳推理烧钱；亮点是零外部图库、沿帕累托前沿剪枝与置信度门控，将 LongMemEval-S 推至 81.0%、多跳费用直降 50.8%，BLIND 与越界拒答同达 100.0%。
                </td>
              </tr>
              <tr>
                <th scope="row">02 · 编排内核</th>
                <td>
                  <Link to="/blog/careerpilot-why-no-langchain-agent-harness">
                    为什么弃用 LangChain 自建四层无环内核
                  </Link>
                </td>
                <td>
                  解决重型编排框架黑盒难以控制前缀与状态混乱；亮点是把 134 个平铺模块收敛为四层单向无环图、拆穿单条 JSON 打包反模式，并列明五项刻意不做的架构取舍。
                </td>
              </tr>
              <tr>
                <th scope="row">02 · 路由与状态机</th>
                <td>
                  <Link to="/blog/careerpilot-hybrid-routing-and-semantic-workflow">
                    三级混合意图路由与信号解耦状态机
                  </Link>
                </td>
                <td>
                  解决关键词正则伪智能与 4/5 否定句误通关；亮点是双端哈希一致规则表 + 受约束结构化分类缓存，108 题真模型盲测 97.22%（Macro-F1 0.9677）与 0 误通关。
                </td>
              </tr>
              <tr>
                <th scope="row">02 · ReAct 与 HITL</th>
                <td>
                  <Link to="/blog/careerpilot-bounded-react-hitl-trajectory">
                    有界 ReAct、双锁 HITL 与轨迹评测
                  </Link>
                </td>
                <td>
                  解决多步工具死循环与模型幻觉越权改库；亮点是四重硬预算、读写物理隔离、双锁序幂等审批账本，并摊开 26 项跨行业多步真实任务（92.31% 通关）里的 2 个真实坏例。
                </td>
              </tr>
              <tr>
                <th scope="row">02 · 并行 ReAct 与透明流</th>
                <td>
                  <Link to="/blog/interviewbuddy-transparent-timeline-and-parallel-react">
                    透明思考时间线、两波并行只读 ReAct 与可拖拽工作台
                  </Link>
                </td>
                <td>
                  解决伴学短答黑盒与 3 处过程字段错配；亮点是零新表 24 KiB 全员持久化时间线与两波安全并行只读 ReAct，首字思考感知提速 5.7×（7,000ms → 1,219ms）、深度解答增长 +62.8%。
                </td>
              </tr>
              <tr>
                <th scope="row">05 · 评测校准</th>
                <td>
                  <Link to="/blog/careerpilot-llm-as-a-judge-calibration">
                    防绕过 LLM 裁判校准与人工对齐
                  </Link>
                </td>
                <td>
                  解决模型裁判吹彩虹屁与单字绕过引用校验；亮点是确定性代码掌管总分折算与封顶，36 题冻结人工黄金集实测二次加权 κ=0.9628、0% 长度偏见与只读影子复评。
                </td>
              </tr>
              <tr>
                <th scope="row">05 · 自进化飞轮</th>
                <td>
                  <Link to="/blog/careerpilot-rsi-self-improvement-flywheel">
                    离线单变量自进化飞轮与 24h 看门狗
                  </Link>
                </td>
                <td>
                  解决在线自动改提示词风险失控与线上慢请求回归；亮点是硬编码熔断在线自改，用 ¥0.35 异构裁判离线门禁将线上 TTFT P95 从 35.1s 压降至 1.39s（-96%）。
                </td>
              </tr>
              <tr>
                <th scope="row">06 · 可靠与安全</th>
                <td>
                  <Link to="/blog/careerpilot-reliability-outbox-and-security-defense">
                    事务性 Outbox 与生产级纵深安全
                  </Link>
                </td>
                <td>
                  解决进程崩溃重复付费、不可信外部链接与压缩炸弹风险；亮点是进程强杀故障注入验证 0 次重复付费、492ms 优雅排水释租、字面 IP 钉死防 DNS 重绑定与被动资料防注入契约。
                </td>
              </tr>
              <tr>
                <th scope="row">06 · 端侧取证与混沌</th>
                <td>
                  <Link to="/blog/interviewbuddy-edge-crosslang-agent-and-chaos-self-healing">
                    端侧四语言零索引取证与 5 项商用混沌自愈实证
                  </Link>
                </td>
                <td>
                  解决零源码上云约束下的跨语言深挖幻觉与线上异常失控；亮点是四语言零索引 AST 探测实现 28/28 旗舰盲测全过与 182/182 引用磁盘校验零伪造，并在 5 项混沌故障注入下验证单调栅栏令牌与看门狗 5/5 自动回滚。
                </td>
              </tr>
              <tr>
                <th scope="row">06 · 可观测与隔离</th>
                <td>
                  <Link to="/blog/careerpilot-otel-genai-observability-and-dev-lens">
                    OTel GenAI Span 树与双角色透视台
                  </Link>
                </td>
                <td>
                  解决一次慢回答 1 分钟内无从定位与双进程指标盲区；亮点是 7 类子 Span 直推真实 Jaeger 收录 10/10 节点、数据库增量桶聚合跨进程账单，以及普通/开发双态令牌隔离。
                </td>
              </tr>
              <tr>
                <th scope="row">06 · 生产复盘</th>
                <td>
                  <Link to="/blog/careerpilot-chat19-harness-postmortem">
                    三条线上差评牵出的 7 域 23 处全链路尸检
                  </Link>
                </td>
                <td>
                  解决真实生产会话里跨层耦合的隐蔽故障；亮点是从流式乱码、缓存跌零、工具列表膨胀（34 个裁剪至 11 个）到会话预刷写静默吞掉记忆向量提交，还原完整线上排障闭环。
                </td>
              </tr>
              <tr>
                <th scope="row">01 · 产品工作台</th>
                <td>
                  <Link to="/blog/careerpilot-product-redesign">
                    产品工作台改版：重组对话、资料与练习
                  </Link>
                </td>
                <td>
                  解决功能堆砌但备考流程仍需用户自行串联；亮点是以 Agent 工作台收敛唯一主路径，厘清资料库、能力对标、角色技能与图形卡片各自解决的交互问题。
                </td>
              </tr>
              <tr>
                <th scope="row">01 · 流式体验</th>
                <td>
                  <Link to="/blog/careerpilot-streaming-polish">
                    推理模型流式打磨：把 60 秒空白修成思考先可见
                  </Link>
                </td>
                <td>
                  解决推理模型思考流被丢弃造成的“假流式”与整段重渲染卡顿；亮点是把思考内容作为实时信号先亮起、正文拉平至 60ms 级流出，并坦诚披露首段正文真实延迟。
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <BpDeepDive
          title="展开查看 · 5 篇历史演进记录（看系统如何从踩坑走向现行架构）"
          subtitle="以下 5 篇记录了早期真实基线、假跑分推翻与瓶颈暴露过程，已被上方现行主力架构接替，适合想追演进脉络的读者按需选读"
        >
          <ul>
            <li>
              <Link to="/blog/careerpilot-industrial-hybrid-rag-v2">
                多格式 Hybrid RAG v2 重做实录
              </Link>
              ：亲手推翻初版自指词表假满分报告，建成 9 格式版面感知父子索引与 100 题零泄题盲测（Recall@5 87.8%），同时暴露 3.98s 本地 CPU 精排代价 → 现已演进为{' '}
              <Link to="/blog/interviewbuddy-rag-v3-ablation-and-production-architecture">
                RAG v3 加权融合与双轨生产架构
              </Link>
              。
            </li>
            <li>
              <Link to="/blog/careerpilot-auto-routing">
                初代双档 Auto 模型路由实测
              </Link>
              ：以 24 道跨岗位盲测将选档准确率从 12/24 推至 19/24，并保留了门店调拨误判坏例与词边界隐患分析 → 现已演进为{' '}
              <Link to="/blog/careerpilot-hybrid-routing-and-semantic-workflow">
                三级混合意图路由与信号解耦状态机
              </Link>
              。
            </li>
            <li>
              <Link to="/blog/careerpilot-token-economics-prefix-cache-ttft">
                初代前缀缓存实测与 Token 经济学
              </Link>
              ：删掉模拟传输与假延迟跑分，首次在真实公网 API 测得稳定前缀热命中直省 49%–53%，定位千块级延迟真凶并建立防取消漏结账本 → 现已演进为{' '}
              <Link to="/blog/interviewbuddy-context-cache-and-async-compaction">
                四区冻结前缀与异步单次压缩架构
              </Link>
              。
            </li>
            <li>
              <Link to="/blog/careerpilot-three-tier-memory-and-long-context">
                三层自主语义记忆与早期长上下文治理
              </Link>
              ：根除读接口偷偷写库缺陷，落地全局核心 / 短期焦点 / 长期向量三层记忆与跨行业冲突判定（12/12）→ 长期记忆解耦与多跳检索已由{' '}
              <Link to="/blog/interviewbuddy-long-term-memory-ablation-and-multihop">
                单库零图库长期记忆与多跳架构
              </Link>
              接替，长对话上下文压缩与前缀缓存治理已由{' '}
              <Link to="/blog/interviewbuddy-context-cache-and-async-compaction">
                四区异步压缩架构
              </Link>
              全面接替。
            </li>
            <li>
              <Link to="/blog/careerpilot-agent-workspace">
                工作台首轮落地与作答证据链修复
              </Link>
              ：首轮将练习与模拟面试收进聊天框，修掉误点按钮污染记录的缺陷，确立“复盘只读已接受作答”的数据底线 → 整体交互信息架构已由{' '}
              <Link to="/blog/careerpilot-product-redesign">
                产品工作台改版
              </Link>
              全面重构。
            </li>
          </ul>
        </BpDeepDive>
      </BpSection>

      <BpSection number="04" title="工程边界与代价清单">
        <p>
          任何在真实算力与预算下跑通的生产架构，本质上都是一组清晰的取舍。InterviewBuddy 刻意不做“大而全”的微服务样板间，而是把有限复杂度集中在决定用户体验与单位经济性的核心路径上：
        </p>

        <BpBoundary title="代价清单 · 刻意放弃了什么，以及何时应该推翻重做">
          <ul>
            <li>
              <strong>放弃多区域微服务拆分与独立中间件栈（零 Kafka / Redis / 独立向量库）</strong>：业务表、词法与向量索引、事务性发件箱队列、进程内双层 TTL 缓存及跨进程指标桶统一落在单库 PostgreSQL 16 + pgvector 上，以极低运维面跑通阿里云 2C2G 生产环境。<strong>推翻条件</strong>：当活跃并发流持续突破 200+、知识子块规模跨越百万级导致内存驻留吃紧，或异步压缩与评估任务出现秒级以上积压时，再拆出独立 Worker 池、专用缓存层与只读检索副本。
            </li>
            <li>
              <strong>放弃在 2C2G 云端主机上运行本地重型 ONNX 向量与精排模型</strong>：实测表明无 GPU 云端单机跑本地交叉编码器精排动辄耗时 3.98s–10.4s，极易拖垮并发响应；因此云端坚定采用远程 512 维 MRL 向量与远程精排（P50 0.54s），本地无密钥环境则退守 11.4ms 纯确定性 IDF 双门控保底。<strong>推翻条件</strong>：当生产部署切换至常驻 GPU 推理节点且存在强全离线私有化交付需求时，再把嵌入与精排链路迁回本地算力。
            </li>
            <li>
              <strong>放弃在线无人值守自动修改提示词与路由策略</strong>：系统在架构层硬编码关闭在线自动激活，宁可多走一轮离线脱敏遥测、单变量分支、跨家族异构裁判门禁与 24 小时看门狗复核，也不允许线上分布漂移在无人感知时放大幻觉或击穿账单。<strong>推翻条件</strong>：仅当具备大规模真实流量池、全自动灰度分流、分钟级客观业务转化指标与秒级自动回切基础设施时，才考虑对低风险参数开放受控在线实验。
            </li>
            <li>
              <strong>放弃零审批全自主写库与重型第三方编排框架</strong>：所有改写个人资料、作答档案或复习计划的动作强制走读写隔离与双锁审批账本，并自行维护原生多轮协议网关与厂商适配层，用可控的适配成本换取对前缀字节布局、流式取消与故障恢复的 100% 掌控。<strong>推翻条件</strong>：若未来上游出现真正透传原始字节前缀、内置确定性状态机与细粒度写权限隔离的轻量标准运行时，可评估局部接入以压缩适配层维护量。
            </li>
          </ul>
        </BpBoundary>

        <p className="bp-em">
          从零散题库到可检索、可追问、可度量的生产级 AI 面试 Agent，决定成败的从来不是堆叠多少炫目概念，而是把每一条真实工程问题落到可验证的红线、诚实的盲测尺子与清晰的代价边界上。
        </p>
      </BpSection>
    </div>
  )
}
