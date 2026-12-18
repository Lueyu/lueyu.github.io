import { useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import ThemeToggle from './ThemeToggle'
import { setTheme } from '../lib/theme'
import { toggleLocale, useLocale } from '../lib/locale'
import { setDrawerOpen, useAgentSession } from '../lib/useAgentSession'
import { getSiteCopy } from '../lib/siteCopy'
import { prefetchAgentPanel, prefetchRoute } from '../lib/routePrefetch'
import '../navigation.css'

export default function SiteHeader() {
  const navigate = useNavigate()
  const location = useLocation()
  const locale = useLocale()
  const session = useAgentSession()
  const copy = getSiteCopy(locale)

  useEffect(() => {
    const openResume = () => {
      void navigate('/resume')
    }
    const applyTheme = (event: Event) => {
      const mode = (event as CustomEvent<string>).detail
      if (mode === 'day' || mode === 'night') setTheme(mode)
    }
    window.addEventListener('lueyu:open-resume', openResume)
    window.addEventListener('lueyu-agent:set-theme', applyTheme)
    return () => {
      window.removeEventListener('lueyu:open-resume', openResume)
      window.removeEventListener('lueyu-agent:set-theme', applyTheme)
    }
  }, [navigate])

  function handleAgentTrigger() {
    if (location.pathname === '/') {
      const composer = document.getElementById('home-agent-input') as HTMLInputElement | null
      if (composer) {
        composer.scrollIntoView({ behavior: 'smooth', block: 'center' })
        window.setTimeout(() => composer.focus({ preventScroll: true }), 320)
        return
      }
    }
    setDrawerOpen(!session.drawerOpen)
  }

  return (
    <>
      <a className="site-skip-link" href={location.pathname === '/' ? '#main-content' : '#project-content'}>
        {copy.nav.skipToContent}
      </a>
      <header className="reading-header">
        <nav aria-label="主要导航" className="reading-nav">
          <Link
            className="reading-avatar-link"
            to="/#home"
            aria-label={copy.nav.homeAria}
            title={copy.nav.homeAria}
          >
            <img src="/images/avatar.webp" alt="Lueyu" width={30} height={30} decoding="async" />
          </Link>
          <Link
            className="pill-nav-link"
            to="/projects"
            onPointerEnter={() => prefetchRoute('/projects')}
            onFocus={() => prefetchRoute('/projects')}
            aria-current={location.pathname.startsWith('/projects') ? 'location' : undefined}
          >
            {copy.nav.projects}
          </Link>
          <Link
            className="pill-nav-link"
            to="/evolution"
            onPointerEnter={() => prefetchRoute('/evolution')}
            onFocus={() => prefetchRoute('/evolution')}
            aria-current={location.pathname.startsWith('/evolution') ? 'page' : undefined}
          >
            {copy.nav.evolution}
          </Link>
          <Link
            className="pill-nav-link"
            to="/blog"
            onPointerEnter={() => prefetchRoute('/blog')}
            onFocus={() => prefetchRoute('/blog')}
            aria-current={location.pathname.startsWith('/blog') ? 'page' : undefined}
          >
            {copy.nav.blog}
          </Link>
          <Link
            className="pill-nav-link"
            to="/resume"
            onPointerEnter={() => prefetchRoute('/resume')}
            onFocus={() => prefetchRoute('/resume')}
            aria-current={location.pathname === '/resume' ? 'page' : undefined}
          >
            {copy.nav.resume}
          </Link>
          <span className="reading-nav-divider" aria-hidden="true" />
          <button
            type="button"
            className="pill-nav-link pill-nav-agent"
            onClick={handleAgentTrigger}
            onPointerEnter={prefetchAgentPanel}
            onFocus={prefetchAgentPanel}
            title={copy.nav.agentTitle}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8L12 2z" />
            </svg>
            <span>{copy.nav.agent}</span>
          </button>
          <button
            type="button"
            className="pill-icon-button"
            aria-label={copy.nav.searchLabel}
            title={`${copy.nav.searchLabel} (/ · Ctrl+K)`}
            onClick={() => window.dispatchEvent(new CustomEvent('lueyu:open-search'))}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </button>
          <button
            type="button"
            className="pill-icon-button pill-lang-button"
            onClick={toggleLocale}
            aria-label={locale === 'zh-CN' ? 'Switch to English' : '切换为中文'}
            title={locale === 'zh-CN' ? 'Switch to English' : '切换为中文'}
          >
            {locale === 'zh-CN' ? 'EN' : '中'}
          </button>
          <ThemeToggle />
        </nav>
      </header>
    </>
  )
}
