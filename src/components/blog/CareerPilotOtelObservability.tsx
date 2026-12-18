import { Link } from 'react-router'
import IbOtelObsFigure from '../IbOtelObsFigure'
import { BpBoundary, BpCode, BpDeepDive, BpFlow, BpQuote, BpSection, BpTable, BpTakeaways, BpTerm } from './bp'

export default function CareerPilotOtelObservability() {
  return (
    <div className="bp-article">
      <p>
        线上 Agent 回答耗时 25 秒却答偏，扁平日志难以分辨瓶颈落在路由、
        <BpTerm id="cross-encoder">Cross-Encoder 精排</BpTerm>
        还是工具循环；独立后台进程的模型账单更会在单进程监控下彻底失明。
      </p>
      <p>
        下文复盘{' '}
        <a href="https://interview-buddy.com/" target="_blank" rel="noopener noreferrer">
          InterviewBuddy
        </a>{' '}
        如何以 <BpTerm id="otel">OTel</BpTerm> 因果树、跨进程指标聚合与双角色透视台，实现 1 分钟定界且普通界面零调试泄漏。
      </p>

      <BpTakeaways
        note="真实 Jaeger 容器 + 隔离 PostgreSQL 16 双 OS 进程实机联调验收"
        items={[
          { value: '10 / 10', label: '真实 Jaeger 完整收录父子 Span', tone: 'green' },
          { value: '7 项非零', label: '双进程后台模型指标零重算聚合', tone: 'blue' },
          { value: '8 态全绿', label: '鉴权矩阵与令牌吊销即刻阻断', tone: 'coral' },
          { value: '0 泄漏', label: '普通界面零黑话且剥离调试荷载', tone: 'green' },
        ]}
        bullets={[
          <>
            <strong>OTLP/HTTP JSON 实推真实 Jaeger</strong>：零外部采集器依赖直推 <code>jaegertracing/all-in-one</code> 返回 HTTP <strong>200</strong>，回查完整收录全部 <strong>10 / 10 节点</strong>（含 7 类业务子 Span、主对话生成 Span 与错误状态节点），父子关系与 5 类语义标签前缀全校验通过。
          </>,
          <>
            <strong>真双 OS 进程 Prometheus 聚合</strong>：独立后台任务进程与 Web API 进程通过共享 PostgreSQL 增量桶聚合，<strong>7 项后台模型指标全部真实非零</strong>，且 Web 进程计数严格 <strong>零重复</strong>。
          </>,
          <>
            <strong>8 态权限隔离与 Prompt Inspector 2.0</strong>：匿名 401、普通账号 403、Owner 与开发者 200（禁缓存）、吊销开发者令牌即刻踢断在飞会话并严格锁定本人工作区；Smoked Obsidian 抽屉直查真实发包 Prompt、工具 Token 占比与缓存命中，普通界面零算法黑话、零内部调试字段泄漏。
          </>,
        ]}
      />

      <BpSection number="01" title="线上三道盲区：为什么扁平日志与单进程指标在 Agent 场景必然失灵">
        <p>
          InterviewBuddy 同时运行着面向用户的流式对话 Web API 进程，以及承担重型异步任务的独立后台进程（负责项目源码深挖、考试逐题评分、学习笔记与知识库异步索引，外加独立的周期巡检告警进程）。早期仅靠单张指标流水表与扁平文本日志排障，一上线便撞上三道硬盲区：
        </p>
        <ol>
          <li>
            <strong>看不清父子因果与耗时拆解</strong>：一次复杂对话背后可能依次串起「意图路由 → 多轮改写 → 混合检索 → Cross-Encoder 精排 → 多轮 <BpTerm id="react">ReAct 循环</BpTerm>工具调用 → 异步记忆冲突整合」。并发请求交织在扁平日志里，光靠时间戳根本还原不出谁触发了谁、哪一步拖慢了 20 秒。
          </li>
          <li>
            <strong>独立后台进程监控彻底失明</strong>：Web 进程内存里的 Prometheus 注册表只能记录 Web 自身发起的调用，而最耗钱的考试评分与源码分析全部运行在另一个操作系统进程里——导致 <code>/metrics</code> 暴露出来的后台模型消耗与错误计数恒为 0。
          </li>
          <li>
            <strong>研发透视诉求与产品纯净体验冲突</strong>：排障时迫切需要随时核对精排分数、路由层级、真实发往模型的完整 Prompt 与 <BpTerm id="prefix-kv-cache">Prefix KV-Cache</BpTerm> 命中率；但对专注准备面试的普通用户而言，这些底层工程指标全是噪音，且任何调试入口一旦权限松动便会沦为跨工作区越权通道。
          </li>
        </ol>
      </BpSection>

      <BpSection number="02" title="三支柱架构：本地留存、标准协议导出与双角色物理隔离">
        <p>
          为了在单机开箱即用与云原生标准生态之间取得平衡，可观测底座收口为「业务同库一手留存 + 零依赖 OTLP 标准导出 + 跨进程增量聚合 + 双角色物理门禁」的整体拓扑：
        </p>

        <BpFlow
          label="单次请求全链路因果追踪与跨进程指标路径"
          steps={[
            '入口生成防反射请求关联标识',
            '落库 W3C 32-hex / 16-hex 父子 Span 树',
            '覆盖 7 类核心子 Span 与主生成/异常节点',
            'Web 内存直方图 + 后台 PG 增量桶 -> /metrics',
            '一键 OTLP/HTTP JSON 直推 Jaeger / Tempo',
          ]}
        />

        <IbOtelObsFigure caption="图 1：InterviewBuddy W3C OTel GenAI 因果瀑布树、共享 PostgreSQL 跨进程指标聚合与双角色物理隔离透视台全景图（自动适配浅/深主题与手机竖屏，支持点击放大）。" />

        <p>
          前端与接口层采用严格的双角色物理隔离策略，从路由导航、响应荷载到鉴权门禁彻底切开两个视角：
        </p>

        <div className="bp-layers">
          <div className="bp-layer">
            <span className="bp-layer-name">
              普通用户视角 · 零算法黑话 <small>彻底隐藏透视入口 · 响应零调试荷载</small>
            </span>
            <p>
              <strong>界面纯净隔离</strong>：侧边栏与聊天流完全隐藏观测看板与底层追踪抽屉，不展示向量维度、精排分数或内部状态码。
            </p>
            <p>
              <strong>自然语言反馈</strong>：知识库检索、路由引导条幅与记忆面板只呈现可读的面试指导与原文出处。
            </p>
            <p>
              <strong>接口强拦截与脱敏</strong>：响应报文物理剥离所有内部调试荷载；访问任意观测或指标端点直接返回 <code>403</code> 拒绝。
            </p>
          </div>
          <div className="bp-layer bp-layer-channel">
            <span className="bp-layer-name">
              开发者与管理员透视台 · 严防越权 <small>HMAC-SHA256 令牌 · 仅限本人工作区</small>
            </span>
            <p>
              <strong>签发与即时吊销</strong>：开发者注册与登录强制核验管理员签发的 HMAC-SHA256 令牌；令牌一旦吊销，所有在飞会话与持证请求即刻失效。
            </p>
            <p>
              <strong>Prompt Inspector 2.0 抽屉</strong>：在 Smoked Obsidian 暗色抽屉中直接核验真实发往模型的完整 Prompt、实际工具 Token 占比、缓存命中率、检索重排明细与瀑布 Span 树。
            </p>
            <p>
              <strong>严格同工作区边界</strong>：后端在每条查询上强制校验资源归属与当前登录工作区一致，即便是开发者账号也绝不允许窥探他人工作区数据。
            </p>
          </div>
        </div>
      </BpSection>

      <BpSection number="03" title="技术选型对比：轻量化单机友好与云原生标准的平衡">
        <p>
          可观测系统的常见陷阱，是为了看清一条调用链而引入比业务本身重三倍的运维集群，或在跨 Windows 本地与无状态容器部署时踩中共享目录竞态。以下三组选型直接决定了整套观测栈的落地成本：
        </p>

        <BpTable
          headers={['决策维度', '备选方案对比', '最终选择与理由', '放弃了什么 / 付出的代价']}
          rows={[
            [
              'Trace 采集与存储',
              '厂商绑定 SDK（LangSmith / Langfuse） vs 重型独立 Collector 集群 vs 业务 PG 存 W3C Span + 标准 OTLP 导出',
              '同库 PostgreSQL 留存 W3C Trace / Span（单机开箱即看瀑布图），叠加零依赖 OTLP/HTTP JSON 导出对接 Jaeger / Tempo',
              '放弃了第三方平台现成的在线标注 UI；换来敏感对话与简历数据不出私有库、零额外常驻容器，需要集中排障时又能无锁定推送标准后端',
            ],
            [
              '跨进程指标聚合',
              'Prometheus 多进程共享文件目录 vs 独立 Pushgateway vs 共享 PostgreSQL 增量桶聚合采集器',
              'Web 进程保留内存实时 HTTP 直方图，独立后台进程按每任务结束、周期刷新与停机前写入 PG 增量桶，抓取 /metrics 时统一汇总',
              '共享文件目录在 Windows 与无状态多容器 Pod 下水土不服；PG 聚合牺牲了亚秒级实时性，换来跨操作系统与容器统一兼容且严格零重复计数',
            ],
            [
              '请求关联标识边界',
              '直接信任客户端透传 X-Request-ID vs 默认服务端自生成防反射关联标识',
              '默认忽略不可信客户端请求头、由服务端生成关联标识，仅在显式开启受信反向代理开关时才接力上游标识',
              '杜绝恶意客户端注入超长或含换行符的日志污染头；对接外部统一网关时需显式开启受信代理配置',
            ],
          ]}
        />
      </BpSection>

      <BpSection number="04" title="防次生事故护栏、实机验收结果与 8 态权限矩阵">
        <p>
          观测代码自身绝不能把主服务打挂。抓取端点 <code>/metrics</code> 强制实施三道保护：所有 404 路径统一折叠为单一未匹配桶、路径里的 UUID 与短码统一归一化为 <code>/{'{id}'}</code> 防止高基数撑爆内存；查询后台队列深度与滞留年龄前强制设置 <code>1 s</code> 本地锁超时（<code>SET LOCAL lock_timeout = &apos;1s&apos;</code>），避免监控探测阻塞业务写入；响应头统一附带 <code>Cache-Control: no-store</code> 防中间代理缓存敏感运维指标。
        </p>
        <p>
          配合独立的周期巡检告警进程，持续核查五路硬证据——后台进程心跳、队列积压、当日模型花费、接口错误率与加密备份新鲜度——通过持久化告警状态机投递邮件通知（探测状态不明时不误判为已恢复，投递结果不明确时不制造重试风暴）；同时将进程存活探针 <code>/healthz</code> 与真实探测数据库连通性的就绪探针 <code>/readyz</code> 严格拆开，保证数据库瞬断时入口流量准确摘除。
        </p>

        <p>
          整套链路在脱离 Mock 的真实 Jaeger 容器与隔离 PostgreSQL 16 双操作系统进程上完成端到端实测：
        </p>

        <BpTable
          headers={['实机验收项', '真实运行环境条件', '实测回执结果']}
          rows={[
            [
              'OTLP/HTTP JSON 实推真实 Jaeger',
              '启动真实 jaegertracing/all-in-one 容器，向 :4318/v1/traces 推送全链路 Trace',
              '返回 HTTP 200（空 partialSuccess）；回查 Jaeger API 完整收录 10 / 10 节点，5 类语义标签前缀、错误状态（status.code = 2）与 CHILD_OF 父子关系全校验通过',
            ],
            [
              '真双 OS 进程指标聚合',
              '独立启动 Web API（PID 13272）与后台 Worker（PID 37832）连接同一隔离 PG 16',
              '4 个增量刷新桶落库；请求数、Token 用量、缓存命中、耗时、TTFT、错误数与缓存节省额全部 7 项后台模型指标非零，Web 进程零重复计数',
            ],
            [
              '8 态鉴权与即时吊销实测',
              '覆盖匿名、普通用户、开发者 Cookie / Bearer、管理员令牌与吊销后在飞请求访问 /metrics',
              '匿名 401、普通用户 403、管理员与开发者 200（no-store）；令牌吊销后 Bearer 立即 403、在飞 Cookie 立即 401、持吊销令牌重登 403',
            ],
          ]}
        />

        <BpQuote>
          这套观测体系在随后一次{' '}
          <Link to="/blog/careerpilot-chat19-harness-postmortem">真实生产差评全链路尸检</Link>{' '}
          中立刻证明了价值：打开 Smoked Obsidian 抽屉里的 <strong>Prompt Inspector 2.0</strong>，一眼拆穿旧版诊断快照谎报的“5 工具 / 379 tokens”，抓出实际发往模型的 <strong>34 个工具 / 19,261 tokens</strong> 膨胀，并当场锁定第二轮调用前缀缓存跌零的精确元凶。
        </BpQuote>

        <BpDeepDive
          title="展开协议与矩阵细节 · 10 节点 Span 拓扑、8 态权限矩阵与跨进程聚合对比"
          subtitle="包含 OTLP/HTTP JSON 父子拓扑树、逐态 HTTP 状态码验收表与多进程汇聚取舍明细"
        >
          <h4>1. 真实 Jaeger 收录的 10 节点父子 Span 拓扑</h4>
          <BpCode label="W3C OTel GenAI 10 节点父子 Span 拓扑（OTLP/HTTP JSON 规范对齐）">{`turn.study_chat                                  (根节点 · 全回合端到端耗时与关联标识)
 ├── rag.document_parse                          (格式、页数、解析引擎)
 ├── rag.query_rewrite                           (是否改写、多轮深度)
 ├── rag.hybrid_retrieve                         (BM25 命中、向量命中、迭代扫描状态)
 ├── rag.cross_encoder_rerank                    (精排模型、最高分、保留条数)
 ├── routing.hybrid_intent                       (命中层级、路由模式、缓存命中)
 ├── workflow.semantic_signal_eval               (核心机制深度、状态转移裁决)
 ├── memory.async_extract_nli                    (抽取条数、NLI 冲突覆盖判定)
 └── gen_ai.chat                                 (推理体系、模型名、缓存命中 Token、TTFT)
      └── gen_ai.chat.fallback_probe             (status.code = 2 · 异常回退显式标记)`}</BpCode>
          <p>
            注：只有向真实 Jaeger Collector 发起端到端推送，才能严格验出纳秒级字符串时间戳、标准 <code>AnyValue</code> 属性包装以及 <code>status.code = 2</code> 错误码等细节契约——单测里的本地 JSON 断言极易漏掉真实 Collector 的反序列化校验。
          </p>

          <h4>2. 8 态鉴权、即时吊销与跨工作区隔离矩阵</h4>
          <BpTable
            headers={['请求身份与凭据状态', '目标接口行为', '实测响应与隔离保障']}
            rows={[
              ['1. 匿名无凭据访问', '请求观测看板或 /metrics', '401 未认证拒绝'],
              ['2. 普通已登录用户', '请求任意观测或指标端点', '403 拒绝（需开发者等级），常规对话响应零调试字段'],
              ['3. 管理员个人访问令牌', '抓取 /metrics 或查询观测', '200 放行，附带 Cache-Control: no-store'],
              ['4. 有效开发者 Cookie 会话', '打开 Prompt Inspector 2.0', '200 放行，附带 no-store，仅限本人工作区记录'],
              ['5. 有效开发者 Bearer 令牌', '脚本抓取 /metrics 指标', '200 放行，附带 no-store，聚合 Web + 后台 7 项指标'],
              ['6. 令牌吊销后的 Bearer 请求', '携旧 Bearer 继续访问', '403 即刻阻断（令牌已吊销）'],
              ['7. 令牌吊销后的在飞 Cookie', '原已登录会话继续访问', '401 即刻踢断在飞会话，强制失效'],
              ['8. 持已吊销令牌尝试重登 / 跨区查询', '重登换票或传他人工作区 ID', '403 拒绝重登；跨工作区查询被后端归属校验直接拦截'],
            ]}
          />

          <h4>3. 为什么用 PostgreSQL 增量桶而非 Prometheus 多进程文件目录</h4>
          <p>
            传统 <code>PROMETHEUS_MULTIPROC_DIR</code> 依赖 POSIX 共享内存映射文件，在 Windows 本地开发环境与 Kubernetes 无状态多副本容器里都需要额外维护共享卷与死进程文件清理；通过业务同库 PostgreSQL 增量桶承接后台进程每任务后的 <BpTerm id="ttft">TTFT</BpTerm>、Token 与错误增量，并由自定义采集器在抓取时与 Web 内存指标分命名空间汇总，彻底消除共享文件锁竞态与重复统计。
          </p>
        </BpDeepDive>
      </BpSection>

      <BpSection number="05" title="代价清单、复核条件与三条可观测工程准则">
        <BpBoundary title="代价清单 · 刻意放弃了什么，以及何时推翻重做">
          <ul>
            <li>
              <strong>观测表暂未上线自动月度分区与 TTL 归档</strong>：追踪与指标明细表当前随调用持续累积，在单机与个人实例规模下完全可控，省去了定时分区维护脚本的复杂度。<strong>复核条件</strong>：开放多租户大规模放量或单表突破千万级行前，引入按月分区表与自动 TTL 冷归档。
            </li>
            <li>
              <strong>应用内轻看板保留 5,000 行滑动分位窗口</strong>：内建调试面板通过拉取最近 5,000 条记录计算分位延迟，保持零额外时序库依赖；线上连续监控与告警阈值交由 Prometheus 直方图承接。<strong>复核条件</strong>：历史跨周延迟对比成为常态需求时，在看板侧切换为直接查询持久化聚合时序视图。
            </li>
            <li>
              <strong>OTLP 导出当前为按需推送而非常驻异步采集管道</strong>：零额外常驻进程换来 2C2G 单机极低内存占用。<strong>复核条件</strong>：系统演进为多区域多副本集群部署时，将按需 OTLP 推送升级为异步批量 OTel Collector 管道，并配置 Grafana 看板统一对接 <code>/metrics</code>。
            </li>
          </ul>
        </BpBoundary>

        <ol>
          <li>
            <strong>没推过真实 Jaeger 或 Tempo，就不要宣称兼容 OpenTelemetry</strong>：时间戳精度、属性类型包装与错误状态码的细微契约，只有真实 Collector 会毫不留情地替系统验货。
          </li>
          <li>
            <strong>只要存在独立后台模型进程，跨进程指标口径必须在第一天定好</strong>：单进程内存指标在多进程架构下等于自带盲区，往往漏掉最昂贵、最易超时的后台推理链路。
          </li>
          <li>
            <strong>开发者透视能力与普通产品体验必须物理隔离</strong>：通过 HMAC 令牌分层、即时吊销、同工作区归属校验与前后端双重脱敏，才能既让工程师看到最真实的底层发包现场，又把最克制清爽的界面留给普通用户。
          </li>
        </ol>

        <p className="bp-em">
          团队排查一次诡异 Agent 线上事故的速度，几乎完全取决于出事之前有没有把每一轮的真实 Prompt、工具清单、前缀缓存与因果 Span 树老老实实记录下来。
        </p>
      </BpSection>
    </div>
  )
}
