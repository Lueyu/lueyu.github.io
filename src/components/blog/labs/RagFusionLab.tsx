import { useState } from 'react'

export type RagStrategyId = 'bm25' | 'naive-hybrid' | 'calibrated-rrf'
export type RagQueryArchetypeId = 'exact' | 'colloquial' | 'ood'
export type RagCandidateTone = 'hit' | 'neutral' | 'miss' | 'partial'

export interface RagRankedCandidate {
  id: string
  rankLabel: string
  title: string
  snippet: string
  channelTrace: string
  verdictBadge: string
  tone: RagCandidateTone
}

export interface RagKpiReadout {
  label: string
  value: string
  tone: 'green' | 'blue' | 'coral'
}

export interface RagFusionSimResult {
  strategyId: RagStrategyId
  strategyLabel: string
  archetypeId: RagQueryArchetypeId
  archetypeLabel: string
  sampleQuery: string
  stateTag: string
  stateTone: 'green' | 'blue' | 'coral'
  candidates: RagRankedCandidate[]
  kpis: [RagKpiReadout, RagKpiReadout, RagKpiReadout, RagKpiReadout]
  takeaway: string
}

export const RAG_STRATEGY_OPTIONS: ReadonlyArray<{
  id: RagStrategyId
  label: string
  activeTone: 'blue' | 'coral' | 'green'
}> = [
  { id: 'bm25', label: '仅词法 BM25', activeTone: 'blue' },
  { id: 'naive-hybrid', label: '旧弱向量 1:1 均权混合', activeTone: 'coral' },
  { id: 'calibrated-rrf', label: '校准加权 RRF + 云端精排', activeTone: 'green' },
]

export const RAG_ARCHETYPE_OPTIONS: ReadonlyArray<{
  id: RagQueryArchetypeId
  label: string
}> = [
  { id: 'exact', label: '精确术语检索' },
  { id: 'colloquial', label: '零词面重叠口语' },
  { id: 'ood', label: '超纲拒答陷阱' },
]

const ARCHETYPE_QUERIES: Record<RagQueryArchetypeId, { label: string; query: string }> = {
  exact: {
    label: '精确术语检索',
    query: 'pgvector 中 hnsw.ef_search 调大后，召回与查询延迟怎么权衡？',
  },
  colloquial: {
    label: '零词面重叠口语',
    query: '为什么加了轻量向量一起搜，反而把原本排第一的正确答案挤掉了？',
  },
  ood: {
    label: '超纲拒答陷阱',
    query: 'PostgreSQL 19 量子随机向量索引参数如何配置？',
  },
}

const SCENARIO_MATRIX: Record<
  RagStrategyId,
  Record<RagQueryArchetypeId, Omit<RagFusionSimResult, 'strategyId' | 'strategyLabel' | 'archetypeId' | 'archetypeLabel' | 'sampleQuery'>>
