import { Link } from 'react-router'
import { BpCode, BpFlow, BpQuote, BpSection, BpTable } from './bp'

export default function CareerPilotHybridRagV2() {
  return (
    <div className="bp-article">
      <p>
        12 月 2 日，我刚给 InterviewBuddy 的第一版混合检索跑完评测：72 道题，Recall@12 达到 0.9899，MRR 达到 0.9914，超纲拒答精确率 1.0000。数字漂亮得像论文表格。第二天做深水区源码复审，我把那份报告亲手归档进了 <code>archive_v1_synthetic/</code>，并在文档顶部写了一行红字：严禁再引用这个数字。
      </p>
      <p>
        原因很简单：那套 v1 检索在源码前 130 行就经不起追问——用 PostgreSQL <code>ts_rank_cd</code> 冒充 BM25、用 37 维全是 InterviewBuddy 自己术语的手写词表哈希充当语义向量、用 9 权重线性公式冒充 Cross-Encoder、只在 69 篇小语料上自测。这篇记录我如何推翻「假满分」，从多格式版面感知解析、父子异步索引、精确 Okapi BM25、<code>pgvector</code> HNSW 迭代扫描到真神经网络 Cross-Encoder，把资料库 RAG 重做了一遍，并在 160 篇跨领域真语料、100 题零泄题盲测集上交出诚实消融数据。
      </p>

      <div className="bp-summary">
        <strong>推倒重做后，在 160 篇 / 2,028 子块零泄题盲测上量到了什么</strong>
        <ul>
          <li>
            <strong>彻底去水分</strong>：删除全部 37 维自指 <code>_CONCEPT_AXES</code>、词面哈希伪向量、9 权重伪精排与查询热路径同步写库；语料覆盖 9 种真实文件格式（1,030 父块 / 2,028 子块），<code>careerpilot_self_referential_leakage = false</code>。
          </li>
          <li>
            <strong>五阶消融实证（100 题 SHA-256 锁定 Blind Test）</strong>：Recall@5 从混合未精排的 <code>0.7805</code> → 加 Cross-Encoder <code>0.8293</code> → 加门控改写与 Small-to-Big <strong><code>0.8780</code></strong>（超越单路 Okapi BM25 的 <code>0.8659</code> 与稠密向量的 <code>0.6585</code>）。
          </li>
          <li>
            <strong>长尾与防幻觉质变</strong>：多轮指代追问 Recall@12 从 <code>0.5833</code> 升至 <strong><code>0.9167</code></strong>；否定对立题 MRR 达 <code>0.9022</code>；超纲拒答空引精确率从单路 BM25 的 <code>0.1111</code> 升至 <strong><code>1.0000</code>（18/18 零误引）</strong>；3 篇跨租户诱饵文档 <strong><code>0</code> 泄漏</strong>。
          </li>
          <li>
            <strong>诚实暴露的代价</strong>：本地 CPU ONNX 跑 <code>BAAI/bge-reranker-base</code> 把精排后 P50 延迟拉到了 <code>3.43s–3.98s</code>（P95 <code>9.11s</code>），这直接倒逼出后续的远端 HTTP Provider 抽象与延迟治理。
          </li>
        </ul>
      </div>

      <BpSection number="01" title="背景：为什么 v1 的 0.9914 是一个危险的假象">
        <p>
          先交代功能层：InterviewBuddy 的资料库要接住求职者塞进来的各种材料——技术 PDF、PPT 演讲稿（含演讲者备注）、Word 面经、Excel 对比表、Jupyter Notebook、源码和 Markdown 笔记——让学习助手在问答和追问时，精准召回原文段落与定位锚点，材料里没有就老实说不知道。
        </p>
        <p>
          我在复盘 v1 实现时，一口气挖出四个会被资深面试官一针击穿的硬伤：
        </p>
        <ol>
          <li>
            <strong>词表泄题</strong>：旧版 256 维向量里塞了 37 个写死的概念轴，几乎全是 InterviewBuddy 自己 <code>KNOWN_ISSUES</code> 里的词（如 <code>fencing</code>、<code>outbox</code>、<code>rubric</code>），相当于拿着考纲去给考卷打分。
          </li>
          <li>
            <strong>名不副实</strong>：用 PG 内置 <code>ts_rank_cd</code> 叫「BM25」，实际没有全局语料文档频次 DF 与平均长度归一化；用 9 个手工权重凑出来的公式叫「Cross-Encoder」，根本看不懂否定句与跨词语义。
          </li>
          <li>
            <strong>热路径写库与解析脆裂</strong>：查询时顺手同步切块写表，并发一来尾延迟飙升；纯文本抽 PDF 把双栏顺序、标题层级和跨页表格表头全打碎了。
          </li>
          <li>
            <strong>代码检索硬剪枝（A7）</strong>：旧代码证据检索写死 <code>if self.identifiers and not exact: return 0</code>——用户顺手带一个大小写微差的英文词，整份源码直接归零；而且只按文件名排序取前 100 就截断。
          </li>
        </ol>
        <p>
          所以我把 v2 的成功标准重写成四条硬红线：<strong>语料必须跨领域且零自指词表</strong>；<strong>Dev 调参与 Blind Test 必须物理隔离并锁 SHA-256</strong>；<strong>多租户隔离 0 泄漏且超纲题零误引</strong>；<strong>每加一个模块必须跑出真实消融数字，哪怕暴露延迟代价</strong>。
        </p>
      </BpSection>

      <BpSection number="02" title="设计层：读写解耦、父子索引与四阶段纯只读流水线">
        <p>
          v2 的核心设计是把「摄取建索引」和「在线检索」彻底拆成两条互不干扰的链路，同时守住「检索路径零写库、多租户强制过滤」两条不变量。
        </p>
        <BpFlow
          label="离线异步摄取（A8 + H4）"
          steps={[
            '无密钥受限子进程解析 Markdown',
            '保留标题树/页码/备注/表格',
            'Worker SKIP LOCKED + fencing_token',
            '父块 ~1500 字 + 子块 ~310 字',
            '跨块自动复写表头 + 事务维护 DF',
          ]}
        />
        <BpFlow
          label="在线纯只读四阶段检索（A9）"
          steps={[
            '1. 门控多轮指代改写（首轮 0ms）',
            '2. 精确 Okapi BM25 ∥ 512d HNSW',
            '3. 文档级 MaxP RRF(k=20)',
            '4. Cross-Encoder 精排 + 阈值拒答',
            '5. 回表聚合 ≤3 互补父块',
          ]}
        />
        <p>
          这里有三个特别关键的设计边界判断：
        </p>
        <ul>
          <li>
            <strong>哪些交给 LLM，哪些写死算法？</strong> 只有多轮对话里出现代词/省略（「它和前面那个方案比呢？」）时，才由门控判断触发轻量改写（<code>ai/rag/query_rewriter.py</code>），首轮单句提问 <strong>0ms 直通不调模型</strong>；切块、BM25 打分、向量召回、RRF 融合、Cross-Encoder 阈值拒答、跨租户过滤全部由确定性管线与本地/远端专用模型完成，不把检索决策赌在主对话 LLM 的自由发挥上。
          </li>
          <li>
            <strong>为什么用 Small-to-Big 父子分离，且强行复写表头？</strong> 切太大（1,500 字），向量语义被稀释、精排看不清具体那一行；切太小（310 字），表格切到第二块丢了第一行表头，LLM 拿到一堆无列名的数字直接瞎猜。解法是在 <code>knowledge_indexer/chunk_builder.py</code> 里按 ~310 字 + 15% 句界重叠生成子块用于检索，遇跨块 Markdown 表格自动把表头复写进每个子块，命中后再回表取对应 ~1,500 字父块（同文档最多聚 3 个互补父块）送进上下文。
          </li>
          <li>
            <strong>为什么必须开 <code>hnsw.iterative_scan = &apos;relaxed_order&apos;</code>？</strong> 这是多租户 <code>pgvector</code> 最经典也最隐蔽的坑：HNSW 先在全表找 <code>ef_search</code> 个近邻，再按 <code>WHERE workspace_id = ?</code> 后过滤。如果当前工作空间文档少、别的租户文档多，后过滤完可能一条不剩（空洞现象）。升级 <code>pgvector 0.8+</code> 并显式开启迭代扫描后，索引会在过滤不足 <code>limit</code> 时继续沿图扩展，彻底根治租户稀疏召回塌陷。
          </li>
        </ul>
      </BpSection>

      <BpSection number="03" title="技术对比：为什么坚持 PG16 + 混合检索 + 宽松协议解析">
        <p>
          做 RAG 选型时，面试官最常追问三组对比：检索策略、向量底座、多格式解析库。下表记录了我当时在单机 Local-First + 商用合规约束下的完整取舍：
        </p>
        <BpTable
          headers={['决策维度', '备选方案对比', '最终选择与理由', '放弃了什么 / 付出的代价']}
          rows={[
            [
              '检索策略',
              '纯 BM25 vs 纯稠密向量 vs 混合 RRF vs 混合 + Cross-Encoder',
              '精确 Okapi BM25（k1=1.2, b=0.75）∥ bge-small-zh-v1.5 512d HNSW + 文档级 MaxP RRF(k=20) + bge-reranker-base 精排',
              '纯 BM25 几乎不拒答（超纲空引 0.1111）；纯向量对精确标识符与表格极弱（Recall@5 仅 0.6585）；加 Cross-Encoder 换来拒答 1.0000，但代价是本地 CPU 延迟涨至 ~3.4s',
            ],
            [
              '词法实现',
              'PG ts_rank_cd vs Elasticsearch vs PG 自维护全局 DF 精确 Okapi BM25',
              'PG tsvector GIN 粗筛 + 事务增量维护 search_term_df / search_workspace_stats 精确算 Okapi BM25',
              '省掉一套 ES 集群与双写一致性债；代价是索引写入时必须带事务增量更新词项 DF 计数，且只适合中小规模知识库',
            ],
            [
              '向量底座',
              '独立向量库（Milvus / Qdrant）vs PostgreSQL pgvector HNSW',
              'pgvector 0.8+ HNSW（m=16, ef_construction=64, ef_search=80, iterative_scan）',
              '放弃了十亿级分布式向量扩展能力，换来文档权限、工作区删除、父子表与向量在同一 ACID 事务内零漂移',
            ],
            [
              '文档解析',
              'PyMuPDF (fitz) vs 100% 宽松协议组合（pdfplumber + pypdfium2 + RapidOCR + MarkItDown）',
              '宽松协议组合（MIT / Apache-2.0 / BSD）跑在无密钥受限子进程内',
              '放弃了 PyMuPDF 的 C 级极速解析，换来零 AGPL 开源传染风险与扫描件/PPTX 演讲者备注/双栏表格统一结构化',
            ],
          ]}
        />
      </BpSection>

      <BpSection number="04" title="工程层：精确 Okapi BM25、多格式子进程与双角色脱敏">
        <p>
          真正把 RAG 从「能跑」推到「能上生产」的，是三处工程细节：
        </p>
        <p>
          第一，<strong>文档摄取绝不信任外部文件</strong>。多格式解析跑在 <code>KNOWLEDGE_POLICY</code> 受限子进程内（50MB、300 页、50 万字符上限与 ZIP 膨胀比闸门）：PDF 用 <code>pdfplumber</code> 按字号层级还原标题树、做双栏重排并提取 GFM 表格，扫描页回退 <code>pypdfium2</code> 150 DPI 栅格化 + <code>RapidOCR</code>；PPTX 除了正文和表格，还专门抽出演讲者备注；代码文件按 AST 符号边界切分。全部注入页码/幻灯片/工作表/行号锚点。
        </p>
        <p>
          第二，<strong>真正的 Okapi BM25 在关系库里怎么落</strong>。<code>ai/rag/knowledge_v2.py</code> 不依赖 <code>ts_rank_cd</code>，而是用 GIN 索引快速筛出候选子块，再结合事务维护的 <code>search_workspace_stats</code>（文档总数 <code>N</code>、平均长度 <code>avgdl</code>）与 <code>search_term_df</code>（精确词项文档频次 <code>df</code>）按标准 Robertson-Walker 公式打分，随后与 512d HNSW 召回结果做文档级 MaxP <code>RRF(k=20)</code> 融合：
        </p>
        <BpCode label="server/app/ai/rag/knowledge_v2.py 关键配置与门控常数">{`# 精确 Okapi BM25 + pgvector HNSW + Cross-Encoder 阈值（40 题 Dev 集网格标定）
BM25_K1 = 1.2
BM25_B = 0.75
RRF_K = 20

# 多租户防后过滤空洞（pgvector 0.8+）
SET LOCAL hnsw.iterative_scan = 'relaxed_order';
SET LOCAL hnsw.ef_search = 80;

# Cross-Encoder Sigmoid 门控（仅在 Dev 集标定，Blind Test 零触碰）
MIN_CE_KEEP_SCORE = 0.018
MIN_CE_ANSWERABLE_SCORE = 0.20`}</BpCode>
        <p>
          第三，<strong>普通用户界面零黑话，开发者调试有全透视（H9）</strong>。知识库阅读页对普通求职者只呈现干净文档与原文高亮定位，响应体由后端剥离 <code>_debug</code>；只有持有 Owner 签发 <code>HMAC-SHA256</code> 开发者令牌且访问本人 <code>workspace_id</code> 时，前端才解锁深色 <code>DeveloperRagDrawer</code>，逐阶展示改写前后 Query、BM25 / HNSW / RRF / Cross-Encoder 每一路原始分数与拒答门控判定。
        </p>
      </BpSection>

      <BpSection number="05" title="结果：160 篇多格式真语料五阶消融与关键发现">
        <p>
          评测器 <code>server/acceptance/rag_benchmark_v2.py</code> 在禁外网条件下灌入 <strong>160 篇跨领域真实文档</strong>（55 篇 Markdown、26 篇 DOCX、25 篇 PDF、25 篇 PPTX、25 篇 XLSX，以及 HTML/IPYNB/CSV/Python，共 1,030 父块 / 2,028 子块 + 3 篇跨租户诱饵），涵盖 PostgreSQL、Redis、Kafka、Raft、K8s、vLLM、PRD 与金融风控等领域。40 题 <code>dev_split</code> 专门校准 Cross-Encoder 阈值，100 题六分层 <code>blind_test_split</code> 锁定 SHA-256 仅跑一次出分（回执 <code>docs/benchmarks/rag-a1-industrial-v2-20261203.json</code>）：
        </p>
        <BpTable
          headers={['消融阶段', 'Recall@5', 'MRR', '多轮 Recall@12', '超纲空引精确率', 'P50 延迟']}
          rows={[
            ['1. Okapi BM25 单路', '0.8659', '0.8434', '0.8333', '0.1111', '75.48 ms'],
            ['2. Dense HNSW 单路', '0.6585', '0.6183', '0.8333', '0.0000', '123.14 ms'],
            ['3. Hybrid MaxP RRF(k=20)', '0.7805', '0.6898', '0.8333', '0.0000', '212.60 ms'],
            ['4. + Cross-Encoder（无改写）', '0.8293', '0.7766', '0.5833', '1.0000', '3,433.66 ms'],
            ['5. Full v2（+ 门控改写 + Small-to-Big）', '0.8780', '0.8315', '0.9167', '1.0000', '3,975.61 ms'],
          ]}
        />
        <p>
          这张消融表里藏着三个非常反直觉、也极具实战价值的发现：
        </p>
        <ol>
          <li>
            <strong>「混合 RRF」不加精排，反而比单路 BM25 低（0.7805 vs 0.8659）！</strong> 因为纯稠密向量在精确技术术语和表格上 Recall@5 只有 0.6585，直接做倒数秩融合会把大量语义沾边但细节错位的文档抬进前 5。混合召回的真正意义是把候选池做全，<strong>必须配 Cross-Encoder 交叉注意力精排才能兑现超越任一单路的收益</strong>。
          </li>
          <li>
            <strong>拒答能力完全由 Cross-Encoder 阈值决定。</strong> BM25 和余弦相似度对「库里压根没有的超纲题」照样会硬凑 Top-K，空引精确率只有 <code>0.1111</code> 和 <code>0.0000</code>；加上 Dev 集标定的 Sigmoid 门控后，18 道纯中文专有超纲题全部准确拒答（<code>1.0000</code>）。
          </li>
          <li>
            <strong>没有多轮改写，Cross-Encoder 反而会把指代追问杀掉（0.8333 → 0.5833）。</strong> 用户第二轮只问「那它在网络分区时怎么处理？」，孤立送进交叉编码器得分极低，直接被拒答阈值误杀；加上门控指代改写补全主语后，多轮 Recall@12 立刻跳升到 <code>0.9167</code>。
          </li>
        </ol>
      </BpSection>

      <BpSection number="06" title="踩过的坑：从标识符归零到热路径 8 秒超时">
        <p>
          除了 v1 的假满分，检索线上线下还实打实挖出过两个大坑：
        </p>
        <ul>
          <li>
            <strong>未引号标识符一刀切归零（A7）</strong>：旧代码检索把提问里任意带驼峰或下划线的词当硬标识符，只要没精确匹配就整文件返回 0 分。后来拆成「显式引号标识符」与「软性标识符高权重加分」，同时把面经/笔记全表拉内存扫描下推到 PG 索引，<code>auto_quality_v1</code> 池化 Recall@5 从 <code>83.3%</code> 升到 <code>86.1%</code>。
          </li>
          <li>
            <strong>热路径串行 ONNX 嵌入导致 100% 8 秒超时（后由 RSI Cycle 2 捕获）</strong>：上线 ECS 后，内置 243 道题库从未预热索引，第一次调 <code>search_bank</code> 时在查询链路里串行算 243 次 CPU ONNX 嵌入，每次稳定撞上 8 秒超时后整个事务回滚，下一次再重算死循环。改为单次批量向量化 + 启动后 3 秒后台非阻塞预热后，查询 P50 降到了 <code>918ms</code>（详见 <Link to="/blog/careerpilot-rsi-self-improvement-flywheel">RSI 自进化复盘</Link>）。
          </li>
        </ul>
      </BpSection>

      <BpSection number="07" title="代价清单与复核条件">
        <div className="bp-boundary">
          <p>
            <strong>1. CPU ONNX 精排延迟高：</strong> 全链路 P50 <code>3.98s</code> 里超过 <code>3.2s</code> 花在本地 CPU 跑 Cross-Encoder；在无 GPU 的小核 ECS 上必须切到远端 HTTP Embedding/Rerank Provider（PR #138 已支持 <code>Qwen3-Embedding-0.6B</code> / <code>bge-reranker-v2-m3</code>），并做好 <code>reranker is None</code> 的显式降级防护。
          </p>
          <p>
            <strong>2. 表格/幻灯片仍有 13.3% 漏召回：</strong> 五阶表中 <code>table_slide_recall_at_12 = 0.8667</code>，略低于纯 BM25 的 <code>1.0</code>——跨页复杂合并单元格在精排阶段仍偶尔被正文段落挤出 Top-K。
          </p>
          <p>
            <strong>3. 复核条件：</strong> 当单工作区子块规模超过 50 万或跨文档多跳推理成为高频需求时，再评估独立向量引擎或引入轻量 GraphRAG 实体链接，目前单机 PG16 架构性价比最高。
          </p>
        </div>
      </BpSection>

      <BpSection number="08" title="反思：没有消融和拒答率，RAG 优化就是在盲飞">
        <p>
          <strong>先质疑自己的高分，再谈模型调优。</strong> 看到 0.99 这种数字第一反应不该是高兴，而该去查有没有测试集泄漏、有没有自指词表、有没有拿同一批题既调参又测分。
        </p>
        <p>
          <strong>RAG 的成败一半在切块与版面，一半在精排与拒答。</strong> 表格丢表头、多租户后过滤空洞、多轮指代被 Cross-Encoder 误杀——这些都不是换一个更大的 Embedding 模型能解决的工程问题。
        </p>
        <p>
          <strong>永远把延迟和召回放在同一张表里读。</strong> 精排把超纲拒答从 11% 拉到 100%，同时也把 P50 从 212ms 拉到 3.4s——看清这笔交易的真实标价，才知道下一步该把算力省在哪。
        </p>
        <p className="bp-em">
          一份诚实暴露 3.98 秒瓶颈的 0.878 盲测消融表，比十份自导自演的 0.99 满分报告更有说服力。
        </p>
      </BpSection>
    </div>
  )
}
