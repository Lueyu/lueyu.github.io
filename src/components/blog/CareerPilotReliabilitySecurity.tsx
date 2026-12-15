import { Link } from 'react-router'
import { BpCode, BpFlow, BpQuote, BpSection, BpTable } from './bp'

export default function CareerPilotReliabilitySecurity() {
  return (
    <div className="bp-article">
      <p>
        做一个本地或云端可部署的 AI Agent 应用，最容易被忽略的一类生产问题，其实不在 Prompt 怎么写，而在四个极其现实的边界：后台调一次大模型评分要花真钱、耗时十几秒，如果在落库前 Worker 被 <code>kill -9</code> 或滚动发布杀掉怎么办？用户自己填模型 <code>base_url</code>，指到云元数据 <code>169.254.169.254</code> 或搞 DNS Rebinding 怎么办？用户上传的公开面经里夹了 Prompt Injection 甚至压缩炸弹怎么办？
      </p>
      <p>
        这四件事，任何一件出事故都不是「回答变差一点」，而是直接打爆账单、打挂主进程或穿透内网。这篇记录我给 InterviewBuddy 筑起的两道工业级护城河：<strong>共享 PostgreSQL 事务性 Outbox + 492ms 主动释租优雅排水（F1 + F4 + F8）</strong>，以及<strong>字面 IP 钉死出站 + 无密钥有界子进程解析 + 被动资料防注入合同（H2 + H3 + H4 + H8 + G5/G6/F6）</strong>，全部用故障注入与隔离单测验过货。
      </p>

      <div className="bp-summary">
        <strong>故障注入实测与安全边界验收结论</strong>
        <ul>
          <li>
            <strong><code>kill -9</code> 跨节点零重复付费（F1）</strong>：节点 A 收到 LLM 评分写入共享 PG <code>assessment_step_outbox</code> 后被强杀（<code>25.2ms</code>），节点 B 在 <code>8,397.02ms</code> 内接管重放并落账，全程 <strong><code>total_paid_llm_calls = 1</code>（0 次重复付费）</strong>。
          </li>
          <li>
            <strong>滚动发布优雅排水与秒级释租（F4）</strong>：支持 <code>SIGINT/SIGTERM</code> 与 Windows <code>--stop-file</code>；短任务 <code>934.82ms</code> 零丢失完结，超时长任务 <strong><code>492.35ms</code> 主动释放租约</strong>（相比被动 45s / 180s TTL 提速 <strong><code>91x–365x</code></strong>）。
          </li>
          <li>
            <strong>防 SSRF 与 DNS Rebinding（H2 / ADR 0009）</strong>：<code>PinnedModelTransport</code> 替换 <code>httpcore</code> 网络后端，建连前重验 DNS 并直拨字面 IP，同时完整保留原域名 TLS SNI 与证书校验，关闭 <code>trust_env</code> 与 3xx 重定向防 Bearer 泄漏。
          </li>
          <li>
            <strong>防 OOM 压缩炸弹与间接提示注入（H3 / H4 / ADR 0010）</strong>：所有外部 PDF/DOCX/图片在一次性无密钥子进程内解析（Windows Job / Linux <code>RLIMIT_AS</code> + ZIP 膨胀比 ≤200x 流式验 CRC）；导入文本统一包被动资料合同并五类扫描高亮，<strong>只告警不静默删文</strong>（保护安全岗合法考题）。
          </li>
        </ul>
      </div>

      <BpSection number="01" title="背景：AI 后台任务为什么比普通 CRUD 更怕强杀和不可信输入">
        <p>
          先用一句话说清功能层：InterviewBuddy 支持用户配置自定义 OpenAI 兼容模型地址、上传外部面经与技术文档，并由后台 Worker 异步执行考试评分和 Git 仓库分析。
        </p>
        <p>
          但这里有两个和传统 Web 截然不同的风险放大器：
        </p>
        <ul>
          <li>
            <strong>副作用既慢又贵且不可逆</strong>：普通任务崩溃重试最多多查两次数据库；考试评分 Worker 刚花完真金白银拿到 LLM 20 秒算出的评分 JSON，如果还没提交业务事务进程就崩溃了，原先用的单机本地文件 Outbox 在容器重建或多实例切换后会直接蒸发，接管节点只能重新调一次模型重复扣费；而且被动等 45s/180s 租约过期会让用户白白卡住。
          </li>
          <li>
            <strong>输入面和出站面同时向不可信世界敞开</strong>：允许自定义模型 <code>base_url</code> 等于打开了 SSRF 入口；允许上传公开 PDF/DOCX/图片等于同时引入了文档解析 OOM / 压缩炸弹和 Indirect Prompt Injection（间接提示词注入）。
          </li>
        </ul>
      </BpSection>

      <BpSection number="02" title="设计层：事务性 Outbox 围栏 + 物理/语义双层安全边界">
        <p>
          可靠性侧，核心思路是让「谁拥有租约」「有没有已经花过钱拿到结果」「停机时怎么体面交接」全部变成数据库里可校验的状态不变量：
        </p>
        <BpFlow
          label="评分任务零重付费执行与接管流（F1 + F4 + F8）"
          steps={[
            'advisory lock 串行认领 + fencing_token',
            '心跳续租（不跨网络持事务锁）',
            'LLM 返回后先落 PG assessment_step_outbox',
            '校验 input_hash + result_sha256 写入业务分',
            'ACK 门控清理 / 崩溃由节点 B 零调用重放',
          ]}
        />
        <p>
          安全侧，我把防护拆成互不替代的四道纵深边界：
        </p>
        <div className="bp-layers">
          <div className="bp-layer">
            <span className="bp-layer-name">
              出站防线（H2） <small>先验后扣 · 建连期 IP 钉死</small>
            </span>
            <p>默认只放行公网 <code>https://</code>，严禁私网/回环/链路本地/IPv4-mapped IPv6</p>
            <p>本机 Ollama / vLLM 等 HTTP 仅允许部署侧环境变量 <code>MODEL_LOCAL_ORIGINS</code> 按精确 <code>(scheme, host, port)</code> 授权</p>
            <p>先做无网地址校验再进入账本预留，违规请求零 DNS、零 TCP、零扣费</p>
          </div>
          <div className="bp-layer bp-layer-channel">
            <span className="bp-layer-name">
              输入与解析防线（H3 + H4 + H8） <small>无密钥子进程 · 被动资料合同</small>
            </span>
            <p>ASGI <code>JsonInputBoundary</code> 按路由锁死请求体字节与嵌套深度</p>
            <p>每份文档拉起一次性无密钥子进程解析，超时或超限整棵进程树即刻强杀</p>
            <p>消费原文前包 <code>SOURCE_AUTHORITY_CONTRACT</code> + <code>source_json</code> 标签转义，可疑指令只标高亮留人工审核</p>
          </div>
        </div>
      </BpSection>

      <BpSection number="03" title="技术对比：四组关键安全与可靠性方案的取舍">
        <BpTable
          headers={['问题域', '备选方案对比', 'InterviewBuddy 的选择', '放弃了什么 / 付出的代价']}
          rows={[
            [
              '防重付费 Outbox（F1）',
              '单机本地文件缓存 vs Kafka/RabbitMQ vs 共享 PG assessment_step_outbox 表',
              '共享 PG 表：(step_id, input_hash) 唯一键 + fencing_token + result_sha256 校验 + ACK 门控 TTL',
              '淘汰单机耦合文件，也不引入消息队列运维负担；容器无状态重建或多实例接管均可 0 重复扣费',
            ],
            [
              '防御 DNS Rebinding（H2）',
              '保存配置时验一次 DNS vs 改写 URL 为 https://<ip> vs 替换 httpcore 网络后端直拨字面 IP',
              'PinnedModelTransport：每次建连重验 DNS，connect_tcp 强制拨已校验字面 IP，上层 Host 与 TLS SNI 仍用原域名',
              '保存时校验有 TOCTOU 窗口；改写 URL 会破坏 TLS 证书域名校验与账本 endpoint 键；代价是耦合 httpcore 1.0.x 内部装配点，升级须跑真 TLS 回归',
            ],
            [
              '文档解析隔离（H4）',
              'API 进程 to_thread 线程池 vs 常驻 OCR 进程池 vs 每文档一次性无密钥有界子进程',
              '一次性有界子进程（Windows Job Object / Linux RLIMIT_AS + 格式硬闸）',
              'API 线程池取消杀不死阻塞解析且共享内存；常驻池有内存泄漏与污染摘除复杂度；代价是每份文档承担固定子进程冷启动开销',
            ],
            [
              '间接提示词注入（H3）',
              '命中注入关键词直接删文 vs 额外调一次 LLM 判毒 vs 被动资料合同 + 扫描高亮 + 人工 REVIEW',
              '权限降权合同 + source_json 转义尖括号 + 5 类规则高亮告警存入 meta + 严守人工审核入库',
              '安全岗面经本身就考 Prompt Injection 例题，硬删会破坏原文；额外 LLM 判毒成本翻倍且自身仍可被注入；代价是词法提示仅辅助人工，靠输出白名单和人工审核兜底',
            ],
          ]}
        />
      </BpSection>

      <BpSection number="04" title="工程层：把防线写死在传输层、系统调用和恢复守卫里">
        <p>
          展示三处最硬核的实现细节（对应 <code>platform/security/outbound.py</code>、<code>platform/documents/runner.py</code>、<code>entrypoints/workers/project_worker/loop.py</code>）：
        </p>
        <BpCode label="H2 字面 IP 钉死 + H4 压缩炸弹硬闸 + F4 优雅排水核心参数">{`# 1. H2 模型出站防线（ADR 0009）
#    - DNS 解析受控并发 <= 8、超时 <= 3s、答案 <= 64 条；任一 IP 落私网段即整组拒绝
#    - httpx.AsyncClient(trust_env=False, follow_redirects=False, transport=PinnedModelTransport)
#    - 遇 3xx 直接失败，杜绝跳转第三方域名泄漏 Authorization: Bearer

# 2. H4 文档解析硬闸（ADR 0010）
#    - Windows: 不可继承 Job Object 限进程树总内存、CPU 时间、<= 4 进程、句柄关闭即杀
#    - Linux:   独立进程组 + 导入解析库前设 RLIMIT_AS / RLIMIT_CPU
#    - 格式硬闸: DOCX <= 512 条目 / 展开 <= 16 MiB / 单成员压缩比 <= 200x（流式验 CRC 不落盘）
#                图片 <= 12,000,000 像素 / stdout 聚合 <= 400 KB / 进程内并发 worker <= 3

# 3. F4 跨平台优雅排水 + F6 隔离恢复守卫
#    - Worker 监听 SIGINT / SIGTERM / Windows --stop-file：停认新单 -> 排水窗内等短任务收尾
#      -> Pre-RPC 无损退回 QUEUED / RPC 在途超窗即主动释租标 OUTCOME_UNKNOWN
#    - deploy/backup.ps1: pg_dump 经 age 公钥加密；restore.ps1 仅许恢复到全新 *_test/*_standby 库
#      并自动打入 RECOVERY_QUARANTINED 态，物理阻断旧会话与自动付费模型调用`}</BpCode>
        <p>
          配合 G5（<code>app_settings</code> 中的 API Key 与仓库 Token 经上下文绑定 AES-GCM 信封加密落库）、G6（启动预检拒绝弱 <code>API_TOKEN</code> 与弱库口令）、H1（凭据过期、轮换、撤销与失败限速）和 F7（纯 ASGI 全局异常边界，统一脱敏信封绝不回显堆栈），整套单机与云端部署底座没有留下一处裸奔的明文凭据或未设防入口。
        </p>
      </BpSection>

      <BpSection number="05" title="结果：四场景故障注入实测回执（F1 + F4）">
        <p>
          12 月 2–3 日，我在 Windows 实机 + 真实隔离 PG16 上跑完了四组破坏性故障注入验证（回执 <code>docs/benchmarks/f1-f4-outbox-drain-20261203.json</code>）：
        </p>
        <BpTable
          headers={['故障注入场景', '核心实测指标', '不变量校验结论']}
          rows={[
            [
              'A. 节点 A 落 Outbox 后 kill -9 强杀',
              '强杀耗时 25.2 ms；节点 B 接管重放 8,397.02 ms',
              'total_paid_llm_calls = 1，zero_double_pay_verified = true，最终 SUCCEEDED 且 Outbox ACK 完成',
            ],
            [
              'B. 优雅排水窗内短任务收尾',
              '排水总耗时 934.82 ms',
              'paid_llm_calls = 1，final_step_status = SUCCEEDED，lease_cleared = true，zero_lost_work = true',
            ],
            [
              'C. 排水超时（250ms 窗）主动释租',
              '实际释租 492.35 ms（对比被动 TTL 45s / 180s）',
              '提速 91x–365x，立即标 FAILED(OUTCOME_UNKNOWN) 释放租约，杜绝滚动发布僵尸锁死',
            ],
            [
              'D. Windows 真实子进程 --stop-file 协作退出',
              '优雅退出耗时 848.07 ms',
              'exit_code = 0，无残留子进程，且 API lifespan 30s + 5s 严守 35s Docker 宽限',
            ],
          ]}
        />
      </BpSection>

      <BpSection number="06" title="代价清单与复核条件">
        <div className="bp-boundary">
          <p>
            <strong>1. Windows Job / Linux RLIMIT 不是内核容器沙箱：</strong> 它们精确卡住了内存、CPU 和进程树爆炸，但不是 seccomp/命名空间级别的文件系统隔离——所以高危代码执行仍然按 ADR 0007 保持关闭。
          </p>
          <p>
            <strong>2. PinnedModelTransport 与 <code>httpcore</code> 次版本耦合：</strong> 升级 <code>httpx</code> / <code>httpcore</code> 时必须重跑真实 TLS SNI 与 IP Pinning 回归；且当前只拨首个通过校验的 IP，尚未实现双栈 Happy Eyeballs 顺序回退。
          </p>
          <p>
            <strong>3. 三套后台任务队列暂未合并（F2）：</strong> 评分、项目分析与播客队列保持独立实现但共享确认租约与排水语义，列在冻结池，多租户高并发时可演进为统一 <code>SKIP LOCKED</code> 任务框架。
          </p>
        </div>
      </BpSection>

      <BpSection number="07" title="反思：Agent 上生产后，最先考你的往往是传统后端与安全基本功">
        <p>
          <strong>昂贵的外部 RPC 必须配共享事务 Outbox。</strong> 没有 <code>(step_id, input_hash)</code> 持久化收据，你的重试机制就等于在给供应商送双份钱。
        </p>
        <p>
          <strong>安全防线不要靠「提醒模型别听坏人的话」。</strong> 把 URL 校验压进建连层、把畸形文档关进无密钥子进程、把外部文本降权成被动数据并留人工审核，才是真正的纵深防御。
        </p>
        <p>
          <strong>容错设计要用 <code>kill -9</code> 实测，不能靠写完 <code>try/finally</code> 心里踏实。</strong> 真正强杀一次进程，才能看见僵尸租约、半截草稿和重复扣费到底躲在哪。
        </p>
        <p className="bp-em">
          让一个 Agent 显得像玩具的，往往不是它不够聪明，而是杀掉一次进程就重复扣费、塞进一份畸形 PDF 就拖垮整台机器。
        </p>
      </BpSection>
    </div>
  )
}