> = {
  bm25: {
    exact: {
      stateTag: '词法精准直出 · 11.4 ms',
      stateTone: 'green',
      candidates: [
        {
          id: 'b-e-1',
          rankLabel: '#1',
          title: 'pgvector HNSW 索引参数手册 · ef_search 调优段',
          snippet: 'hnsw.ef_search 控制检索候选队列深度，调大可抬升召回率并线性增加单次查询耗时。',
          channelTrace: 'BM25 分 14.8 · IDF 覆盖率 0.78',
          verdictBadge: '黄金证据命中',
          tone: 'hit',
        },
        {
          id: 'b-e-2',
          rankLabel: '#2',
          title: '向量索引选型对比 · IVFFlat vs HNSW',
          snippet: '在万级至百万级规模下，HNSW 免训练且查询更稳，但内存占用显著高于 IVFFlat。',
          channelTrace: 'BM25 分 8.4 · IDF 覆盖率 0.51',
          verdictBadge: '相关补充',
          tone: 'neutral',
        },
        {
          id: 'b-e-3',
          rankLabel: '#3',
          title: 'PostgreSQL 查询计划与索引扫描调优',
          snippet: '通过执行计划核查索引命中情况，避免过滤条件失效退化为顺序扫描。',
          channelTrace: 'BM25 分 4.9 · IDF 覆盖率 0.34',
          verdictBadge: '泛相关',
          tone: 'partial',
        },
      ],
      kpis: [
        { label: '本地双门控 Recall@5', value: '82.5%', tone: 'blue' },
        { label: '无门控纯 BM25 基线', value: '88.75%', tone: 'green' },
        { label: '本地门控 P50 延迟', value: '11.4 ms', tone: 'green' },
        { label: '超纲拒答（IDF 双门控）', value: '85.0%', tone: 'blue' },
      ],
      takeaway:
        '精确参数与专有名词是 BM25 的主场：不依赖任何外部模型即可 11.4 ms 精准登顶（旧 v2 无门控 89.0% / 新 100 题无门控 88.75%，开启本地 IDF 双门控换取 85.0% 超纲拒答后整体召回为 82.5%）。',
    },
    colloquial: {
      stateTag: '零词面重叠 · 词法漏召',
      stateTone: 'coral',
      candidates: [
        {
          id: 'b-c-1',
          rankLabel: '#1',
          title: '知识库向量维度与存储空间估算',
          snippet: '仅命中“向量”“搜”等高频泛词，正文讲的是存储体积而非排序坍塌原因。',
          channelTrace: 'BM25 分 2.4 · 仅撞高频泛词',
          verdictBadge: '词面误撞',
          tone: 'miss',
        },
        {
          id: 'b-c-2',
          rankLabel: '#2',
          title: '本地轻量模型内存占用排查清单',
          snippet: '命中“轻量”“向量”，与“两路等权融合导致强路被拉低”毫无因果关系。',
          channelTrace: 'BM25 分 2.1 · IDF 覆盖率 0.19',
          verdictBadge: '词面误撞',
          tone: 'miss',
        },
        {
          id: 'b-c-3',
          rankLabel: '未入前 5',
          title: '混合检索消融笔记 · RRF 倒数排名融合与权重失衡',
          snippet: '正文使用“RRF”“倒数排名融合”“两路能力不对称”等专业术语，与口语问法零词面重叠。',
          channelTrace: 'BM25 得分 0.0 · 彻底漏检',
          verdictBadge: '黄金证据漏召',
          tone: 'miss',
        },
      ],
      kpis: [
        { label: '盲测整体 Recall@5', value: '82.5%', tone: 'blue' },
        { label: '口语改写（20 题）', value: '40.0%', tone: 'coral' },
        { label: '本地门控 P50 延迟', value: '11.4 ms', tone: 'green' },
        { label: '正样本误拒率', value: '13.75%', tone: 'coral' },
      ],
      takeaway:
        '遇到零词面重叠的口语改写，词法引擎触及物理天花板（口语集仅 40.0% 召回）：正文写“RRF 权重失衡”，问法说“排第一被挤掉”，BM25 根本无法建立跨表达关联。',
    },
    ood: {
      stateTag: 'IDF 双门控拦截 · 85% 守门',
      stateTone: 'blue',
      candidates: [
        {
          id: 'b-o-1',
          rankLabel: '已拦截',
          title: 'pgvector 索引基础配置文档',
          snippet: '虽命中“PostgreSQL”“向量索引”“参数”，但核心稀缺词“量子随机”文档频率全零。',
          channelTrace: 'BM25 3.1 · IDF 覆盖率 0.17 < 0.22',
          verdictBadge: '双门控拒答',
          tone: 'hit',
        },
        {
          id: 'b-o-2',
          rankLabel: '已拦截',
          title: 'PostgreSQL 16 连接池与内存参数',
          snippet: '仅命中公共词项，稀缺词覆盖度未达 DEV 校准线，阻止噪声进入生成上下文。',
          channelTrace: 'BM25 2.0 < 2.2 · 判定超纲',
          verdictBadge: '双门控拒答',
          tone: 'hit',
        },
        {
          id: 'b-o-3',
          rankLabel: '对照参考',
          title: '未加双门控的原始 BM25 行为',
          snippet: '原始 BM25 缺乏绝对及格线，只要撞中“PostgreSQL”就会硬吐文档，超纲拒答率为 0%。',
          channelTrace: '无门控对照 · OOD 0/20',
          verdictBadge: '风险警示',
          tone: 'miss',
        },
      ],
      kpis: [
        { label: '本地 IDF 双门控拒答', value: '85.0%', tone: 'green' },
        { label: '无门控纯 BM25 拒答', value: '0.0%', tone: 'coral' },
        { label: '本地门控 P50 延迟', value: '11.4 ms', tone: 'green' },
        { label: '本地零模型额外开销', value: '¥0', tone: 'green' },
      ],
      takeaway:
        '纯 BM25 本身没有绝对及格线（超纲拒答 0%）；叠加 DEV 校准的 BM25 ≥ 2.2 且 IDF 稀缺词覆盖率 ≥ 0.22 双门控后，本地零成本模式可将超纲拦截拉升至 85.0%（17/20）。',
    },
  },
  'naive-hybrid': {
    exact: {
      stateTag: '弱向量 1:1 拖垮强 BM25 · -18.3 pp',
      stateTone: 'coral',
      candidates: [
        {
          id: 'n-e-1',
          rankLabel: '#1',
          title: '通用语义检索调优综述（泛化噪声）',
          snippet: '轻量小向量难以辨别英文参数名，将语义笼统的综述误排到向量第 1 名，借 1:1 等权反超。',
          channelTrace: 'BM25 #14 + 弱向量 #1 → 1:1 误抬 #1',
          verdictBadge: '弱路噪声上位',
          tone: 'miss',
        },
        {
          id: 'n-e-2',
          rankLabel: '#2',
          title: '数据库高并发延迟排查通识',
          snippet: '在中游词法与弱向量中均拿到靠前伪高分，进一步挤占 Top-5 名额。',
          channelTrace: 'BM25 #8 + 弱向量 #3 → 1:1 排 #2',
          verdictBadge: '噪声挤占',
          tone: 'miss',
        },
        {
          id: 'n-e-3',
          rankLabel: '跌至 #6',
          title: 'pgvector HNSW 索引参数手册 · ef_search 调优段',
          snippet: 'BM25 原本稳排 #1 的精确技术文档，被 52.4% 水准的弱向量扔到第 48 名，1:1 平均后跌出前 5。',
          channelTrace: 'BM25 #1 + 弱向量 #48 → 跌出 Top-5',
          verdictBadge: '黄金证据被挤出',
          tone: 'miss',
        },
      ],
      kpis: [
        { label: '旧版 1:1 混合 Recall@5', value: '70.7%', tone: 'coral' },
        { label: '对比纯 BM25 变化', value: '-18.3 pp', tone: 'coral' },
        { label: '旧弱向量单路召回', value: '52.4%', tone: 'coral' },
        { label: '加本地 CPU 精排延迟', value: '10.4 s', tone: 'coral' },
      ],
      takeaway:
        '为什么 1:1 均权融合会“帮倒忙”：52.4% 水准的弱向量拿到与 89.0% BM25 相等的投票权，把精确术语黄金文档拉出 Top-5（整体召回暴跌至 70.7%）；补本地 CPU 精排虽能救排位，延迟却失控到 10.4 秒。',
    },
    colloquial: {
      stateTag: '弱向量语义不足 · 上限受困',
      stateTone: 'coral',
      candidates: [
        {
          id: 'n-c-1',
          rankLabel: '#1',
          title: '本地轻量向量模型部署说明',
          snippet: '小向量仅捕捉到表层“向量”“轻量”共现，未能理解“等权投票稀释强路”的因果语义。',
          channelTrace: 'BM25 #2 + 弱向量 #2 → 噪声稳居 #1',
          verdictBadge: '表层误匹配',
          tone: 'miss',
        },
        {
          id: 'n-c-2',
          rankLabel: '#2',
          title: '倒排索引与词频统计原理',
          snippet: '中英混排与隐喻表达在小模型空间发生坍缩，相关但不回答核心痛点。',
          channelTrace: 'BM25 #6 + 弱向量 #4 → 泛相关',
          verdictBadge: '偏题候选',
          tone: 'neutral',
        },
        {
          id: 'n-c-3',
          rankLabel: '跌至 #9',
          title: '混合检索消融笔记 · RRF 倒数排名融合与权重失衡',
          snippet: 'BM25 零命中且弱向量语义理解力不足，1:1 均权无法将其顶进前 5 候选。',
          channelTrace: 'BM25 未命中 + 弱向量 #12 → 掉出前 5',
          verdictBadge: '口语召回失败',
          tone: 'miss',
        },
      ],
      kpis: [
        { label: '旧版 1:1 混合 Recall@5', value: '70.7%', tone: 'coral' },
        { label: '弱基线 / Plan A 口语', value: '52.4% / 65%', tone: 'coral' },
        { label: '无精排 / CPU 精排 P50', value: '481 ms / 10.4 s', tone: 'coral' },
        { label: '旧版 MRR 排位质量', value: '0.6194', tone: 'coral' },
      ],
      takeaway:
        '口语零重叠题最考验底座语义宽度：弱小向量不仅在术语题上拖累 BM25，在口语改写题上同样力不从心（即便换用 0.6B 的 Plan A 也仅 65.0%，且等权融合还会被空手而归的词法路拖后腿）。',
    },
    ood: {
      stateTag: '无精排 0% 拒答 · CPU 精排 10.4 s',
      stateTone: 'coral',
      candidates: [
        {
          id: 'n-o-1',
          rankLabel: '#1（放行）',
          title: 'pgvector 索引基础配置文档',
          snippet: '双塔余弦相似度只有相对距离、没有绝对及格线，总能挑出空间上“相对最近”的一篇硬塞给模型。',
          channelTrace: 'BM25 #1 + 弱向量 #2 → 无阈值放行',
          verdictBadge: '超纲穿透风险',
          tone: 'miss',
        },
        {
          id: 'n-o-2',
          rankLabel: '#2（放行）',
          title: 'PostgreSQL 16 性能参数清单',
          snippet: '1:1 RRF 仅融合相对名次，彻底抹去绝对置信度，18 道超纲题无精排时 0/18 拦不住。',
          channelTrace: 'RRF 分数无绝对语义下界',
          verdictBadge: '假阳性放行',
          tone: 'miss',
        },
        {
          id: 'n-o-3',
          rankLabel: 'CPU 精排代价',
          title: '旧版串行 40 块本地 CPU ONNX 精排',
          snippet: '虽能将 18 道超纲题 100% 拦下，但单机 CPU 串行跑 40 次前向推理把延迟拉爆到 10.4 s（P95 17.2 s，无改写版长尾达 29.4 s）。',
          channelTrace: 'OOD 100% · P50 10,426 ms',
          verdictBadge: '延迟不可用',
          tone: 'miss',
        },
      ],
      kpis: [
        { label: '无精排 1:1 超纲拒答', value: '0.0%', tone: 'coral' },
        { label: '加 CPU 精排超纲拒答', value: '100.0%', tone: 'blue' },
        { label: '本地 CPU 精排 P50', value: '10.4 s', tone: 'coral' },
        { label: '本地 CPU 精排 P95', value: '17.2–29.4 s', tone: 'coral' },
      ],
      takeaway:
        '仅靠 RRF 名次融合无法判断“库里到底有没有”（超纲拒答 0%）；旧版硬在 2C2G CPU 上串行精排 40 块虽拿到 100% 拒答，却付出 10.4 秒中位卡顿的不可接受代价。',
    },
  },
  'calibrated-rrf': {
    exact: {
      stateTag: '0.35:0.65 加权 + Top-12 云精排 · 0.54 s',
      stateTone: 'green',
      candidates: [
        {
          id: 'c-e-1',
          rankLabel: '#1',
          title: 'pgvector HNSW 索引参数手册 · ef_search 调优段',
          snippet: 'BM25 与 Qwen3-4B 512d MRL 双路齐中第 1，k=20 放大头部优势后由 Qwen3-Reranker-4B 以 0.96 绝对分锁死首位。',
          channelTrace: 'BM25 #1 · 4B 向量 #1 · 精排 0.96',
          verdictBadge: '黄金证据登顶',
          tone: 'hit',
        },
        {
          id: 'c-e-2',
          rankLabel: '#2',
          title: '向量索引选型对比 · IVFFlat vs HNSW',
          snippet: '经父子切块回溯 900-token 完整父章节，既保留参数表又补齐延迟/内存权衡上下文。',
          channelTrace: 'BM25 #2 · 4B 向量 #2 · 精排 0.81',
          verdictBadge: '完整父块支撑',
          tone: 'neutral',
        },
        {
          id: 'c-e-3',
          rankLabel: '已筛除',
          title: '通用语义检索调优综述（泛化噪声）',
          snippet: 'Cross-Encoder 逐字交叉注意力直接识破其未提及 hnsw.ef_search，绝对相关分落至 0.14 被剔除。',
          channelTrace: '精排 0.14 < 0.50 及格线',
          verdictBadge: '精排精准过滤',
          tone: 'partial',
        },
      ],
      kpis: [
        { label: '盲测整体 Recall@5', value: '97.5%', tone: 'green' },
        { label: '盲测 MRR 排位质量', value: '0.9688', tone: 'green' },
        { label: '云端精排 P50 延迟', value: '0.54 s', tone: 'blue' },
        { label: '正样本误拒率', value: '1.25%', tone: 'green' },
      ],
      takeaway:
        '强向量（Qwen3-4B 512d MRL）+ 校准加权 RRF（0.35:0.65, k=20）确保 100% Recall@12 稳进 Top-12 精排池，再由云端 GPU Cross-Encoder 以 0.54 秒压降 19.3× 延迟并定序至 MRR 0.9688。',
    },
    colloquial: {
      stateTag: '口语改写 65% → 95.0% · +30 pp 跃升',
      stateTone: 'green',
      candidates: [
        {
          id: 'c-c-1',
          rankLabel: '#1',
          title: '混合检索消融笔记 · RRF 倒数排名融合与权重失衡',
          snippet: '即便 BM25 零命中，0.65 强向量权重配合 k=20 仍稳稳把 4B 向量 #1 送入 Top-12，精排交叉比对打出 0.94 高分锁定首位。',
          channelTrace: 'BM25 未命中 · 4B 向量 #1 · 精排 0.94',
          verdictBadge: '零重叠精准命中',
          tone: 'hit',
        },
        {
          id: 'c-c-2',
          rankLabel: '#2',
          title: 'DEV 隔离网格搜索 · 静态 0.35:0.65 与动态权衡',
          snippet: '解释为何两路能力不对称时放弃 1:1 均权，为回答补齐完整实验证据链。',
          channelTrace: '4B 向量 #2 · 精排 0.79 · 父块回传',
          verdictBadge: '证据补全',
          tone: 'neutral',
        },
        {
          id: 'c-c-3',
          rankLabel: '已筛除',
          title: '知识库向量维度与存储空间估算',
          snippet: '虽然词面撞中“向量”，但 Cross-Encoder 逐字比对后确认与排序下降无关（0.18）直接淘汰。',
          channelTrace: 'BM25 #1 · 精排 0.18 < 0.50',
          verdictBadge: '词面假阳性拦截',
          tone: 'partial',
        },
      ],
      kpis: [
        { label: '盲测整体 Recall@5', value: '97.5%', tone: 'green' },
        { label: '口语改写（20 题）', value: '95.0%', tone: 'green' },
        { label: '云端精排 P50 延迟', value: '0.54 s', tone: 'blue' },
        { label: 'RRF 粗排 Recall@12', value: '100.0%', tone: 'green' },
      ],
      takeaway:
        '为什么 0.35:0.65（k=20）胜过 1:1：零词面重叠口语题里 BM25 贡献为 0，唯有将强向量权重提至 0.65 才能保住 Recall@12 = 100% 进入精排池，使口语命中率由 Plan A 的 65.0% 跃升至 95.0%（19/20）。',
    },
    ood: {
      stateTag: '精排门控 + 严格 Grounding 纵深 100% 拒答',
      stateTone: 'green',
      candidates: [
        {
          id: 'c-o-1',
          rankLabel: '第一道拦截',
          title: 'pgvector 索引基础配置文档',
          snippet: 'Cross-Encoder 逐字核对“量子随机向量索引”，给出绝对相关概率 0.12（远低于 0.50 门控线），直接拦截 65% 超纲题。',
          channelTrace: '精排 0.12 < τ = 0.50 → 检索拦截',
          verdictBadge: '精排门控拦截',
          tone: 'hit',
        },
        {
          id: 'c-o-2',
          rankLabel: '第二道兜底',
          title: '高词面伪装穿透样本（仅 4/10 题到达生成层）',
          snippet: '即便个别包含大量真实术语的陷阱穿透检索，严格 Grounding 契约约束主模型逐字核对父块后诚实拒答且零编造引用。',
          channelTrace: '异构 NLI 核验 · 4/4 诚实拒答',
          verdictBadge: '生成层兜底 100%',
          tone: 'hit',
        },
        {
          id: 'c-o-3',
          rankLabel: '终端输出',
          title: '“当前知识库未收录 PostgreSQL 19 量子随机向量索引相关记载。”',
          snippet: '30 题分层盲测（60 次真实远程调用，0 降级）实测忠实度 100.0%、超纲拒答 100.0%（10/10）。',
          channelTrace: 'Faithfulness 100% · Citation 98.53%',
          verdictBadge: '零幻觉交付',
          tone: 'neutral',
        },
      ],
      kpis: [
        { label: '端到端超纲拒答率', value: '100.0%', tone: 'green' },
        { label: '检索层 / 误拒控制', value: '65% / 1.25%', tone: 'blue' },
        { label: '云端精排 P50 延迟', value: '0.54 s', tone: 'blue' },
        { label: '异构 NLI 忠实度', value: '100.0%', tone: 'green' },
      ],
      takeaway:
        '精排阈值不盲目拉死以保住 1.25% 极低误拒（65% 检索直拦），剩余高词面伪装交由严格 Grounding 提示与父块核验兜底，端到端超纲诚实拒答率达到 100.0%（10/10）且延迟仅 0.54 秒。',
    },
  },
}

