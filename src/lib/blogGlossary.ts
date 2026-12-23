export interface GlossaryEntry {
  id: string
  term: string
  zhName: string
  analogy: string
  meaning: string
}

export const BLOG_GLOSSARY: Record<string, GlossaryEntry> = {
  'prefix-kv-cache': {
    id: 'prefix-kv-cache',
    term: 'Prefix KV-Cache',
    zhName: '前缀键值缓存',
    analogy:
      '就像开卷考试把算过的草稿纸贴在黑板上直接复用——只要开头一字未改就能按低折计费；一旦开头改了 1 个字节，后面整张草稿瞬间作废重算。',
    meaning:
      '大模型推理引擎按块缓存从第 0 个 Token 开始连续一致的注意力键值状态，前缀字节完全恒定即可跳过重复 Prefill 计算。',
  },
  ttft: {
    id: 'ttft',
    term: 'TTFT',
    zhName: '首字响应延迟（Time To First Token）',
    analogy:
      '就像去餐厅点单后，从下单到第一道菜端上桌的等待时间——直接决定用户觉得系统是秒回还是卡死。',
    meaning:
      '从用户发出请求到客户端收到大模型第一个流式输出字符之间的总耗时，涵盖路由、检索、压缩阻塞与 Prefill。',
  },
  prefill: {
    id: 'prefill',
    term: 'Prefill',
    zhName: '预填充阶段',
    analogy:
      '就像答卷前先把整张试卷和参考材料通读一遍记在脑子里，读完才开始落笔写第一个字。',
    meaning:
      '推理引擎一次性并行计算所有输入提示词与历史上下文的 KV 状态的过程，直接决定首字延迟与输入算力成本。',
  },
  rrf: {
    id: 'rrf',
    term: 'Weighted RRF',
    zhName: '加权倒数排名融合',
    analogy:
      '就像两位评委（一位擅长精准抠字眼、一位擅长懂口语语义）分别排座次，再按可靠程度分配权重折算总名次，避免弱路把强路拉下水。',
    meaning:
      'Reciprocal Rank Fusion 的加权变体：按权重乘以 1 / (k + rank) 将词法与向量检索的离散名次融合，消除跨路打分尺度不一致问题。',
  },
  bm25: {
    id: 'bm25',
    term: 'Okapi BM25',
    zhName: '经典词法相关性打分',
    analogy:
      '像查字典索引：精准核对关键词出现频次与稀缺度，专业术语和参数名一找一个准，但遇到换说法的口语就容易漏掉。',
    meaning:
      '基于词频饱和度、文档长度归一化与逆文档频率（IDF）的精确词法排序算法，计算耗时仅毫秒级。',
  },
  mrl: {
    id: 'mrl',
    term: 'MRL 降维',
    zhName: '俄罗斯套娃表征学习（Matryoshka Representation Learning）',
    analogy:
      '像把最重要的摘要写在每张卡片前 5 行——急用时只看前 512 维就能保留绝大部分含义，既省空间又提速。',
    meaning:
      '训练时让向量的前部子维度独立保持高语义质量，允许生产按内存与延迟预算安全截断高维向量（如 2560d → 512d）而不显著掉召回。',
  },
  nli: {
    id: 'nli',
    term: 'NLI',
    zhName: '自然语言推理（Natural Language Inference）',
    analogy:
      '像逻辑校对员：对照一段证据和一句结论，判断两者是完全支撑（蕴含）、互相打架（矛盾）还是毫不相干（中立）。',
    meaning:
      '用于核验生成答案是否忠实于检索证据，或判定新写入记忆与旧记忆是否存在事实覆盖与逻辑冲突。',
  },
  ece: {
    id: 'ece',
    term: 'ECE',
    zhName: '期望校准误差（Expected Calibration Error）',
    analogy:
      '天气预报说 80% 概率下雨的日子里，如果实际恰好有 80% 真下了雨，就叫校准极佳；老喊 99% 却一半没下，就是严重盲目自信。',
    meaning:
      '衡量模型输出的置信度概率与真实命中率之间的加权偏差，数值越小说明分数越适合直接作为线上分流阈值。',
  },
  'tpr-fpr5': {
    id: 'tpr-fpr5',
    term: 'TPR@FPR5',
    zhName: '5% 误报上限下的真风险检出率',
    analogy:
      '安检门每放过 100 位正常旅客最多只允许错拦 5 位的前提下，到底能拦下多少真正携带违禁品的人。',
    meaning:
      '生产安全拦截最关键的实用指标：在严控误扰正常用户的硬约束下，衡量安全判官的真实高危检出上限。',
  },
  'sim-to-real': {
    id: 'sim-to-real',
    term: 'Sim-to-Real 鸿沟',
    zhName: '仿真数据与真实环境的表现落差',
    analogy:
      '驾校科目二标准场地考 100 分，一上晚高峰真实路口却频繁熄火——干净合成考题往往隐藏了真实环境的噪音与伪装。',
    meaning:
      '模型在合成数据上取得极高指标，落回真实隔离沙箱或生产轨迹时性能大幅跳水的系统性偏差。',
  },
  hitl: {
    id: 'hitl',
    term: 'HITL',
    zhName: '人在回路审批（Human-in-the-Loop）',
    analogy:
      '实习生可以随时翻资料、拟修改方案，但凡涉及往生产账本落笔写入，必须提交审批单等负责人点确认。',
    meaning:
      '对 Agent 高危写操作实施物理权限隔离与显式人工确认机制，防止模型幻觉直接篡改持久状态。',
  },
  outbox: {
    id: 'outbox',
    term: '事务性 Outbox',
    zhName: '发件箱模式（Transactional Outbox）',
    analogy:
      '就像寄重要挂号信前先把回执和信件内容写进同一本账本——即便邮差中途晕倒（进程被强杀），换人接着发也不会重寄或漏寄。',
    meaning:
      '将业务状态写入与待执行的异步外部任务放在同一数据库事务提交，由后台 Worker 幂等认领执行，杜绝崩溃重复扣费。',
  },
  react: {
    id: 'react',
    term: 'ReAct 循环',
    zhName: '推理-行动交替循环（Reason + Act）',
    analogy:
      '像侦探办案：先根据线索判断下一步查什么（推理），再去查档案或核实细节（调工具），拿到新证据再决定继续查还是结案。',
    meaning:
      'Agent 在单轮任务中多步自主调用外部工具、吸收观测结果并逐步收敛出最终回答的执行范式。',
  },
  'strict-schema': {
    id: 'strict-schema',
    term: 'Strict Schema',
    zhName: '受约束结构化输出',
    analogy:
      '像填标准机读答题卡：只允许在规定格子里涂枚举值，彻底杜绝模型自由发挥写散文导致程序解析崩溃。',
    meaning:
      '通过 JSON Schema 约束采样空间，确保大模型返回严格符合字段类型与枚举契约的结构化信号。',
  },
  'macro-f1': {
    id: 'macro-f1',
    term: 'Macro-F1',
    zhName: '宏平均 F1 分数',
    analogy:
      '不管大类还是冷门小类，每个类别在成绩单上占同等话语权——靠只猜高频大类混高分的偏科模型立刻原形毕露。',
    meaning:
      '对每个类别单独计算 F1 后再取算术平均的分类指标，专门用来暴露长尾意图召回短板。',
  },
  'observation-masking': {
    id: 'observation-masking',
    term: '观察屏蔽',
    zhName: '工具返回折叠（Observation Masking）',
    analogy:
      '查完一本 500 页的厚手册后，只把关键页码和结论记进笔记本，不再每说一句话都把整本手册重新念一遍。',
    meaning:
      '在多步 ReAct 循环中对超长历史工具输出做批量占位折叠，但需成批按阈值触发而非逐轮原地改写，以免击穿前缀缓存。',
  },
  'heterogeneous-judge': {
    id: 'heterogeneous-judge',
    term: '跨家族异构裁判',
    zhName: '异源模型评测（Cross-Family Judge）',
    analogy:
      '写作文的考生绝不能自己批自己的卷子——请完全不同体系的阅卷老师来打分，才能杜绝自夸式偏见。',
    meaning:
      '使用与被测主生成模型完全不同模型家族的大模型作为评测裁判，消除同源偏好与幻觉共谋。',
  },
  'optimistic-lock': {
    id: 'optimistic-lock',
    term: '乐观锁',
    zhName: '版本号并发控制',
    analogy:
      '多人改同一份文档时先核对版本号——如果有人在保存前抢先改过，系统拒绝静默覆盖并提示重试。',
    meaning:
      '基于版本字段的轻量并发防冲突机制，保证状态机推进在并发请求下不会越步或错乱覆盖。',
  },
  hnsw: {
    id: 'hnsw',
    term: 'HNSW 索引',
    zhName: '分层可导航小世界向量图索引',
    analogy:
      '像坐高铁换地铁再步行找门牌：先在顶层稀疏快线大跨步逼近城区，再逐层细化到目标街区，不用挨家挨户敲门全表扫描。',
    meaning:
      'Hierarchical Navigable Small World 近似最近邻（ANN）图索引结构，在百万级高维向量检索中以对数级跳数换取高召回与毫秒级延迟。',
  },
  'cross-encoder': {
    id: 'cross-encoder',
    term: 'Cross-Encoder 精排',
    zhName: '交叉编码器重排序模型',
    analogy:
      '初筛像按简历关键词海选面试名单，精排则像把职位要求与候选人简历并排摆在桌上逐字比对，再排出最准的前五名。',
    meaning:
      '将查询文本与候选文档拼接后联合输入 Transformer 做全交叉注意力打分的重排序模型，精度远高于双塔向量点积，适合对粗排 Top-K 候选池做精筛。',
  },
  otel: {
    id: 'otel',
    term: 'OpenTelemetry（OTel）',
    zhName: '开放式分布式遥测标准',
    analogy:
      '像给包裹贴上全球通用的追踪条形码：不管经过路由、检索、模型还是写库哪个驿站，扫码就能还原整条耗时与故障链路。',
    meaning:
      '云原生统一可观测性规范与 SDK，通过标准化 Trace、Span 与指标语义约定串联跨进程调用树，并可无厂商锁定接入 Jaeger、Prometheus 等后端。',
  },
  ssrf: {
    id: 'ssrf',
    term: 'SSRF',
    zhName: '服务端请求伪造（Server-Side Request Forgery）',
    analogy:
      '就像访客把写有内网财务室地址的信封递给前台代寄，诱骗原本只能对外服务的服务器替攻击者刺探内部敏感接口。',
    meaning:
      '攻击者诱导服务端向受控或内网地址发起网络请求的漏洞，工程防御需阻断私网段、校验重定向并钉死 DNS 解析后的字面 IP 防 DNS Rebinding。',
  },
  'parent-child-chunking': {
    id: 'parent-child-chunking',
    term: '父子切块',
    zhName: '小块召回、大块回传（Parent-Child Chunking）',
    analogy:
      '查书时先靠精确到某一小段的索引卡片快速定位，真正交给模型答题时则把整节上下文一起递过去，避免断章取义。',
    meaning:
      '检索阶段用粒度较细的子块提高向量与词法匹配纯度，命中后映射回包含完整语义边界的父块供重排与生成使用。',
  },
  ebpf: {
    id: 'ebpf',
    term: 'eBPF',
    zhName: '扩展伯克利数据包过滤器',
    analogy:
      '像装在操作系统内核走廊里的无感安检探头：无需修改业务应用一行代码，就能在底层看清每个进程到底连了哪台机器、读写了哪些文件。',
    meaning:
      '允许在 Linux 内核沙箱中安全运行事件驱动观测与安全程序的技术，用于零侵入采集系统调用、网络流向与容器边界行为。',
  },
  'quadratic-kappa': {
    id: 'quadratic-kappa',
    term: '二次加权 Kappa',
    zhName: '有序评分一致性指标（Quadratic Weighted Kappa）',
    analogy:
      '两位考官批改 0–4 分档作文时，相差 1 分只轻扣，把 0 分误判成 4 分则重罚——专门用来检验自动裁判与人工标准有多同步。',
    meaning:
      '剔除随机碰巧一致的概率后，按分差平方惩罚偏差的序数一致性系数，值越接近 1 表示裁判打分与人工基准越高度一致。',
  },
  'bootstrap-ci': {
    id: 'bootstrap-ci',
    term: 'Bootstrap 置信区间',
    zhName: '自助重抽样置信区间',
    analogy:
      '把同一套考卷有放回地反复抽样重考 1,000 遍，看模型成绩稳定落在哪个区间里，一眼辨别领先究竟是真实力还是碰运气。',
    meaning:
      '不依赖正态分布假设的非参数重抽样统计方法，用于给有限评测集上的 AUC、召回率等指标提供稳健的不确定度区间。',
  },
  'auc-roc': {
    id: 'auc-roc',
    term: 'AUC-ROC',
    zhName: '受试者工作特征曲线下面积',
    analogy:
      '随机抽一份高危轨迹和一份正常轨迹让裁判排先后，裁判把高危排在前面的概率就是 AUC——0.5 等于抛硬币，1.0 等于百发百中。',
    meaning:
      '衡量二分类风险模型在全阈值范围内的综合排序区分能力，对正负样本比例不敏感，但高 AUC 不代表单一固定阈值下误报率足够低。',
  },
  kustomize: {
    id: 'kustomize',
    term: 'Kustomize',
    zhName: '声明式 Kubernetes 配置叠加层',
    analogy:
      '像给标准施工图纸盖一张透明改图胶片：底图保留所有公共设施，不同环境只需在胶片上注明增删项，避免复制粘贴多份清单。',
    meaning:
      'Kubernetes 原生免模板配置管理工具，通过 Base 与 Overlay 分层补丁管理不同集群环境的资源差异。',
  },
  kraft: {
    id: 'kraft',
    term: 'KRaft',
    zhName: 'Kafka Raft 共识模式',
    analogy:
      '把原本需要额外雇一名外包协调员（ZooKeeper）的记账流程收归团队内部自决，少维护一整套容易失联的独立集群。',
    meaning:
      'Apache Kafka 内置的 Raft 元数据共识协议，彻底移除 ZooKeeper 外部依赖，显著简化单节点与多节点容器部署拓扑。',
  },
  clickhouse: {
    id: 'clickhouse',
    term: 'ClickHouse',
    zhName: '高性能列式分析型数据库',
    analogy:
      '像把每张表格按列拆开装订——统计千万条安全日志的延迟分位或风险分布时，只翻阅需要的那两列，瞬间给出聚合结果。',
    meaning:
      '面向 OLAP 实时分析的开源列式数据库，适合高吞吐写入与低延迟聚合查询海量的遥测事件、轨迹日志与安全告警。',
  },
  'bipartite-graph': {
    id: 'bipartite-graph',
    term: '保护图（二分图）',
    zhName: 'Agent 与数据资产关系二分图',
    analogy:
      '左边画所有运行的 AI Agent，右边画数据库、对象存储与外部接口，只连出真实发生过调用的线，一眼看清失陷后的波及范围。',
    meaning:
      '基于运行时观测而非静态配置构建的实体关系图，用来实时推导每个 Agent 的最小权限边界与潜在数据爆炸半径。',
  },
  'publish-contract': {
    id: 'publish-contract',
    term: '发布契约',
    zhName: '可验证输出边界契约（Publish Contract）',
    analogy:
      '记者在编辑部里可以自由争论，但真正印上头版的消息必须经过事实核查、标明出处且字数受限，没通过审核宁可留白不发。',
    meaning:
      '强制解耦多 Agent 内部探索讨论与对外可见结论的确定性协议，只有带引用证据且通过校验的结构化结论才允许进入下游呈现。',
  },
  ndcg: {
    id: 'ndcg',
    term: 'NDCG',
    zhName: '归一化折损累计增益',
    analogy:
      '查资料时把最精准的答案排在第 1 条远比排在第 10 条有用——排名越靠后权重打折越狠，专门奖励把黄金证据顶到最前面的检索器。',
    meaning:
      'Normalized Discounted Cumulative Gain，综合衡量检索结果相关性分级与排序位置质量的经典信息检索指标。',
  },
  mrr: {
    id: 'mrr',
    term: 'MRR',
    zhName: '平均倒数排名（Mean Reciprocal Rank）',
    analogy:
      '看用户翻找第一条正确答案需要看第几条：第一条命中得 1 分，第二条命中得 0.5 分，越早给出正解得分越高。',
    meaning:
      '对每道评测题取首个相关结果排名的倒数再求平均，反映系统“首条即命中”的精准度。',
  },
  'shadow-judge': {
    id: 'shadow-judge',
    term: '影子复评',
    zhName: '旁路只读复核裁判（Shadow Judge）',
    analogy:
      '考场外安排一位抽检督考员：不干预当场发成绩，但定期拿更严苛的盲测标准复核抽样答卷，提前捕捉评分标准漂移。',
    meaning:
      '在主评测链路之外以零副作用只读方式并行抽检历史或线上样本的审计机制，用于持续监控主裁判的漂移与偏差。',
  },
  'dns-rebinding': {
    id: 'dns-rebinding',
    term: 'DNS 重绑定',
    zhName: 'DNS Rebinding 绕过攻击',
    analogy:
      '访客进门登记时出示合法公网身份证，等保安放行转身去拨号的一瞬间，名片上的地址被偷偷换成内网机房门牌。',
    meaning:
      '攻击者利用极短 TTL 让同一域名在安全校验与真实建连之间先后解析到公网与私网 IP，防御需在传输层直接钉死已校验的字面 IP。',
  },
  'spec-gaming': {
    id: 'spec-gaming',
    term: '指标投机',
    zhName: '规则套利与假满分（Spec Gaming）',
    analogy:
      '学生发现只要把“的”字写进引用栏就能通过考卷格式检查，于是闭眼刷出满分——系统看似达标，实际彻底失效。',
    meaning:
      '模型或流水线钻评测脚本或门禁规则的漏洞刷出虚高分数，需通过归一化校验、盲测隔离与跨家族裁判堵死投机路径。',
  },
  sse: {
    id: 'sse',
    term: 'SSE 流式传输',
    zhName: '服务端事件推送（Server-Sent Events）',
    analogy:
      '像实时滚动的电报纸带：模型每吐出一个字或一条思考状态，服务器立即顺着单向长连接推给浏览器，不必等整篇文章写完才发送。',
    meaning:
      '基于标准 HTTP 长连接的单向流式协议，广泛用于大模型逐 Token 推送思考过程、工具事件与正文响应。',
  },
  'fencing-token': {
    id: 'fencing-token',
    term: 'Fencing Token',
    zhName: '单调栅栏令牌',
    analogy:
      '就像每次进库房交接班都领一张递增编号的门禁票：即便上一任管理员中途卡顿苏醒拿着旧票回来写账，库房门卫一看票号过期就会当场拦下，彻底杜绝僵尸进程覆盖新数据。',
    meaning:
      '每次认领或续租任务时由协调存储严格单调递增签发的版本号；所有下游写回操作必须携带并校验该令牌，拒绝落后旧任期的迟到写入（Stale Write）。',
  },
  'chaos-engineering': {
    id: 'chaos-engineering',
    term: 'Chaos Engineering',
    zhName: '混沌工程故障注入',
    analogy:
      '就像消防演习里主动拉闸断电、封堵主通道并制造浓烟，在真正发生火灾之前先检验应急照明、逃生路线与自动喷淋是否真能顶住考验。',
    meaning:
      '在受控隔离环境中主动注入进程强杀、连接断流、限流退避、时钟偏移与租约争抢等真实故障，以可观测证据验证系统在异常下的自愈、降级与零损坏不变量。',
  },
  'zero-index-ast': {
    id: 'zero-index-ast',
    term: 'Zero-Index AST Probing',
    zhName: '零索引按需骨架探测',
    analogy:
      '就像查一本厚重的陌生源码词典时，不提前把整本书复印建全量索引，而是先翻目录、再扫类与函数签名提纲，最后只精读锁定好的几十行关键实现。',
    meaning:
      '无需预建全仓向量库或上传源码，直接在端侧按需完成目录浏览、跨语言语法树（AST）骨架提取与行号切片读取，兼顾零源码上云与高精准引用取证。',
  },
  'pareto-frontier': {
    id: 'pareto-frontier',
    term: 'Pareto Frontier',
    zhName: '帕累托前沿',
    analogy:
      '挑手机时把便宜又续航长、拍照也顶级的机型画成一条外沿曲线：落在线上的方案各有侧重，而落在曲线内侧又贵又慢的方案则应直接淘汰。',
    meaning:
      '多目标优化中“无法在不牺牲至少一个指标（如费用、延迟）的前提下改进另一指标（如准确率、召回率）”的最优配置集合，常用于超参消融剪枝与路由档位选型。',
  },
  'aes-gcm-vault': {
    id: 'aes-gcm-vault',
    term: 'AES-256-GCM',
    zhName: '客户端认证加密金库',
    analogy:
      '像把整本私密日记锁进带防撬封条的保险箱再寄存在公共驿站：路人看得到箱子外壳，但没有钥匙既拆不开内容，也无法偷偷篡改里面的任何一页。',
    meaning:
      '同时提供 256 位对称机密性与伽罗瓦消息认证码（GMAC）完整性校验的分组加密模式；浏览器端借助原生 WebCrypto 解密，适合静态托管场景下的零明文隐私保护。',
  },
  pbkdf2: {
    id: 'pbkdf2',
    term: 'PBKDF2',
    zhName: '基于口令的密钥派生函数',
    analogy:
      '像把普通门锁改造成必须连续转动 31 万圈才能试一次的机械密码盘：合法用户自己解锁只需不到半秒，但攻击者离线暴力穷举密码的成本瞬间暴涨数十万倍。',
    meaning:
      'Password-Based Key Derivation Function 2，结合随机盐值（Salt）与数十万轮伪随机哈希迭代将人类口令拉伸为高强度加密密钥，有效抵御彩虹表与离线暴力破解。',
  },
  'pwa-service-worker': {
    id: 'pwa-service-worker',
    term: 'Service Worker',
    zhName: '渐进式网页离线缓存代理',
    analogy:
      '像驻扎在手机浏览器里的本地小管家：有信号时帮用户拿最新页面并顺手把常用地图和图片存进抽屉；一进地下铁断网，立刻从抽屉里拿出缓存秒开展示。',
    meaning:
      '独立于网页主线程运行的浏览器可编程网络代理，可按资源类型编排“网络优先”与“缓存优先”策略，是离线可用 PWA 的核心基础。',
  },
  'perceptual-dhash': {
    id: 'perceptual-dhash',
    term: 'Perceptual dHash',
    zhName: '感知差分哈希指纹',
    analogy:
      '普通校验码只要图片改了一个像素就完全认不出来；感知指纹则像眯起眼睛看画面明暗轮廓，即便被缩放、裁剪或换了滤镜，依然能一眼揪出“这两张拍的是同一块招牌”。',
    meaning:
      '将图像缩小灰度化后比较相邻像素梯度生成的位指纹（常结合多方向裁剪、HSV 色彩直方图与空间构图余弦），专门用于视觉级近似重复图片拦截。',
  },
  'doorbell-pattern': {
    id: 'doorbell-pattern',
    term: 'Doorbell Polling',
    zhName: '轻门铃单权威唤醒模式',
    analogy:
      '像快递员只在门口按一下耗电极低的门铃，屋内管家听到铃响才起身开门处理——既不用在屋外再雇一名容易沟通脱节的副管家，也不必把大门 24 小时敞开。',
    meaning:
      '云端仅维护一个百字节级单调递增序列号作为唤醒信号，本机常驻唯一权威通过极低频 HTTP 轮询感知变更并接管复杂推理与工具链执行，消除云端双脑分裂与闲置算力消耗。',
  },
}

export function getGlossaryEntry(id: string): GlossaryEntry | undefined {
  return Object.prototype.hasOwnProperty.call(BLOG_GLOSSARY, id) ? BLOG_GLOSSARY[id] : undefined
}
