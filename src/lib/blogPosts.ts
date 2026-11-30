export interface BlogPostMeta {
  slug: string
  title: string
  subtitle: string
  topic: string
  date: string
  dateLabel: string
  readingTime: string
  description: string
  tags: string[]
  repo?: string
  projectSlug?: string
  footerNote?: string
}

export const BLOG_POSTS: BlogPostMeta[] = [
  {
    slug: 'careerpilot-product-redesign',
    title: '我为什么放弃了 CareerPilot 的旧设计',
    subtitle: '功能已经不少，准备工作仍要自己组织。我怎样重新安排聊天、资料和练习的关系。',
    topic: 'CAREERPILOT · 产品设计',
    date: '2026-11-27',
    dateLabel: '2026.11.27',
    readingTime: '约 10 分钟',
    description: '一次围绕产品逻辑的改版记录：为什么以 Agent 工作台连接面试准备，为什么保留资料库和能力对标，以及聊天里的角色、技能、图形界面与文字解释各自解决什么问题。',
    tags: ['CAREERPILOT', '产品设计', 'AI AGENTS', '交互设计'],
    repo: 'https://github.com/Lueyu/CareerPilot',
    footerNote: '本文记录 2026 年 11 月的产品设计取舍。新旧界面对比来自实机截图，Figma 配图为设计稿并含示意数据，不代表全部能力已上线或学习效果已验证。',
  },
  {
    slug: 'careerpilot-agent-workspace',
    title: '把面试系统收进聊天框，先修掉那个“完成”按钮',
    subtitle: '从题库的 30 条与 12 条，到一份只读取已接受答案的复盘报告。',
    topic: 'CAREERPILOT · AGENT 与学习流程',
    date: '2026-11-27',
    dateLabel: '2026.11.27',
    readingTime: '约 9 分钟',
    description: '把学习和模拟面试围绕 Agent 重新组织后，题库列表改为直接返回记录，练习推进要等待真实作答与保存完成的点评。34 条界面操作文案的回归，又找出了会被当成答案的按钮文字。',
    tags: ['CAREERPILOT', 'AI AGENTS', '模拟面试', '作答证据', '交互设计'],
    repo: 'https://github.com/Lueyu/CareerPilot',
    footerNote: '本地面试练习系统的工程记录。配图中的隔离验收使用测试数据；完整流程使用受控本地响应，未验证真实模型点评质量、长期学习效果或求职结果。',
  },
  {
    slug: 'careerpilot-auto-routing',
    title: '24 道盲测题，CareerPilot 的 Auto 多选对了 7 道',
    subtitle: '一次等了 42 秒的项目问答，让我重新量了选档准确率、资料召回和首段正文延迟。',
    topic: 'CAREERPILOT · 模型路由',
    date: '2026-11-24',
    dateLabel: '2026.11.24',
    readingTime: '约 9 分钟',
    description: '跨岗位盲测从 12/24 到 19/24，项目代码行的 Recall@8 从 54.5% 到 78.0%。两轮真实模型对照的延迟走向相反，还有一道门店调拨题，路由依然判错了。',
    tags: ['模型路由', '资料检索', 'TTFT', '故障恢复', 'CAREERPILOT'],
    footerNote: '2026 年 11 月的本机工程记录。评测题、项目和账户为合成样例。延迟对照使用真实模型服务。',
  },
  {
    slug: 'squabble-financial-rag',
    title: '前 20 条平均召回率达到 95.83%，财报问答还漏了一题',
    subtitle: '我怎样设计 Squabble 资料库，并用公开财报追查入库、检索、重排和引用',
    topic: 'SQUABBLE · 资料库与 RAG 评测',
    date: '2026-11-24',
    dateLabel: '2026.11.24',
    readingTime: '约 10 分钟',
    description:
      '从 Apple 财报的真实上传和页码定位，到 Meta 分部亏损的证据回放。用公开财报拆测检索和作答，最终盲重排把答案正确性从 83.90% 提到 90.55%，达到 15 项门槛中的 13 项。',
    tags: ['SQUABBLE', 'RAG', '财报', '离线评测', '证据追溯'],
    repo: 'https://github.com/Lueyu/squabble',
    projectSlug: 'squabble',
    footerNote: '结果来自公开财报、隔离资料库和 Codex 离线实验。15 项门槛为本实验预先设定的技术目标。',
  },
  {
    slug: 'careerpilot-streaming-polish',
    title: '流式体验不是“字在动”：把学习助手的 60 秒空白修成“思考先可见”',
    subtitle: '三把尺子定位延迟，两个设计取舍修好“假流式”——推理模型的 thinking 是信号不是噪音',
    topic: 'CAREERPILOT · 流式与推理模型',
    date: '2026-11-24',
    dateLabel: '2026.11.24',
    readingTime: '约 9 分钟',
    description:
      'AI 面试教练的聊天回复从“等 30–60 秒空白、然后一块块跳”修成“思考面板先亮起、正文 60ms 级流出”；首段正文 p50 仍约 10.9–12.8 秒（真实模型配对测量）。根因是推理模型的 reasoning_content 被流式解析器当噪音丢弃、思考 token 吃满输出预算导致截断重试、0.5 秒数据库轮询加整段 markdown 重渲染造成卡顿。',
    tags: ['STREAMING', 'REASONING MODEL', 'SSE', 'UX', 'CAREERPILOT'],
    repo: 'https://github.com/Lueyu/agent-interview',
    projectSlug: 'agent-interview',
    footerNote: 'CareerPilot 本地个人实例；未发布为公开服务，文中数据来自本机真实模型链路验证。',
  },
  {
    slug: 'zero-backdoors-aidr-on-kubernetes',
    title: '零后门：我把整套 AI 平台搬进了 Kubernetes',
    subtitle: '能回答“系统真的跑在这里吗”的测试只有一个：把集群之外的一切全部停掉，看还剩什么活着',
    topic: 'AIDR · KUBERNETES',
    date: '2026-11-11',
    dateLabel: '2026.11.11',
    readingTime: '约 12 分钟',
    description:
      '16 容器 14 Pod 全部迁入单节点 kind 集群，拆除观测数据的无 selector Service 后门；三个上线以来从未真正工作过的缺陷被全新集群一次挖出；vLLM-Ascend 昇腾推理闭环，357 个 E2E 用例在 compose 完全停止的状态下通过。',
    tags: ['KUBERNETES', 'AIDR', '基础设施', '可观测性'],
    repo: 'https://github.com/rainbow0432-dev/aidr-server',
    projectSlug: 'aidr',
    footerNote: 'PR #51 与 #55 开放评审；部署基座面向单节点 kind，代价与继承妥协见正文「代价清单」。',
  },
  {
    slug: 'rebuilding-squabble-for-daily-use',
    title: '把 Squabble 改成一个我愿意每天打开的 AI 投研工具',
    subtitle: '按真实使用动线的架构重构：估值语义、版本化研究技能与来源可追溯的数据中心',
    topic: 'SQUABBLE · 架构与实现',
    date: '2026-11-10',
    dateLabel: '2026.11.10',
    readingTime: '约 8 分钟',
    description:
      '按每天真实的使用动线重排产品与架构：多账户估值语义分离、自然语言策略编译成可检查的结构化规则、九个带版本的研究技能，以及贯穿报告与记忆的资料来源链。回归 1010 项后端与 443 项前端测试。',
    tags: ['SQUABBLE', 'ARCHITECTURE', 'AI AGENTS', '工程实践'],
    repo: 'https://github.com/Lueyu/squabble',
    projectSlug: 'squabble',
    footerNote: '研究输出不构成投资建议；模拟盘结果不代表真实收益。',
  },
  {
    slug: 'squabble-from-debate-to-silence',
    title: 'Squabble: From Debate to Silence',
    subtitle: '一个投研 Multi-Agent 是怎么把“讨论”关进报告里的',
    topic: 'MULTI-AGENT · 投研',
    date: '2026-11-06',
    dateLabel: '2026.11.06',
    readingTime: '约 18 分钟',
    description:
      '几个本地 Agent 依次汇报的投研工作台，经过群聊、决策链两次失败，最终落定为两条互不污染的链路：严肃研究沉进报告，频道只消费报告批准过的事实，用审核过的模板编译出短句。',
    tags: ['MULTI-AGENT', 'SQUABBLE', '发布契约', '人机交互'],
    repo: 'https://github.com/Lueyu/squabble',
    projectSlug: 'squabble',
    footerNote: '研究输出不构成投资建议；文中接口与状态为设计定稿，尚未接入生产实测。',
  },
]

