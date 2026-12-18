import { BpBoundary, BpCode, BpDeepDive, BpFlow, BpQuote, BpSection, BpTable, BpTakeaways, BpTerm } from './bp'
import AidrK8sFigure from '../AidrK8sFigure'

export function ZeroBackdoorsAidrK8s() {
  return (
    <div className="bp-article">
      <p>
        Kubernetes 里一片绿色的 Pod 只说明容器活着，不代表系统真的属于这个集群。检验集群自洽的唯一试金石，是把外部依赖全停掉，看还剩什么能跑。
      </p>
      <p>
        下文复盘 AIDR 如何将 16 容器全栈迁入零后门集群、接通昇腾推理闭环，并在全新空集群里一次挖出三个沉睡已久的存量缺陷。
      </p>

      <BpTakeaways
        note="单节点 kind 集群 · 宿主机 Compose 全停 · 零外部端点审计实测"
        items={[
          { value: '16 容器 / 14 Pod', label: '一条命令从零拉起全栈', tone: 'blue' },
          { value: '0 个后门', label: '全量端点 100% 指向 Pod IP', tone: 'green' },
          { value: '3 处隐疾', label: '全新空集群一次曝光修复', tone: 'coral' },
          { value: '357 / 357', label: '离线自洽全量 E2E 通过', tone: 'green' },
        ]}
        bullets={[
          <>
            <strong>拆除隐藏后门</strong>：彻底移除指向宿主机外部容器的无选择器 Service 与手工 Endpoints，把 6 个业务微服务、完整 Langfuse 观测栈与生产级 React 前端全量收拢进可复现的声明式 K8s 基座。
          </>,
          <>
            <strong>空集群挖出三处存量缺陷</strong>：一次性暴露并根治全新集群 ClickHouse 建表静默失败、LLM 漂移判定上线以来从未命中真实数据（3,195 条事件零匹配），以及 60 秒网关超时引发的 504 断连。
          </>,
          <>
            <strong>集群内推理闭环与异步化</strong>：以硬件中立基座按需叠加昇腾 NPU 推理插件，将三分半钟真实推理改造为 1.2 秒异步返回 202 作业，在宿主机栈全停状态下通过全部 357 项端到端用例。
          </>,
        ]}
      />

      <BpSection number="01" title="之前的“运行”是什么样：全绿 Pod 背后的隐蔽后门">
        <p>
          AIDR 依靠实时采集的 <BpTerm id="otel">OpenTelemetry（OTel）</BpTerm> 调用轨迹（以及与内核态 <BpTerm id="ebpf" /> 无侵入监控一脉相承的运行时边界观测）来构建动态 <BpTerm id="bipartite-graph" />，进而推导每个 Agent 的爆炸半径。换言之，观测链路的稳定性直接决定整个保护面是否失明。
        </p>
        <p>
          但改造前的集群只跑着 8 个表面全绿的 Pod，背后藏着一个脆弱的秘密：所有观测数据——每一条 Trace、每一个 Span——其实都落在宿主机外部 Compose 栈的 <BpTerm id="clickhouse" /> 容器里。集群通过一个<strong>没有选择器（Selector）的 Service</strong> 配一份<strong>手工维护的 Endpoints</strong>（硬编码指向 <code>172.20.0.3</code>）连过去；这个地址之所以凑巧能通，仅因为早年有人手工执行过 <code>docker network connect kind</code> 把宿主机容器粘进了集群网络。一旦外部容器重建导致 IP 漂移，观测面立刻大面积失联，只能等人工重新打补丁。
        </p>
        <p>
          外围裂缝还不止一处：前端跑在宿主机的 Vite 开发服务器上；仓库里的部署编排清单<strong>根本无法在空集群从零拉起</strong>——引用了从未定义的 Secret 与 ConfigMap，五个业务服务里四个缺失全部环境变量（默认值指向本机回环地址，启动即陷入循环崩溃），Kafka Service 漏配 <code>9093</code> 控制器端口，Redis 未配置鉴权密码，所有镜像都写着 <code>:latest</code> 加默认 <code>Always</code> 拉取策略去连一个不存在的镜像仓。真正维持集群运转的，是一套活在版本控制之外的手工补丁目录。
        </p>

        <BpQuote tone="bad">
          <strong>核心诊断</strong>：这套集群当时并不是在独立运行 AIDR，而是在暗中倚靠宿主机上另一套正在运行的外部容器栈——只要把宿主机 Compose 停掉，整套系统立刻瘫痪。
        </BpQuote>
      </BpSection>

      <BpSection number="02" title="一条命令从零拉起：16 容器 / 14 Pod 声明式基座全景">
        <p>
          重构目标很直接：产出一套开箱即用、版本库内 100% 自洽的 <BpTerm id="kustomize" /> 声明式配置基座。每个容器补齐完整环境变量、启动/就绪/存活三类健康检查探针、按 JVM 内存百分比收口的资源限额；网关 RS256 非对称密钥对挂入持久卷（此前每次 Pod 重建都会重新生成密钥，导致所有已签发 JWT 令牌静默作废）；PostgreSQL 初始化建库脚本由 ConfigMap 生成器自动挂载，配套一条把本地环境配置转为集群 Secret 的初始化脚本。
        </p>

        <BpFlow
          label="空集群一键自包含交付闭环（零手工补丁 · 零外部容器依赖）"
          steps={[
            '1. 环境配置生成集群 Secret',
            '2. 应用 Kustomize 声明式基座',
            '3. 等待 14 个 Pod 全部就绪',
            '4. 停掉宿主机 Compose 栈',
            '5. 执行零外部端点审计与全量 E2E',
          ]}
        />

        <AidrK8sFigure caption="AIDR 零后门全栈 Kubernetes 与昇腾推理闭环拓扑图：左列展示改造前倚靠宿主机外部容器与三处沉睡隐疾，中列展示 16 容器 / 14 Pod 硬件中立基座与关键排障，右列展示集群内真推理与 202 异步验收（自动适配浅/深主题与手机竖屏）。" />

        <BpDeepDive
          title="展开拓扑清单 · 16 容器 / 14 Pod 全栈组件、探针与持久化矩阵"
          subtitle="汇总迁入单节点 kind 集群的全部业务服务、观测中间件与安全边界配置"
        >
          <BpTable
            headers={['分层模块', '容器与 Pod 组成', '关键配置与生产加固项']}
            rows={[
              [
                '业务微服务与入口',
                '6 个 Java 核心微服务 + 生产级 React 前端（Nginx 同源静态托管）',
                '补齐全量环境变量、三类健康探针、JVM 内存百分比限额；网关 RSA 密钥对挂载 PVC 持久化；前端移除死链外源样式并同源直连 API',
              ],
              [
                '平台基础中间件',
                '业务 PostgreSQL + 业务 Redis + 单节点 KRaft Kafka',
                '数据库初始化语句通过 ConfigMap 生成器注入；Redis 补齐鉴权密码；KRaft 控制器投票改为本机回环配合 9092 端口探针',
              ],
              [
                '完整 Langfuse 观测栈',
                'Langfuse Web + Worker + 独立 PostgreSQL + Redis + ClickHouse + MinIO',
                '全量迁入集群内网并彻底拆除无选择器外部 Service 后门；风险评分表补齐合规排序键与启动重试逻辑',
              ],
              [
                '集群内推理（按需叠加）',
                '昇腾设备插件 DaemonSet + vLLM-Ascend 推理 Deployment（独立于公共基座）',
                '通过节点加速器标签按需调度，对外暴露 OpenAI 兼容服务契约，首启自动拉取模型权重入 PVC；无卡节点不触发永久挂起',
              ],
            ]}
          />
        </BpDeepDive>

        <p>
          把编排清单补齐只是体力活，真正考验工程判断的，是全新空集群拉起后接连撞上的五道隐蔽基础设施陷阱。
        </p>
      </BpSection>

      <BpSection number="03" title="五道基础设施踩坑实录：从 KRaft 死锁到首屏冻结">
        <h3>1. 单节点 KRaft 无法穿过自身 Service 完成自举</h3>
        <p>
          单节点 <BpTerm id="kraft" /> 模式下的 Kafka 将 Broker 与 Controller 放在同一个进程中。Broker 启动时需按控制器法定人数配置向 Controller 注册——原清单指向集群内 Service 地址 <code>kafka:9093</code>。然而 Kubernetes Service <strong>只把流量转发给已就绪（Ready）的 Pod 端点</strong>，该 Pod 又必须等 Broker 注册成功后才能通过就绪探针，Broker 注册却反过来依赖这条 Service。这是一个横跨 kube-proxy、就绪门控与 KRaft 客户端三个子系统的环形死锁——单看任意一层都没有错：
        </p>
        <BpCode label="Kafka KRaft 自举日志">{`Recorded new KRaft controller, from now on will use node kafka:9093
Connection to node 1 (kafka/10.96.108.38:9093) could not be established.`}</BpCode>
        <p>
          修复只需一行：将投票地址改为 <code>1@localhost:9093</code>。Controller 就在同一进程内，直接走本机回环注册，彻底解除 Service 作为启动前置条件的悖论。更具讽刺意味的是：<strong>旧集群之所以没撞上这个死锁，纯粹因为它压根没配就绪探针</strong>——不健康的 Pod 默认即算 Ready，端点照常写入，死锁从未被触发；按生产规范补上探针的那一刻，隐藏悖论才瞬间浮现。
        </p>
        <p>
          就绪探针选型同样是一课：直觉上调用 Kafka 主题列表命令行工具做探测，每次检查都会拉起一个完整 JVM，轻松超过 5 秒探针超时；改用轻量 <code>tcpSocket:9092</code> 反而是最精准的信号——Broker 只有在成功完成控制器注册后才会打开业务监听端口，端口连通即天然代表真正就绪。
        </p>

        <h3>2. Service 与手工 Endpoints 的端口名称必须严格一致</h3>
        <p>
          迁移过渡阶段，曾短暂存在端口带名称（<code>http</code>、<code>native</code>）的 Service 与端口未命名的手工 Endpoints 并存的情况。kube-proxy 严格<strong>按端口名</strong>关联 Service 与后端端点；名字对不上即视作零后端，而零后端的 Service 不是静默丢包，而是直接拒绝建连。登录节点查看防火墙规则，根因写得清清楚楚：
        </p>
        <BpCode label="节点 iptables 规则">{String.raw`-A KUBE-SERVICES -d 10.96.135.61/32 -p tcp \
  --comment "aidr/langfuse-clickhouse:http has no endpoints" -j REJECT`}</BpCode>

        <h3>3. 只在全新空集群上爆雷的建表语句</h3>
        <p>
          风险判定结果落地的评分表由服务启动时自动创建，但错误处理写成了非致命降级：执行 <code>CREATE TABLE IF NOT EXISTS</code>，失败则打一条警告日志后继续启动。这条建表语句其实暗含两处 ClickHouse 必然拒绝的违规：<code>PRIMARY KEY</code> 不是 <code>ORDER BY</code> 的前缀，且排序键中包含了可空列却未显式开启允许可空排序键选项。旧集群因为早年被人手工建过一次表，<code>IF NOT EXISTS</code> 永远作为空操作跳过，缺陷沉睡数月；到了全新空集群，ClickHouse 拒绝建表、服务静默吞掉异常，导致上线后所有风险查询全线返回 500。修复方式是纠正排序键建表语句并加入启动期重试机制——核心教训在于，<strong><code>IF NOT EXISTS</code> 很容易掩盖建表语句其实从未合法执行过的事实</strong>。
        </p>

        <h3>4. 前端遗留的“演示模式”分支陷阱</h3>
        <p>
          生产镜像打包后的前端带着原型时代的遗留判断：若构建阶段未注入接口基址环境变量，接口模式开关返回假值，单页应用自动退回演示分支——登录不落任何凭据、权限校验无条件放行、所有请求永不携带 JWT 令牌。结果在生产同源部署下，前端每一次接口请求都收到 <code>401</code>、页面无限加载转圈，而命令行直连后端却全程健康。开发期因本地启动脚本长期填着该变量，团队从未见过此故障。修复仅需一行：同源部署默认即走正式接口模式。
        </p>

        <h3>5. 一条无响应字体外链冻结首屏 30 秒</h3>
        <p>
          入口页面头部引用了一个在离线与受限网络环境下完全无响应的外部字体样式表。位于文档头部的样式表属于渲染阻塞资源，浏览器每次打开页面都会死等这台永不回应的主机，造成约 30 秒纯白屏且后端与应用日志一片空白。删除死链外源样式后首屏立刻秒开——<strong>严重的性能故障往往藏在构建工具从不核验的静态外链里</strong>，表面像前端卡死，本质却是基础设施网络可达性问题。
        </p>
      </BpSection>

      <BpSection number="04" title="移除验证法与最后一块外援：集群内昇腾推理闭环">
        <p>
          为确保零后门不是口头宣称，整个迁移立下一条硬验证纪律：<strong>先彻底停掉宿主机 Compose 栈，再跑业务验收。</strong>执行 <code>docker compose stop</code> 后，再完整走通登录、资产发现、观测查询与 Langfuse 控制台——凡是会崩的，都是此前未意识到的隐蔽外援；活下来的，才真正属于这个集群。配套自动化审计极低成本：核查全部 Service 端点 100% 指向集群 Pod IP、全量扫描容器环境变量排除宿主机地址、核验宿主机路径挂载清单。终态收口为 <strong>14 个健康 Pod、零外部端点、零宿主机引用、宿主机 Compose 零容器</strong>。
        </p>
        <p>
          平台自洽之后，系统向外伸手的最后一根线只剩模型推理。AIDR 的漂移检测策略需要由大模型对 Agent 行为轨迹做风险判定，原本直连外部接口。将其收归集群内的目标硬件是昇腾 NPU，推理引擎选用{' '}
          <a href="https://github.com/vllm-project/vllm-ascend" target="_blank" rel="noopener noreferrer">
            vLLM-Ascend
          </a>
          ：
        </p>

        <ul>
          <li>
            <strong>硬件中立基座 + 按需插拔昇腾层</strong>：推理层仅由两份独立声明式清单组成——一份在标注加速器标签（<code>accelerator=ascend</code>）的节点上宣告 <code>huawei.com/Ascend910B</code> 资源的设备插件 DaemonSet，另一份启动 <code>vllm serve Qwen2.5-7B-Instruct</code> 的 Deployment 并通过 <code>vllm:8000</code> 暴露标准 OpenAI 兼容协议（消费端零代码改动，首次启动自动从 ModelScope 拉取权重写入持久卷）。关键架构取舍在于<strong>将其彻底排除在公共基座之外</strong>：把 NPU 调度清单塞进无卡开发集群，只会留下一个永久挂起（Pending）的 Pod。基座保持硬件中立，昇腾目录仅在真实硬件节点叠加启用。
          </li>
          <li>
            <strong>无 NPU 开发机的诚实契约替身验证</strong>：在没有昇腾硬件的开发机上不造假、不空转模拟，而是明确部署一个标注清晰的 CPU 推理替身（Ollama 运行 0.5B 模型）承接完全一致的 OpenAI 服务契约，端到端实测同一套检测策略配置界面、同一枚连通性测试按钮与同一条风险评审链路；昇腾清单则仅对其自身负责的硬件资源声明做边界主张。
          </li>
        </ul>
      </BpSection>

      <BpSection number="05" title="接入真推理挖出的两处深层存量缺陷与 202 异步化">
        <p>
          接通集群内推理端点后发起首次按需风险检测，任务明明显示成功完成，结果表却返回了<strong>零条评分</strong>。故事从这里起不再只是容器迁移，而是真正意义上的全链路故障排险。
        </p>

        <h3>缺陷一：上线以来从未命中过一行真实数据的漂移判定</h3>
        <p>
          逐条排查评分服务筛选待判定 Span 的两段查询逻辑，发现两处从未在真实数据上验证过的拍脑袋假设：
        </p>
        <ol>
          <li>
            <strong>写死字面项目名导致恒空过滤</strong>：第一段查询按字面值 <code>&apos;aidr&apos;</code> 过滤事件表的项目编号列，然而 Langfuse 写入该列的始终是自动生成的项目 UUID（<code>cuid</code>），永远不可能是字面量 <code>&apos;aidr&apos;</code>。回查旧宿主机 ClickHouse 数据卷得以铁证复核：<strong>3,195 条历史真实事件中，100% 全为 cuid，无一例外</strong>——这条过滤条件横跨两代部署，从未匹配过任何一行数据。
          </li>
          <li>
            <strong>轨迹归属缺失三级回退链</strong>：第二段查询仅依赖标签元数据做根 Span 归属，而真实 <code>opencode</code> 插件根本不上报该标签，其归属信息落在服务名字段里。总览页面查询早已补齐三级回退链（标签元数据 → 标签数组 → 服务名），风险评分路径却一直被遗漏。
          </li>
        </ol>
        <p>
          两处叠加造成了一个极具迷惑性的“安静故障”：<strong>LLM 漂移判定自上线起从未在任何真实轨迹上真正运行过</strong>。定时调度每次照常执行、日志记录“成功完成”、候选集为零、评分表恒空、仪表盘忠实展示“0 条可疑风险”——在数据库眼里，返回零行是完全健康的响应，全程不报一个错误。
        </p>
        <p>
          修复本身极简洁：移除事件表侧恒空的项目字面过滤（去重子查询仍锚定平台自有风险评分表命名空间），并统一接入三级归属回退表达式。按插件真实结构注入测试轨迹（AGENT 根节点加携带破坏命令文本的 TOOL 子 Span）指向集群内模型后，真实高危判定首次落库——精准检出 SQL 注入、<BpTerm id="ssrf" />、越权访问（BOLA）、命令注入与文件系统破坏，风险视图完整回显高危 Span 与原始命令。此前长期因“空集群无数据跳过”的端到端测试套件随之被彻底唤醒：<strong>18 条沉睡数月的核心风险用例首次真实执行并全部通过</strong>。
        </p>

        <h3>缺陷二：同步长推理撞穿 60 秒网关超时（504）→ 改造为 1.2 秒异步 202</h3>
        <p>
          紧接着暴露出第三个存量设计缺口：按需风险检测接口此前把整轮大模型推理同步阻塞在 HTTP 请求线程里。真实推理一次耗时约三分半钟，而入口 <code>ingress-nginx</code> 满 60 秒即强制断连抛出 <code>504</code>——调用方收到超时报错，服务端却还在后台继续算分，最终数据莫名出现在一个“已失败”的请求之后。
        </p>
        <p>
          改造顺着系统既有形态最小化收口：检测任务本就具备状态、进度与取消接口，前端也在轮询作业状态。于是将按需触发入口重构为预生成作业编号、交由单线程执行器异步消费（底层已有 Redis 锁保证并发串行化），主请求在 <strong>1 秒左右直接返回 <code>202</code> 与作业编号</strong>，前端按编号轮询状态或随时取消，再无任何网关连接需要为模型推理悬停一分钟以上。实测链路在 <strong>1.2 秒</strong>返回 202，后台持续推进约三分半钟顺利落盘 <strong>11 条新风险评分</strong>，且在宿主机 Compose 全停状态下全量 <strong>357 / 357 项 E2E 用例全绿通过</strong>。
        </p>
      </BpSection>

      <BpSection number="06" title="诚实边界、代价清单与四条工程判断">
        <p>
          把系统搬进零后门单节点集群并不意味着所有生产问题都已终结。以下完整摊开当前基座刻意保留的工程妥协与待升级条件：
        </p>

        <BpBoundary title="诚实边界与代价清单">
          <ul>
            <li>
              <strong>全量单副本与单节点 kind 边界</strong>：所有服务与中间件当前按单副本运行于单节点 kind 集群；迈向多副本高可用前，必须先将网关 RSA 签名密钥从本地持久卷迁至跨节点共享存储或专用密钥管理服务，避免多实例验签分裂。
            </li>
            <li>
              <strong>Kafka 暂未配置持久卷（与原 Compose 持平的继承妥协）</strong>：Kafka Pod 重建会丢失 KRaft 本地元数据与积压消息，自动建主题可恢复拓扑形态但无法找回未消费事件。当业务进入强持久审计阶段时，需为 Kafka 补齐独立 PVC 与多节点共识组。
            </li>
            <li>
              <strong>内部中间件凭据分层与本地镜像版本化缺失</strong>：平台核心业务凭据已走 Kubernetes Secret 注入，但 ClickHouse、MinIO 与 Langfuse 独立数据库的内部密码沿用明文环境变量（与旧 Compose 口径持平）；镜像仍基于本地 <code>:latest</code> 构建，尚无私有仓库与不可变摘要版本管控。多环境交付前需全部收归 Secret 管理与带哈希标签的镜像流水线。
            </li>
            <li>
              <strong>15 条与旧演示数据集强耦合的 E2E 用例</strong>：在全新空集群上另有 15 条历史端到端用例失败，根因一致——它们断言了特定演示数据的硬编码形态（例如五个以上星座节点与预设保护组映射），这类假定只在手工灌过数据的旧环境里成立。这恰好暴露了测试套件耦合脏数据的历史债，需按真实动态造数契约逐步重写。
            </li>
          </ul>
        </BpBoundary>

        <p>
          回望这场全栈迁徙，四条可迁移到任何复杂 AI 系统交付的工程判断比清单本身更有价值：
        </p>

        <ol>
          <li>
            <strong>后门就是任何一个无法安全关停的隐蔽依赖</strong>：手工 Endpoints 只是最显眼的一处；宿主机开发服务器、死链字体 CDN、外部推理接口与宿主机 Compose 栈本身，都曾在某一天显得“顺手合理”，却悄悄透支了整个系统的可移植性。
          </li>
          <li>
            <strong>用移除验证，而不是靠观察验收</strong>：全绿的 Pod、通过的存活探针与能应答的接口，与“外援一停就塌”的系统完全兼容。只有把外部栈真正停掉，集群自洽的声明才站得住脚。
          </li>
          <li>
            <strong>最危险的故障是安静失败，而“成功”是它的保护色</strong>：漂移判定连续数月返回零行，每张监控仪表盘都诚实显示着“0”。没有抛出任何报错，只是功能从未真正工作过——全新空集群一次实测便戳穿了假象，因为在新集群上，“零”本就只该是短暂的初始态。
          </li>
          <li>
            <strong>全新空环境是一场不留情面的免费审计</strong>：旧环境沉积的富数据会替死代码充当掩护——空操作的建表语句、永不命中的过滤条件、无人填充的空表，统统躲在历史合理性背后；唯有从零拉起的空集群，让每一行死代码无处遁形。
          </li>
        </ol>

        <p className="bp-em">
          判断一套 AI 平台是否真正完成基础设施生产化，不要数仪表盘上亮了多少盏绿灯，而要拔掉所有宿主机外援、从空集群一条命令拉起，看每一条观测与风险判定闭环能否独自跑完最后一公里。
        </p>
      </BpSection>
    </div>
  )
}

export default ZeroBackdoorsAidrK8s
