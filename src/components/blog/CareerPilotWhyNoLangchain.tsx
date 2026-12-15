import { Link } from 'react-router'
import { BpCode, BpFlow, BpQuote, BpSection, BpTable } from './bp'

export default function CareerPilotWhyNoLangchain() {
  return (
    <div className="bp-article">
      <p>
        讲 AI Agent 项目时，最容易把人讲困的开场白大概长这样：「我用 LangChain 接了大模型，加了 RAG 检索知识库，做了多轮对话和工具调用。」这句话听完，同行听不到任何判断过程——你为什么非得用 Agent 而不是普通问答？哪些决定敢交给模型，哪些必须拿确定性代码锁死？选型时放弃了什么、付出了什么代价？
      </p>
      <p>
        这篇记的是 InterviewBuddy（本地优先的 AI 面试诊断、源码级项目复盘与闭环学习系统）在架构层的几次关键转身：为什么我从头到尾没有引入 LangChain、LlamaIndex、Dify 或任何 LLM 厂商 SDK；为什么在写到 4 万行后端 Python 时，停下来把 134 个平铺文件重构成四层无环的 Agent Harness；以及为了守住「不编造、可审计、可降级」的红线，我到底放弃了哪些看似好听的能力。
      </p>

      <div className="bp-summary">
        <strong>这次架构收口留下了什么</strong>
        <ul>
          <li>
            <strong>无框架自建网关与 Harness</strong>：用 <code>httpx</code> 直连 OpenAI 兼容接口 + 声明式 Dialect 方言层 + 无状态 <code>AgentAdapter.complete(messages, tools)</code>，彻底废除把多轮历史打包进单条 <code>user</code> JSON 的反模式（ADR 0003 / 0012）。
          </li>
          <li>
            <strong>四层无环架构重构（PR #140）</strong>：解散单层平铺 134 个文件的 <code>app/services/</code>，拆解全部 20 个超 550 行巨石文件（最高 2,230 行），剪断 4 处底座反向依赖环，用单测强制守住 <code>550</code> 行上限与严格单向 DAG。
          </li>
          <li>
            <strong>砍掉 5 个空壳 UI 工作流</strong>：只保留有后端作答证据门禁与乐观锁的 <code>mock</code> 模拟面试，下线 5 个仅递增前端步骤下标的伪工作流（ADR 0012）。
          </li>
          <li>
            <strong>5 项公开登记的「不做」取舍</strong>：策略在线自动激活熔断、纯规则追问计划、不做本地代码执行沙箱、暂缓播客听感评测与音视频直连（ADR 0005 / 0006 / 0007 / 0011），每项都写明了负面代价与复核阈值。
          </li>
        </ul>
      </div>

      <BpSection number="01" title="背景：为什么面试准备不能只是套壳问答">
        <p>
          先用两句话交代功能层：InterviewBuddy 帮求职者带着自己的目标岗位、题库面经和代码仓库，在本地完成诊断考试、源码级项目追问、薄弱点讲解和间隔复测。听起来，找个通用对话模型贴几份 Prompt 似乎也能干。
        </p>
        <p>
          真实痛点出在「连续准备」和「诚实归因」两件事上。普通问答机器人每次打开都是失忆的：它分不清某段话是你自己独立答出来的，还是刚看过的参考解析；它会在你问「我项目里锁怎么防并发」时凭印象编造函数名；你考完 10 道题，它给不出跨题一致的 0–4 档证据，也没法在下周避开同源原题给你发独立新题复测。
        </p>
        <p>
          所以这个场景需要 Agent，不是为了「显得智能」，而是因为有两类动作必须同时成立：<strong>动态取证</strong>（模型根据追问方向按需查题库、读笔记、翻仓库指定行、调长期记忆）和<strong>长程状态闭环</strong>（把作答证据、失分项、记忆演化、复测排程持久化进数据库）。我给这套架构定的成功标准很具体：
        </p>
        <ul>
          <li>任何一次对外付费模型调用、能力分变动、记忆替代，都能在数据库里回溯到精确输入、Prompt 指纹与确定性规则版本；</li>
          <li>全量隔离测试零豁免全绿（2,240+ 后端用例），且架构边界测试在 CI 里自动阻断逆向依赖和超 550 行巨石文件；</li>
          <li>模型不可用、超预算、引用违规或证据不足时，系统一律 <strong>fail-closed</strong>——宁可标 <code>UNKNOWN</code> 或降级规则引擎，绝不给假分、绝不伪装已验证。</li>
        </ul>
      </BpSection>

      <BpSection number="02" title="设计层：哪些交给大模型，哪些必须写死规则">
        <p>
          把 Agent 做散的最快方法，就是把所有判断都写进一句「请你作为一个资深面试官全权负责」。我在 InterviewBuddy 里画了一条不可逾越的分界线：<strong>模型只负责非结构化语义理解、受控生成和逐项锚点判档；凡涉及权限、计费、总分折算、状态转移和能力归因的环节，全部由确定性 Python 代码掌控。</strong>
        </p>
        <div className="bp-layers">
          <div className="bp-layer">
            <span className="bp-layer-name">
              交给大模型自主判断 <small>语义弹性 · 受 Schema 与预算约束</small>
            </span>
            <p>多轮取证规划（有界 ReAct 决定查哪份资料、读哪段源码）</p>
            <p>口语长尾意图分类、多轮指代改写与开放域记忆事实提取</p>
            <p>对照冻结 Rubric 逐项输出 0–4 档位与原答直接引用</p>
            <p>跨行业回答的语义深度与权衡意识信号抽取</p>
          </div>
          <div className="bp-layer bp-layer-channel">
            <span className="bp-layer-name">
              必须写死确定性规则 <small>零幻觉 · ACID 事务 · 100% 可复现</small>
            </span>
            <p>总分加权（Decimal）、关键错误硬封顶、原文引用切片核验</p>
            <p>工作流阶段推进上限、乐观锁、HITL 写库审批与双锁幂等提交</p>
            <p>练习模式锁定 mastery_updated = False，看解析不抬高能力分</p>
            <p>联网前 nano-CNY 预留账本、出站 IP 钉死、工作区租户隔离</p>
          </div>
        </div>
        <p>
          这条红线帮我做过一次很痛但非常值的减法（ADR 0012）。早期聊天工作台挂了 6 个对话工作流：<code>mock</code>、<code>prep</code>、<code>digest</code>、<code>project</code>、<code>review</code>、<code>boost</code>。审查源码时我发现，只有 <code>mock</code>（模拟面试）真正接了后端状态机——必须等真实作答落库、通过 <code>answer_ready</code> 与 <code>step_revision</code> 围栏才能进下一步；其余 5 个只是在会话 JSON 里把步骤下标加 1，点「下一步」既不校验也不落任何领域表。
        </p>
        <BpQuote tone="bad">
          <p>
            把没有后端状态守卫的步骤条留在界面上，演示时只要被问一句「这一步点完数据库里写了什么」，整套架构的可信度就会瞬间穿帮。
          </p>
        </BpQuote>
        <p>
          最终我直接从前后端下线了这 5 个空壳工作流，对存量旧会话只做读取侧安全降级。把工作流数量从 6 个砍到 1 个看起来像「功能变少了」，但保留下来的每一个状态跃迁，都有真实的数据库行与验收测试背书。
        </p>
      </BpSection>

      <BpSection number="03" title="技术对比：为什么不用 LangChain、LlamaIndex 或 Dify">
        <p>
          选型没有绝对优劣，只有「在当时项目约束下，哪种抽象帮了你，哪种抽象在和你对着干」。InterviewBuddy 的约束是：单人全栈维护、Local-First 单机 PG16 底座、需要精细控制多厂商流式协议（含推理模型 <code>reasoning_content</code>、<code>prompt_cache_key</code>、流式 <code>tool_calls</code>）、还要把出站 IP 钉死和预留账本直接嵌在发包前。
        </p>
        <BpTable
          headers={['方案', '最适配的场景', '为什么在 InterviewBuddy 里放弃', '对应留下的取舍']}
          rows={[
            [
              'LangChain / LangGraph',
              '多团队快速拼装通用链、需要现成社区连接器',
              '抽象层深且版本演进快；内置回调与重试机制容易掩盖我们刻意保留的「确定性代码 vs LLM」边界，出线故障时要穿透多层封装排障',
              '自己写约 600 行有界 ReAct 循环与条件状态图，换来每一步预算、缓存前缀与乐观锁 100% 可控',
            ],
            [
              'LlamaIndex',
              '以文档摄取与检索为核心的纯知识库问答应用',
              '抽象重心在 Index/QueryEngine，无法自然承载 InterviewBuddy 的考试冻结快照、PG Outbox、预留计费与双角色鉴权',
              '直接在 PG16 + pgvector 上写读写分离父子索引与 Okapi BM25，检索和业务表同库强一致',
            ],
            [
              'Dify / Coze',
              '低代码运营流程、非研发快速上线业务 Bot',
              '可视化编排难以表达源码级静态扫描、子进程 rlimit 隔离、多进程指标聚合与 2,240+ 自动化隔离单测',
              '全代码化 Harness，换来完整的 Git PR 评审、CI 门禁与可复现离线盲测',
            ],
            [
              '各厂商官方 SDK',
              '单一供应商快速接入、愿意接受默认重试和超时策略',
              '官方 SDK 的隐式重试、环境变量代理读取与多厂商语义分叉，直接和我们的防重复扣费账本、IP Pinning 出站防线冲突（ADR 0003）',
              '用 httpx 直连 OpenAI 兼容端点 + 自研 dialect.py，自己扛多厂商字段适配税',
            ],
          ]}
        />
        <p>
          一句话总结这个选择：当你的核心护城河不在「5 分钟连上大模型」，而在「精确控制发往模型的每一个字节、每一次重试、每一笔账单和每一个状态转移」时，薄而透明的自研 Harness 比厚重的通用框架更省长期维护成本。
        </p>
      </BpSection>

      <BpSection number="04" title="工程层一：拆掉单条 user JSON 反模式，立住无状态原生多轮网关">
        <p>
          决定不依赖外部框架后，我首先清理的是自己早期写出来的两个架构坏味道（C7 / B7 / B8 / C1，全部在 2026-11-30 合入）。
        </p>
        <p>
          第一个坏味道是 <code>AgentAdapter.chat_with(cfg, system, user)</code> 双字符串接口。早期代码把多轮历史对话、早期摘录和检索材料一起 <code>json.dumps</code> 塞进唯一一条 <code>user</code> 消息，还用实例可变属性 <code>self.last_usage</code> 传递元数据。这套写法同时捅了三个马蜂窝：破坏模型预训练的 <code>user / assistant / tool</code> 角色边界、并发协程下实例属性串台、每轮整包重写导致上游 Prefix KV-Cache 命中率归零。
        </p>
        <BpFlow
          label="原生多轮网关（C7 + B7 + B8 + C1）"
          steps={[
            '稳定 system + 排序 tools',
            '原生 user/assistant/tool 历史',
            '尾置 <context_materials>',
            '本地词表 TokenCounter 预估',
            'Pinned httpx 连接池 + Dialect',
            '不可变 LLMCallResult',
          ]}
        />
        <p>
          全仓 61 个模块做了一次净切升级，统一收口到 <code>AgentAdapter.complete(messages, tools=...) -&gt; LLMCallResult</code>，顺手把四块底座一次补齐：
        </p>
        <ul>
          <li>
            <strong>流式工具分片组装与方言隔离（B7）</strong>：<code>ai/llm/stream.py</code> 按 <code>index</code> 增量拼装 <code>tool_calls</code>（附槽位数与参数字节硬顶），<code>ai/llm/dialect.py</code> 显式隔离 OpenAI / DeepSeek / Qwen / Gemini / Anthropic 的私有参数，<code>platform/security/outbound.py</code> 维护绑定已校验 IP 的进程级 Keep-Alive 连接池，IP 轮转时只驱逐空闲连接而不误杀在途 SSE 流。
          </li>
          <li>
            <strong>受限解码与负向能力缓存（B8）</strong>：<code>ai/llm/structured_output.py</code> 把 Pydantic 模型递归编译为 OpenAI Strict <code>json_schema</code>（全字段 <code>required</code> + <code>additionalProperties: false</code>）；遇到不支持的中转返回 400 时，先以 0 消耗释放账本预留，写入 <code>(provider, base_url, model)</code> 负缓存，自动降级 <code>json_object</code> + 单次字段路径级修复。
          </li>
          <li>
            <strong>零外网本地分词器（C1）</strong>：早期 ADR 0004 用 UTF-8 字节估算 Token，结果中文浪费近一半窗口、英文和符号代码反而严重低估。C1 引入模型感知 <code>TokenCounter</code>：先验检查本地 SHA-1 词表文件，原生 OpenAI 族走精确 <code>o200k_base</code> / <code>cl100k_base</code>，第三方模型 0ms 零联网降级校准亚词估算并在计费上界自动叠安全裕度，ADR 0004 正式标记 <code>SUPERSEDED</code>。
          </li>
        </ul>
      </BpSection>

      <BpSection number="05" title="工程层二：134 个平铺文件到四层无环架构（PR #140）">
        <p>
          写完 Wave 1–4 后，我面对一个非常现实的工程债：<code>server/app/services/</code> 单层平铺了 <strong>134 个 <code>.py</code> 文件</strong>，超过 550 行的巨石文件有 20 个（<code>study_chat.py</code> 2,230 行、<code>live_exam_tasks.py</code> 2,079 行、<code>hybrid_rag.py</code> 1,641 行）。更糟的是，底层的 <code>prompt_registry.py</code> 反向 import 了 18 个业务文件，而 <code>llm.py</code> 又依赖它——形成了 4 处闭环，AI 引擎和求职业务完全绞死在一起。
        </p>
        <p>
          12 月 4 日我在 PR #140 里做了整仓四层重构，把平铺目录彻底解散为「尖叫架构」：
        </p>
        <BpCode label="server/app/ 四层单向依赖契约（test_architecture_boundaries.py 强制门禁）">{`{api, entrypoints}  ──▶  domains/  ──▶  ai/  ──▶  platform/  ──▶  {models, config, db}

server/app/
├── platform/      # 通用平台与安全底座（加密、出站 IP 钉死、有界文档解析子进程、限流）
├── ai/            # AI Agent 引擎底座（严禁 import domains/api/entrypoints）
│   ├── llm/       # 原生多轮 adapter、stream、dialect、structured_output、prompts、billing
│   ├── harness/   # loop(ReAct)、tools(HITL)、routing、workflow、context(masking/token)
│   ├── rag/       # 多格式父子索引、Okapi BM25 + pgvector HNSW、Cross-Encoder
│   ├── memory/    # short_term(Pinned Facts/Epoch)、long_term(提取/NLI/排序)
│   ├── eval/      # Rubric 校验合同、Judge 校准、Shadow Judge
│   └── telemetry/ # OTel GenAI Span 树、跨进程 Prometheus、五路告警
├── domains/       # 7 大求职学习业务域（study、assessment、project、learning、bank...）
└── entrypoints/   # API、project_worker、alert_worker、dev_tokens CLI 装配层`}</BpCode>
        <p>
          这次重构最隐蔽的一个坑在测试里。<code>server/tests/</code> 下 197 个文件藏着 <strong>593 处</strong> <code>app.services</code> 导入和 <strong>937 处</strong> 对象级 <code>monkeypatch.setattr</code>。如果图省事留一层 <code>from new_mod import *</code> 兼容垫片，<code>monkeypatch</code> 会打在垫片命名空间上而对真实模块静默失效，测试全绿但实则测了个寂寞。所以我选择零双轨垫片：写 AST 脚本按包分批净切所有源码与测试导入路径，同时加进 <code>test_architecture_boundaries.py</code> 自动化门禁——以后任何 PR 只要出现反向 import 或单文件超过 550 行，CI 直接打红。
        </p>
      </BpSection>

      <BpSection number="06" title="把「为什么不做」也写进 ADR：五项 ACCEPTED 边界取舍">
        <p>
          很多人做个人项目喜欢把所有热门概念往里塞，结果堆出十个跑不稳的半成品。我在 <code>docs/adr/</code> 里专门把五项明确不做的能力登记成 <code>ACCEPTED</code>，写清当时为什么不做、牺牲了什么、以及什么条件下才回来推翻它：
        </p>
        <BpTable
          headers={['ADR 编号', '刻意不做的事', '为什么不做（真实约束）', '已知代价与复核条件']}
          rows={[
            [
              'ADR 0005',
              '关闭在线策略自动激活',
              '单用户与小样本下，离线投影不具备因果推断效力，自动改策略极易毒化学习路径',
              '自进化断在自动激活一步；后由离线单变量 RSI 飞轮 + 异构裁判盲测门禁替代',
            ],
            [
              'ADR 0006',
              '追问建议与学习计划保持纯规则',
              '失分项到追问与练习任务的映射需要 100% 可复现、零幻觉派单',
              '牺牲了部分长尾表达灵活度；待题池难度标定成熟后再评估「确定性召回 + 轻量重排」',
            ],
            [
              'ADR 0007',
              '代码题不做本地执行沙箱',
              '个人本机与单机部署运行不可信代码面风险过高，硬写简陋 exec 比不做更危险',
              '静态源码核验无法证明代码能跑通，证据强制标 NOT_EXECUTED 并拦截「测试已通过」假声明',
            ],
            [
              'ADR 0001',
              '后台任务全局单并发锁',
              '个人与体验实例优先防打爆上游并发和账单，pg_advisory_xact_lock 仅锁认领决策不跨网络 I/O',
              '吞吐上限单 Worker；多租户放量时可演进为按 workspace_id 分片或 FOR UPDATE SKIP LOCKED',
            ],
            [
              'ADR 0011',
              '暂缓播客主观听感评测',
              '播客属外围趣味功能，冲刺期算力与工程精力必须集中攻克 RAG、ReAct、Memory 与 Judge',
              '播客仅靠双语切分与文本规则校验；不把外围能力包装成核心卖点',
            ],
          ]}
        />
      </BpSection>

      <BpSection number="07" title="代价清单与诚实边界">
        <div className="bp-boundary">
          <p>
            <strong>1. 无 SDK 的持续维护税：</strong> 每接入一家新的兼容中转或推理模型，方言差异（例如 <code>thinking</code> 开关字段名、<code>reasoning_content</code> 与 <code>reasoning</code> 双字段、非标 <code>&lt;｜DSML｜&gt;</code> 文本泄漏）都要自己写适配与回归用例——后来线上 <Link to="/blog/careerpilot-chat19-harness-postmortem">/chat/19 尸检</Link> 里确实交了这笔学费。
          </p>
          <p>
            <strong>2. 重构不等于业务自动变准：</strong> 四层无环架构和 550 行上限解决的是「演进不腐化、底座可独立单测」，检索召回、意图路由、记忆冲突和评分校准全靠后续独立专题里的真实模型盲测一项项打出来。
          </p>
          <p>
            <strong>3. 遗留小债仍在冻结池：</strong> 三套后台任务队列（评分、项目分析、播客）尚未合并为单一通用抽象，数据库迁移仍采用 <code>create_all</code> + 幂等 SQL 双轨制，在 <code>KNOWN_ISSUES.md</code> 第 9 波明确冻结，不抢主线研发工时。
          </p>
        </div>
      </BpSection>

      <BpSection number="08" title="反思：架构判断比技术栈名字更值钱">
        <p>
          <strong>先画「模型 vs 规则」的边界，再决定要不要上框架。</strong> 框架解决的是「怎么把模型串起来」，但决定一个 Agent 能不能上生产的，往往是那些不能交给模型发挥的确定性护栏。
        </p>
        <p>
          <strong>敢砍空壳功能，系统才会长出真正的骨架。</strong> 砍掉 5 个伪工作流、写出 5 份「为什么不做」的 ADR，反而让剩下的每条链路都能接受源码级追问。
        </p>
        <p>
          <strong>架构约束必须写进 CI 测试，靠自觉永远守不住。</strong> 没有 <code>test_architecture_boundaries.py</code> 守着单向 DAG 和 550 行红线，三个月后 <code>ai/</code> 里一定又会长满业务 <code>import</code>。
        </p>
        <p className="bp-em">
          一个 Agent 系统的工程成熟度，不取决于它接了多少热门框架，而取决于你能不能指着每一条边界说清楚：这里为什么让模型决定，那里为什么必须拿代码锁死。
        </p>
      </BpSection>
    </div>
  )
}
