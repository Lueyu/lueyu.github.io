import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNight } from './ThemeToggle'
import '../rag-v3-figures.css'

import archDesktopLight from '../assets/rag-v3/arch-desktop-light.svg?raw'
import archDesktopDark from '../assets/rag-v3/arch-desktop-dark.svg?raw'
import archMobileLight from '../assets/rag-v3/arch-mobile-light.svg?raw'
import archMobileDark from '../assets/rag-v3/arch-mobile-dark.svg?raw'

import ultraheDesktopLight from '../assets/rag-v3/ultrahe-desktop-light.svg?raw'
import ultraheDesktopDark from '../assets/rag-v3/ultrahe-desktop-dark.svg?raw'
import ultraheMobileLight from '../assets/rag-v3/ultrahe-mobile-light.svg?raw'
import ultraheMobileDark from '../assets/rag-v3/ultrahe-mobile-dark.svg?raw'

type Variant = 'architecture' | 'ultrahe'
type LayoutMode = 'auto' | 'desktop' | 'mobile'

const ASSETS: Record<
  Variant,
  { desktopLight: string; desktopDark: string; mobileLight: string; mobileDark: string; ariaLabel: string }
> = {
  architecture: {
    desktopLight: archDesktopLight,
    desktopDark: archDesktopDark,
    mobileLight: archMobileLight,
    mobileDark: archMobileDark,
    ariaLabel: 'InterviewBuddy RAG v3 三大子系统原理架构图（离线增量入库、在线五阶段检索与生成、四维血缘与 ReAct 编排边界）',
  },
  ultrahe: {
    desktopLight: ultraheDesktopLight,
    desktopDark: ultraheDesktopDark,
    mobileLight: ultraheMobileLight,
    mobileDark: ultraheMobileDark,
    ariaLabel: 'RAG v3 100 题盲测分层热力矩阵与 DEV 连续精排阈值工作曲线',
  },
}

export default function RagV3Figure({
  variant,
  caption,
}: {
  variant: Variant
  caption: string
}) {
  const isNight = useNight()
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

  const asset = ASSETS[variant]
  const desktopSvg = isNight ? asset.desktopDark : asset.desktopLight
  const mobileSvg = isNight ? asset.mobileDark : asset.mobileLight

  const isNarrowNow = typeof window !== 'undefined' && window.innerWidth <= 820
  const effectiveMobile = layout === 'mobile' || (layout === 'auto' && isNarrowNow)

  function toggleLayout() {
    setLayout((prev) => {
      if (prev === 'auto') return isNarrowNow ? 'desktop' : 'mobile'
      return prev === 'mobile' ? 'desktop' : 'mobile'
    })
  }

  return (
    <figure className="rag3-figure rag3-breakout" data-layout={layout}>
      <div
        className="rag3-stage"
        role="button"
        tabIndex={0}
        aria-label={`点击放大查看：${asset.ariaLabel}`}
        onClick={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            setOpen(true)
          }
        }}
      >
        <div
          className="rag3-svg-host rag3-svg-desktop"
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: desktopSvg }}
        />
        <div
          className="rag3-svg-host rag3-svg-mobile"
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: mobileSvg }}
        />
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
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="rag3-modal"
            role="dialog"
            aria-modal="true"
            aria-label={asset.ariaLabel}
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
              dangerouslySetInnerHTML={{ __html: effectiveMobile ? mobileSvg : desktopSvg }}
            />
          </div>,
          document.body,
        )}
    </figure>
  )
}
