import { Link } from 'react-router'
import { BpCode, BpFlow, BpQuote, BpSection, BpTable } from './bp'

export default function CareerPilotThreeTierMemory() {
  return (
    <div className="bp-article">
      <p>
        我曾在 InterviewBuddy 的聊天框里对它说：「我是王猎宇，我是这个系统的开发者。」结果打开记忆抽屉一看——<strong>0 条记录</strong>。更讽刺的是，点开 <code>GET /api/v1/memory</code> 源码，却发现这个本该只读的查询接口里悄悄藏着往数据库写考试记忆的副作用；而另一头负责给记忆补向量的 <code>ensure_memory_embeddings</code>，跑在只读 Session 里每次辛辛苦苦算完向量，事务一结束全数回滚。
      </p>
      <p>
        更糟的还在长对话里：24 轮模拟面试聊到一半，一旦上下文超预算被机械截断，前面用户明确交代过的目标岗位、技术栈限制和被排除方案直接蒸发，约束保留率跌到 <strong>16.67%</strong>。这篇记录我如何把短期上下文与跨会话长期记忆一起重构：落地「全局常驻 / 短期工作 / 长期语义」三层自主记忆、基于 PG16 HNSW 的开放域 NLI 冲突演化（C5 → A10 → C8 + PR #157），以及保护 KV-Cache 前缀的 <code>Pinned Facts</code> + 分代 <code>RollingSummary</code>（C2 → C9 + D6）。
      </p>

      <div className="bp-summary">
        <strong>真模型 + 真实 PG16 HNSW 盲测集上量到了什么</strong>
        <ul>
          <li>
            <strong>开放域提取与语义 NLI 冲突演化（C8，28 例跨行业真模型盲测）</strong>：事实抽取 <strong><code>16/16（100%）</code></strong>（闲聊零误提），512d <code>pgvector</code> HNSW Top-1 召回 <strong><code>100%</code></strong>，开放域 NLI 判定 <strong><code>12/12（100%）</code></strong>（<code>SUPERSEDE 5/5</code>、<code>NOOP 4/4</code>、<code>ADD 3/3</code>）。
          </li>
          <li>
            <strong>24 轮自然长对话不丢约束（C9，4 行业 × 24 轮 = 96 轮，58 次真调用）</strong>：紧预算（3,000 / 4,200 tokens）下活跃约束保留率从机械截断的 <code>16.67%（4/24）</code> 跳升至 <strong><code>100.0%（24/24）</code></strong>，中途反转旧约束 <code>4/4</code> 干净驱逐，Token 压缩比 <strong><code>2.62x</code>（省 61.77%）</strong>，同 Epoch 内前缀字节稳定率 <strong><code>100.0%（64/64）</code></strong>。
          </li>
          <li>
            <strong>三层自主记忆与一键回滚（PR #157）</strong>：<code>core</code>（≤500 tokens 常驻 system 保 KV-Cache 免裁剪）/ <code>short_term</code>（14 天 TTL，提及 ≥3 次自动晋升）/ <code>long_term</code>（512d HNSW + Cross-Encoder 三维排序），低风险偏好自主落盘 + <code>MemoryWritePill</code> 一键原子回滚，系统评测证据严格禁止聊天直写。
          </li>
          <li>
            <strong>诚实暴露的代价与兜底</strong>：28 次 Epoch 摘要中有 <code>3</code> 次（<code>quant_risk</code> epoch 4 与 <code>backend_arch</code> epoch 6/7）因格式波动回退到确定性摘要兜底；Epoch 压缩 P50 耗时 <code>6.63s</code>。
          </li>
        </ul>
      </div>

      <BpSection number="01" title="背景：记忆系统最容易踩的五个隐形地雷">
        <p>
          功能层一句话就能说完：Agent 要跨会话记住用户是谁、盯什么岗位、最近在攻克什么焦点，在几十轮长对话里不忘早期约束，并且当用户改变主意时自动更新旧记忆。但真正往深里做，我先后踩穿了五个地雷：
        </p>
        <ol>
          <li>
            <strong>只读接口偷写库</strong>：旧版 <code>GET /memory</code> 顺手调用 <code>capture_exam_completion_memory</code> 往数据库插记录，违反 HTTP 幂等性与只读查询纯洁性，并发刷新直接埋竞态。
          </li>
          <li>
            <strong>正则和 10 槽写死</strong>：早期只写了 5 条面试专用正则和 10 个固定槽位，用户自然说身份、长期偏好或跨行业背景时漏提率极高，槽位外的语义矛盾完全无法识别。
          </li>
          <li>
            <strong>死代码槽位与首当其冲被裁剪</strong>：原本 <code>channels.py</code> 里预留了 system 层的 <code>&lt;session_memory&gt;</code>，却一直是死代码；所有记忆全塞进 user 末轮的 <code>&lt;context_materials&gt;</code>，上下文一紧，最早被裁掉的竟然是用户的核心身份与约束。
          </li>
          <li>
            <strong>幽灵回填 Bug</strong>：查询热路径里的 <code>ensure_memory_embeddings</code> 在只读 Session 中执行 <code>UPDATE</code>，后面加了 <code>flush()</code> 又清空了 <code>session.dirty</code>，导致 <code>if sub.dirty: commit()</code> 静默跳过，每次查询都在白算向量然后回滚。
          </li>
          <li>
            <strong>每条记忆都弹审批卡片</strong>：最开始一刀切全走 HITL 卡片审批，结果用户聊一句「以后解释尽量给代码示例」也要点一次确认，摩擦大到没人愿意用。
          </li>
        </ol>
      </BpSection>

      <BpSection number="02" title="设计层：三层记忆分层 + 风险分级自治 + Epoch 分块长对话">
        <p>
          解决这些问题的关键，不是把所有东西都扔进一张向量表里「搜一搜」，而是按<strong>生命周期、裁剪优先级和污染风险</strong>把记忆彻底分层：
        </p>
        <BpTable
          headers={['记忆层', '存放什么（Taxonomy）', '注入位置与预算', '演化与淘汰规则']}
          rows={[
            [
              'Tier 1 · Global Core（全局常驻）',
              'Identity（身份）、StandingRule（长期原则）、核心 CareerGoal',
              '注入 system prompt <session_memory>，硬上限 <= 500 tokens',
              '永不随对话缩窗裁剪，且保持前缀稳定以保护 KV-Cache',
            ],
            [
              'Tier 2 · Short-Term（短期工作记忆）',
              'WorkingFocus（本周在准备的公司、在改的简历/项目焦点）',
              '按需注入活跃上下文',
              '默认 14 天 TTL 到期自动排除；mention_count >= 3 自动晋升为长期记忆',
            ],
            [
              'Tier 3 · Long-Term（长期语义记忆）',
              'EpisodicNote、LearningPreference、ProjectDecision、KnowledgeGapSignal',
              'PG16 512d HNSW 近邻召回 + Cross-Encoder × 重要度 × 半衰期时间衰减三维排序',
              '写事务同步落盘 embedding_512；支持语义 NLI 冲突替代与级联失效',
            ],
            [
              '会话内短期 · Pinned Facts + RollingSummary',
              '当前会话交代的约束、排除方案、已达成共识与早期轮次压缩',
              'Pinned Facts 永不裁剪；旧轮次按每 6 轮固定 Epoch 块增量摘要',
              '同 Epoch 内前 5 轮前缀字节 100% 恒定，避免每轮重写摘要击穿 KV-Cache',
            ],
          ]}
        />
        <p>
          对于「到底该自动写还是人工确认」，我划了<strong>风险分级边界</strong>：
        </p>
        <div className="bp-layers">
          <div className="bp-layer">
            <span className="bp-layer-name">
              用户偏好与身份类 <small>双引擎自主写入 · 透明可撤回</small>
            </span>
            <p><strong>引擎 1（回合内工具）</strong>：<code>memory_save / memory_update / memory_forget</code> 处理显式交代与纠正</p>
            <p><strong>引擎 2（回合后异步整合）</strong>：先过 0 成本纯疑问句门控，再由轻量 LLM 仲裁 <code>ADD / UPDATE / MERGE / FORGET / NOOP</code></p>
            <p>前端在回复下方挂轻量 <code>MemoryWritePill</code>，点一下 <code>POST /memory/{'{id}'}/rollback</code> 原子撤销并恢复被顶替的旧记忆</p>
          </div>
          <div className="bp-layer bp-layer-channel">
            <span className="bp-layer-name">
              系统实证与能力事实类 <small>严格受保护 · 禁止聊天自主写入</small>
            </span>
            <p><code>LearningObservation</code> / <code>ProjectUnderstanding</code> / <code>ProjectIssue</code> / <code>TaskCompletion</code></p>
            <p>只能由确定性考试评分钩子、固定源码快照分析或人工审核链路产出</p>
            <p>任何对话里的口头声明都无权覆盖真实作答与仓库静态观察，守住归因纯洁性</p>
          </div>
        </div>
      </BpSection>

      <BpSection number="03" title="技术对比：自建 PG HNSW vs Mem0/Zep，以及固定 Epoch vs 滚动重写">
        <p>
          在记忆架构选型上，我重点对比了三组方案：
        </p>
        <BpTable
          headers={['决策点', '主流备选方案', 'InterviewBuddy 的选择与理由', '放弃了什么 / 付出的代价']}
          rows={[
            [
              '长期记忆引擎',
              '外部记忆框架（Mem0 / Zep）vs 自建 PostgreSQL 16 + pgvector HNSW',
              '自建 PG16 memory_items + 512d HNSW + NLI Resolver',
              '放弃了开箱即用的图谱实体关系，换来 supersedes_id 原子顶替、级联失效（invalidate_memory_dependents）与一键回滚全在同一 ACID 事务内完成',
            ],
            [
              '冲突检测机制',
              '固定槽位键名覆盖（SINGLETON_SLOTS）vs 全量 LLM 扫所有历史 vs HNSW Top-K 召回 + 语义 NLI',
              '写入时用 512d HNSW 召回同工作区最相近 ACTIVE 记忆，交给结构化 NLI 判 ADD / SUPERSEDE / NOOP',
              '不再受限 10 个写死槽位，开放域都能识别「从冲刺算法转申 Agent 研发」这类语义替代；代价是回合后多 1 次 ~1.3s 异步 Flash 调用（不阻塞流式首字）',
            ],
            [
              '长对话压缩策略',
              '滑动窗口硬截断 vs 每轮全量重写摘要 vs Pinned Facts + 固定 6 轮 Epoch 块摘要',
              '结构化 Pinned Facts（UPSERT/SUPERSEDE/REMOVE）永不裁剪 + 每 6 轮固化一段不可变 Epoch 摘要',
              '滑窗会丢早期约束（保留率 16.67%）；每轮重写摘要每轮打碎 KV-Cache；固定 Epoch 代价是满 6 轮触发一次 ~6.6s 异步压缩，换来同 Epoch 内 100% 前缀稳定',
            ],
          ]}
        />
      </BpSection>

      <BpSection number="04" title="工程层：只读纯洁性、原子回滚与上下文溢出自愈（D6）">
        <p>
          具体到代码（<code>ai/memory/long_term/extractor.py</code>、<code>nli_resolver.py</code>、<code>ai/memory/short_term/rolling_summary.py</code> 与 <code>migrations/20261206_autonomous_3tier_memory.sql</code>），下面四条工程不变量把前面踩过的坑全部钉死：
        </p>
        <BpCode label="记忆写时落盘、原子回滚与溢出自愈关键契约">{`# 1. GET /memory 100% SQL 只读（单测断言 DML/DDL 语句数 == 0）
#    考试完成记忆提取彻底迁回 exams._finalize_exam / assessment_worker / learning_feedback 写钩子

# 2. 写事务同步持久化 embedding_512 + 原子冲突顶替
old_item.status = "SUPERSEDED"
old_item.freshness = "OUTDATED"
new_item.supersedes_id = old_item.id
invalidate_memory_dependents(session, old_item.id)  # 级联失效依赖旧记忆的下游衍生缓存

# 3. POST /memory/{id}/rollback 原子恢复
#    将误写的新记忆标 DISMISSED，若 supersedes_id 指向同 workspace 的 SUPERSEDED 旧记录，
#    同事务恢复旧记录为 ACTIVE + freshness='CURRENT'

# 4. D6 上下文超限精确识别与单次自愈（shrink_refit.py）
#    CONTEXT_LENGTH_MARKERS 将 HTTP/SSE 溢出归类为 LLM_CONTEXT_TOO_LONG（与普通 400 脱钩）
#    触发一次 compact_react_messages_for_retry 折叠工具观察与非固定历史再重拟合`}</BpCode>
        <p>
          同时，为了防止旧版「无绑定项目时把项目记忆漏召回」或「在纯概念查记忆工具里误泄项目私有记忆」两头翻车，我在 <code>turn_memory.py</code> 里明确区分了上下文门控：只有当前回合与用户项目相关且项目未归档、无歧义时，才召回 <code>ProjectUnderstanding</code> 与项目 dossier 摘要；且彻底清除了在只读会话里做 <code>flush()</code> 导致向量回填全回滚的缺陷。
        </p>
      </BpSection>

      <BpSection number="05" title="结果：跨行业 NLI 盲测（C8）与 96 轮长对话实测（C9）">
        <p>
          为彻底告别 v1 拿着贴合正则写的合成剧本跑出 <code>7/7</code> 的自证循环，我用覆盖产品、量化风控、前端、后端架构四个行业的自然对话重做了两套零正则诱饵盲测（回执 <code>docs/benchmarks/c8-memory-nli-20261207.json</code> 与 <code>c9-long-context-live-20261207.json</code>，全部跑在真实 <code>deepseek-v4-flash</code> + 隔离 PG16）：
        </p>
        <BpTable
          headers={['评测维度', '旧版基线（正则 / 机械截断）', '新版（真模型 + PG16 HNSW）', '延迟与消耗']}
          rows={[
            ['C8 开放域事实抽取（16 例）', '依赖 5 条固定句式正则，跨行业大量漏提', '16 / 16（100% 正例召回 + 100% 闲聊拒提）', 'P50 1,638.9 ms / P95 3,679.5 ms'],
            ['C8 PG HNSW 冲突近邻召回（12 例）', '仅限 10 个固定槽位字面匹配', 'Top-1 召回 100% / Top-5 召回 100%', '512d bge-small-zh-v1.5 持久化索引'],
            ['C8 开放域 NLI 冲突判定（12 例）', '无语义 NLI 能力', '12 / 12（SUPERSEDE 5/5, NOOP 4/4, ADD 3/3）', 'P50 1,324.9 ms / P95 1,508.2 ms'],
            ['C9 24 轮紧预算约束保留（3,000 / 4,200 tok）', '16.67%（4 / 24）', '100.0%（24 / 24，+83.33 pp）', '4 行业 × 24 轮 = 96 轮，58 次真调用'],
            ['C9 中途反转旧约束驱逐（4 处）', '旧约束残留在历史或与新约束冲突', '4 / 4（100% 干净驱逐）', 'Token 27,824 → 10,637（2.62x，省 61.77%）'],
            ['C9 同 Epoch 前缀字节稳定率', '每轮滑窗位移，前缀稳定性 0%', '64 / 64（100.0% 字节恒定）', '保护上游 Prefix KV-Cache 不被击穿'],
          ]}
        />
        <p>
          报告里同样保留了真实的工程不完美之处：在 28 次 Epoch 滚动摘要压缩里，有 <strong>3 次</strong>（<code>quant_risk</code> 第 4 轮 Epoch、<code>backend_arch</code> 第 6/7 轮 Epoch）模型结构化输出未达校验要求，系统按 fail-closed 原则自动降级到了确定性摘要兜底，虽然没有丢失任何 <code>Pinned Facts</code> 约束，但也说明 Epoch 摘要延迟（P50 <code>6.63s</code>、P95 <code>11.41s</code>）必须保持在异步或非阻塞边界内执行。
        </p>
      </BpSection>

      <BpSection number="06" title="代价清单与复核条件">
        <div className="bp-boundary">
          <p>
            <strong>1. 离线同类合并（C4）仍未开启：</strong> 目前已有 <code>SUPERSEDE</code> 单条替代和 14 天 TTL 淘汰，但高频使用几个月后产生的数十条相近零散长期记忆，尚未实现夜间离线定期归并（Consolidation），列在 <code>KNOWN_ISSUES.md</code> 冻结池按需开启。
          </p>
          <p>
            <strong>2. Epoch 压缩尾延迟较高：</strong> 实测 P95 <code>11.41s</code>，满 6 轮触发时如果同步卡在热路径会影响体感，工程上要求压缩任务在回合结束后异步预计算，下一轮直接读已固化的 Epoch 块。
          </p>
          <p>
            <strong>3. 复核条件：</strong> 当单用户长期记忆超过 5,000 条或需要跨多份项目文档做复杂关系推理时，再评估引入轻量实体图谱与离线周期归并。
          </p>
        </div>
      </BpSection>

      <BpSection number="07" title="反思：记忆系统的难点从来不是「存进去」，而是「忘得准、改得回、不污染」">
        <p>
          <strong>先治好写污染，再谈记忆召回率。</strong> 一条没经校验的幻觉记忆写进系统 Prompt，比完全没有记忆的破坏力大十倍——这就是为什么系统评测证据必须禁止对话直写，而用户偏好必须配一键原子回滚。
        </p>
        <p>
          <strong>记忆架构和 KV-Cache 是同一枚硬币的两面。</strong> 把 <code>core</code> 记忆固定放进 system、把长对话摘要按固定 Epoch 块冻结，才能在「不失忆」的同时不把上游缓存命中率打成 0。
        </p>
        <p>
          <strong>只读接口必须零写副作用。</strong> 任何顺手在 <code>GET</code> 里补写状态或回填向量的捷径，最后都会以并发 Bug 和静默回滚的方式连本带利还回来。
        </p>
        <p className="bp-em">
          真正好用的 Agent 记忆，不是把用户说过的每句话都塞进向量库，而是清楚什么该常驻、什么该过期、什么能改写，以及改错时一秒钟就能退回原样。
        </p>
      </BpSection>
    </div>
  )
}
