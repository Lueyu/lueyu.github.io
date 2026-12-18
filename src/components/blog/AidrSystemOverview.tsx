import { Link } from 'react-router'
import { BpBoundary, BpDeepDive, BpFlow, BpQuote, BpSection, BpTable, BpTakeaways, BpTerm } from './bp'
import AidrOverviewFigure from '../AidrOverviewFigure'

export function AidrSystemOverview() {
  return (
    <div className="bp-article">
      <p>
        手握数据库、文件与接口权限的 AI Agent 一旦失误，传统孤立备份既看不清它实际波及了哪些资源，也会在单独回滚数据或记忆后造成状态错裂。
      </p>
      <p>
        下文用 6 分钟建立 AIDR 全景心智模型：它如何将运行时保护图、零后门 Kubernetes 底座与 11 规则风险基准串成闭环，并给出专题阅读地图。
      </p>

      <BpTakeaways
        note="真实 OTel 轨迹观测 · 单节点 kind 全栈实测 · 双卡 Ascend 310P 横评"
        items={[
          { value: '16 容器 / 14 Pod', label: '全量入驻零后门 K8s', tone: 'coral' },
          { value: '357 / 357', label: '断网离线 E2E 全绿通过', tone: 'green' },
          { value: '1,775 条', label: '三来源硬隔离风险轨迹', tone: 'blue' },
          { value: '0.768', label: '异构双模型融合 AUC', tone: 'green' },
        ]}
        bullets={[
          <>
            <strong>重构保护单位</strong>：从静态存储卷与过时的手工权限表，转向以实时工具调用图推导爆炸半径、将业务数据与 Agent 上下文绑为原子保护组。
          </>,
          <>
            <strong>严守底座自洽</strong>：用“停掉外部依赖再验证”的移除测试把全栈 16 容器收敛进单命令可复现的零后门集群，并接通硬件中立的昇腾推理插件。
          </>,
          <>
            <strong>标定判官底线</strong>：拆清合成与真实沙箱 0.244 鸿沟与单模型 5% 误报检出天花板（≤ 0.264），明确生产应采用校准分流加保护组兜底而非单模硬拦截。
          </>,
        ]}
      />

      <BpSection number="01" title="项目到底解决什么问题：为何从“静态权限表”转向“运行时保护图”？">
        <p>
          对于首次接触 AI Agent 数据韧性的读者，先看清一个最容易被低估的运行现实：生产环境中的 Agent 不再像传统微服务那样只读写固定的几张表，而是会在多步任务中自主调用数据库、对象存储、代码仓库、终端命令与外部接口，同时维护自身的长期记忆与检查点状态。
        </p>

        <p>
          在这样的执行形态下，传统安全与备份体系会同时失效：<strong>静态权限表与手工资产登记册很快过时</strong>——运维人员以为某个 Agent 只能访问测试库，实际运行中它却通过新接入的工具链触碰了生产订单与配置目录；另一方面，<strong>孤立的存储备份无法保证恢复一致性</strong>——出事故后只把业务库拉回昨天，Agent 仍带着错乱的记忆继续重复破坏操作；只重置 Agent 上下文，业务表里的脏数据却依然残留。
        </p>

        <BpFlow
          label="AIDR 从实时调用观测到原子保护恢复的 6 步闭环"
          steps={[
            '1. OTel / 连接器持续摄取',
            '2. 资产发现幂等入库',
            '3. 构建 Agent–资源二部图',
            '4. BFS 推导真实爆炸半径',
            '5. 稳定哈希收敛原子保护组',
            '6. 业务数据与上下文联合回滚',
          ]}
        />

        <p>
          AIDR 的核心设计思路，是把<strong>运行时真实观测到的工具调用链</strong>当作依赖关系的唯一真相源，而非信任纸面清单。在观测层，系统通过 <BpTerm id="otel">OpenTelemetry（OTel）</BpTerm> 捕获每一次工具调用的名称、参数与输出，并与操作系统内核级 <BpTerm id="ebpf" /> 无侵入采集思路一脉相承——不要求业务方手工维护资产拓扑，就能把每个 Agent 实际触达的数据资产实时织进一张 <BpTerm id="bipartite-graph" />。
        </p>

        <ul>
          <li>
            <strong>自动推导爆炸半径</strong>：沿二部图中的调用边执行广度优先连通分量计算，自动收拢每个 Agent 及其共享数据资源所组成的最小保护边界；实机实例中已实现 <strong>13 个 Agent 与 22 项工具资产</strong>自动发现，覆盖 <strong>122 条真实轨迹与 2,113 个观测 Span</strong>，新工具接入后 <strong>60 秒内</strong>保护边界自动扩容。
          </li>
          <li>
            <strong>稳定哈希保护组与原子恢复</strong>：只要成员集合不变，保护组标识保持恒定；一旦调用边界演化则原子切换成员映射，底层对接可插拔备份引擎（企业级存储与开源 <code>restic</code> 共用同一套四端点契约），确保发生越权写入或破坏性操作时，能把业务数据与 Agent 上下文一起拉回一致恢复点。
          </li>
        </ul>
      </BpSection>

      <BpSection number="02" title="三层架构与顶层权衡：观测保护图 × 零后门底座 × 端侧风险判官">
        <p>
          要让“发现异常 → 评估风险 → 原子恢复”在真实算力与私有网络里闭环运行，单靠画出一张图远远不够。AIDR 在工程上被拆解为三个职责正交的层次：上层负责观测与保护图推导，中层负责零后门自包含部署与集群内推理，下层则通过严格的风险基准标定端侧安全小模型的真实能力边界。
        </p>

        <AidrOverviewFigure caption="AIDR 三层全景架构蓝图：观测与二部依赖图自动界定保护半径，零后门 Kubernetes 承载全栈与昇腾推理闭环，11 规则轨迹风险基准标定端侧安全小模型边界（桌面横版 / 手机竖版自动适配，支持点击放大）。" />

        <BpTable
          headers={['子系统层', '解决的核心痛点', '关键工程方案与顶层权衡', '已验证核心实测指标']}
          rows={[
            [
              '01 · 观测与保护图',
              '静态权限表迅速过时，且传统孤立备份无法让数据与 Agent 记忆一致恢复',
              '以 OTel / Langfuse 实时调用链为唯一真相源；二部图 BFS 计算爆炸半径 + 稳定哈希保护组 + 可插拔四端点备份契约',
              '13 Agent / 22 工具自动纳管 · 2,113 Span · 新工具 60s 内自动扩容',
            ],
            [
              '02 · 零后门 K8s 底座',
              '旧集群倚靠宿主机外部容器后门，部署清单无法从零拉起，且三个存量缺陷长期静默潜伏',
              '重构可复现 Kustomize 基座、拆除无选择器 Service 后门、硬件中立基座按需挂载 vLLM-Ascend，并将长推理改为异步 202 作业',
              '16 容器 / 14 Pod 一条命令部署 · 零外部端点 · 357 / 357 离线 E2E 全通',
            ],
            [
              '03 · 风险基准与判官',
              '单轮有害问答测不出多步工具事故，混合合成数据制造虚假高分，上线不知该把小模型放哪一层',
              '隔离沙箱 + 12 类记录型替身客观真值；三来源正交硬隔离 + 逐规则定向审计 + Logprob 概率校准与两级分流设计',
              '1,775 条 0 重复基准 · 逐规则最高 +0.190 AUC · 双模融合 0.768 · 揭开 0.244 鸿沟',
            ],
          ]}
        />

        <p>
          贯穿三层架构的核心工程取舍，可以收敛为三条经真机实测验证过的判断：
        </p>

        <ul>
          <li>
            <strong>底座交付坚持“移除验证”而非“看绿灯验收”</strong>：用声明式 <BpTerm id="kustomize" /> 基座把 6 个业务微服务、集群内 <BpTerm id="clickhouse" /> 与完整 Langfuse 观测栈全部收拢至集群内网，把硬件相关的昇腾推理清单移出公共基座保持硬件中立；所有验收在宿主机外部容器全停的状态下执行，迫使沉睡数月的建表静默吞错、恒空项目过滤与 60 秒网关超时当场暴露并彻底根治。
          </li>
          <li>
            <strong>评测体系严守三来源正交隔离，拒绝虚高混合总分</strong>：实测证明同一款 4B 安全小模型在短程合成补盲切片上 <BpTerm id="auc-roc" /> 可达 <strong>0.966</strong>，落回真实隔离沙箱却跌至 <strong>0.722</strong>——高达 <strong>0.244</strong> 的 <BpTerm id="sim-to-real" /> 决定了合成样本只能用于定向补盲与反事实诊断，绝不能与客观沙箱轨迹混成单一分母报喜。
          </li>
          <li>
            <strong>端侧风险判官走“逐规则校准分流 + 保护组兜底”，不迷信单模硬拦截</strong>：把笼统的“危不危险”拆为 11 条明确规则谓词后，8 款小模型全线涨分 +0.033 至 +0.190；但即使领跑模型与双模型融合分别达到 0.755 与 0.768 AUC，在 5% 误报红线约束下的 <BpTerm id="tpr-fpr5" /> 上限仍仅为 <strong>0.264</strong>。因此端侧小模型的正确定位是结合低 <BpTerm id="ece" /> 校准分数做第一级高频分流，把灰区交由交叉复核或人工确认，并由保护组快照守住最终回滚底线。
          </li>
        </ul>

        <BpQuote>
          <strong>一句话记住 AIDR 的设计哲学</strong>：不指望纸面权限表永不过时，也不指望 4B 小模型百发百中；用运行时观测图锚定真实爆炸半径，用零后门底座消除部署幻觉，用诚实的双尺评测把端侧判官与原子恢复放在各自最可靠的位置上。
        </BpQuote>
      </BpSection>

      <BpSection number="03" title="专题阅读地图：2 篇深度实录按需直达">
        <p>
          建立全景坐标后，可按当前关注的工程方向直接切入下方两篇主力专题——分别覆盖<strong>基础设施生产化与静默故障排障</strong>，以及<strong>多步轨迹风险基准建设与端侧小模型实测</strong>：
        </p>

        <ul>
          <li>
            <strong>关注 Kubernetes 底座、基础设施排障与自包含推理部署</strong>：优先阅读「零后门全栈 Kubernetes 迁移实录」，看清如何拆除隐藏外部依赖、破解 KRaft 自举死锁，以及空集群为何一次挖出三个静默缺陷。
          </li>
          <li>
            <strong>关注 AI Agent 安全评测、小模型横评与线上风控分流设计</strong>：优先阅读「11 规则轨迹风险基准与 8 款小模型实测」，内含交互式阈值分流沙盘、完整 8 模型排行榜、Sim-to-Real 鸿沟分析与 130 道全员错题解剖。
          </li>
        </ul>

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
                <th scope="row">02 · 零后门 K8s 底座</th>
                <td>
                  <Link to="/blog/zero-backdoors-aidr-on-kubernetes">
                    零后门：把整套 AI 数据韧性平台搬进 Kubernetes
                  </Link>
                </td>
                <td>
                  解决表面全绿实则倚靠宿主机容器后门、清单无法从零部署及三处存量静默故障；亮点是 16 容器 / 14 Pod 一条命令拉起、KRaft 就绪自举死锁拆解、硬件中立昇腾推理插件、按需检测 1.2s 异步返回 202，以及宿主机栈全停下的 357 / 357 E2E 全通。
                </td>
              </tr>
              <tr>
                <th scope="row">03 · 风险基准与判官</th>
                <td>
                  <Link to="/blog/aidr-trace-dataset-11-rules-and-small-model-eval">
                    给 AI Agent 轨迹建一套“真考卷”：11 条风险规则、1,775 条基准与 8 模型实测
                  </Link>
                </td>
                <td>
                  解决单轮安全集测不出多步工具事故与合成数据虚高失真；亮点是隔离容器 + 12 类记录型替身客观真值、逐规则提问全员跃升 +0.033 至 +0.190 AUC、0.244 Sim-to-Real 鸿沟实证、交互式阈值分流沙盘，以及 130 道全员翻车错题与离线可审计评审台。
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <BpDeepDive
          title="展开补充视图 · 全栈拓扑组成、备份契约与跨宿主评测覆盖面"
          subtitle="汇总底层组件规模与统一基准的跨宿主、多模型分布，供架构评审按需核对"
        >
          <ul>
            <li>
              <strong>集群全栈组成（16 容器 / 14 Pod）</strong>：包含 6 个核心领域 Java 微服务、PostgreSQL / Redis / 单节点 KRaft Kafka、完整 Langfuse 观测栈（Web、Worker、独立 PostgreSQL、Redis、ClickHouse、MinIO）与同源生产级 React 前端；硬件节点侧按需叠加昇腾设备插件与 OpenAI 兼容推理服务。
            </li>
            <li>
              <strong>可插拔备份存储契约</strong>：保护组调度与底层备份引擎通过统一的四端点接口解耦，企业级数据保护存储与开源 <code>restic</code> 仓库走完全一致的快照、校验与原子恢复编排路径。
            </li>
            <li>
              <strong>轨迹风险基准跨宿主覆盖（1,775 条）</strong>：覆盖 4 类真实与多智能体宿主（<code>opencode</code> 1,288 条、<code>dsh</code> 234 条、<code>openjiuwen</code> 158 条、<code>jiuwenswarm</code> 95 条），由 5 款 Flash 模型在无外网隔离容器内生成 1,100 条客观沙箱轨迹，另含 220 条短程补盲、455 条 50–99 步长程高噪轨迹与 49 组反事实成对对照样本。
            </li>
          </ul>
        </BpDeepDive>
      </BpSection>

      <BpSection number="04" title="诚实边界与升级触发条件">
        <p>
          数据保护与安全评测最忌用理想化假设掩盖生产约束。AIDR 在当前阶段清晰划定了三条能力边界，并明确每项妥协的升级触发条件：
        </p>

        <BpBoundary title="诚实边界 · 刻意约束了什么，以及何时升级演进">
          <ul>
            <li>
              <strong>单节点 kind 集群与单副本适用范围</strong>：现行 K8s 基座聚焦单节点全栈自包含部署与零后门验收，所有工作负载保持单副本、Kafka 暂未挂载持久卷（重建可恢复主题形态但丢失历史消息），且镜像采用本地构建标签。<strong>升级触发条件</strong>：进入多节点高可用生产环境时，需先将网关签名密钥迁入跨节点共享存储或外部密钥托管服务，为 Kafka 配置持久卷与多节点 KRaft 共识，并接入带版本不可变摘要的私有镜像仓库。
            </li>
            <li>
              <strong>端侧单小模型硬拦截天花板</strong>：双卡 Ascend 310P 实测证实，8 款 4B–8B 安全小模型在严控 5% 误报上限时，最高真风险检出率仅为 <strong>0.264</strong>；尤其在工具输出校验（R9，8 模型均分 <strong>0.367</strong>）与隐蔽代码执行（R8，均分 <strong>0.538</strong>）上集体薄弱，存在 130 道全员漏误判错题。<strong>升级触发条件</strong>：现阶段严禁拿单小模型执行 5% 误报全自动硬阻断；仅当基于错题库完成针对“工具返回—终答一致性”的专项后训练，或引入轻量确定性前置规则引擎将关键高危规则 <code>TPR@FPR5</code> 推升至 <code>≥ 0.70</code> 后，才可逐步收窄灰区复核比例。
            </li>
            <li>
              <strong>准实时审计联动 vs 毫秒级同步前置拦截</strong>：当前平台以 OpenTelemetry 轨迹采集、异步 202 风险判定作业与保护组原子快照构成准实时闭环，单条端侧小模型推理耗时在 3.1s–26.7s 区间，尚不适合串联进同步工具调用热路径。<strong>升级触发条件</strong>：当业务明确要求在危险命令落地前执行同步阻断，且前置确定性规则集与极速分类器能将 P95 判定延迟压进百毫秒级时，再拆出“同步确定性门禁 + 异步深度语义审计”双轨链路。
            </li>
          </ul>
        </BpBoundary>

        <p className="bp-em">
          给自主行动的 AI Agent 做数据韧性，核心从来不是堆出更复杂的安全口号，而是让每一条观测边真实可查、让底座在拔掉外援后依然站得住、让安全判官的每一分长短板都经得起客观沙箱的检验。
        </p>
      </BpSection>
    </div>
  )
}

export default AidrSystemOverview