export type BlogTopicGroup = 'CareerPilot' | 'Squabble' | 'AIDR'

export const BLOG_TOPIC_GROUPS: readonly BlogTopicGroup[] = ['CareerPilot', 'Squabble', 'AIDR']

export function getBlogTopicGroup(post: BlogPostMeta): BlogTopicGroup {
  const haystack = `${post.topic} ${post.slug} ${post.tags.join(' ')}`.toLowerCase()
  if (haystack.includes('careerpilot') || haystack.includes('agent-interview')) return 'CareerPilot'
  if (haystack.includes('aidr')) return 'AIDR'
  return 'Squabble'
}

export function getBlogTopicCounts(posts: readonly BlogPostMeta[] = BLOG_POSTS): Array<{ group: BlogTopicGroup; count: number }> {
  return BLOG_TOPIC_GROUPS.map((group) => ({
    group,
    count: posts.filter((post) => getBlogTopicGroup(post) === group).length,
  })).filter((entry) => entry.count > 0)
}

export function getPostsByYear(posts: readonly BlogPostMeta[]): Array<{ year: string; posts: BlogPostMeta[] }> {
  const map = new Map<string, BlogPostMeta[]>()
  for (const post of posts) {
    const year = post.date.slice(0, 4)
    const bucket = map.get(year)
    if (bucket) bucket.push(post)
    else map.set(year, [post])
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([year, items]) => ({ year, posts: items }))
}

export function formatShortMonthDay(date: string): string {
  const [, month, day] = date.split('-')
  if (!month || !day) return date
  return `${Number(month)}月${Number(day)}日`
}

export function getBlogPost(slug: string): BlogPostMeta | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug)
}
