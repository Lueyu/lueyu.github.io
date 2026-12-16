import { Link } from 'react-router'
import { BpCode, BpFigure, BpFlow, BpQuote, BpSection, BpTable } from './bp'

const IMG = '/images/blog/careerpilot-rsi-self-improvement-flywheel'

export default function CareerPilotRsiFlywheel() {
  return (
    <div className="bp-article">
      <p>
        在 <Link to="/blog/careerpilot-why-no-langchain-agent-harness">ADR 0005</Link> 里，我曾亲手把 InterviewBuddy 的在线策略自动激活开关硬编码写死成 <code>False</code>——因为没有因果对照、没有防作弊门禁、没有自动回滚的「在线自进化」，本质上就是让系统在生产环境里蒙眼改自己的参数。
      </p>
      <p>
        但「禁止线上瞎改」不等于「只能靠人肉拍脑袋调优」。把 InterviewBuddy 部署到阿里云 ECS 之后，我花了两天搭起了一套完全离线门禁驱动的 <strong>RSI（Recursive Self-Improvement）自进化飞轮（PR #145–#154）</strong>：拉取脱敏生产遥测 → 单变量 Git 分支补丁 → 跨模型家族异构裁判真模型盲测门禁 → 24 小时 ECS Watchdog 自动回滚。12 月 5 日夜间串行跑完 3 轮单变量优化，累计离线门禁实花 <strong>¥0.35</strong>，就把线上 TTFT P95 砍掉了 96%、把 100% 失败的题库检索和代码工具误调全部清零。
      </p>

      <div className="bp-summary">
        <strong>12 月 5 日夜间 3 轮单变量 RSI 批次（累计实花 ¥0.35 / ¥200 日预算）实测结论</strong>
        <ul>
          <li>
            <strong>Cycle 1 · <code>routing</code>（PR #150，¥0.0875）</strong>：修复 <code>study_flash_thinking=&quot;&quot;</code> 让 Flash 默认吐上万字隐藏思考链的问题；TTFT ≤ 2s 达标率 <code>0% → 100%</code>，P50 <strong><code>35.0s → 1.13s（-96.8%）</code></strong>，P95 <strong><code>35.1s → 1.39s（-96.0%）</code></strong>，异构裁判质量分 <code>0.25 → 0.58</code>，单回合成本 <code>-27.2%</code>。
          </li>
          <li>
            <strong>Cycle 2 · <code>rag</code>（PR #152，¥0.0394）</strong>：根治 243 道题热路径串行 ONNX 嵌入导致的 8 秒超时回滚死循环 + 单条记忆误跑 1 秒重排；<code>search_bank</code> 8s 成功率 <strong><code>0% → 100%</code></strong>（P50 <code>918ms</code>），<code>memory_context</code> P95 <strong><code>3,962ms → 198ms（-95.0%）</code></strong>。
          </li>
          <li>
            <strong>Cycle 3 · <code>react</code>（PR #151，¥0.0640）</strong>：无项目会话同时裁剪 <code>search_code</code> Schema 与系统提示文案；无项目误调从 <strong><code>10 次 → 0 次</code></strong>（零误调率 <code>16.7% → 100.0%</code>），每轮省 <code>372</code> input tokens，工具效率分 <code>0.25 → 0.82</code>。
          </li>
          <li>
            <strong>全链路风控</strong>：强制跨家族异构裁判（被测 <code>deepseek-v4-flash</code>，裁判 <code>qwen4-max</code>，<code>same_family_judge = false</code>）+ SHA-256 锁定盲测集 + 5-gram 防泄漏检测 + 线上每 2 分钟 Watchdog 守护自动回滚。
          </li>
        </ul>
      </div>

      <BpSection number="01" title="背景：ECS 上线 14 天后，真实遥测暴露的三个惨烈数字">
        <p>
          先看功能层：RSI 平台解决的问题很朴素——系统上线后，每天都有真实对话和用户反馈，怎样用尽量少的人力，把线上反复出现的慢请求、工具报错和回答缺陷，安全、可复现地修掉，并确认修完没有把别的地方改坏。
        </p>
        <p>
          拉回 ECS 14 天脱敏遥测一看，三个生产指标红得刺眼：
        </p>
        <ol>
          <li>
            <strong>首字延迟失控</strong>：线上 TTFT P50 <code>3.59s</code>、P95 高达 <code>25.0s</code>（在特定 Flash 问答样本上直接飙到 <code>35s</code>），明明选的是快速档，却慢得像深度推理。
          </li>
          <li>
            <strong><code>tool.search_bank</code> 100% 触发 8 秒超时</strong>：只要 Agent 调题库检索，几乎全线超时报错，RAG 非空率为 0%。
          </li>
          <li>
            <strong><code>tool.search_code</code> 100% 报 <code>project_not_bound</code></strong>：用户压根没绑定任何代码仓库，Agent 却一次次固执地去调代码搜索工具，白烧 Token 还报错。
          </li>
        </ol>
        <p>
          更隐蔽的是，上线之初 <code>rsi_eval_jobs</code> 7/7 全部默默失败没出分——一查日志，原来是四层重构时 <code>online_judge.py</code> 留了一条旧导入 <code>from app.ai.llm</code>（应为 <code>from app.ai.llm.adapter</code>），生产环境一跑就 <code>ImportError</code>。我先在 PR #149 修掉这个底座 Bug，才正式开跑夜间飞轮。
        </p>
      </BpSection>

      <BpSection number="02" title="设计层：把「线上瞎进化」改造成「离线单变量 PR + 异构裁判门禁」">
        <p>
          让 Agent 参与优化自己，最危险的陷阱有三个：<strong>自己给自己打分（同家族偏见）</strong>、<strong>一次改五处无法归因</strong>、<strong>对着训练/坏例集过拟合泄题</strong>。因此我把整个 RSI 飞轮设计成一条强制隔离、步步有硬闸的确定性流水线：
        </p>
        <BpFlow
          label="InterviewBuddy RSI 自进化闭环（PR #145–#154）"
          steps={[
            '1. 拉取脱敏 ECS 遥测',
            '2. 冷却期感知 Triage 排优',
            '3. 独立 Git 分支单变量补丁',
            '4. 异构裁判真模型盲测门禁',
            '5. 全量 CI + 双账本落盘',
            '6. 24h Watchdog 自动回滚守护',
          ]}
        />
        <div className="bp-layers">
          <div className="bp-layer">
            <span className="bp-layer-name">
              允许 Agent 提议与验证 <small>单变量隔离 · 预算硬顶</small>
            </span>
            <p>按域拆成串行单变量分支（<code>routing</code> / <code>rag</code> / <code>react</code>），每轮只动一个假设</p>
            <p>区分 Tier-1（提示词微调）与 Tier-2（路由/检索/门控代码），全走标准 PR 评审</p>
            <p>每轮真模型门禁花费实时记入 <code>gate_spend.jsonl</code>，硬锁日预算上限</p>
          </div>
          <div className="bp-layer bp-layer-channel">
            <span className="bp-layer-name">
              确定性反作弊硬门禁 <small>异构裁判 · 防泄题 · 自动回滚</small>
            </span>
            <p><code>same_family_judge = false</code>：被测 DeepSeek，裁判必须用 Qwen（<code>qwen4-max</code>）</p>
            <p><code>real_llm_only = true</code> + SHA-256 锁定盲测集 + 5-gram 防泄题重叠率校验</p>
            <p>上线后 ECS 每 2 分钟跑 <code>InterviewBuddy-RSI-Watchdog</code>，TTFT 三闸门或裁判红线触发即自动还原目录</p>
          </div>
        </div>
      </BpSection>

      <BpSection number="03" title="技术对比：在线热更新自演化 vs 离线单变量 RSI 飞轮">
        <BpTable
          headers={['演进模式', '核心机制', '为什么采纳 / 放弃', '已知代价']}
          rows={[
            [
              '在线策略自动激活（ADR 0005 熔断项）',
              '线上直接根据近期交互投影自动切换 Prompt 或路由权重',
              '放弃并硬编码熔断：单用户/小样本无因果效力，漂移污染无法审计，出事难回溯',
              '无法做到秒级无人值守在线自适应',
            ],
            [
              '同模型自评离线调优',
              '用被测模型（或同家族模型）给自己改完的 Prompt 打分',
              '放弃：同家族模型对自己的表达风格有强烈偏好偏见，容易互相吹捧刷高假分',
              '接入异构裁判需额外配置第二家模型凭据与单价',
            ],
            [
              '单变量 Git PR + 跨家族盲测门禁 + Watchdog',
              '脱敏遥测归因 → 独立分支只改一处 → 跨家族真模型盲测 → 24h 线上守护自动回滚',
              '最终方案：每轮改动可归因、可 git revert、成本可控（3 轮共 ¥0.35）',
              '串行迭代周期在分钟到小时级，不适合毫秒级在线策略探索',
            ],
          ]}
        />
      </BpSection>

      <BpSection number="04" title="工程层：三轮单变量补丁到底挖出了什么真根因">
        <p>
          复盘这三轮夜间优化，每一轮都在实测中推翻了原本的想当然：
        </p>
        <ul>
          <li>
            <strong>Cycle 1（<code>routing</code>）</strong>：为什么 <code>deepseek-v4-flash</code> 会慢到 35 秒？查配置才发现 <code>study_flash_thinking</code> 默认是空字符串 <code>&quot;&quot;</code>，中转网关把未显式关闭的 Flash 档当成开启深度思考，每轮先吐上万字隐藏 <code>reasoning_content</code> 再出正文。把 Flash 档默认设为 <code>disabled</code>（保留 <code>strong</code> 档深度推理，且支持 <code>.env</code> 秒级切回 <code>enabled</code>）后，首字延迟直接从 35 秒掉到 1.13 秒。
          </li>
          <li>
            <strong>Cycle 2（<code>rag</code>）</strong>：为什么 <code>search_bank</code> 100% 触发 8 秒超时？243 道内置题从未预热向量索引，第一次检索在热路径里循环调 243 次本地 ONNX 嵌入，跑满 8 秒超时触发整个事务回滚，下一次请求再从第 1 道题重算——<strong>一个经典的「超时回滚死循环」</strong>；外加 1 条活跃记忆也在走 1 秒重的嵌入+重排路径。改为单次批量向量化 + 启动后 3 秒后台非阻塞预热（243 题 ~6.9s 入库）+ 小记忆快路径后，超时归零。
          </li>
          <li>
            <strong>Cycle 3（<code>react</code>）</strong>：为什么无项目会话疯狂误调 <code>search_code</code>？起初只从 <code>tools</code> Schema 里移除了 <code>search_code</code>，结果模型看到系统提示词里还写着引导文案，依然幻觉调用。<strong>真模型实测证明必须同时裁剪 Schema 和系统提示词</strong>，才能把 10 次误调降到 0 次。
          </li>
        </ul>
        <BpCode label="夜间批次前置踩坑：PyPI 依赖漂移与未备案直连">{`# PR #149 在开跑前顺手踩平的两个工程暗礁：
1. PyPI 新发布 opentelemetry-api==1.46.0 破坏了 fastapi==0.165.1 的 _logs.get_logger 签名，
   导致全仓 CI 突然红掉 -> 在 server/requirements.txt 锁定 opentelemetry-api>=1.44.0,<1.46.0 恢复 2,240+ 用例全绿。
2. 阿里云 ECS 未备案域名 (icpFiled: false) 走代理拉遥测超时 -> rsi_cli.py 自动按清单直连
   https://<publicIp>:<port> + 绕过本机代理 + 读取 gitignored personal/rsi-secrets.local.env。`}</BpCode>
      </BpSection>

      <BpSection number="05" title="结果：3 轮 KEEP 实测总账与个人站 /evolution 实机留证">
        <p>
          完整 3 轮真模型门禁对照（回执 <code>docs/rsi/runs/batch-20261205-overnight/batch-summary.md</code>）：
        </p>
        <BpTable
          headers={['批次', '主指标变化（真模型实测）', '异构裁判（qwen4-max）& 盲测', '门禁实花', '裁决']}
          rows={[
            [
              '1. routing（PR #150）',
              'TTFT≤2s 0% → 100%；P50 35.0s → 1.13s；P95 35.1s → 1.39s；ok_rate 12.5% → 100%',
              '质量分 0.25 → 0.58（+130%）；Blind 均分 2.33 → 3.00；成本 -27.2%',
              '¥0.0875',
              'KEEP',
            ],
            [
              '2. rag（PR #152）',
              'search_bank 8s 成功率 0% → 100%（P50 918ms）；memory P95 3,962ms → 198ms',
              '事实依据分 0.37 → 0.57（+54.5%）；Blind 均分 3.50 零退化',
              '¥0.0394',
              'KEEP',
            ],
            [
              '3. react（PR #151）',
              '无项目零误调率 16.7% → 100.0%（search_code 误调 10 → 0）；省 372 tok/轮',
              '工具效率分 0.25 → 0.82（+226.7%）；Blind 66.7% 零退化；5-gram 泄漏 0.000',
              '¥0.0640',
              'KEEP',
            ],
          ]}
        />
        <p>
          这三轮夜间结果随后自动同步到了本站的 <Link to="/evolution">/evolution 自进化日志</Link>（下方为 2026 年 12 月 5 日上线后的实机截图）：
        </p>
        <BpFigure
          src={`${IMG}/live-evolution.webp`}
          alt="个人站 /evolution 页面实机截图，展示 3 轮 RSI KEEP 指标对比与 ¥0.35 门禁花费"
          caption="2026.12.05 实机截图：个人站 /evolution 页面记录的三轮夜间 RSI 真模型门禁结果与前后指标对比。"
        />
      </BpSection>

      <BpSection number="06" title="代价清单与复核条件">
        <div className="bp-boundary">
          <p>
            <strong>1. 盲测集仍偏小：</strong> Cycle 2 盲测集通过率保持在 <code>33.3%</code> 零退化（均分 3.50），说明「修掉超时和延迟」不等于盲测语义难题自动满分——内容质量仍需要结合知识库 v2 和更大盲测集继续演进。
          </p>
          <p>
            <strong>2. 仍需人工审 PR 与发版授权：</strong> 预发布模式可以在隔离分支跑完门禁与 CI，但正式推生产前保留了全量 <code>pg_dump</code> 备份、目录快照和人工验收闸门，不追求「无人审代码直推主干」的激进自动化。
          </p>
          <p>
            <strong>3. 复核条件：</strong> 当线上真实日活用户达到一定规模、能够划分稳定 A/B 分桶流量时，再评估是否引入线上小流量灰度实验（Canary）替代纯离线盲测门禁。
          </p>
        </div>
      </BpSection>

      <BpSection number="07" title="反思：真正能落地的自进化，拼的是门禁和回滚，不是大模型多会写补丁">
        <p>
          <strong>先修好观测与评测，再开自进化。</strong> 如果没有先修掉 <code>online_judge.py</code> 的 <code>ImportError</code>，整套飞轮根本拿不到真实信号。
        </p>
        <p>
          <strong>单变量 + 异构裁判 + 5-gram 防泄题，是抵御「自嗨式优化」的最低配。</strong> 三轮一共只花了 ¥0.35，证明真模型反作弊门禁的成本远低于大家的想象——贵从来不是逃避真实评测的借口。
        </p>
        <p>
          <strong>把回滚路径先演练通，才敢让系统夜间自动跑优化。</strong> 每 2 分钟巡检的 Watchdog 和 <code>.env</code> 秒级开关，比任何口头保证都管用。
        </p>
        <p className="bp-em">
          不设门禁的「Agent 自进化」是事故生成器；配齐了异构裁判、单变量分支和自动回滚的飞轮，才是能睡着觉托付给机器的工程闭环。
        </p>
      </BpSection>
    </div>
  )
}
