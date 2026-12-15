import { Link } from 'react-router'
import { BpCode, BpFlow, BpQuote, BpSection, BpTable } from './bp'

export default function CareerPilotOtelObservability() {
  return (
    <div className="bp-article">
      <p>
        面试官问 Agent 可观测性，最爱抛一个很具体的现场题：「线上一个复杂请求跑了 25 秒还答错了，你怎么在 1 分钟内定位，到底是路由判错了、检索召回空了、Cross-Encoder 卡住了、某轮工具调用绕圈了，还是 KV-Cache 失效把上下文截断了？」
      </p>
      <p>
        如果系统只有扁平文本日志，或者更糟——Web 进程内存里的 Prometheus 指标根本看不见独立后台 Worker 进程里跑着的评分、项目分析和索引任务，线上排障就会变成盲人摸象。另一个同样现实的矛盾在前端：把向量维度、精排分数、Span 树和原始系统 Prompt 直接摊给普通求职者，会把产品做得像调试工具；但没有严密权限控制，调试接口又会直接变成跨租户越权漏洞。这篇记录我如何打通全链路 <code>correlation_id</code>、W3C OTel GenAI Span 树实推 Jaeger、双 OS 进程 Prometheus 聚合以及 <code>standard / developer</code> 双角色透视台（G1 + G2/G11 + K3/K5 + H9 + Prompt Inspector 2.0）。
      </p>

      <div className="bp-summary">
        <strong>真实 Jaeger 容器 + 真实双 OS 进程联调实测结论</strong>
        <ul>
          <li>
            <strong>OTLP/HTTP JSON 实推真实 Jaeger（K5）</strong>：<code>k5-v2</code> 导出直推 <code>jaegertracing/all-in-one:latest</code> 返回 HTTP <code>200</code>（<code>{'{"partialSuccess":{}}'}</code>），回查收录全部 <strong><code>10 / 10</code> 节点</strong>（含战役 1–3 全 7 类子 Span + <code>gen_ai.chat</code> + <code>ERROR status.code=2</code>），<code>CHILD_OF</code> 与 5 类语义标签前缀全校验通过。
          </li>
          <li>
            <strong>真双 OS 进程 Prometheus 指标聚合（G11）</strong>：独立 <code>project_worker</code>（PID 37832）与 Web API（PID 13272）通过共享 PG 增量桶聚合，<strong>7 项 <code>careerpilot_worker_llm_*</code> 全部非零</strong>，且 Web 计数 <strong>零重复</strong>（<code>zero_web_llm_double_count = true</code>）。
          </li>
          <li>
            <strong>8 态权限与实时吊销矩阵全绿（H9 + G11）</strong>：匿名 <code>401</code>、普通账号 <code>403 DEVELOPER_TIER_REQUIRED</code>、Owner/Dev <code>200 + no-store</code>、吊销开发者令牌立刻 <code>403 DEV_TOKEN_REVOKED</code> / Cookie <code>401</code>，且严格锁定仅本人 <code>workspace_id</code>。
          </li>
          <li>
            <strong>真实 Prompt Inspector 2.0（PR #174）</strong>：开发者在 Smoked Obsidian 抽屉里直接核对真实发往模型的完整 Prompt、实际工具 Token 占比、缓存命中率与瀑布 Span 树，普通用户界面 0 算法黑话、响应 0 <code>_debug</code> 泄漏。
          </li>
        </ul>
      </div>

      <BpSection number="01" title="背景：为什么扁平日志和单进程 /metrics 在 Agent 线上完全不够用">
        <p>
          先说功能层：InterviewBuddy 既有同步流式响应的对话 API 进程，也有跑在独立后台进程里的重型异步任务（<code>project_worker</code> 负责项目源码深挖、考试逐题评分、学习笔记与知识库异步索引，<code>alert_worker</code> 负责周期巡检）。
        </p>
        <p>
          早期我只做了简单的 `AgentMetric` 流水表，真正上线排查问题时立刻撞上三道盲区：
        </p>
        <ol>
          <li>
            <strong>看不到父子因果树</strong>：一次对话背后可能串着「意图路由 → 多轮改写 → 混合检索 → Cross-Encoder 精排 → 2 轮 ReAct 工具调用 → 异步记忆 NLI 整合」。扁平日志混在并发请求里，光靠时间戳根本拼不出谁触发了谁、哪一步拖慢了 20 秒。
          </li>
          <li>
            <strong>独立 Worker 进程监控完全失明</strong>：FastAPI 进程挂的 <code>prometheus_client</code> 内存注册表只能记 Web 进程自己的调用，最烧钱的考试评分与项目分析跑在另一个 OS 进程里，导致 <code>/metrics</code> 里 Worker 的 LLM 消耗和报错数恒为 0。
          </li>
          <li>
            <strong>调试信息与产品体验打架</strong>：我想在界面上随时点开看精排分数、路由层级和真实发往模型的 Prompt，但对只想专心准备面试的普通用户来说，这些工程细节全是噪音，更不能允许任何调试参数窥探别人的工作区。
          </li>
        </ol>
      </BpSection>

      <BpSection number="02" title="设计层：三支柱全链路贯通 + 双角色物理隔离">
        <p>
          为了既保持单机开箱即用，又能无缝对接生产级可观测生态，我设计了「本地 PG 一手留存 + 标准协议零依赖导出 + 双角色门禁」三层结构：
        </p>
        <BpFlow
          label="单次请求全链路追踪与指标路径"
          steps={[
            'RequestContextMiddleware 生成防反射 correlation_id',
            '写入 Trace / TraceSpan (W3C 32-hex / 16-hex)',
            '覆盖 7 类 RAG/路由/状态机/记忆子 Span + gen_ai.*',
            'Web 实时指标 + Worker PG 桶聚合 -> /metrics',
            '一键 OTLP/HTTP JSON 推 Jaeger / Tempo',
          ]}
        />
        <div className="bp-layers">
          <div className="bp-layer">
            <span className="bp-layer-name">
              standard 普通用户视角 <small>零算法黑话 · 响应剥离 _debug</small>
            </span>
            <p>侧边栏完全隐藏 <code>/observatory</code> 与聊天运行记录 trace 抽屉</p>
            <p>知识库、路由横幅与记忆抽屉只展示自然语言引导与原文来源</p>
            <p>请求任意观测或指标端点直接返回 <code>403 DEVELOPER_TIER_REQUIRED</code></p>
          </div>
          <div className="bp-layer bp-layer-channel">
            <span className="bp-layer-name">
              developer / owner 开发者透视台 <small>HMAC-SHA256 令牌 · 仅限本人工作区</small>
            </span>
            <p>注册与登录强制校验 Owner 签发令牌（<code>cp_dev_live_...</code>），吊销即刻踢断在飞会话</p>
            <p>解锁 Observatory <code>GenAISpanTree</code> 瀑布图、<code>DeveloperRagDrawer</code> 与 <code>Prompt Inspector 2.0</code></p>
            <p>后端强校验 <code>workspace_id == current_workspace.id</code>，绝不允许开发者越权看他人数据</p>
          </div>
        </div>
      </BpSection>

      <BpSection number="03" title="技术对比：自建 PG + OTLP 导出 vs Langfuse，以及 PG 聚合 vs MULTIPROC_DIR">
        <p>
          可观测栈最容易犯的错是「为了看一条 trace 搭出比业务还重三倍的运维集群」，或者在 Windows / 无状态容器跨平台时踩进进程共享陷阱。下表记录了我的三组核心选型对比：
        </p>
        <BpTable
          headers={['决策维度', '备选方案对比', '最终选择与理由', '放弃了什么 / 付出的代价']}
          rows={[
            [
              'Trace 采集与存储',
              'LangSmith / Langfuse 厂商 SDK vs 全套重型 OTel Collector vs 自建 PG TraceSpan + 标准 OTLP/HTTP 导出',
              '业务同库 PG 存 W3C OTel Trace/Span（开箱即看前端瀑布），外加零依赖 OTLP/HTTP JSON 导出对接 Jaeger/Tempo',
              '放弃了 Langfuse 现成的在线评测标注 UI；换来隐私数据不出库、单机零额外容器，需要集中观测时又能直接推标准 Jaeger',
            ],
            [
              '跨进程 Prometheus（G11）',
              'PROMETHEUS_MULTIPROC_DIR 共享文件目录 vs 独立 Pushgateway vs PG 增量聚合 Custom Collector',
              'Web 进程保持内存实时 HTTP 直方图 + 独立 Worker 每任务后/周期/停机 flush 至 PG 聚合表，/metrics 拉取汇总',
              'MULTIPROC_DIR 在 Windows 本地与无状态多容器 Pod 上均水土不服；PG 聚合牺牲了亚秒级实时性，换来跨 OS 与容器统一兼容且零重复计数',
            ],
            [
              'correlation_id 信任边界（G1）',
              '直接信任客户端传入 X-Request-ID vs 默认服务端自生成（防日志伪造反射）',
              '默认忽略不可信客户端头、由服务端生成关联 ID，仅在显式开启受信网关开关时才透传上游 ID',
              '防止恶意客户端注入超长或带换行符的日志污染头；联调上游反代时需显式开启配置项',
            ],
          ]}
        />
      </BpSection>

      <BpSection number="04" title="工程层：防基数爆炸、OTLP 严格对齐与五路告警闭环">
        <p>
          写观测代码最容易写出「观测自身把线上打挂」的次生事故，比如把带 UUID 的 404 路径原样塞进 Prometheus label 撑爆内存，或者未验真 Jaeger 就宣称支持 OTLP。我在实现里立了四条硬护栏（<code>ai/telemetry/tracing.py</code>、<code>metrics.py</code>、<code>alerts/observers.py</code>）：
        </p>
        <BpCode label="OTel GenAI Span 语义树 + Prometheus 低基数防爆契约">{`# 1. K5 完整 10 节点父子 Span 拓扑（按 OTLP/HTTP JSON Protobuf 规范校准）
turn.study_chat
 ├── rag.document_parse           (rag.format, rag.page_count, rag.parser_engine)
 ├── rag.query_rewrite            (rag.rewritten, rag.turn_count)
 ├── rag.hybrid_retrieve          (rag.bm25_hits, rag.dense_hits, rag.iterative_scan)
 ├── rag.cross_encoder_rerank     (rag.rerank.model, rag.rerank.top_score, kept_count)
 ├── routing.hybrid_intent        (routing.tier_used, routing.route_mode, cache_hit)
 ├── workflow.semantic_signal_eval(workflow.core_mechanism_depth, transition)
 ├── memory.async_extract_nli     (memory.extracted_count, memory.nli_decisions)
 └── gen_ai.chat                  (gen_ai.system, request.model, usage.cached_tokens)
      └── gen_ai.chat.fallback_probe (status.code=2, error=true)

# 2. Prometheus /metrics 低基数与防锁死保护
#    - 404 统一折叠为 /__unmatched__；路径中 UUID / short_code 全部归一化为 /{id}
#    - 查询 3 条 PG 队列深度/滞留年龄前强制 SET LOCAL lock_timeout = '1s'
#    - 响应头强制 Cache-Control: no-store，鉴权收口至 require_developer_or_owner`}</BpCode>
        <p>
          同时，<code>app/alert_worker.py</code>（G3）周期巡检五路硬证据——Worker 心跳、队列积压、当日模型成本、错误率与 <code>age</code> 加密备份新鲜度——通过持久化告警状态机发 SMTP 通知（状态为 <code>UNKNOWN</code> 时绝不误判为恢复，SMTP 投递结果不明时不盲目重发风暴）。存活探针 <code>/healthz</code> 与真实探测 DB 连通性的就绪探针 <code>/readyz</code> 严格拆分（G4），确保数据库瞬断时编排层能准确摘流。
        </p>
      </BpSection>

      <BpSection number="05" title="结果：真实 Jaeger 端到端回环（K5）与真双进程 8 态鉴权矩阵（G11）">
        <p>
          12 月 6–7 日，我用两套脱离 Mock 的实机验收脚本验证了整条可观测链路（回执 <code>docs/benchmarks/k5-otlp-jaeger-20261207.json</code> 与 <code>g11-multiprocess-metrics-20261207.json</code>）：
        </p>
        <BpTable
          headers={['验证项', '实机测试条件', '实测结果']}
          rows={[
            [
              'K5 OTLP 实推真 Jaeger',
              '启动真实 jaegertracing/all-in-one 容器，推 TR-K5JAEGER 至 :4318/v1/traces',
              'HTTP 200 {"partialSuccess":{}}；回查 Jaeger API 完整收录 10/10 节点，5 类标签前缀 + ERROR 节点 + CHILD_OF 关系全绿',
            ],
            [
              'G11 真双 OS 进程聚合',
              '独立启动 API (PID 13272) 与 Worker (PID 37832) 连同一隔离 PG16',
              '4 个刷新桶落库；7 项 careerpilot_worker_llm_*（含请求数/Token/cached/耗时/TTFT/错误/缓存节省额）全非零，Web 零重复计数',
            ],
            [
              'G11 + H9 8 态权限与吊销矩阵',
              '分别用匿名、普通账号、Developer Cookie/Bearer、Owner PAT 与已吊销凭据打 /metrics',
              '匿名 401 / 普通用户 403 / Owner & Dev 200 (no-store) / 吊销 Bearer 403 (DEV_TOKEN_REVOKED) / 吊销 Cookie 401 / 吊销重登 403',
            ],
          ]}
        />
        <p>
          最能证明这套观测真的有用的一件事，发生在 12 月 8 日的 <Link to="/blog/careerpilot-chat19-harness-postmortem">/chat/19 生产尸检</Link>：当时用户反馈乱码和 60 秒白屏，打开 <code>Prompt Inspector 2.0</code> 一眼就抓出真实发往模型的工具多达 34 个 / 19,261 tokens，而旧版 <code>prompt_assembly_snapshot</code> 却在撒谎报 5 个工具 / 379 tokens，同时直接定位到 Call 2 <code>cached_tokens</code> 骤降归零的精确罪魁。没有这双眼睛，这种跨层隐疾靠猜根本查不出来。
        </p>
      </BpSection>

      <BpSection number="06" title="代价清单与复核条件">
        <div className="bp-boundary">
          <p>
            <strong>1. 观测表暂未做自动 TTL 归档（G7）：</strong> <code>agent_metrics</code> / <code>traces</code> / <code>trace_spans</code> 目前随使用持续累积，单机与个人实例阶段完全可控，多租户大规模放量前需按月做分区表与 TTL 归档。
          </p>
          <p>
            <strong>2. 运维面板仍含 5,000 行内存分位窗口（E5）：</strong> 应用内轻量看板拉最近 5,000 条记录算分位数，实时监控已由 Prometheus 直方图承接。
          </p>
          <p>
            <strong>3. 复核条件：</strong> 当系统从单机/小集群演进为多区域多副本部署时，将 <code>push_trace_otlp_http</code> 从按需导出升级为异步批量 OTel Collector 推送，并配置 Grafana 看板对接 <code>/metrics</code>。
          </p>
        </div>
      </BpSection>

      <BpSection number="07" title="反思：可观测不是给 Demo 添彩的图表，是上线后唯一靠得住的X光机">
        <p>
          <strong>OTLP 导出没推过真实 Jaeger/Tempo，就永远别说自己兼容 OpenTelemetry。</strong> 纳秒字符串时间戳、<code>AnyValue</code> 包装和 <code>status.code=2</code> 的细节，只有真实 Collector 会严格替你验货。
        </p>
        <p>
          <strong>多进程架构下，单进程内存指标等于自带盲区。</strong> 只要后台有独立 Worker 跑模型调用，第一天就得设计好跨进程汇聚口径。
        </p>
        <p>
          <strong>开发透视能力和普通产品体验必须物理隔离。</strong> 用令牌分层和前后端双重脱敏，才能既让研发看到最硬核的底层现场，又让普通用户面对一个克制清爽的产品。
        </p>
        <p className="bp-em">
          你能多快修好一个诡异的 Agent 线上事故，几乎完全取决于你在出事之前，有没有把每一轮的 Prompt、工具、缓存和 Span 树老老实实记录下来。
        </p>
      </BpSection>
    </div>
  )
}
