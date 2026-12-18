export type BlogProjectGroup = 'InterviewBuddy' | 'AIDR' | 'Squabble'

export interface ProjectSubsystemNode {
  id: string
  label: string
  shortLabel: string
}

export interface BlogProjectBlueprint {
  group: BlogProjectGroup
  displayName: string
  projectSlug: string
  badgeLabel: string
  tone: 'blue' | 'coral' | 'green'
  oneLiner: string
  overviewSlug?: string
  overviewReady: boolean
  overviewCta: string
  projectPagePath: string
  repoUrl: string
  subsystems: ProjectSubsystemNode[]
}

export const BLOG_PROJECT_BLUEPRINTS: Record<BlogProjectGroup, BlogProjectBlueprint> = {
  InterviewBuddy: {
    group: 'InterviewBuddy',
    displayName: 'InterviewBuddy',
    projectSlug: 'agent-interview',
    badgeLabel: '主力旗舰',
    tone: 'blue',
    oneLiner: '生产级 AI 面试准备 Agent：整合个人资料检索、多轮模拟面试、上下文缓存与自动复盘闭环。',
    overviewSlug: 'interviewbuddy-system-overview',
    overviewReady: true,
    overviewCta: '先读全景导读（8 分钟建立全局） →',
    projectPagePath: '/projects/agent-interview',
    repoUrl: 'https://github.com/Lueyu/InterviewBuddy',
    subsystems: [
      { id: 'product', label: '1. 产品工作台', shortLabel: '产品' },
      { id: 'orchestration', label: '2. 编排与路由', shortLabel: '路由' },
      { id: 'rag', label: '3. 混合检索 RAG', shortLabel: 'RAG' },
      { id: 'context', label: '4. 上下文与缓存', shortLabel: '上下文' },
      { id: 'eval', label: '5. 评测与自进化', shortLabel: '评测' },
      { id: 'reliability', label: '6. 可靠与可观测', shortLabel: '可观测' },
    ],
  },
  AIDR: {
    group: 'AIDR',
    displayName: 'AIDR',
    projectSlug: 'aidr',
    badgeLabel: '安全与底座',
    tone: 'coral',
    oneLiner: '从真实工具调用图推导 AI Agent 爆炸半径的数据韧性平台，以及 11 规则轨迹风险评测基准。',
    overviewSlug: 'aidr-system-overview',
    overviewReady: true,
    overviewCta: '先读全景导读（6 分钟建立全局） →',
    projectPagePath: '/projects/aidr',
    repoUrl: 'https://github.com/Lueyu/AIDR-trace-dataset',
    subsystems: [
      { id: 'graph', label: '1. 观测与保护图', shortLabel: '保护图' },
      { id: 'k8s', label: '2. 零后门 K8s 底座', shortLabel: 'K8s 底座' },
      { id: 'guard', label: '3. 风险基准与判官', shortLabel: '风险判官' },
    ],
  },
  Squabble: {
    group: 'Squabble',
    displayName: 'Squabble',
    projectSlug: 'squabble',
    badgeLabel: '多 Agent 投研',
    tone: 'green',
    oneLiner: '把多空辩论收敛进可追溯研报的自托管投研工作台，内置双语财报 RAG 与风控硬门。',
    overviewSlug: 'squabble-system-overview',
    overviewReady: true,
    overviewCta: '先读全景导读（6 分钟建立全局） →',
    projectPagePath: '/projects/squabble',
    repoUrl: 'https://github.com/Lueyu/squabble',
    subsystems: [
      { id: 'contract', label: '1. 辩论与发布契约', shortLabel: '发布契约' },
      { id: 'workbench', label: '2. 日常工作台', shortLabel: '工作台' },
      { id: 'fin-rag', label: '3. 双语财报 RAG', shortLabel: '财报 RAG' },
      { id: 'risk', label: '4. 风控与模拟盘', shortLabel: '风控门' },
    ],
  },
}

export const BLOG_PROJECT_ORDER: readonly BlogProjectGroup[] = ['InterviewBuddy', 'AIDR', 'Squabble']

export function getBlogProjectBlueprint(group: BlogProjectGroup): BlogProjectBlueprint {
  return BLOG_PROJECT_BLUEPRINTS[group]
}
