type RouteModule = Promise<{ default: React.ComponentType }>

const loadedRoutes = new Set<string>()
let idlePrefetchScheduled = false
let agentPanelPrefetched = false

export const loadAgentPanel = () => import('../components/AgentPanel') as RouteModule

export function prefetchAgentPanel(): void {
  if (agentPanelPrefetched) return
  agentPanelPrefetched = true
  void loadAgentPanel().catch(() => {
    agentPanelPrefetched = false
  })
}

export const routeLoaders = {
  '/evolution': () => import('../pages/EvolutionPage') as RouteModule,
  '/blog': () => import('../pages/BlogPage') as RouteModule,
  '/blog/:slug': () => import('../pages/BlogPostPage') as RouteModule,
  '/resume': () => import('../pages/ResumePage') as RouteModule,
  '/projects': () => import('../pages/ProjectsPage') as RouteModule,
  '/projects/aidr': () => import('../pages/AidrPage') as RouteModule,
  '/projects/squabble': () => import('../pages/SquabblePage') as RouteModule,
  '/projects/:projectId': () => import('../pages/ProjectDetailPage') as RouteModule,
  '*': () => import('../pages/NotFoundPage') as RouteModule,
} as const

export type PrefetchableRoute = keyof typeof routeLoaders

export function prefetchRoute(path: PrefetchableRoute): void {
  if (loadedRoutes.has(path)) return
  loadedRoutes.add(path)
  void routeLoaders[path]().catch(() => {
    // Allow retry later if the background prefetch failed due to transient network loss.
    loadedRoutes.delete(path)
  })
}

const PRIMARY_IDLE_ROUTES: readonly PrefetchableRoute[] = [
  '/projects',
  '/blog',
  '/resume',
  '/evolution',
]

export function scheduleIdleRoutePrefetch(): void {
  if (idlePrefetchScheduled || typeof window === 'undefined') return
  idlePrefetchScheduled = true

  const connection = (
    navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
  ).connection
  if (connection?.saveData || connection?.effectiveType === '2g' || connection?.effectiveType === 'slow-2g') {
    return
  }

  const runQueue = (index: number) => {
    if (index >= PRIMARY_IDLE_ROUTES.length) return
    const next = PRIMARY_IDLE_ROUTES[index]
    const loader = routeLoaders[next]
    if (!loadedRoutes.has(next)) {
      loadedRoutes.add(next)
      void loader()
        .catch(() => {
          loadedRoutes.delete(next)
        })
        .finally(() => {
          window.setTimeout(() => runQueue(index + 1), 250)
        })
      return
    }
    window.setTimeout(() => runQueue(index + 1), 100)
  }

  const start = () => {
    const ric = (
      window as Window & {
        requestIdleCallback?: (cb: IdleRequestCallback, opts?: IdleRequestOptions) => number
      }
    ).requestIdleCallback
    if (typeof ric === 'function') {
      ric(() => runQueue(0), { timeout: 2500 })
    } else {
      globalThis.setTimeout(() => runQueue(0), 1500)
    }
  }

  if (document.readyState === 'complete') {
    start()
  } else {
    window.addEventListener('load', start, { once: true })
  }
}
