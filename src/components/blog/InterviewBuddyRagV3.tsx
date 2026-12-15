import { BpFlow, BpQuote, BpSection, BpTable } from './bp'
import RagV3Figure from '../RagV3Figure'

export default function InterviewBuddyRagV3() {
  return (
    <div className="bp-article">
      <p>
        这轮 RAG 架构重构的起点，来自一个做 AI 应用时几乎绕不开的问题：在{' '}
        <a href="https://interview-buddy.com/" target="_blank" rel="noopener noreferrer">
          InterviewBuddy
        </a>{' '}
        的知识库检索链路里，从多格式文档解析、父子块切分、Okapi BM25 词频统计到混合重排序，核心逻辑均为自研实现，并没有直接接入 LlamaIndex 或 LangChain。这很容易引出一个质疑：<strong>现成框架五分钟就能拼出知识库问答，手写检索内核到底是不是“过度造轮子”？</strong>
      </p>
      <p>
        为了给这套自研方案一份客观体检报告，第一步是对旧版 <strong>RAG v2</strong> 跑完一轮完整的 7 阶段消融测试。结果数据一出来，反而先暴露出两个反直觉的严重事故：<strong>加上向量检索之后，召回率比纯关键词（BM25）暴跌了 18.3 个百分点</strong>（Recall@5 从 89.0% 掉到 70.7%）；<strong>加上 Cross-Encoder 精排之后，超纲题确实被稳稳拦住了，但中位延迟直接失控到 10.4 秒</strong>（P95 飙到 17.2–29.4 秒）。
      </p>
      <p>
        原本以为只是“查漏补缺”，实测却证明旧系统一直在暗地里“帮倒忙”。随后展开的 <strong>RAG v3 三波演进（Wave 1 → Wave 2 → Wave 3）</strong>，顺着「定位为什么变差 → 重建可信评测尺子 → 跑通云端 / 本地分治、模型矩阵与 DEV 网格调参 → 补齐生产工程护栏 → 做端到端生成层闭环验收」的脉络，把整套检索与生成管线彻底重做并部署至阿里云 2C2G 生产主机。
      </p>

      <div className="bp-summary">
        <strong>成果速览（全部基于真实 PostgreSQL 16 + 真实公网 API 实测，零 Mock / 零合成缓存）</strong>
        <ul>
          <li>
            <strong>召回与排序跃升</strong>：100 题零重复垂类盲测集上，最终落地的 <strong>Plan D（Qwen3-Embedding-4B 512d MRL + Qwen3-Reranker-4B）</strong> 将 Recall@5 拉升至 <strong>97.5%（78/80）</strong>、MRR 达 <strong>0.9688</strong>；其中零词面重叠的口语改写题从 Plan A 的 65% 暴涨至 <strong>95.0%（19/20）</strong>，正样本误拒率从 11.25% 压到 <strong>1.25%（1/80）</strong>。
          </li>
          <li>
            <strong>延迟压降 19.3 倍</strong>：精排阶段 P50 从本地 CPU ONNX 的 <strong>10,426 ms 降至 539.8 ms</strong>，P95 从 17,221 ms 降至 2,210 ms；叠加进程内双层有界 TTL 缓存后，热查询亚毫秒直出。
          </li>
          <li>
            <strong>本地零成本兜底</strong>：彻底移除 2C2G 杀手本地 ONNX，本地无 Key 模式改用 PG Okapi BM25 + DEV 校准的 IDF 词覆盖率双门控，<strong>P50 仅 11.4 ms</strong>，可答召回 82.5%（66/80），超纲拒答从 0/20 跃升至 <strong>85.0%（17/20）</strong>。
          </li>
          <li>
            <strong>三套公开基准背书</strong>：在 BEIR SciFact（5,183 篇）、BEIR NFCorpus（3,633 篇）和 C-MTEB DuRetrieval（3,490 篇）上，加权 RRF（0.35 : 0.65）全线胜过纯 BM25 与 1:1 等权 RRF（DuRetrieval nDCG@10 达 <strong>0.9722</strong>）。
          </li>
          <li>
            <strong>端到端生成层闭环</strong>：30 题分层盲测（DeepSeek-V3.2 生成 + 跨家族异构裁判 Qwen2.5-72B-Instruct，60 次真调用、0 降级）实测 <strong>Faithfulness 100.00%（69/69）</strong>、<strong>Citation Accuracy 98.53%（67/68）</strong>、<strong>Abstention Faithfulness 100.00%（10/10）</strong>，并精准揪出 1 例多挂引用坏例 <code>bt-69</code>。
          </li>
        </ul>
      </div>

      <BpSection number="01" title="起点：为什么不直接用 LlamaIndex？">
        <p>
          在深入消融数据之前，先正面回答最朴素的选型权衡：现成 RAG 框架如此成熟，什么情况下才值得自建检索内核？如果目标是三天上线一个内部文档问答 Demo，或者给团队搭一套通用知识库门户，直接采用 LlamaIndex 或 Dify 毫无疑问更划算。但在 InterviewBuddy 这类产品级应用里，通用框架很快会撞上三堵工程硬墙：
        </p>
        <ol>
          <li>
            <strong>强业务耦合的数据契约</strong>：用户上传的 PDF、PPTX、DOCX、代码与 SQL 资料必须严格挂在多租户工作区隔离下，既要支持 <strong>Small-to-Big</strong>（用 220-token 精细子块命中，再顺着外键指针拉出 900-token 完整父章节交给大模型），又要保证超长 Markdown 表格跨块切分时自动复写表头、代码文件保留 AST 语义边界，并且与 PostgreSQL 里的 BM25 词频统计表在同一数据库事务中原子更新。硬套重框架，往往要写双倍的自定义解析器与后处理器去绕开默认抽象。
          </li>
          <li>
            <strong>阿里云 2vCPU / 2GB 内存的物理现实</strong>：生产云主机仅有 2GB 内存，PostgreSQL、Web 服务与后台任务进程共处一机。重型框架伴随的依赖膨胀、隐式本地模型加载和黑盒内存缓存，极易把 2GB 容器推向 OOM 强杀。
          </li>
          <li>
            <strong>白盒可观测与消融粒度</strong>：一旦线上搜错或响应变慢，工程上必须立刻看清“BM25 排第几、向量排第几、RRF 怎么加权、精排打分是多少、是否被阈值误杀”。把核心检索逻辑收束在轻量自研内核里，每一阶段的输入、输出、耗时与拒答原因都完全透明，也才具备后续逐层消融的前提。
          </li>
        </ol>

        <BpTable
          headers={['评估维度', 'InterviewBuddy 自研轻量内核', 'LlamaIndex / LangChain', 'Dify / RAGFlow 一体化平台']}
          rows={[
            ['首周搭建速度', '较慢（需自建切分、统计与评测）', '快（半天拼通原型）', '极快（开箱即用 Web 后台）'],
            ['多租户 & 事务一致性', '原生共享 PG 事务，零同步裂脑', '需额外维护外置向量库与元数据同步', '独立数据库栈，难与自有业务表强关联'],
            ['2C2G 内存与部署成本', '极低（纯 Python + PG + 轻量 HTTP）', '中～高（依赖树重、默认组件偏内存型）', '高（ES / Milvus / Redis 全家桶）'],
            ['白盒调优与消融粒度', '100% 透明，可逐阶段插桩与精准归因', '中等（高度抽象，排查隐式后处理费力）', '低（偏黑盒配置面板）'],
            ['适用场景', '检索质量与成本可控为核心壁垒的定制应用', '快速验证原型、对接 20+ 异构数据源', '企业内部知识库门户、非研发自助运维'],
          ]}
        />

        <p>
          技术选型没有绝对优劣：当 RAG 处于业务核心路径、且硬件预算卡在 2C2G 时，把核心检索内核掌握在透明可控的范围内，往往比驯服一套庞大的通用框架更轻、更稳、也更容易解释清每一层存在的理由。
        </p>
      </BpSection>

      <BpSection number="02" title="第一次翻车：看懂一张消融表，发现系统在“帮倒忙”">
        <p>
          有了白盒内核，就可以用实测给系统把脉。在看实验数据前，先用通俗语言对齐两个核心概念：
        </p>
        <ul>
          <li>
            <strong>消融实验（Ablation Study）</strong>：就像调试一台跑不快的赛车，不一次把所有零件全换掉，而是<strong>每次只多装或拆掉一个模块</strong>——先只开关键词，再只开向量，再两者混合，再叠加精排——在同一套考卷上逐项对比，就能看清到底是哪个部件真加分、哪个在拖后腿。
          </li>
          <li>
            <strong>四个核心指标</strong>：<strong>Recall@5</strong> 衡量前 5 条结果是否找着正确答案；<strong>MRR（平均倒数排名）</strong> 衡量正确答案排得有多靠前（排第 1 得 1.0，第 2 得 0.5）；<strong>OOD 拒答率</strong> 衡量资料库根本没有的问题能否诚实拦截而不硬塞噪声；<strong>P50 / P95 延迟</strong> 分别对应中位数等待时间与最慢 5% 的长尾等待时间。
          </li>
        </ul>

        <p>
          以下是旧版 <strong>RAG v2</strong>（171 篇文档，2,113 个子块，82 道可答题 + 18 道超纲题，本地 CPU ONNX 运行 <code>bge-small-zh-v1.5</code> 向量 + <code>bge-reranker-base</code> 精排）的真实消融数据：
        </p>

        <BpTable
          headers={['消融阶段（RAG v2 旧基线）', 'Recall@5', 'MRR', '超纲拒答 (OOD)', '正样本误拒', 'P50 延迟', 'P95 延迟']}
          rows={[
            ['1 · 纯 Okapi BM25（关键词）', '89.02% (73/82)', '0.8633', '0.0% (0/18)', '0.0% (0/82)', '235 ms', '603 ms'],
            ['2 · 纯本地弱向量 (bge-small-zh)', '52.44% (43/82)', '0.5005', '0.0% (0/18)', '0.0% (0/82)', '266 ms', '436 ms'],
            ['3 · 1:1 混合 RRF（BM25 + 弱向量）', '70.73% (58/82)', '0.6194', '0.0% (0/18)', '0.0% (0/82)', '481 ms', '774 ms'],
            ['4 · 混合 + CPU 精排（无改写）', '81.71% (67/82)', '0.8027', '100.0% (18/18)', '10.98% (9/82)', '9,922 ms', '29,405 ms'],
            ['5 · 完整 v2（含改写 + CPU 精排）', '86.59% (71/82)', '0.8515', '100.0% (18/18)', '6.10% (5/82)', '10,426 ms', '17,221 ms'],
          ]}
        />

        <h3>为什么“弱向量 + 1:1 混合”反而不如纯 BM25？</h3>
        <p>
          RRF（Reciprocal Rank Fusion，倒数排名融合）的计算十分直观：若某篇文档在 BM25 中排第 <em>r</em><sub>1</sub> 名，在向量检索中排第 <em>r</em><sub>2</sub> 名，默认 1:1 融合得分为：
        </p>

        <div className="rag3-formula" aria-label="默认 1 比 1 倒数排名融合公式">
          <span>
            <em>S</em><sub>RRF</sub>(<em>d</em>) ={' '}
            <span className="rag3-frac">
              <span className="rag3-num">1</span>
              <span className="rag3-den"><em>k</em> + <em>r</em><sub>1</sub></span>
            </span>{' '}
            +{' '}
            <span className="rag3-frac">
              <span className="rag3-num">1</span>
              <span className="rag3-den"><em>k</em> + <em>r</em><sub>2</sub></span>
            </span>
          </span>
        </div>

        <p>
          但<strong>等权投票成立的前提是两路检索器的水准接近</strong>。面对充斥着技术参数与专有名词（如 <code>hnsw.ef_search</code>、<code>CooperativeStickyAssignor</code>）的工程文档，纯 BM25 像一名 89 分的学霸；而 512 维轻量小模型 <code>bge-small-zh-v1.5</code> 处理中英混排和代码细节时，更像一名 52 分的蒙题选手。把两者 1:1 平权融合，学霸排第 1 的正确答案只要被蒙题选手扔到第 50 名，平均后就会掉出前 5；反之，蒙题选手误排前 3 的噪声文档会被抬进候选前列。
        </p>

        <h3>Cross-Encoder 精排到底做了什么？为什么既能拦住超纲题，又把 CPU 拖慢 40 倍？</h3>
        <p>
          看第 4、5 行，一个关键变化非常醒目：<strong>加上 Cross-Encoder 精排后，18 道超纲题实现了 18/18（100%）精准拦截</strong>，同时把被弱向量打乱的排序救回大半。背后的原理可以用“查目录 vs 逐字精读”来理解：
        </p>
        <ul>
          <li>
            <strong>向量召回（Bi-Encoder）像查目录</strong>：入库时把文档独自编码成固定向量存盘，提问时再把问题独自编码成向量，两边从头到尾不见面，只算夹角余弦相似度。余弦分数只有相对大小、缺乏绝对及格线——哪怕提问“法式舒芙蕾温控曲线”，向量库里总有一篇技术文档在空间上“相对最近”，因此纯 BM25 和纯向量的超纲拒答率统统是 0/18。
          </li>
          <li>
            <strong>精排（Cross-Encoder）像阅卷老师逐字精读</strong>：它把「用户问题 + 候选文档正文」直接拼成一整段输入 Transformer，做全量双向注意力交叉比对，让问题中的每个词与文档正文逐字交互，最终经 Sigmoid 归一化输出一个 <strong>0~1 的绝对相关概率分</strong>。只要低于及格线就直接拒答，超纲题立刻无处遁形。
          </li>
        </ul>
        <p>
          然而，也正因为“问题 + 文档必须在线拼接精读”，它无法提前离线算好。计算量随「候选篇数 × 文本长度²」急剧膨胀：旧版把 40 个子块喂给单机 CPU 上的 ONNX 模型，相当于每次提问都要在 CPU 上串行执行 40 次 BERT 前向推理，延迟瞬间从 0.48 秒跃升至 <strong>10.4 秒</strong>。
        </p>
      </BpSection>

      <BpSection number="03" title="先修尺子：测不准，优化都是自嗨">
        <p>
          找到病根后，并没有立刻急着换模型或拍脑袋调权重。对旧版 v2 评测语料做完一轮逆向审计后，发现了三个更底层的问题——<strong>如果尺子本身是歪的，调出再高的分数也可能只是在过拟合自家模板</strong>：旧语料存在同文档重复句与模板附录“注水”；旧切块器按字符数切分（310 个汉字含完整段落，310 个英文字符连半段代码都装不下），造成中英信息密度严重失衡；同时缺少外部公开基准作为客观锚点。
        </p>
        <p>
          因此，RAG v3 第一波改造首先重塑了<strong>切块器</strong>与<strong>双轨评测体系</strong>：
        </p>
        <ol>
          <li>
            <strong>按 Token 预算重写 Small-to-Big 切块器（<code>tiktoken cl100k_base</code>）</strong>：统一采用父块 <strong>900 tokens</strong>、子块 <strong>220 tokens</strong>、重叠 <strong>40 tokens</strong>（版本标记 <code>tiktoken_v3_900_220_40</code>）。中英文块的信息密度就此拉齐；超长 Markdown 表格切片时自动在每一片顶部复写表头，代码块围栏绝不拦腰切断。
          </li>
          <li>
            <strong>重建“零水分”垂类黄金盲测集 v3</strong>：包含 102 篇真实多格式技术文档（覆盖 PDF、PPTX 含演讲者备注、DOCX 表格、XLSX、CSV、HTML、IPYNB、PY、SQL、MD 共 10 种格式，混入 66 篇真实面经案例作背景干扰 + 3 篇含热词的外租户隔离陷阱文档），入库前强制通过防作弊卫生门禁（文档内重复句 = 0、跨文档模板复写率 &lt; 1%、开发集与盲测集源文档簇严格零重叠）。其中 <strong>DEV 集（40 题）</strong> 专用于权重与阈值搜索；<strong>BLIND_TEST 集（100 题，SHA-256 锁定）</strong> 包含 80 道五维度可答题（精确参数 18、<strong>零词面重叠口语改写 20</strong>、否定对比 16、表格与 PPT 备注 14、多轮指代 12）与 <strong>20 道高词面陷阱超纲题</strong>。
          </li>
          <li>
            <strong>接入三套国际公开基准做外部交叉验证</strong>：在 <strong>BEIR SciFact</strong>（5,183 篇科学事实核查）、<strong>BEIR NFCorpus</strong>（3,633 篇生物医学长尾检索）和 <strong>C-MTEB DuRetrieval</strong>（3,490 篇中文真实搜索问答）上同步跑通消融，验证架构改进的跨领域泛化能力。
          </li>
        </ol>

        <BpTable
          headers={['公开基准 (Qwen3-0.6B 512d + bge-rr-v2-m3)', '纯 BM25', '纯 Dense', '1:1 RRF', '加权 RRF (0.35:0.65)', '加权 RRF + Rerank']}
          rows={[
            ['BEIR SciFact (5,183 篇 · nDCG@10)', '0.6293', '0.7004', '0.7166', '0.7289', '0.7447 (R@10 87.0%)'],
            ['BEIR NFCorpus (3,633 篇 · nDCG@10)', '0.3048', '0.3545', '0.3583', '0.3658', '0.3574 (见下注)'],
            ['C-MTEB DuRetrieval (3,490 篇 · nDCG@10)', '0.8285', '0.9649', '0.9272', '0.9504', '0.9722 (R@5 99.0%)'],
          ]}
        />

        <BpQuote tone="ok">
          <strong>公开基准给出的两条诚实结论</strong>：第一，在中文 DuRetrieval 上，强向量单路已达 0.9649，直接 1:1 混合反而跌回 0.9272——公开集同样印证：两路能力不对称时绝不能无脑 1:1 混合，必须通过加权 RRF + 精排才能突破至 0.9722。第二，在纯英文生物医学长尾集 NFCorpus 上，加权 RRF（0.3658）最佳，套上偏中文优化的多语种精排后反而微降到 0.3574——精排并非无条件加分项，必须与语种和领域匹配。
        </BpQuote>
      </BpSection>

      <BpSection number="04" title="架构分治、模型矩阵与加权 RRF 参数校准">
        <p>
          尺子校准完毕后，接下来要同时解决三个核心架构决策：云端 2C2G 与本地个人桌面如何分治？10.4 秒延迟怎么压下来、哪套模型组合性价比最高？以及关键的<strong>加权 RRF 参数（0.35 : 0.65，k = 20）与精排池大小究竟怎么定出来的</strong>？
        </p>

        <h3>取舍一：云端与本地的拓扑分治（拒绝“一套配置硬套两种环境”）</h3>
        <p>
          常见的工程失误是：在 32GB 内存带代理的开发机上跑通本地模型，便顺手推向大陆 2vCPU / 2GB 云主机。更合理的做法是从目标运行环境的物理拓扑出发，反向划定能力边界：
        </p>
        <ul>
          <li>
            <strong>云端多租户（Cloud ECS）</strong>：强制禁用本地 ONNX，由服务端统一托管高水准远程 Embedding 与 Rerank API，开箱即用，且前端不向普通用户暴露云端 RAG 密钥配置（移动端作为纯云端客户端，同样不渲染本地向量设置页）。
          </li>
          <li>
            <strong>本地个人模式（Local Desktop）</strong>：彻底放弃沉重的本地 ONNX，无 Key 时默认走 PostgreSQL Okapi BM25 + DEV 校准的 <strong>IDF 词覆盖率双门控</strong>（<code>BM25 ≥ 2.2 ∧ Cov_IDF ≥ 0.22</code>），零成本交付 75 分以上的可用底线；设置页用最简洁直白的语言提示用户“填入硅基流动 API Key 可让口语提问与跨表达检索更稳”，保存后加密落库并在后台静默异步重算向量（不弹繁琐确认弹窗），同时按向量模型字段严格隔离向量空间——Embedding 是有状态的，严禁跨模型混算余弦相似度。
          </li>
        </ul>

        <h3>取舍二：治好 10.4 秒延迟失控的四记组合拳</h3>
        <BpFlow
          label="延迟压降 19.3× 的四步工程拆解（10,426 ms → 539.8 ms）"
          steps={[
            '1. asyncio.gather 真并行（BM25 ∥ 向量）',
            '2. RRF 收缩精排池至 Top-12（单篇 ≤ 2 块，算力 -70%）',
            '3. 算力卸载至远程 GPU 精排 API',
            '4. 2.5s 超时 / 3.0s 硬墙钟熔断 + 显式降级标记',
          ]}
        />

        <h3>取舍三：本地兜底 + 4 套云端模型组合在 100 题盲测集上的正面 PK</h3>
        <p>
          在 100 题 SHA-256 锁定的垂类盲测集（80 可答 + 20 硬超纲）上，所有超参数仅在 40 题 DEV 集上锁定，盲测集单次通过，得到完整对比矩阵：
        </p>

        <BpTable
          headers={['方案组合（100 题盲测 · 0 泄漏）', 'Recall@5', 'MRR', '口语改写 (20题)', '正样本误拒', '超纲拒答 (20题)', 'P50 / P95']}
          rows={[
            ['Local 无 Key（旧门控 cov=0）', '88.75% (71/80)', '0.8648', '—', '0.0% (0/80)', '0.0% (0/20)', '12.1 / 16.9 ms'],
            ['Local 无 Key（新 IDF 双门控）', '82.50% (66/80)', '0.8250', '40.0%', '13.75% (11/80)', '85.0% (17/20)', '11.4 / 16.2 ms'],
            ['Plan A · Qwen3-0.6B 512d + bge-rr-v2-m3', '87.50% (70/80)', '0.8750', '65.0%', '11.25% (9/80)', '90.0% (18/20)', '421 / 1,011 ms'],
            ['Plan B · Qwen3-0.6B 1024d + bge-rr-v2-m3', '90.00% (72/80)', '0.8938', '65.0%', '8.75% (7/80)', '85.0% (17/20)', '510 / 1,251 ms'],
            ['Plan C · bge-m3 1024d + bge-rr-v2-m3', '87.50% (70/80)', '0.8750', '55.0%', '11.25% (9/80)', '85.0% (17/20)', '481 / 725 ms'],
            ['Plan D（拍板）· Qwen3-4B 512d + Qwen3-RR-4B', '97.50% (78/80)', '0.9688', '95.0% (19/20)', '1.25% (1/80)', '65.0% (13/20)', '540 / 2,210 ms'],
          ]}
        />

        <p>
          为避免对离散方案强行连折线或硬套不适用的二分类指标（多文档排序应看 Recall@k / MRR / nDCG@k，只有拒答门控涉及连续阈值权衡），下图参照 UltraHE 评测报告范式，将 <strong>5 方案 × 6 难度分层热力矩阵</strong> 与 <strong>DEV 集连续精排阈值 τ<sub>ans</sub> 工作曲线</strong> 并列呈现（自动适配浅色 / 深色主题与手机竖屏视图）：
        </p>

        <RagV3Figure
          variant="ultrahe"
          caption="图 1：100 题垂类盲测分层热力矩阵（Panel A）与 40 题 DEV 集连续精排阈值工作曲线（Panel B）。Plan D 在零词面重叠口语改写上跃升至 95.0%，且在 τ ∈ [0.30, 0.50] 形成宽阔的 100% OOD / 0% 误拒高原。"
        />

        <p>
          从矩阵、成本账与阈值高原中，最终选型非常清晰：本地无 Key 兜底在精确参数与表格题保持 <strong>100% 命中</strong>、超纲拒答 <strong>85%</strong>、中位延迟仅 <strong>11.4 ms</strong>，仅在纯口语改写（40%）上存在词法天花板，成为引导按需配 Key 的诚实理由。云端采用 <strong>Plan D</strong> 并通过 Matryoshka（MRL）截断至 <strong>512 维</strong>，向量存储体积与 0.6B 完全一致；每次检索仅精排 Top-12 子块，相比 Plan A 单次检索 API 边际成本仅多约 <strong>¥0.0005</strong>（每两千次检索多花约 1 元），却换来 30 个百分点的口语理解跃升与近 90% 的误杀消除。同时通用 4B 底座在零样本盲测已达 97.5% 召回，剩余 2 道边界题远不足以支撑垂类 SFT / RL 的难负样本标注与私有 GPU 常驻运维成本，因此明确不做微调。
        </p>

        <h3>加权 RRF 的参数（0.35 : 0.65，k = 20）是怎么定出来的？</h3>
        <p>
          加权 RRF 的形式为：
        </p>

        <div className="rag3-formula" aria-label="加权 MaxP RRF 融合公式">
          <span>
            <em>S</em><sub>RRF</sub>(<em>d</em>) ={' '}
            <span className="rag3-frac">
              <span className="rag3-num"><em>w</em><sub>BM25</sub></span>
              <span className="rag3-den"><em>k</em> + <em>r</em><sub>BM25</sub></span>
            </span>{' '}
            +{' '}
            <span className="rag3-frac">
              <span className="rag3-num"><em>w</em><sub>Dense</sub></span>
              <span className="rag3-den"><em>k</em> + <em>r</em><sub>Dense</sub></span>
            </span>
            {'  '}
            <span style={{ opacity: 0.72, fontSize: '0.9em' }}>
              （最终锁定：<em>w</em><sub>BM25</sub> = 0.35，<em>w</em><sub>Dense</sub> = 0.65，<em>k</em> = 20）
            </span>
          </span>
        </div>

        <p>
          这组数字不是靠直觉拍脑袋凑出来的，而是在与 100 题盲测集<strong>文档簇零重叠的 40 题 DEV 开发集</strong>（32 可答 + 8 超纲）上，按固定 10 组网格候选跑出来的客观最优解。
        </p>
        <p>
          在设计网格搜索目标函数时，先明确了 RRF 阶段在整个流水线里的真实职责：它的下游直接连着 Top-12 Cross-Encoder 精排池，所以 RRF 最不能丢的是 <strong>Recall@12（确保正确答案稳进精排池）</strong>，同时兼顾前 5 召回与首位排序，于是定义统一综合目标：
        </p>

        <div className="rag3-formula" aria-label="DEV 网格搜索综合目标函数">
          <span>
            Objective = 0.50 · Recall@5 + 0.35 · MRR + 0.15 · Recall@12
          </span>
        </div>

        <p>
          对 Plan D 在 40 题 DEV 集上系统扫过 6 组静态权重（50:50 到 35:65）、不同平滑常数（<code>k = 20</code> vs <code>k = 40</code>）以及 3 组按查询形态自动调权的动态权重方案，结果出现了一道极其清晰的分水岭：
        </p>

        <BpTable
          headers={['DEV 网格配置（Plan D · 40 题开发集）', '模式', 'Recall@5', 'Recall@12', 'MRR', '综合 Objective']}
          rows={[
            ['BM25 0.50 : Dense 0.50 · k = 20', '静态等权', '93.75% (30/32)', '93.75%', '0.9219', '0.9320'],
            ['BM25 0.60 / 0.65 / 0.70 : Dense 0.40–0.30 · k = 20', '静态偏词法', '93.75% (30/32)', '93.75%', '0.9219', '0.9320'],
            ['BM25 0.40 : Dense 0.60 · k = 20', '静态微偏向量', '93.75% (30/32)', '93.75%', '0.9219', '0.9320'],
            ['BM25 0.50 : Dense 0.50 · k = 40', '更大平滑常数', '93.75% (30/32)', '93.75%', '0.9219', '0.9320'],
            ['动态调权三组（55:45 / 60:40 / 45:55）· k = 20', '动态启发式', '93.75% (30/32)', '93.75%', '0.9219', '0.9320'],
            ['BM25 0.35 : Dense 0.65 · k = 20（选中）', '静态偏强向量', '93.75% (30/32)', '100.00% (32/32)', '0.9123', '0.9381'],
          ]}
        />

        <p>
          这一步还顺带回答了三个高频工程追问：
        </p>
        <ul>
          <li>
            <strong>为什么选 0.35 : 0.65 而不是 1:1 或偏 BM25？</strong> 全场 10 组配置里，<strong>唯有 0.35 : 0.65 是唯一把 DEV Recall@12 打满到 100.00%（32/32）的组合</strong>。此前漏掉的那 2 道全是零词面重叠的口语改写题——BM25 完全给不出分数，只有在强向量权重达到 0.65 时，才能把它们稳稳送进前 12 精排池。至于 RRF 阶段 MRR 微降的 0.0096，交给下游 <code>Qwen3-Reranker-4B</code> 精排后立刻被反超至 <strong>0.9688</strong>。
          </li>
          <li>
            <strong>为什么放弃“动态权重”而坚持静态 0.35 : 0.65？</strong> 3 组按词法密度动态切权重的启发式方案在 DEV 集上 Recall@12 全数停在 93.75%，既没跑赢静态权重，又平白多了一层脆弱的规则分支——按“删掉哪一层系统照样更好”的原则果断剪除。
          </li>
          <li>
            <strong>为什么平滑常数选 <code>k = 20</code>（而非论文默认 <code>k = 60</code>），精排池定为 Top-12？</strong> <code>k</code> 越小，头部名次区分度越陡（<code>k = 20</code> 时第 1 名比第 10 名分差达 43%，而 <code>k = 60</code> 仅差 15%），在 100~300 个候选子块的局部库规模里，<code>k = 20</code> 能避免强向量第 1 名被中游词法噪声稀释。随后在 DEV 集上扫了精排池大小 <code>10 / 12 / 16 / 22</code>：Plan D 在 <strong>Top-12</strong> 即已吃满 <code>100% Recall@12</code> 与 <code>0.9688 MRR</code>（P50 399.5 ms），再扩到 Top-22 只让延迟暴涨至 575.3 ms 却零精度增益，且 Plan A 在 Top-12 同样优于 Top-10（Recall@12 从 96.88% 升至 100%）。
          </li>
        </ul>

        <p>
          把只在 40 题 DEV 集上锁定的 <code>0.35 : 0.65 (k = 20)</code> 原封不动冻结，再放进从未见过的 <strong>100 题垂类盲测集</strong> 与前面三套国际公开基准做跨集检验，结果呈现出与旧版 v2 截然相反的镜像规律：
        </p>

        <BpTable
          headers={['Plan D 内部逐阶段消融（100 题盲测）', 'Recall@5', 'Recall@12', 'MRR', '超纲拒答', '正样本误拒', 'P50 延迟']}
          rows={[
            ['1 · 纯 BM25', '88.75% (71/80)', '90.00%', '0.8648', '0/20', '0/80', '9.2 ms'],
            ['2 · 纯 Dense (Qwen3-4B 512d)', '100.00% (80/80)', '100.00%', '0.9473', '0/20', '0/80', '193.6 ms'],
            ['3 · 1:1 等权 RRF (50:50)', '91.25% (73/80)', '91.25%', '0.8879', '0/20', '0/80', '107.5 ms'],
            ['4 · 加权 RRF (35:65, k=20 静态)', '91.25% (73/80)', '100.00%', '0.9070', '0/20', '0/80', '108.1 ms'],
            ['6 · 全链路 v3（无多轮改写）', '98.75% (79/80)', '98.75%', '0.9713', '13/20', '1/80', '412.6 ms'],
            ['7 · 全链路 v3（含多轮改写）', '97.50% (78/80)', '97.50%', '0.9688', '13/20', '1/80', '539.8 ms'],
          ]}
        />

        <p>
          旧版 v2 是弱向量拖垮了强 BM25；到了 Plan D，角色彻底反转——4B 强向量单路 Recall@5 已经做到 100%，1:1 混合反而是 BM25 把 Recall@12 拉低到 91.25%。切到 DEV 锁定的 <strong>0.35 : 0.65</strong> 后，盲测集 Recall@12 立刻回归 <strong>100.00%</strong>，再交由 <code>Qwen3-Reranker-4B</code> 定序，将 MRR 从纯向量的 0.9473 推高至 <strong>0.9688</strong>，同时守住精确参数下限与拒答防线。
        </p>
      </BpSection>

      <BpSection number="05" title="生产级收口：从“搜得准”到“线上稳、省钱、能追责”">
        <p>
          拿到 97.5% 召回和 0.54 秒延迟，只完成了检索算法的上半场。进入长期线上运行，系统立刻会面对五个绕不开的工程短板，<strong>Wave 3（生产级收口切片）</strong> 逐一补齐了这五块拼图：
        </p>
        <ol>
          <li>
            <strong>Chunk 级增量向量复用 + 消除双存冗余</strong>：旧版重索引先删后算，哪怕只改了 20 页笔记的最后一行，所有子块都会重调 Embedding API，且数据库在 <code>pgvector</code> 向量列与 JSONB 列双存了两份向量。新版重索引前按 <code>(内容 SHA-256, 向量模型名)</code> 预加载旧向量（统一兼容向量列与降级 JSONB），哈希命中的未改动子块直接复用（0 API 消耗），只对变动子块调接口；<code>pgvector</code> 写入成功时同步置空 JSONB 消除双存（无扩展环境自动回退 JSONB 且同样支持增量复用）。
          </li>
          <li>
            <strong>Stage 4 Context Packing（去重、保新与预算）</strong>：用户常先后上传同一份文档的新旧版本。对候选父块做轻量 shingle Jaccard 去重（<code>J ≥ 0.82</code> 判定高度重叠），遇到高重叠或精排分差 <code>Δp ≤ 0.05</code> 冲突时优先保留更新时间较新的文档，并按 <strong>3,600 tokens</strong> 硬预算截断；同时跨文档去重仅作用于文档正文块，结构化目录实体（面经套题、单题记录、学习笔记）绝不跨实体误合并。
          </li>
          <li>
            <strong>零 Redis 双层有界 TTL LRU 缓存</strong>：2C2G 主机不额外养 Redis，改在进程内维护 <strong>L1 Query Embedding 缓存</strong>（上限 512 / TTL 10 分钟）与 <strong>L2 只读检索缓存</strong>（上限 256 / TTL 3 分钟）。L2 缓存键绑定实时计算的数据库语料指纹（聚合文档数、最大更新时间、状态模型哈希与子块数）——任意文档增删改或切模型时指纹即刻变化自动失效；降级结果永不入缓；离线评测强制开启缓存旁路开关。
          </li>
          <li>
            <strong>零新表四维版本追溯快照（4D Lineage）</strong>：复用现有诊断输出与 OpenTelemetry TraceSpan，每次检索固化四维血缘：<strong>文档版本</strong>（ID、SHA-256、更新时间）、<strong>索引版本</strong>（切块器 + 向量模型与维度 + 精排模型）、<strong>提示词版本</strong>（Prompt Registry 版本）与<strong>主对话模型</strong>，线上出现偏差可在 10 秒内精准归因。
          </li>
          <li>
            <strong>LLM 自主 vs 确定性规则的清晰边界（复杂问句拆解上移）</strong>：不在底层检索器里硬塞 LLM 子问题拆解——那会给所有简单查询平白加上 1~2 秒延迟税。底层检索器保持纯粹、确定、低延迟、可缓存；把复杂跨文档多实体对比的拆解放在上层 ReAct Chat Agent 的工具引导中，由模型按需自主拆成 2–3 个简洁查询并行调用检索工具。
          </li>
        </ol>

        <RagV3Figure
          variant="architecture"
          caption="图 2：InterviewBuddy RAG v3 三大核心子系统原理架构全景图（离线增量入库、在线五阶段检索与忠实生成闭环、可观测四维血缘与 ReAct 编排边界；含全部生产口径数学公式，自动适配浅/深主题与手机竖屏）。"
        />
      </BpSection>

      <BpSection number="06" title="终局考场：检索 97.5% 不等于回答没幻觉">
        <p>
          很多 RAG 项目做到 Recall@5 就宣告收工，但终端用户看到的不是候选列表，而是大模型生成的自然语言回答。即使文档全数找对，模型仍可能脑补数字、漏用条件或错挂引用编号；反过来，Plan D 检索层在 20 道高词面陷阱超纲题上放行了 7 题（检索拒答率 65%），这些穿透检索门控的近似文档进入生成层后，大模型会不会顺水推舟胡说八道？
        </p>
        <p>
          为此，Wave 3 补齐了<strong>端到端生成层三层闭环评测</strong>：从盲测集分层抽取 <strong>30 题</strong>（20 道可答均匀覆盖 5 个难度维度 + 10 道硬超纲题），全程关闭缓存执行真实 Plan D 检索 → 主生成模型 <strong>DeepSeek-V3.2</strong> 按线上同款严格 Grounding 提示词生成带 <code>[S1]..[Sk]</code> 引用的回答 → <strong>跨家族异构裁判 Qwen2.5-72B-Instruct</strong>（强制断言与生成模型不同家族，杜绝同源偏见）执行原子断言拆解（Atomic Claims）与逐字 NLI 核验。
        </p>
        <p>
          引用准确率（Citation Accuracy）绝不拿正则检查 <code>[Sk]</code> 编号存在与否充数，而是由异构裁判逐字判断“<strong>仅凭被引用父块原文，能否直接推出该条断言</strong>”。全量 60 次真实远程 LLM 调用（生成 30 次 / 31,318 tokens + 异构裁判 30 次 / 48,041 tokens，0 降级）实测结果如下：
        </p>

        <BpTable
          headers={['端到端生成层指标（30 题盲测 · 异构 NLI 裁判）', '实测得分', '原始统计与归因']}
          rows={[
            ['Faithfulness（忠实度）', '100.00%', '69/69 原子断言被检索父块直接支撑（Macro 100.00%）'],
            ['Citation Accuracy（引用准确率）', '98.53%', '67/68 带引用断言可由对应 [Sk] 原文直接推出（Macro 98.75%）'],
            ['Abstention Faithfulness（超纲诚实拒答率）', '100.00%', '10/10 诚实拒答且零编造引用（检索拦 6 题，生成层兜住 4 题）'],
            ['可答 20 题 Gold Recall@5 / 误拒率', '100% / 0%', '20/20 命中，0/20 误拒'],
            ['自动三桶错误归因', '检索 0 · 生成 1 · 阈值 0', '唯一失分案例为多轮指代题 bt-69'],
          ]}
        />

        <p>
          比起总体分数，这轮端到端评测揭示的两个细节更具工程含金量：
        </p>
        <ul>
          <li>
            <strong>检索门控 + 严格 Grounding 构成纵深防御</strong>：10 道超纲题中有 4 道高词面陷阱（如“PostgreSQL 19 量子随机向量索引参数”“vLLM 在 Apple Watch S10 跑 70B 的吞吐”）因包含大量真实技术词汇而穿透检索门控，带出 2–5 篇近似文档（检索拒答 6/10）。但进入生成阶段后，严格 Grounding 契约约束 DeepSeek-V3.2 逐字比对父块确认并无记载，4 题全部果断拒答且零编造引用，将最终超纲诚实拒答率守在 <strong>10/10（100%）</strong>。
          </li>
          <li>
            <strong>唯一失分坏例 <code>bt-69</code> 印证了异构 NLI 裁判的价值</strong>：该题询问 pgvector HNSW 每百万条内存占用。DeepSeek-V3.2 输出的 4 条断言全部忠实于检索上下文（Faithfulness 4/4），但第 4 条断言“这种半精度存储方式在节省一半内存的同时，对余弦相似度排序的精度影响几乎可以忽略”末尾挂了 <code>[S1][S2]</code>。异构裁判逐字比对后扣掉了 1 分：<strong><code>S1</code> 完整支持这两点，但 <code>S2</code> 只提了省一半内存、未提排序精度几乎无损，属于多挂冗余引用</strong>。此类精细瑕疵靠正则永远查不出来，只有逐字 NLI 核验才能暴露。
          </li>
        </ul>
      </BpSection>

      <BpSection number="07" title="上线实录中的真坑、代价清单与复核条件">
        <p>
          从开发验证到合入主干并发布至阿里云 ECS，三个真实故障比漂亮数字更值得记录：
        </p>
        <ol>
          <li>
            <strong>ECS 上线后查出的生产配置静默覆盖隐患</strong>：新版本推上阿里云 ECS 且公网健康检查全绿后，对服务器生产配置做只读核验时发现：旧生产环境变量仍显式固定着 <code>Qwen3-Embedding-0.6B</code> 与 <code>bge-reranker-v2-m3</code>，静默覆盖了新代码里的 Plan D 默认配置。更危险的是，新版精排及格线（<code>0.50</code>）是面向 <code>Qwen3-Reranker-4B</code> 校准的，套在旧精排模型上会导致线上大量正样本误拒。发现后立即备份原配置并切换至 Plan D，重启服务并对线上 211 篇文档 / 213 子块完成全量重索引（<code>211/211 ok</code>），在零用户受影响前拆除了这颗配置漂移炸弹。
          </li>
          <li>
            <strong>Stage 4 跨文档去重误伤结构化题库目录</strong>：上线 Jaccard ≥ 0.82 去重后，回归测试当场拦截了一个隐蔽 Bug——8 套仅编号不同的面经套题（如“RAG 混合检索面经”与“RAG 混合检索面经2”）因短文本 shingle 重叠度超过 0.82，被误合并成 1 套。修正边界十分清晰：跨文档去重仅作用于文档正文父块，结构化目录实体（面经套题、单题、学习笔记）仅在单实体内部去重。
          </li>
          <li>
            <strong>截断省略号导致 301 &gt; 300 的边界溢出</strong>：Context Packing 的硬 Token 截断最初二分查找出 ≤ 300 tokens 的子串后，在末尾额外拼上省略号，把实际长度推到了 301 tokens，被边界单测当场抓出。将省略号开销直接计入二分判定条件后，才实现严格 ≤ 预算上限。
          </li>
        </ol>

        <div className="bp-boundary">
          <strong>代价清单与推翻重做条件（明确放弃了什么）</strong>
          <ul>
            <li>
              <strong>未引入独立向量数据库（Milvus / Qdrant）</strong>：2C2G 单机多养一套向量库运维收益为负；当前生产 213 子块走精确扫描耗时不到 20 ms，且架构已双轨兼容 <code>pgvector</code>。<strong>复核条件</strong>：单租户子块突破 5 万条时，迁至 Linux PG 并启用 <code>pgvector</code> HNSW 索引。
            </li>
            <li>
              <strong>未引入 Redis 分布式缓存</strong>：当前单机部署，进程内有界 TTL LRU + 实时语料指纹零外部依赖且自动失效。<strong>复核条件</strong>：演进为多节点水平扩展时，将 L1 / L2 缓存平滑迁入 Redis。
            </li>
            <li>
              <strong>未做垂类 Embedding / Reranker 微调</strong>：通用 4B 底座在零样本盲测已达成 97.5% 召回 + 100% 忠实度，难负样本标注与私有 GPU 运维债务远高于剩余 2.5% 的边际空间。<strong>复核条件</strong>：业务出现大量通用模型无法理解的私有专有术语且召回明显滑坡时，再启动专项微调。
            </li>
          </ul>
        </div>
      </BpSection>

      <BpSection number="08" title="结语：五条可迁移的 RAG 工程判断">
        <ol>
          <li>
            <strong>先做消融，再谈“混合检索更强”</strong>：弱模型配 1:1 混合不是免费午餐，完全可能把原本 89 分的 BM25 拉低到 70 分；只有两路能力都过关并在隔离开发集上校准权重，混合检索才产生真正正收益。
          </li>
          <li>
            <strong>先看物理拓扑，再选算法模型</strong>：在 2vCPU / 2GB 主机上硬跑本地 Cross-Encoder 不是调参问题，而是架构放错了位置；把云端托管 GPU API 与本地零成本 BM25 双门控清晰分治，两端才能各自站稳。
          </li>
          <li>
            <strong>尺子必须先于优化</strong>：零重复语料门禁 + DEV / BLIND 严格隔离 + 国际公开基准交叉验证，是识破“看似涨分实则过拟合”的唯一防线。
          </li>
          <li>
            <strong>把“智能”和“确定性”放在各自最擅长的层</strong>：检索器追求纯粹、确定、低延迟、可缓存、可追溯；复杂跨文档问题的多路拆解留给上层 ReAct Agent 按需并发，绝不给简单查询平白加税。
          </li>
          <li>
            <strong>检索层与生成层必须合起来验收</strong>：Recall@5 只是上半场，真正决定用户体感的是「精排门控 + 严格 Grounding 提示 + 异构 NLI 引用核验」共同守住的下半场。
          </li>
        </ol>
        <p className="bp-em">
          成熟的 RAG 系统，从来不是靠堆砌最贵的组件拼出来的，而是靠一张张诚实的消融表，把真正拖后腿的环节逐一量出来、换掉，再用工程护栏把收益牢牢锁进生产。
        </p>
      </BpSection>
    </div>
  )
}
