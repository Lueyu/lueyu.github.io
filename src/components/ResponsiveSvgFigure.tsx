import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNight } from './ThemeToggle'
import '../rag-v3-figures.css'

export type SvgVariantKey = 'desktopLight' | 'desktopDark' | 'mobileLight' | 'mobileDark'
export type SvgVariantLoaders = Record<SvgVariantKey, () => Promise<{ default: string }>>

const svgCache = new Map<string, string>()

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
    return window.matchMedia(query).matches
  })

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const mql = window.matchMedia(query)
    const onChange = (event: MediaQueryListEvent) => setMatches(event.matches)
    setMatches(mql.matches)
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [query])

  return matches
}

export function useLazyRawSvg(cacheKey: string, loader: () => Promise<{ default: string }>): string | null {
  const [svg, setSvg] = useState<string | null>(() => svgCache.get(cacheKey) ?? null)

  useEffect(() => {
    const cached = svgCache.get(cacheKey)
    if (cached) {
      setSvg(cached)
      return
    }
    let cancelled = false
    void loader()
      .then((mod) => {
        svgCache.set(cacheKey, mod.default)
        if (!cancelled) setSvg(mod.default)
      })
      .catch(() => {
        // Keep previous rendered frame if network fails transiently.
      })
    return () => {
      cancelled = true
    }
  }, [cacheKey, loader])

  return svg
}

type LayoutMode = 'auto' | 'desktop' | 'mobile'

export default function ResponsiveSvgFigure({
  id,
  loaders,
  ariaLabel,
  caption,
  desktopAspect = '1600 / 900',
  mobileAspect = '440 / 1200',
}: {
  id: string
  loaders: SvgVariantLoaders
  ariaLabel: string
  caption: string
  desktopAspect?: string
  mobileAspect?: string
}) {
  const isNight = useNight()
  const isNarrow = useMediaQuery('(max-width: 820px)')
  const [layout, setLayout] = useState<LayoutMode>('auto')
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const effectiveMobile = layout === 'mobile' || (layout === 'auto' && isNarrow)
  const variantKey: SvgVariantKey = effectiveMobile
    ? isNight
      ? 'mobileDark'
      : 'mobileLight'
    : isNight
      ? 'desktopDark'
      : 'desktopLight'

  const activeSvg = useLazyRawSvg(`${id}:${variantKey}`, loaders[variantKey])

  function toggleLayout() {
    setLayout((prev) => {
      if (prev === 'auto') return isNarrow ? 'desktop' : 'mobile'
      return prev === 'mobile' ? 'desktop' : 'mobile'
    })
  }

  return (
    <figure className="rag3-figure rag3-breakout" data-layout={effectiveMobile ? 'mobile' : 'desktop'}>
      <div
        className="rag3-stage"
        role="button"
        tabIndex={0}
        aria-label={`点击放大查看：${ariaLabel}`}
        onClick={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            setOpen(true)
          }
        }}
      >
        {activeSvg ? (
          <div
            className={`rag3-svg-host ${effectiveMobile ? 'rag3-svg-mobile' : 'rag3-svg-desktop'}`}
            aria-hidden="true"
            dangerouslySetInnerHTML={{ __html: activeSvg }}
          />
        ) : (
          <div
            className={`rag3-svg-host rag3-svg-placeholder ${effectiveMobile ? 'rag3-svg-mobile' : 'rag3-svg-desktop'}`}
            style={{ aspectRatio: effectiveMobile ? mobileAspect : desktopAspect }}
            aria-hidden="true"
          />
        )}
      </div>

      <div className="rag3-meta">
        <figcaption className="rag3-caption">{caption}</figcaption>
        <div className="rag3-actions">
          <button type="button" className="rag3-btn" onClick={toggleLayout}>
            {effectiveMobile ? '切横版全景' : '切竖版视图'}
          </button>
          <button type="button" className="rag3-btn" onClick={() => setOpen(true)}>
            放大查看
          </button>
        </div>
      </div>

      {open &&
        activeSvg &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="rag3-modal"
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            onClick={() => setOpen(false)}
          >
            <div className="rag3-modal-bar" onClick={(e) => e.stopPropagation()}>
              <span>{caption}</span>
              <div className="rag3-actions">
                <button type="button" className="rag3-modal-close" onClick={toggleLayout}>
                  {effectiveMobile ? '切横版全景' : '切竖版视图'}
                </button>
                <button type="button" className="rag3-modal-close" onClick={() => setOpen(false)}>
                  关闭 (Esc)
                </button>
              </div>
            </div>
            <div
              className={`rag3-modal-canvas${effectiveMobile ? ' is-mobile-view' : ''}`}
              onClick={(e) => e.stopPropagation()}
              dangerouslySetInnerHTML={{ __html: activeSvg }}
            />
          </div>,
          document.body,
        )}
    </figure>
  )
}
