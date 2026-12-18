import { Component, lazy, Suspense, useEffect, useLayoutEffect, useState, type ReactNode } from 'react'
import { createBrowserRouter, Navigate, Outlet, RouterProvider, useLocation, useNavigate } from 'react-router'
import App from './App'
import RouteErrorBoundary, {
  clearChunkReloadFlag,
  isChunkLoadError,
  triggerChunkReloadOnce,
} from './components/RouteErrorBoundary'
import SiteHeader from './components/SiteHeader'
import { registerRouter } from './lib/agentTools'
import { loadAgentPanel, routeLoaders, scheduleIdleRoutePrefetch } from './lib/routePrefetch'
import { setDrawerOpen, useAgentSession } from './lib/useAgentSession'

const AgentPanel = lazy(loadAgentPanel)
const PageLens = lazy(() => import('./components/PageLens'))
const InterviewTour = lazy(() => import('./components/InterviewTour'))
const SiteSearch = lazy(() => import('./components/SiteSearch'))

class OverlayErrorBoundary extends Component<
  { children: ReactNode; onRecover?: () => void },
  { hasError: boolean }
> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: unknown) {
    if (isChunkLoadError(error) && triggerChunkReloadOnce()) {
      return
    }
    this.props.onRecover?.()
  }

  render() {
    if (this.state.hasError) return null
    return this.props.children
  }
}

function isEditableTarget(target: EventTarget | null): boolean {
  return (
    target instanceof Element &&
    Boolean(
      target.closest(
        'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]',
      ),
    )
  )
}

function RouteFrame() {
  const { pathname, hash, key } = useLocation()
  const session = useAgentSession()
  const [showTour, setShowTour] = useState(false)
  const [agentMounted, setAgentMounted] = useState(() => session.drawerOpen)
  const [searchMounted, setSearchMounted] = useState(false)
  const routerNavigate = useNavigate()

  useEffect(() => {
    if (session.drawerOpen) setAgentMounted(true)
  }, [session.drawerOpen])

  useEffect(() => {
    if (searchMounted) return
    const triggerSearch = () => setSearchMounted(true)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.repeat || isEditableTarget(event.target)) return
      const slash = event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey
      const commandK = event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey
      if (!slash && !commandK) return
      event.preventDefault()
      setSearchMounted(true)
    }
    window.addEventListener('lueyu:open-search', triggerSearch)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('lueyu:open-search', triggerSearch)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [searchMounted])

  useLayoutEffect(() => {
    clearChunkReloadFlag()
    if (pathname === '/' && (hash === '#about' || hash === '#experience')) {
      void routerNavigate('/blog', { replace: true })
      return
    }
    if (hash) {
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({
        behavior: 'instant' as ScrollBehavior,
      })
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    }
  }, [pathname, hash, key, routerNavigate])

  useEffect(() => {
    scheduleIdleRoutePrefetch()
  }, [])

  useEffect(() => {
    const onPreloadError = (event: Event) => {
      if (triggerChunkReloadOnce()) {
        event.preventDefault()
      }
    }
    window.addEventListener('vite:preloadError', onPreloadError)
    return () => window.removeEventListener('vite:preloadError', onPreloadError)
  }, [])

  useEffect(() => {
    const onStartTour = () => setShowTour(true)
    window.addEventListener('lueyu-agent:start-tour', onStartTour)
    return () => window.removeEventListener('lueyu-agent:start-tour', onStartTour)
  }, [])

  return (
    <>
      <SiteHeader />
      <Outlet />
      {searchMounted && (
        <OverlayErrorBoundary onRecover={() => setSearchMounted(false)}>
          <Suspense fallback={null}>
            <SiteSearch autoOpenOnMount />
          </Suspense>
        </OverlayErrorBoundary>
      )}
      {agentMounted && (
        <OverlayErrorBoundary
          onRecover={() => {
            setDrawerOpen(false)
            setAgentMounted(false)
          }}
        >
          <Suspense fallback={null}>
            <AgentPanel />
          </Suspense>
        </OverlayErrorBoundary>
      )}
      {pathname !== '/' && (
        <OverlayErrorBoundary>
          <Suspense fallback={null}>
            <PageLens />
          </Suspense>
        </OverlayErrorBoundary>
      )}
      {showTour && (
        <OverlayErrorBoundary onRecover={() => setShowTour(false)}>
          <Suspense fallback={null}>
            <InterviewTour
              onClose={() => setShowTour(false)}
              navigate={async (to) => {
                await routerNavigate(to)
              }}
            />
          </Suspense>
        </OverlayErrorBoundary>
      )}
    </>
  )
}

const router = createBrowserRouter([
  {
    Component: RouteFrame,
    HydrateFallback: () => null,
    errorElement: <RouteErrorBoundary />,
    children: [
      { path: '/', Component: App },
      { path: '/evolution', lazy: async () => ({ Component: (await routeLoaders['/evolution']()).default }) },
      { path: '/blog', lazy: async () => ({ Component: (await routeLoaders['/blog']()).default }) },
      { path: '/blog/:slug', lazy: async () => ({ Component: (await routeLoaders['/blog/:slug']()).default }) },
      { path: '/resume', lazy: async () => ({ Component: (await routeLoaders['/resume']()).default }) },
      { path: '/projects', lazy: async () => ({ Component: (await routeLoaders['/projects']()).default }) },
      {
        path: '/projects/aidr',
        lazy: async () => ({
          Component: (await routeLoaders['/projects/aidr']()).default,
        }),
      },
      {
        path: '/projects/squabble',
        lazy: async () => ({
          Component: (await routeLoaders['/projects/squabble']()).default,
        }),
      },
      {
        path: '/projects/daily-portfolio',
        element: <Navigate to="/projects/squabble" replace />,
      },
      {
        path: '/projects/interviewbuddy',
        element: <Navigate to="/projects/agent-interview" replace />,
      },
      {
        path: '/projects/careerpilot',
        element: <Navigate to="/projects/agent-interview" replace />,
      },
      {
        path: '/projects/:projectId',
        lazy: async () => ({
          Component: (await routeLoaders['/projects/:projectId']()).default,
        }),
      },
      {
        path: '*',
        lazy: async () => ({
          Component: (await routeLoaders['*']()).default,
        }),
      },
    ],
  },
])

registerRouter(router)

export default function SiteRoutes() {
  return <RouterProvider router={router} />
}