export function computeRagFusionSim(
  strategyId: RagStrategyId,
  archetypeId: RagQueryArchetypeId,
): RagFusionSimResult {
  const strategy =
    RAG_STRATEGY_OPTIONS.find((item) => item.id === strategyId) ?? RAG_STRATEGY_OPTIONS[2]
  const archetype = ARCHETYPE_QUERIES[archetypeId] ?? ARCHETYPE_QUERIES.colloquial
  const safeStrategyId: RagStrategyId = strategy.id
  const safeArchetypeId: RagQueryArchetypeId = ARCHETYPE_QUERIES[archetypeId]
    ? archetypeId
    : 'colloquial'
  const scenario = SCENARIO_MATRIX[safeStrategyId][safeArchetypeId]

  return {
    strategyId: safeStrategyId,
    strategyLabel: strategy.label,
    archetypeId: safeArchetypeId,
    archetypeLabel: archetype.label,
    sampleQuery: archetype.query,
    ...scenario,
  }
}

export function RagFusionLab() {
  const [strategyId, setStrategyId] = useState<RagStrategyId>('calibrated-rrf')
  const [archetypeId, setArchetypeId] = useState<RagQueryArchetypeId>('colloquial')

  const sim = computeRagFusionSim(strategyId, archetypeId)
  const stateTagTone =
    sim.stateTone === 'green' ? 'is-green' : sim.stateTone === 'blue' ? 'is-blue' : 'is-coral'

  return (
    <section className="br-lab-card" aria-label="混合检索加权融合与精排机制演示">
      <div className="br-lab-head">
        <div className="br-lab-heading">
          <h3 className="br-lab-title">交互微演示 · 基于 100 题盲测消融实测锚点的检索排位机制演示</h3>
          <p className="br-lab-subtitle">
            切换检索流水线策略与三类典型考题，直观看清为何旧版弱向量 1:1 混合会反拖 BM25 后腿，以及校准加权 RRF（0.35 : 0.65, k = 20）+ Top-12 云端精排如何同时赢下召回、口语理解与延迟。
          </p>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}
      >
        <div className="br-lab-switch" role="group" aria-label="检索策略切换">
          {RAG_STRATEGY_OPTIONS.map((option) => {
            const active = strategyId === option.id
            const activeClass =
              active && option.activeTone === 'coral'
                ? ' is-active is-coral'
                : active && option.activeTone === 'blue'
                  ? ' is-active is-blue'
                  : active
                    ? ' is-active'
                    : ''
            return (
              <button
                key={option.id}
                type="button"
                className={`br-lab-pill${activeClass}`}
                aria-pressed={active}
                onClick={() => setStrategyId(option.id)}
              >
                {option.label}
              </button>
            )
          })}
        </div>

        <div className="br-lab-switch" role="group" aria-label="查询题型切换">
          {RAG_ARCHETYPE_OPTIONS.map((option) => {
            const active = archetypeId === option.id
            return (
              <button
                key={option.id}
                type="button"
                className={`br-lab-pill${active ? ' is-active is-blue' : ''}`}
                aria-pressed={active}
                onClick={() => setArchetypeId(option.id)}
              >
                {option.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="br-lab-stage">
        <div className="br-lab-stage-head">
          <span>示例问句：{sim.sampleQuery}</span>
          <span className={`br-lab-state-tag ${stateTagTone}`}>{sim.stateTag}</span>
        </div>

        <div
          role="list"
          aria-label="候选文档排序与门控轨迹示意"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          {sim.candidates.map((item) => {
            const toneClass =
              item.tone === 'hit'
                ? 'is-hit'
                : item.tone === 'miss'
                  ? 'is-miss'
                  : item.tone === 'partial'
                    ? 'is-partial'
                    : 'is-neutral'
            return (
              <div
                key={item.id}
                role="listitem"
                className={`br-lab-zone ${toneClass}`}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '8px 14px',
                  textAlign: 'left',
                  padding: '11px 14px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '3px',
                    flex: '1 1 260px',
                    minWidth: 0,
                  }}
                >
                  <span className="br-lab-zone-name" style={{ color: 'var(--ink)' }}>
                    <span
                      style={{
                        fontFamily: 'var(--mono)',
                        marginRight: '8px',
                        color: 'inherit',
                        opacity: 0.88,
                      }}
                    >
                      {item.rankLabel}
                    </span>
                    {item.title}
                  </span>
                  <span
                    style={{
                      fontSize: '12.2px',
                      lineHeight: 1.5,
                      color: 'var(--muted)',
                      fontWeight: 400,
                    }}
                  >
                    {item.snippet}
                  </span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-end',
                    gap: '3px',
                    flex: '0 1 auto',
                    minWidth: 0,
                    maxWidth: '100%',
                  }}
                >
                  <span className="br-lab-zone-status" style={{ fontWeight: 600 }}>
                    {item.verdictBadge}
                  </span>
                  <span
                    className="br-lab-zone-status"
                    style={{ color: 'var(--subtle)', opacity: 1 }}
                  >
                    {item.channelTrace}
                  </span>
                </div>
              </div>
            )
          })}
        </div>

        <div className="br-lab-controls">
          <p className="br-lab-status-note" aria-live="polite">
            <strong>机制拆解：</strong>
            {sim.takeaway}
          </p>
        </div>

        <div className="br-lab-metrics" aria-live="polite">
          {sim.kpis.map((kpi) => {
            const readoutTone =
              kpi.tone === 'green'
                ? 'br-lab-readout-green'
                : kpi.tone === 'blue'
                  ? 'br-lab-readout-blue'
                  : 'br-lab-readout-coral'
            return (
              <div className="br-lab-metric" key={kpi.label}>
                <span className="br-lab-metric-label">{kpi.label}</span>
                <strong className={`br-lab-metric-value ${readoutTone}`}>{kpi.value}</strong>
              </div>
            )
          })}
        </div>
      </div>

      <p className="br-lab-footnote">
        基于 100 题盲测消融实测锚点的检索排位机制演示：锚定自第 02 / 04 / 06 节真实数据（旧 v2 无门控 BM25 89.0% / 新 100 题无门控 88.75% → 本地 IDF 双门控 82.5% / 11.4 ms / 85.0% 拒答；旧弱向量 1:1 混合 70.7% 与本地 CPU 精排 9.9–10.4 s；Plan D 校准 RRF + 云端精排 97.5% / 口语 65% → 95.0% / 0.54 s / 端到端 100% 拒答）。
      </p>
    </section>
  )
}

export default RagFusionLab
