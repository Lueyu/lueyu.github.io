import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react'
import { createBrowserRouter, Navigate, Outlet, RouterProvider, useLocation, useNavigate } from 'react-router'
import App from './App'
import RouteErrorBoundary, { clearChunkReloadFlag } from './components/RouteErrorBoundary'
import SiteHeader from './components/SiteHeader'
import { registerRouter } from './lib/agentTools'
import { routeLoaders, scheduleIdleRoutePrefetch } from './lib/routePrefetch'
import { useAgentSession } from './lib/useAgentSession'

const AgentPanel = lazy(() => import('./components/AgentPanel'))
const PageLens = lazy(() => import('./components/PageLens'))
const InterviewTour = lazy(() => import('./components/InterviewTour'))
const SiteSearch = lazy(() => import('./components/SiteSearch'))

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
    const onStartTour = () => setShowTour(true)
    window.addEventListener('lueyu-agent:start-tour', onStartTour)
    return () => window.removeEventListener('lueyu-agent:start-tour', onStartTour)
  }, [])

  return (
    <>
      <SiteHeader />
      <Outlet />
      {searchMounted && (
        <Suspense fallback={null}>
          <SiteSearch autoOpenOnMount />
        </Suspense>
      )}
      {agentMounted && (
        <Suspense fallback={null}>
          <AgentPanel />
        </Suspense>
      )}
      {pathname !== '/' && (
        <Suspense fallback={null}>
          <PageLens />
        </Suspense>
      )}
      {showTour && (
        <Suspense fallback={null}>
          <InterviewTour
            onClose={() => setShowTour(false)}
            navigate={async (to) => {
              await routerNavigate(to)
            }}
          />
        </Suspense>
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
