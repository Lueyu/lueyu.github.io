import IbOutboxSecFigure from '../IbOutboxSecFigure'
import { BpBoundary, BpDeepDive, BpFlow, BpQuote, BpSection, BpTable, BpTakeaways, BpTerm } from './bp'

export default function CareerPilotReliabilitySecurity() {
  return (
    <div className="bp-article">
      <p>
        后台大模型评分单次耗时十余秒且按次计费，落库前进程被强杀会直接引发重复扣费；开放自定义模型地址与外部文档上传，则把{' '}
        <BpTerm id="ssrf">SSRF</BpTerm>、压缩炸弹与提示注入一并带入服务边界。
      </p>
      <p>
        下文复盘{' '}
        <a href="https://interview-buddy.com/" target="_blank" rel="noopener noreferrer">
          InterviewBuddy
        </a>{' '}
        如何以共享数据库 <BpTerm id="outbox">事务性 Outbox</BpTerm>、毫秒级释租与四道纵深防线，通过故障注入实测兜牢可靠性与安全底线。
      </p>

      <BpTakeaways
        note="隔离 PostgreSQL 16 + 真实子进程破坏性故障注入与安全边界隔离实测"
        items={[
          { value: '0 次重付', label: 'kill -9 强杀全程仅 1 次付费调用', tone: 'green' },
          { value: '492.35 ms', label: '长任务主动释租 · 提速 91×–365×', tone: 'blue' },
          { value: '字面 IP 钉死', label: '保 TLS SNI 且阻断 DNS 重绑定', tone: 'coral' },
          { value: '≤ 200×', label: '无密钥子进程流式阻断压缩炸弹', tone: 'green' },
        ]}
        bullets={[
          <>
            <strong>跨节点强杀零重复付费</strong>：节点 A 收到大模型评分并写入共享 PostgreSQL 发件箱后即遭 <code>kill -9</code>（耗时 <strong>25.2 ms</strong>），节点 B 在 <strong>8,397.02 ms</strong> 内接管重放并落账，全程付费模型调用严格为 <strong>1 次（0 次重复付费）</strong>。
          </>,
          <>
            <strong>滚动发布优雅排水与毫秒级释租</strong>：跨平台支持 <code>SIGINT / SIGTERM</code> 与 Windows 协作停机文件；短任务 <strong>934.82 ms</strong> 零丢失完结，超时长任务 <strong>492.35 ms</strong> 主动释放租约（较被动 45 s / 180 s 过期提速 <strong>91×–365×</strong>）。
          </>,
          <>
            <strong>物理与语义四道纵深防线</strong>：建连期重验 DNS 并直拨字面 IP（保留原域名 TLS SNI 与证书校验、无网验址前置拦截零扣费）；PDF / DOCX / 图片在一次性无密钥有界子进程内解析（流式检验 ZIP 膨胀比 ≤ 200×）；外部面经套用被动资料合同，五类扫描<strong>只告警不静默删文</strong>。
          </>,
        ]}
      />

      <BpSection number="01" title="风险放大器：为什么 AI 后台任务比普通 CRUD 更怕强杀与不可信输入">
        <p>
          InterviewBuddy 允许用户自定义 OpenAI 兼容模型地址、上传外部面经与技术文档，并由独立后台 Worker 异步执行考试逐题评分与源码仓库分析。与传统增删改查业务相比，AI Agent 在生产边界上同时存在两类风险放大器：
        </p>
        <ul>
          <li>
            <strong>外部副作用慢、贵且不可逆</strong>：普通后台任务崩溃重试最多多查两次数据库；但考试评分 Worker 刚花费真金白银、等待 20 秒拿到大模型产出的结构化评分，若在业务事务提交前遭遇 <code>kill -9</code> 或容器滚动重建，单机本地文件缓存会随之蒸发，接管节点只能重新发起付费推理造成重复扣费；同时，若被动等待 45 s / 180 s 租约超时过期，前端用户会被僵尸锁平白卡住数分钟。
          </li>
          <li>
            <strong>出站面与输入面双向向不可信世界敞开</strong>：允许用户填写自定义模型地址，等价于把服务端出站代理暴露给内网探测（如云元数据地址 <code>169.254.169.254</code>）与极短 TTL 切换攻击；允许上传公开 PDF、DOCX 与截图，则同时把文档解析内存溢出、高膨胀压缩炸弹与间接提示词注入带入服务主链路。
          </li>
        </ul>
      </BpSection>

      <BpSection number="02" title="纵深架构：共享事务发件箱、毫秒级排水与四道安全护城河">
        <p>
          可靠性侧的核心原则，是把「谁持有租约」「是否已付费取得结果」「停机时如何体面交接」全部收口为共享 PostgreSQL 中可校验的状态不变量：认领阶段采用数据库互斥锁串行派发并签发单调隔离令牌（结合 <BpTerm id="optimistic-lock">乐观锁</BpTerm> 语义防旧节点延迟覆写），执行期间以独立心跳续租而绝不跨网络长持数据库事务锁；大模型返回结果后先写入共享事务发件箱并校验输入哈希与结果 SHA-256 摘要，业务落分确认后再经门控清理。
        </p>

        <BpFlow
          label="评分任务跨节点零重付费执行与接管流"
          steps={[
            '互斥锁串行认领 + 单调隔离令牌',
            '独立心跳续租（绝不跨 RPC 持事务锁）',
            '模型返回先落共享 PG 事务发件箱',
            '校验输入哈希 + 结果摘要并落账业务分',
            'ACK 门控清理 / 强杀由节点 B 零调用重放',
          ]}
        />

        <IbOutboxSecFigure caption="图 1：InterviewBuddy 强杀零重付费事务发件箱、毫秒级优雅排水与出站/输入四道安全护城河全景架构图（自动适配浅/深主题与手机竖屏，支持点击放大）。" />

        <p>
          安全侧绝不寄希望于“靠提示词叮嘱模型别听坏人的话”，而是将防线拆成互不替代的出站、入口、解析与语义四道纵深边界，专门堵死 <BpTerm id="dns-rebinding">DNS 重绑定（DNS Rebinding）</BpTerm>、压缩炸弹与间接提示注入：
        </p>

        <div className="bp-layers">
          <div className="bp-layer">
            <span className="bp-layer-name">
              出站防线 · 先验后扣与字面 IP 钉死 <small>零 DNS · 零 TCP · 零扣费拦截</small>
            </span>
            <p>
              <strong>公网白名单基线</strong>：默认仅放行公网 <code>https://</code>，严禁私网、回环、链路本地（含 <code>169.254.169.254</code>）与 IPv4 映射 IPv6 地址。
            </p>
            <p>
              <strong>本机模型显式授权</strong>：本地 Ollama / vLLM 等 HTTP 服务仅允许部署侧通过精确 <code>(scheme, host, port)</code> 白名单环境变量放行。
            </p>
            <p>
              <strong>无网前置验址与防泄密</strong>：在账本预算冻结之前先完成离线地址校验，违规地址触发零 DNS、零 TCP、零扣费；建连阶段关闭环境代理与 HTTP 3xx 自动重定向，杜绝跳转第三方域名泄漏 <code>Authorization: Bearer</code> 凭据。
            </p>
          </div>
          <div className="bp-layer bp-layer-channel">
            <span className="bp-layer-name">
              输入与解析防线 · 无密钥子进程与被动资料合同 <small>进程树强杀 · 只告警不删文</small>
            </span>
            <p>
              <strong>入口体量硬限</strong>：入口中间件按路由锁死 JSON 请求体字节上限与嵌套深度，防止畸形载荷拖垮主事件循环。
            </p>
            <p>
              <strong>一次性无密钥有界子进程</strong>：每份上传的 PDF / DOCX / 图片独立拉起无密钥子进程解析，不继承任何数据库或模型凭据，超时或超限即刻强杀整棵进程树。
            </p>
            <p>
              <strong>被动资料降权合同</strong>：消费外部面经前统一包裹被动数据权限声明并对尖括号与标签转义；五类规则扫描命中可疑注入时仅在元数据中标高亮提醒人工审核，<strong>绝不静默删文</strong>，确保安全工程岗关于“提示词注入原理”的合法考题不被误伤。
            </p>
          </div>
        </div>
      </BpSection>

      <BpSection number="03" title="方案横评：四组关键可靠性与安全边界的工程取舍">
        <p>
          在单机可部署与云端多实例兼容的双重约束下，每一条防线都对应明确的设计取舍与放弃项：
        </p>

        <BpTable
          headers={['问题域', '备选方案对比', 'InterviewBuddy 的选择', '放弃了什么 / 付出的代价']}
          rows={[
            [
              '防重复付费发件箱',
              '单机本地文件缓存 vs Kafka / RabbitMQ vs 共享 PostgreSQL 发件箱表',
              '共享 PG 表：(步骤标识, 输入哈希) 唯一键 + 单调隔离令牌 + 结果 SHA-256 校验 + ACK 门控 TTL',
              '淘汰容器重建即蒸发的本地文件，也免去独立消息队列运维负担；无状态重建或多节点接管均可实现 0 重复扣费',
            ],
            [
              '防御 DNS 重绑定',
              '保存配置时验一次 DNS vs 改写 URL 为 https://<ip> vs 替换 httpcore 网络后端直拨字面 IP',
              '建连层每次重验 DNS，底层 TCP 强制直拨已校验字面 IP，上层 Host 头与 TLS SNI 仍保留原始域名完成证书校验',
              '保存期校验存在校验到建连的时间差窗口；改写 URL 会破坏 TLS 证书域名校验；代价是耦合 httpcore 1.0.x 内部装配点，升级须跑真 TLS 回归',
            ],
            [
              '外部文档解析隔离',
              'API 进程线程池 vs 常驻解析进程池 vs 每文档一次性无密钥有界子进程',
              '一次性无密钥有界子进程（Windows Job Object / Linux RLIMIT 内存与 CPU 封顶 + 格式硬闸）',
              '线程池取消杀不死阻塞解析且与主服务共享内存；常驻池存在内存泄漏与状态污染摘除复杂度；代价是每份文档承担固定子进程冷启动开销',
            ],
            [
              '间接提示词注入防御',
              '命中关键词直接删文 vs 额外调一次模型判毒 vs 被动资料合同 + 扫描高亮 + 人工审核',
              '权限降权合同 + 标签尖括号转义 + 五类规则高亮告警写入元数据 + 严守人工审核后入库',
              '安全岗面经本身就考提示注入例题，硬删会破坏原文；额外模型判毒成本翻倍且自身仍可被注入；代价是词法提示仅辅助人工，靠输出白名单与人工把关兜底',
            ],
          ]}
        />
      </BpSection>

      <BpSection number="04" title="故障注入实测回执与传输层、子进程硬闸细则">
        <p>
          容错代码不能靠写完 <code>try / finally</code> 便盲目乐观。在 Windows 实机与真实隔离 PostgreSQL 16 上执行的四组破坏性故障注入验证，逐一锁死了跨节点接管与滚动排水的不变量：
        </p>

        <BpTable
          headers={['破坏性故障注入场景', '实机核心耗时指标', '不变量校验结论']}
          rows={[
            [
              '场景 A · 节点 A 写发件箱后 kill -9 强杀',
              '强杀耗时 25.2 ms；节点 B 接管重放 8,397.02 ms',
              '全程付费模型调用严格为 1 次（0 次重复付费），最终落分成功且发件箱完成 ACK 确认',
            ],
            [
              '场景 B · 优雅排水窗内短任务收尾',
              '优雅排水总耗时 934.82 ms',
              '付费调用 1 次，任务正常完结，租约彻底清空，零任务丢失',
            ],
            [
              '场景 C · 超出 250 ms 排水窗主动释租',
              '实际主动释租 492.35 ms（对比被动 TTL 45 s / 180 s）',
              '较被动租约过期提速 91×–365×，立即释租并标记结果待定，消除滚动发布僵尸锁死',
            ],
            [
              '场景 D · Windows 真子进程协作停机退出',
              '协作文件触发优雅退出耗时 848.07 ms',
              '退出码 0，无残留孤儿子进程；API 生命周期 30 s + 5 s 严守 35 s Docker 停止宽限',
            ],
          ]}
        />

        <BpQuote>
          真正强杀一次后台进程，才能看清僵尸租约、半截草稿与重复扣费究竟躲在哪个状态缝隙里：把 45 s / 180 s 被动租约等待压到 <strong>492.35 ms</strong> 主动释租，同时在 <code>kill -9</code> 下守住 <strong>0 次重复付费</strong>，后台任务才真正具备滚动发布能力。
        </BpQuote>

        <BpDeepDive
          title="展开工程硬闸细则 · 字面 IP 传输层、子进程资源上限与加密恢复守卫"
          subtitle="汇总 DNS 重验阈值、Windows Job / Linux RLIMIT、ZIP 膨胀比硬闸及凭据与隔离恢复协议"
        >
          <h4>1. 出站传输层字面 IP 钉死参数</h4>
          <ul>
            <li>
              <strong>受控 DNS 重验</strong>：替换 <code>httpcore</code> 底层网络后端，在每次 TCP 建连前独立重查 DNS；并发解析上限 <code>≤ 8</code>、单次超时 <code>≤ 3 s</code>、单域返回记录 <code>≤ 64</code> 条；只要答案集合中任意一条 IP 命中私网、回环、链路本地或映射私网段，立即整组拒绝。
            </li>
            <li>
              <strong>保 TLS 证书与禁重定向</strong>：TCP 层直拨通过校验的字面 IP，但完整保留原始域名用于 HTTP <code>Host</code> 头、TLS SNI 握手与证书主机名校验；客户端显式关闭环境变量代理继承与 HTTP 3xx 自动重定向，遇到跳转直接失败，彻底阻断认证头跨站泄漏。
            </li>
          </ul>

          <h4>2. 文档解析一次性无密钥子进程硬闸</h4>
          <ul>
            <li>
              <strong>跨平台操作系统配额</strong>：Windows 侧绑定不可继承 Job Object，统一锁死整棵进程树总内存、CPU 时间、子进程数上限 <code>≤ 4</code>，句柄关闭即同步强杀全部派生进程；Linux 侧拉起独立进程组，并在导入任何文档解析库之前预先施设 <code>RLIMIT_AS</code> 与 <code>RLIMIT_CPU</code> 内存/算力上限。
            </li>
            <li>
              <strong>防压缩炸弹与格式封顶</strong>：DOCX 归档严格限定条目数 <code>≤ 512</code>、展开总体积 <code>≤ 16 MiB</code>、单成员压缩膨胀比 <code>≤ 200×</code>，且全程采用流式解压与流式 CRC 校验不落盘；图片像素上限 <code>12,000,000</code> 像素；子进程标准输出聚合封顶 <code>400 KB</code>；单实例并发解析子进程上限 <code>≤ 3</code>。
            </li>
          </ul>

          <h4>3. 跨平台排水交接、凭据信封加密与隔离恢复守卫</h4>
          <ul>
            <li>
              <strong>两阶段排水语义</strong>：后台进程监听 <code>SIGINT / SIGTERM</code> 与 Windows 协作停机文件；收到信号后立即停止认领新单，排水窗内等待短任务自然收尾；尚未发起外部模型调用的任务无损退回待执行队列，已发出调用但超窗未回的长任务主动释放租约并记为结果待定。
            </li>
            <li>
              <strong>凭据与异常边界</strong>：持久化保存的模型 API Key 与代码仓库 Token 全部经上下文绑定 <code>AES-GCM</code> 信封加密落库；启动预检拒绝弱访问令牌与弱数据库口令；凭据支持过期、轮换、吊销与失败限速；全局异常中间件统一返回脱敏结构化响应，绝不向外部回显内部堆栈。
            </li>
            <li>
              <strong>加密备份与隔离恢复</strong>：数据库备份由 <code>pg_dump</code> 经 <code>age</code> 公钥加密落盘；恢复流程强制校验目标必须是全新测试库或备库，恢复后自动进入隔离观察态，物理阻断旧会话复用与自动触发付费模型调用。
            </li>
          </ul>
        </BpDeepDive>
      </BpSection>

      <BpSection number="05" title="代价清单、复核条件与三条生产底线">
        <BpBoundary title="代价清单 · 刻意放弃了什么，以及何时推翻重做">
          <ul>
            <li>
              <strong>操作系统进程配额不等于内核容器沙箱</strong>：Windows Job Object 与 Linux <code>RLIMIT</code> 精准封住了内存溢出、CPU 耗尽与进程树爆炸，但并非 seccomp 或命名空间级别的文件系统隔离，因此任意高危代码执行能力继续保持默认关闭。<strong>复核条件</strong>：仅当产品确实需要在线运行用户不可信代码时，再引入独立微虚拟机或无特权容器沙箱。
            </li>
            <li>
              <strong>字面 IP 钉死耦合底层传输库次版本且未实现双栈回退</strong>：自定义传输层绑定 <code>httpcore 1.0.x</code> 内部连接钩子，且当前仅拨号首个通过校验的公网 IP，未实现 IPv4 / IPv6 双栈 Happy Eyeballs 顺序回退。<strong>复核条件</strong>：每次升级 HTTP 客户端主次版本均须重跑真实 TLS SNI 与 IP 钉死回归；接入高可用双栈上游节点时补齐多 IP 顺序回退。
            </li>
            <li>
              <strong>三套后台队列暂未强行合并为单一重型任务框架</strong>：考试评分、项目源码分析与播客生成三类异步队列目前保持独立实现，但共享统一的租约心跳与优雅排水语义，换取低耦合与单机极简运维。<strong>复核条件</strong>：迈向多租户高并发集群调度时，再统一收敛至基于 PostgreSQL <code>SKIP LOCKED</code> 的通用任务调度层。
            </li>
          </ul>
        </BpBoundary>

        <ol>
          <li>
            <strong>昂贵的外部推理调用必须配共享事务发件箱</strong>：没有持久化的步骤与输入哈希收据，任何看似优雅的自动重试都可能在崩溃瞬间替供应商多刷一倍账单。
          </li>
          <li>
            <strong>安全边界必须焊死在传输层与进程边界，而非提示词里</strong>：把地址校验压进建连期、把畸形文档关进一次性无密钥子进程、把外部文本降权成被动资料并留人工审核，才能形成真正互不替代的纵深防御。
          </li>
          <li>
            <strong>用真实 <code>kill -9</code> 检验恢复路径，而不是相信代码里的清理分支</strong>：唯有在进程毫无征兆瞬间消失的实测里，僵尸租约与重复扣费才会无所遁形。
          </li>
        </ol>

        <p className="bp-em">
          让一套 AI Agent 在生产环境显得像玩具的，往往不是模型不够聪明，而是强杀一次进程就重复扣费、塞进一份畸形压缩文档就拖垮整台主机。
        </p>
      </BpSection>
    </div>
  )
}
