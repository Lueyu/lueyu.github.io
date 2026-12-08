import { Link } from 'react-router'
import { BpCode, BpFlow, BpQuote, BpSection, BpTable } from './bp'

export default function CareerPilotChat19Postmortem() {
  return (
    <div className="bp-article">
      <p>
        前面十篇写的都是怎么把架构、RAG、ReAct、记忆、评测和可观测性一块块立起来；但真正检验一套 Agent Harness 成色的，永远不是你精心挑出来的演示脚本，而是真实用户在线上给你连拍三条差评的那个晚上。
      </p>
      <p>
        12 月 7 日晚，生产 ECS 上的真实会话 <code>/chat/19</code>（基线 <code>de6c18b</code>）连续收到 3 条 <code>rating=&quot;down&quot;</code> 差评：上传面经截图被降级成 OCR 还自说自话开始讲题、完全不认识用户的项目、正文里漏出一大坨 <code>&lt;｜DSML｜tool_calls&gt;</code> 原始乱码、首字空白足足等了 <strong>60 秒</strong>。我没有图快贴几条正则胶布，而是连查生产库 10 张表、服务端日志和完整 Trace，顺藤摸瓜挖出 <strong>7 个域、23 处耦合隐疾</strong>，在 PR #179 和 PR #181（12 月 8 日）里按 M1–M6 六条架构不变量一次性根治并重验上线。
      </p>

      <div className="bp-summary">
        <strong>这次全链路尸检修掉了哪些跨层硬伤（修复前后实测对照）</strong>
        <ul>
          <li>
            <strong>可见正文乱码与裸围栏清零</strong>：新增跨 SSE chunk 状态机 <code>DsmlStreamFilter</code>，SSE / <code>working_messages</code> / DB / 复制 / 笔记全路径 <strong>0 泄漏</strong>；<code>blocks.py</code> 支持 <code>playbook</code> 别名、逐块容错与缩进剥离，不再向正文漏出原始 JSON 围栏。
          </li>
          <li>
            <strong>止住多轮 KV-Cache 断崖跌零</strong>：正常视觉工具续写轮不再盲切 <code>tool_choice=&quot;none&quot;</code>（仅硬预算强收敛轮使用），修补了 msg 66/70/72 <code>cache_hit_rate</code> 从 <code>95.08%</code> 断崖跌至 <code>30.5% / 0%</code> 的根因。
          </li>
          <li>
            <strong>工具规模砍掉 68%，拆穿假快照</strong>：纯概念问答从 <strong>34 个工具 / 19,261 tokens</strong> 精细门控裁剪到 <strong>11 个工具 / ~7.4k tokens</strong>；同时抓出并重写了此前谎报 <code>tool_schemas: 5 / total_tokens: 379</code> 的硬编码假快照。
          </li>
          <li>
            <strong>挖出三大隐蔽基础设施暗礁</strong>：SQLAlchemy <code>flush()</code> 清空 <code>session.dirty</code> 导致所有记忆向量回填静默全数回滚；<code>kimi-k3.1-pro</code> 选定覆盖被劫持回 DeepSeek 且误标 <code>vision=false</code> 退化 OCR；GitHub 逐目录 BFS 打爆 <code>403 rate limit</code> 改为单次 <code>?recursive=1</code> Git Trees API。
          </li>
        </ul>
      </div>

      <BpSection number="01" title="现场证据：三条用户原声差评与四轮消息尸检">
        <p>
          会话 <code>study_sessions.id = 19</code> 的真实配置是：目标岗位「AI Agent 应用开发工程师」，用户明确选定模型 <code>gateway::kimi-k3.1-pro</code>，上传了一张微信面经截图（提取出 8 道草稿题，第 1 题为「项目介绍和深挖」），随后连聊 4 轮。以下是生产库 <code>message_feedback</code> 里的用户原话：
        </p>
        <BpQuote tone="bad">
          <p>
            <strong>msg 66</strong>：「导入面经只是要识别图片的内容并导入问题，现在标记降级为 OCR，同时没有询问我导入后想要做什么事情，自说自话的开始解答。另外面经里面问介绍项目，现在也不知道我现在做的项目内容，不知道我的上下文。另外这三个视觉工具感觉用的很无厘头，不知道在干什么。」
          </p>
        </BpQuote>
        <BpQuote tone="bad">
          <p>
            <strong>msg 70</strong>：「出现了一堆乱码，然后也不知道在说什么」｜<strong>msg 72</strong>：「乱码 + TTFT 时间很长」
          </p>
        </BpQuote>
        <p>
          对照生产库 <code>study_messages</code>、<code>memory_items</code>、<code>projects</code>、<code>decision_records</code> 和 <code>rsi_online_evals</code> 逐条核对，每一句吐槽背后都不是孤立的小 Bug，而是多处架构裂纹叠在一起炸出来的：
        </p>
        <BpTable
          headers={['消息轮次', '线上实测现象（DB / Trace 铁证）', '剥出来的底层根因']}
          rows={[
            [
              'msg 65 / 66（导入截图）',
              '选 Kimi 却走了 deepseek-chat；ocr_fallback 耗时 19.45s；漏召回 3 条 ProjectUnderstanding 记忆；34 工具 19,261 tok 却假报 5 工具 379 tok；Call 3 缓存从 95.08% 跌到 30.5%',
              '视觉模型正则分散且未升级 DB 陈旧 vision=false；project_id=None 一刀切过滤项目记忆 + flush() 清空 dirty 吞掉向量提交；tool_choice="none" 破坏前缀；tool_fit 拼假快照',
            ],
            [
              'msg 67 / 68（讲第 2 题）',
              'coach.blocks 为空 []，整段 ```study-blocks JSON 原始围栏直接裸露在正文里；线上裁判标 format_broken',
              'blocks.py 只认 interview_playbook 不认 playbook 别名，且整数组全有或全无解析，一个字段报错就把整段 JSON 丢回正文',
            ],
            [
              'msg 69 / 70（讲第 3 题）',
              'first_token_ms 38.89s；Call 2 cached_tokens=0；入库正文全是 <｜DSML｜tool_calls> 乱码；线上裁判打 2.4/5',
              'stream.py 无增量 DSML 流式清洗器；react.py 未把 render_* 计入 tool_calls_executed 误触发兜底；Call 2 切 tool_choice="none" 打碎缓存',
            ],
            [
              'msg 71 / 72（讲第 4 题）',
              'HTTP 总耗时 80.56s，first_visible_body_ms 61.20s（空白等满 1 分钟）；再漏 DSML；线上裁判打 2.6/5',
              'routing_policy 把普通「如何/怎么」概念问句误升慢推理 deepseek-v4-pro；活跃思考期缺少动态 chunk 宽限易撞 60s 超时；前端未全路径透传 selectedModel.id',
            ],
          ]}
        />
      </BpSection>

      <BpSection number="02" title="设计层：拒绝「贴胶布」，用六条不变量重构会话管线（M1–M6）">
        <p>
          复盘时我刻意停下来做了一步「举一反三」：如果只修 <code>/chat/19</code> 暴露的 4 个症状（比如给前端加个正则把 <code>DSML</code> 替换成空），底层的 KV-Cache 跌零、34 工具膨胀、ORM 回填静默回滚、模型覆盖被劫持明天还会换个马甲继续炸。
        </p>
        <p>
          我把 7 个域的 23 处隐患收口成六条硬不变量（M1–M6），同时严守全仓 <code>test_architecture_boundaries.py</code> <strong>单文件 ≤ 550 行 + 严格单向 DAG</strong> 红线，不为了赶工把重构好的模块化架构重新写烂：
        </p>
        <BpFlow
          label="M1–M6 全链路加固闭环"
          steps={[
            'M1 流式 DSML 状态机 + 统一 VLM 识别',
            'M2 视觉续写保 auto 护缓存 + 块容错去重',
            'M3 工具精细裁剪(34→11) + 真实快照 + ORM 提交修复',
            'M4 分离导入耗时 + just_imported 意图引导',
            'M5 GitHub Trees API + 凭证隔离',
            'M6 前端全路径清洗 + 模型透传',
          ]}
        />
      </BpSection>

      <BpSection number="03" title="技术对比：处理工具膨胀与模型乱码的工程取舍">
        <BpTable
          headers={['工程难题', '常见偷懒做法', '本次治理选择', '放弃了什么 / 付出的代价']}
          rows={[
            [
              '34 工具占 19.2k tokens 稀释注意力',
              '全量工具一锅端下发，或每轮按语义向量动态挑 Top-K 工具',
              '按回合意图类别做确定性小集合门控（概念回合 11 工具 / <8k tok）+ 确定性排序',
              '全量下发浪费 12k tokens 还诱发乱调 demo；每轮动态语义选工具会每轮改 Schema 击穿 KV-Cache；确定性小集合兼顾精简与前缀稳定',
            ],
            [
              '推理模型正文泄漏 <｜DSML｜> 伪 XML',
              '只在前端渲染层用简单正则 replace',
              '服务端 stream.py 增量状态机 DsmlStreamFilter（缓冲跨 chunk 半截前缀）+ working_messages / DB / 前端复制入库全链路清洗',
              '只修前端会导致脏 XML 污染数据库和下一轮历史上下文；状态机清洗增加极微小的尾缀缓冲延迟（仅在遇到 <｜ 前缀时暂存几字节）',
            ],
            [
              '原生视觉工具与 study-blocks 围栏冲突',
              '直接改写 PROMPT_REGISTRY 里的 blocks.instructions 原文',
              '通过运行时参数 omit_fence_instructions 条件剥离说明 + visual_dedup 按 (type, title) 去重',
              '不破坏冻结 Prompt Registry Manifest SHA 指纹审计，同时根治双份重复图表',
            ],
            [
              'GitHub 仓库目录同步',
              '按目录递归发 BFS API 请求',
              '优先单次 ?recursive=1 Git Trees API，仅在 truncated=True 时回退 BFS，并阻断跨工作区读取全局 GITHUB_TOKEN',
              '把上百次 API 消耗压成 1 次，彻底终结 403 rate limit 卡死 project_analyses',
            ],
          ]}
        />
      </BpSection>

      <BpSection number="04" title="工程层：本次挖出的三个最阴险的代码级 Bug">
        <p>
          这 23 处隐疾里，有三个堪称教科书级别的工程暗坑，单靠肉眼读代码极容易滑过去：
        </p>
        <h3>1. SQLAlchemy <code>flush()</code> 悄悄清空了 <code>session.dirty</code></h3>
        <p>
          排查为什么 <code>memory_items</code> 5/6/7 的 <code>embedding_json</code> 全是 <code>null</code> 时，我盯了半天才看出猫腻：<code>ensure_memory_embeddings</code> 写完向量后调了一次 <code>await sub.flush()</code>，结果紧接着外层写了 <code>if sub.dirty: await sub.commit()</code>。在 SQLAlchemy 里，<strong><code>flush()</code> 一执行就会把对象从 <code>session.dirty</code> 集合移出</strong>！于是 <code>sub.dirty</code> 永远为空，<code>commit()</code> 静默跳过，连接一关，刚花钱算好的所有向量整批回滚。
        </p>
        <h3>2. 视觉工具续写轮乱切 <code>tool_choice=&quot;none&quot;</code>，一刀斩断 KV-Cache</h3>
        <p>
          看 msg 70 的 Trace：Call 1 的 <code>prompt_tokens</code> 是 <code>15,463</code>，到了 Call 2 续写轮居然骤降到 <code>9,744</code> 且 <code>cached_tokens = 0</code>！根因是 <code>react.py</code> 在模型只调用了视觉渲染工具（<code>only_visual_calls</code>）后，为了催它输出正文，把 Call 2 的 <code>tool_choice</code> 切成了 <code>&quot;none&quot;</code>——部分兼容网关收到 <code>tool_choice=&quot;none&quot;</code> 时会直接剥离整段 <code>tools</code> 定义，前缀长度瞬间掉 5,700 tokens，缓存全废。修法很干净：正常视觉续写保持 <code>tool_choice=&quot;auto&quot;</code> + 尾置简短收敛指令，只在真正撞上硬预算上限（<code>hard_budget_stop=True</code>）时才发 <code>&quot;none&quot;</code>。
        </p>
        <h3>3. <code>prompt_assembly_snapshot</code> 在对你撒谎 + Kimi 模型覆盖被劫持</h3>
        <p>
          旧版 <code>tool_fit.py</code> 为了省事，硬编码塞了 <code>instruction[:400]</code> 和 <code>tool_schemas: 5, total_tokens: 379</code> 当快照，直到我在 <code>Prompt Inspector 2.0</code> 里对照真实发包 payload，才拆穿实际发出去的是 34 个工具、19,261 tokens。另一边，用户明明选了 <code>gateway::kimi-k3.1-pro</code>，却被两条链联手劫持回 <code>deepseek</code>：一条是 <code>routing_policy</code> 和全局注册表未优先尊重点选的 <code>model_id</code> 覆盖（在 PR #181 彻底收口），另一条是前端追问与检查单入口漏传 <code>selectedModel?.id</code>。
        </p>
        <BpCode label="修复后 M1–M3 关键代码护栏摘要">{`# 1. ai/llm/dsml.py: 流式增量过滤器（跨 SSE chunk 缓冲半截 '<｜DSML｜' 或 '<|DSML|'）
#    DSML 剥离后若本轮伴随有效 tool_calls，不再误报 empty_content 失败

# 2. ai/harness/loop/react.py: 保 KV-Cache 的视觉续写
tool_choice = "none" if hard_budget_stop else "auto"
#    且 run_bounded_react_loop 将执行注册表与裁剪后 tools 求交集，拦截幻觉工具调用

# 3. domains/study/chat/turn_memory.py: 根治 flush() 吞提交 + 远端无 ONNX 判空
updated_count = await ensure_memory_embeddings(sub, rows)
if updated_count > 0:         # 显式计数，绝不依赖 flush 后已被清空的 sub.dirty
    await sub.commit()
if reranker is not None:      # RAG_DISABLE_LOCAL_ONNX=1 降级保护，防 AttributeError
    scored = reranker.rerank_sync(...)`}</BpCode>
      </BpSection>

      <BpSection number="05" title="结果：10 项指标全链路闭环与 550 行边界零破例">
        <p>
          修复完成后，前端全量 <code>typecheck / test / build</code>、后端全量隔离测试与 <code>test_architecture_boundaries.py</code> 全部零豁免通过，同步合入 PR #179 与 PR #181 并部署至生产 ECS 复测闭环（完整审计记录见 <code>.agent-runs/chat-19-audit/DIAGNOSIS_REPORT.md</code>）：
        </p>
        <BpTable
          headers={['治理维度', '修复前（/chat/19 线上基线 de6c18b）', '修复后（PR #179 + PR #181）']}
          rows={[
            ['正文 DSML XML 乱码', 'msg 70 / 72 完整 <｜DSML｜tool_calls> 入库展示', 'SSE / working_messages / DB / Copy / 笔记全链路 0 泄漏'],
            ['study-blocks 围栏泄漏', 'msg 68 整段 JSON 裸露正文（blocks=[]）', '支持 playbook 别名、逐块容错与同行后缀剥离，0 裸围栏'],
            ['视觉块重复与乱用', 'msg 66 同图渲染两次 + 无意义 demo 卡片', 'visual_dedup 按 (type, title) 去重，原生视觉路径抑制多余 demo'],
            ['多轮 KV-Cache 稳定性', 'tool_choice="none" 致缓存从 95.08% 跌至 30.5% / 0%', '正常续写保持 tool_choice="auto"，守住前缀字节恒定'],
            ['纯概念回合工具上下文', '34 个工具 / 19,261 tokens', '精细裁剪至 11 个工具 / ~7.4k tokens（减负 > 60%）'],
            ['prompt_assembly_snapshot', '伪造 5 工具 / 379 tokens', '基于 DEFAULT_TOKEN_COUNTER 与实发工具精确算分，无工具归零'],
            ['概念问答首字 TTFT', '普通「如何/怎么」误升慢推理，首字等 59.96s', '保留在 flash 快速档，活跃推理获 chunk 间隔动态宽限'],
            ['Kimi 视觉识别与选模覆盖', '误标 vision=false 退化 OCR（19.45s），且被劫持回 deepseek', '统一视觉启发式升级陈旧位 + 严格尊重选定模型覆盖 + 分离导入计时'],
            ['导入引导与项目记忆', '未确认直接硬讲 Q1，漏召回 ProjectUnderstanding', '初始导入设 just_imported 先确认清单意图；修复 flush 吞提交'],
            ['GitHub 树拉取与稳定性', '逐目录 BFS 打爆 403；WinError 10054 刷爆日志', '单次 ?recursive=1 Tree API + 凭证隔离 + lifespan 良性断连抑制'],
          ]}
        />
        <p>
          这一轮一口气动了 M1–M6 共二十多个模块，顺手把新增逻辑拆进了 <code>ai/llm/dsml.py</code>（176 行）、<code>react_helpers.py</code>（319 行）、<code>visual_dedup.py</code>（105 行）、<code>turn_memory.py</code>（233 行）和 <code>import_staging_helpers.py</code>（207 行）——<strong>没有为了救急给 550 行边界测试开哪怕一个豁免口子</strong>。
        </p>
      </BpSection>

      <BpSection number="06" title="代价清单与复核条件">
        <div className="bp-boundary">
          <p>
            <strong>1. 概念回合仍有 ~7.4k 工具描述成本：</strong> 从 19.2k 压到 7.4k 已经大幅减负，但 11 个高频基础工具的 JSON Schema 依然占可观输入量；靠确定性排序配合 <Link to="/blog/careerpilot-token-economics-prefix-cache-ttft">Prefix Caching</Link> 在第二轮后摊薄到折价计费。
          </p>
          <p>
            <strong>2. 视觉能力启发式仍需随新模型维护：</strong> 当上游中转不返回标准 capabilities 字段时，依赖统一维护的 <code>_VISION_MODEL_PATTERNS</code> 纠偏陈旧数据库能力位；每接入新一代多模态模型系列需增补匹配规则与单测。
          </p>
          <p>
            <strong>3. 复核条件：</strong> 若后续模型生态全面收敛、不再出现伪文本 DSML 工具泄漏或 <code>tool_choice=&quot;none&quot;</code> 删 Schema 的网关怪癖，可再评估简化兼容层，但短期内多厂商兼容现实决定了这层防线不能撤。
          </p>
        </div>
      </BpSection>

      <BpSection number="07" title="反思：真正值钱的经验，几乎都藏在生产差评的尸检报告里">
        <p>
          <strong>一条用户差评，往往是三五个跨层 Bug 叠加后的最终症状。</strong> 顺着数据库十张表和真实 Trace 查到底，一次修掉 23 处隐疾，远比贴完前端正则等下周再炸划算得多。
        </p>
        <p>
          <strong>永远核对「发往模型的真实字节」，不要轻信自己写的监控快照。</strong> 要不是拆穿了 <code>379 tokens</code> 假快照，我根本不会立刻意识到 34 个工具正在默默吃掉近两万上下文。
        </p>
        <p>
          <strong>高强度救火时，恰恰是最不能破架构纪律的时刻。</strong> 顶住压力把拆分做到 550 行以内、把全量测试跑绿，系统才不会在每次修 Bug 之后滑向不可维护的泥潭。
        </p>
        <p className="bp-em">
          面试官从来不怕你的项目在线上出过丑，他们真正想看的是：出丑之后，你能不能顺着证据把整条链路拆开查透，再把坑一个不落地焊死进系统不变量里。
        </p>
      </BpSection>
    </div>
  )
}
