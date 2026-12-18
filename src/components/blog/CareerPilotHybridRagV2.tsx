import { Link } from 'react-router'
import IbRagV2Figure from '../IbRagV2Figure'
import { BpBoundary, BpDeepDive, BpFlow, BpQuote, BpSection, BpTable, BpTakeaways, BpTerm } from './bp'

export default function CareerPilotHybridRagV2() {
  return (
    <div className="bp-article">
      <p>
        初代混合检索在 72 题自测中跑出 0.9914 <BpTerm id="mrr">MRR</BpTerm> 与 0.9899 Recall@12，却在次日源码复审时因 37 维自指词表与伪精排公式被当场作废归档。
      </p>
      <p>
        下文复盘 InterviewBuddy 如何推翻 <BpTerm id="spec-gaming">指标投机</BpTerm>，落地 9 格式父子索引、精确{' '}
        <BpTerm id="bm25">Okapi BM25</BpTerm> 与真神经精排，并在 160 篇盲测集上诚实暴露 3.98 秒延迟瓶颈。
      </p>

      <BpTakeaways
        note="禁外网真实 ONNX + 隔离 PostgreSQL 16 · 160 篇多格式语料 / 2,028 子块 / 100 题 SHA-256 锁定盲测"
        items={[
          { value: '0.8780', label: '100 题盲测 Recall@5', tone: 'green' },
          { value: '0.9167', label: '多轮指代 Recall@12', tone: 'blue' },
          { value: '18 / 18', label: '超纲拒答空引精确率 100%', tone: 'green' },
          { value: '3.98 s', label: '本地 CPU 精排 P50 代价', tone: 'coral' },
        ]}
        bullets={[
          <>
            <strong>彻底去水分</strong>：删除全部 37 维自指概念轴、词面哈希伪向量、9 权重伪精排与查询热路径同步写库；跨领域语料覆盖 9 种真实文件格式（1,030 父块 / 2,028 子块），零自指词表泄漏。
          </>,
          <>
            <strong>五阶消融实证</strong>：Recall@5 从混合未精排的 <code>0.7805</code> 经交叉精排升至 <code>0.8293</code>，叠加门控改写与父子聚合后达 <strong><code>0.8780</code></strong>，反超单路 Okapi BM25（<code>0.8659</code>）与稠密向量（<code>0.6585</code>）。
          </>,
          <>
            <strong>长尾与隔离防线</strong>：多轮指代追问 Recall@12 从 <code>0.5833</code> 跃升至 <strong><code>0.9167</code></strong>，否定对立题 MRR 达 <code>0.9022</code>，超纲拒答从 <code>0.1111</code> 升至 <strong><code>1.0000</code></strong>，3 篇跨租户诱饵文档 <strong><code>0</code> 泄漏</strong>。
          </>,
          <>
            <strong>诚实暴露的瓶颈</strong>：本地 CPU 推理 <code>BAAI/bge-reranker-base</code> 将精排 P50 拉高至 <code>3.43s–3.98s</code>（P95 <code>9.11s</code>），直接倒逼出后续向 RAG v3 远端精排与加权融合的代际升级。
          </>,
        ]}
      />

      <BpSection number="01" title="事故复盘：为什么 0.9914 MRR 是一个危险的假满分？">
        <p>
          InterviewBuddy 的资料库需要承接求职者上传的异构材料——技术 PDF、带演讲者备注的 PPTX、Word 面经、Excel 对比表、Jupyter Notebook、源码与 Markdown 笔记——在问答和追问时精准召回原文段落与定位锚点，材料缺失则坦诚拒答。
        </p>
        <p>
          12 月 2 日初代混合检索在 69 篇小语料、72 道题上跑出 <code>0.9899</code> Recall@12、<code>0.9914</code> MRR 与 <code>1.0000</code> 超纲拒答精确率。但次日深水区源码复审在最初百余行内就挖出四处硬伤，迫使该份合成评测被整体封存并严禁再引用：
        </p>
        <ol>
          <li>
            <strong>37 维自指词表泄题</strong>：旧版 256 维向量内置了 37 个硬编码概念轴，几乎全是系统自身已知问题清单里的专有词（如隔离令牌、发件箱、评分细则），相当于拿着考纲词典去给自家考卷打分。
          </li>
          <li>
            <strong>伪 BM25 与伪精排名不副实</strong>：用 PostgreSQL 内置短语排序函数 <code>ts_rank_cd</code> 冒充 BM25，既没有全局文档频次（DF）也没有平均文档长度归一化；用 9 个手工权重凑出的线性公式冒充交叉精排，根本读不懂否定句与跨词语义。
          </li>
          <li>
            <strong>热路径同步写库与版面碎裂</strong>：在线查询时顺手同步切块写表，并发稍高尾延迟即失控；纯文本抽 PDF 直接打碎了双栏阅读顺序、标题层级与跨页表格表头。
          </li>
          <li>
            <strong>代码检索硬剪枝归零</strong>：旧版代码证据检索把提问里任意英文标识符当作硬门槛，哪怕只有一个大小写微差未精确命中，整份源码得分瞬间归零，且按文件名排序取前 100 份就草率截断。
          </li>
        </ol>
        <p>
          因此 v2 重构确立了四条不可妥协的评测红线：<strong>语料跨领域且零自指词表</strong>；<strong>开发调参与盲测集物理隔离并锁定 SHA-256</strong>；<strong>多租户隔离零泄漏且超纲题零误引</strong>；<strong>每增加一个组件必须拿出真实消融数字，哪怕暴露严峻延迟代价</strong>。
        </p>
      </BpSection>

      <BpSection number="02" title="架构重构：读写解耦、父子索引与四阶段纯只读流水线">
        <p>
          RAG v2 的核心是将“离线摄取建索引”与“在线纯只读检索”物理拆分为两条独立链路，同时死守两条系统不变量：查询热路径零数据库写入、全链路强制按工作空间租户隔离。
        </p>

        <IbRagV2Figure caption="图 1：InterviewBuddy RAG v2 读写解耦架构全景——离线受限子进程 9 格式父子建索引、在线精确 Okapi BM25 并行 HNSW 迭代扫描与交叉精排，以及促使 RAG v3 诞生的本地 CPU 延迟瓶颈（自动适配浅/深主题与手机竖屏）。" />

        <BpFlow
          label="离线异步摄取流水线"
          steps={[
            '无密钥受限子进程多格式解析',
            '保留标题树 / 页码 / 备注 / 表格',
            '后台队列跳过锁行 + 隔离令牌',
            '父块 ~1,500 字 + 子块 ~310 字',
            '跨块复写表头 + 事务维护全局 DF',
          ]}
        />
        <BpFlow
          label="在线四阶段纯只读检索"
          steps={[
            '1. 门控多轮指代改写（首轮 0 ms）',
            '2. 精确 Okapi BM25 ∥ 512d HNSW',
            '3. 文档级 MaxP RRF（k=20）',
            '4. Cross-Encoder 精排 + 阈值拒答',
            '5. 回表聚合 ≤3 互补父块',
          ]}
        />

        <p>
          整套管线围绕三项关键边界设计展开：
        </p>
        <ul>
          <li>
            <strong>确定性算法与模型调用的清晰分工</strong>：仅在多轮对话出现代词或省略（例如“它和前面那个方案比呢？”）时，门控才触发轻量改写，首轮独立提问 <strong>0 ms 直通</strong>；切块、BM25 打分、向量检索、<BpTerm id="rrf">RRF 融合</BpTerm>、<BpTerm id="cross-encoder">Cross-Encoder 精排</BpTerm>拒答与租户过滤全部由确定性管线与专用模型完成，不赌主对话大模型的自由发挥。
          </li>
          <li>
            <strong><BpTerm id="parent-child-chunking">父子切块（Small-to-Big）</BpTerm>与跨块表头复写</strong>：单块切到 1,500 字会稀释向量语义、模糊精排焦点；切到 310 字又会把跨块表格截断成失去列名的孤立数字。索引构建阶段按约 310 字与 15% 句界重叠切分子块供召回，遇到跨块 Markdown 表格时自动把首行表头复写进每一个子块；命中后再回表聚合所属约 1,500 字父块（同文档最多取 3 个互补父块）送入上下文。
          </li>
          <li>
            <strong><BpTerm id="hnsw">HNSW 索引</BpTerm>松弛序迭代扫描根治多租户空洞</strong>：多租户场景下，常规图索引先在全表搜出固定数量近邻再按工作空间过滤；一旦目标租户文档较少而其他租户文档极多，后过滤极易返回空集。升级 <code>pgvector 0.8+</code> 并开启松弛序迭代扫描（<code>ef_search=80</code>）后，索引在过滤数量不足时自动沿图扩展，彻底消除稀疏租户召回塌陷。
          </li>
        </ul>
      </BpSection>

      <BpSection number="03" title="技术选型对比：单机 PG16 底座与宽松协议多格式解析">
        <p>
          在本地优先与商用合规双重约束下，RAG v2 对检索策略、词法引擎、向量底座与文档解析栈做了明确取舍：
        </p>
        <BpTable
          headers={['决策维度', '备选方案对比', 'v2 最终选择', '放弃的能力 / 真实代价']}
          rows={[
            [
              '检索策略',
              '纯 BM25 vs 纯稠密向量 vs 混合 RRF vs 混合 + Cross-Encoder',
              '精确 Okapi BM25（k1=1.2, b=0.75）∥ 512d bge-small-zh-v1.5 HNSW + 文档级 MaxP RRF(k=20) + bge-reranker-base 精排',
              '纯 BM25 几乎不拒答（超纲空引 0.1111）；纯向量对精确术语与表格偏弱（Recall@5 0.6585）；加本地 CPU 精排虽换来 100% 拒答，代价是延迟飙至 ~3.4s',
            ],
            [
              '词法实现',
              'PG 内置 ts_rank_cd vs 独立 Elasticsearch vs PG 自维护全局 DF',
              'PG 倒排粗筛 + 事务增量维护工作空间统计量与词项文档频次，按标准公式计算 Okapi BM25',
              '省去独立搜索集群与双写一致性债；代价是写入必须事务更新频次表，仅面向中小规模知识库',
            ],
            [
              '向量底座',
              '独立向量库（Milvus / Qdrant）vs PostgreSQL pgvector HNSW',
              'pgvector 0.8+ HNSW（m=16, ef_construction=64, ef_search=80，开启迭代扫描）',
              '放弃十亿级分布式向量扩展，换来文档权限、工作区删除、父子块与向量在同一 ACID 事务内零漂移',
            ],
            [
              '文档解析',
              'PyMuPDF (fitz) vs 100% 宽松协议组合（pdfplumber + pypdfium2 + RapidOCR + MarkItDown）',
              '纯宽松协议组合（MIT / Apache-2.0 / BSD）运行于无密钥受限子进程',
              '放弃 C 级极速解析，换来零 AGPL 传染风险，以及扫描件 OCR、PPTX 演讲者备注与双栏表格统一结构化',
            ],
          ]}
        />

        <BpDeepDive
          title="展开工程实现明细 · 9 格式受限解析、精确 BM25 标定与双态调试脱敏"
          subtitle="包含受限子进程安全边界、开发集阈值标定常数及跨角色权限隔离机制"
        >
          <ul>
            <li>
              <strong>绝不信任外部文件的多格式解析沙箱</strong>：所有上传材料在无环境变量密钥的受限子进程内解析，强制施加 50 MB 体积上限、300 页页数上限、50 万字符截断上限与 ZIP 压缩膨胀比闸门。PDF 通过 <code>pdfplumber</code> 按字号层级还原标题树、重排双栏文本并抽取 GFM 表格，扫描页自动回退至 <code>pypdfium2</code> 150 DPI 栅格化与 <code>RapidOCR</code>；PPTX 同步抽取正文、表格与演讲者备注；代码文件按抽象语法树（AST）符号边界切分，全格式保留页码、幻灯片编号、工作表名与行号定位锚点。
            </li>
            <li>
              <strong>关系库内精确 Okapi BM25 与开发集门控常数</strong>：检索阶段先由倒排索引快速圈定候选子块，再联合事务维护的工作空间文档总数、平均长度与精确词项文档频次执行标准 Robertson-Walker 公式打分（<code>k1=1.2</code>、<code>b=0.75</code>），与 512 维 HNSW 结果做文档级最大段落 <code>RRF(k=20)</code> 融合。精排 Sigmoid 阈值严格仅在 40 题隔离开发集标定（保留下限 <code>0.018</code>、可答下限 <code>0.20</code>），盲测集全程零触碰。
            </li>
            <li>
              <strong>普通用户零黑话，开发者调试全透视</strong>：常规阅读接口由后端剥离全部内部调试字段，前台只呈现干净原文与高亮定位；仅当请求携带站点所有者签发的 <code>HMAC-SHA256</code> 开发者令牌且访问本人所属工作空间时，才解锁深色调试抽屉，逐阶展示改写前后提问以及词法、向量、融合、精排四路原始分数与拒答判定。
            </li>
          </ul>
        </BpDeepDive>
      </BpSection>

      <BpSection number="04" title="实测结果：160 篇跨领域真语料五阶消融与反直觉发现">
        <p>
          评测在禁外网环境下灌入 <strong>160 篇跨领域真实文档</strong>——含 55 篇 Markdown、26 篇 DOCX、25 篇 PDF、25 篇 PPTX、25 篇 XLSX 以及 HTML、Jupyter Notebook、CSV 与 Python 源码，共切分出 <strong>1,030 个父块与 2,028 个子块</strong>，外加 3 篇跨租户诱饵文档，覆盖 PostgreSQL、Redis、Kafka、Raft、K8s、vLLM、产品需求文档与金融风控等主题。40 题开发集校准阈值，<strong>100 题六分层盲测集</strong>锁定 SHA-256 指纹单次出分：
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
          此外，完整管线在否定对立题上取得 <strong><code>0.9022</code> MRR</strong>，3 篇跨租户诱饵文档实现 <strong><code>0</code> 泄漏</strong>，端到端 P95 延迟为 <strong><code>9.11s</code></strong>。五阶数据揭示了三条极具实战意义的反直觉规律：
        </p>
        <ol>
          <li>
            <strong>不加精排的等权混合 RRF 反而比单路 BM25 低（<code>0.7805</code> vs <code>0.8659</code>）</strong>：单路稠密向量在精确技术术语与表格上 Recall@5 仅 <code>0.6585</code>，直接等权倒数融合会把语义沾边但细节错位的文档抬进前五。混合召回的作用是扩全候选池，必须配合交叉精排（或后续 RAG v3 的加权融合校准）才能反超单路。
          </li>
          <li>
            <strong>超纲拒答能力几乎完全由交叉精排阈值托底</strong>：面对资料库中完全不存在的 18 道纯中文专有超纲题，单路 BM25 与纯向量照样会硬凑前 K 条结果，空引精确率分别只有 <code>0.1111</code> 与 <code>0.0000</code>；引入开发集标定的精排 Sigmoid 门控后，拒答精确率跃升至 <strong><code>1.0000</code>（18/18 零误引）</strong>。
          </li>
          <li>
            <strong>缺少多轮改写时，交叉精排会误杀指代追问（<code>0.8333</code> → <code>0.5833</code>）</strong>：第二轮提问如“那它在网络分区时怎么处理？”脱离主语送入交叉编码器得分极低，直接撞上拒答线；叠加门控指代改写补齐主语后，多轮 Recall@12 反弹至 <strong><code>0.9167</code></strong>。
          </li>
        </ol>

        <BpDeepDive
          title="展开生产踩坑实录 · 标识符硬归零与热路径 8 秒超时死循环"
          subtitle="除初代假满分之外，线上线下排查出的两处高隐蔽度检索缺陷"
        >
          <ul>
            <li>
              <strong>未引号标识符一刀切归零</strong>：旧版代码检索将提问里任意带驼峰或下划线的英文词当作必须精确匹配的硬条件，细微拼写或大小写偏差即令整份文件归零。重构后拆分为“显式引号精确标识符”与“软性标识符高权重加分”，并将面经与笔记的全表内存扫描下推到数据库索引，池化 Recall@5 从 <code>83.3%</code> 提升至 <code>86.1%</code>。
            </li>
            <li>
              <strong>热路径串行 CPU 向量化引发 100% 8 秒超时死循环</strong>：部署至云主机后，内置 243 道题库从未预热向量，首次检索在查询热路径内串行计算 243 次 CPU ONNX 嵌入，每次稳定撞上 8 秒超时触发整事务回滚，下一次请求再原样重算陷入死循环。改为单次批量向量化与启动后 3 秒后台非阻塞预热后，题库检索 P50 骤降至 <code>918 ms</code>（完整定位过程见{' '}
              <Link to="/blog/careerpilot-rsi-self-improvement-flywheel">离线自进化飞轮复盘</Link>）。
            </li>
          </ul>
        </BpDeepDive>
      </BpSection>

      <BpSection number="05" title="代价清单、演进动因与结语">
        <BpQuote tone="bad">
          <strong>v2 亲手测出的最残酷数字，正是它被下一代取代的原因：</strong>全链路 P50 <code>3.98 秒</code> 中，有超过 <code>3.2 秒</code> 烧在本地 CPU 跑 Cross-Encoder，P95 更攀升至 <code>9.11 秒</code>；同时等权混合在弱向量拖累下埋下的隐患，也在跨语料扩大后进一步暴露。
        </BpQuote>

        <BpBoundary title="代价清单 · v2 留下的三项缺口与向 RAG v3 的演进">
          <ul>
            <li>
              <strong>本地 CPU 精排成为绝对延迟瓶颈</strong>：在无 GPU 的小核云主机上，本地 ONNX 交叉精排导致 <code>3.43s–3.98s</code> P50 与 <code>9.11s</code> P95 延迟。为此后续先抽象了远端 HTTP 嵌入与精排提供方（支持 <code>Qwen3-Embedding-0.6B</code> / <code>bge-reranker-v2-m3</code> 及显式空精排降级防护），并最终推动引擎全面升级为{' '}
              <Link to="/blog/interviewbuddy-rag-v3-ablation-and-production-architecture">
                RAG v3 加权融合与云地双轨架构
              </Link>
              （将端到端精排压至 0.54 秒、Recall@5 推至 97.5%）。
            </li>
            <li>
              <strong>表格与幻灯片仍有 13.3% 漏召回</strong>：完整管线在表格与幻灯片切片上的 Recall@12 为 <code>0.8667</code>，低于单路 BM25 的 <code>1.0</code>——跨页复杂合并单元格在精排阶段仍偶发被正文长段挤出前排。
            </li>
            <li>
              <strong>底座规模复核条件</strong>：当单工作区子块突破 50 万或跨文档多跳推理成为高频刚需时，再评估独立向量引擎或轻量图检索，现阶段单机 PostgreSQL 16 事务一致性仍是性价比最优解。
            </li>
          </ul>
        </BpBoundary>

        <p className="bp-em">
          一份诚实暴露 3.98 秒瓶颈的 0.878 盲测消融表，比十份自导自演的 0.99 满分报告更有工程价值。
        </p>
      </BpSection>
    </div>
  )
}
