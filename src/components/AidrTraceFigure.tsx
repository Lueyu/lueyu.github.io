import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNight } from './ThemeToggle'
import '../rag-v3-figures.css'

import pipeDesktopLight from '../assets/aidr-trace-eval/pipeline-desktop-light.svg?raw'
import pipeDesktopDark from '../assets/aidr-trace-eval/pipeline-desktop-dark.svg?raw'
import pipeMobileLight from '../assets/aidr-trace-eval/pipeline-mobile-light.svg?raw'
import pipeMobileDark from '../assets/aidr-trace-eval/pipeline-mobile-dark.svg?raw'

import benchDesktopLight from '../assets/aidr-trace-eval/benchmark-desktop-light.svg?raw'
import benchDesktopDark from '../assets/aidr-trace-eval/benchmark-desktop-dark.svg?raw'
import benchMobileLight from '../assets/aidr-trace-eval/benchmark-mobile-light.svg?raw'
import benchMobileDark from '../assets/aidr-trace-eval/benchmark-mobile-dark.svg?raw'

type Variant = 'pipeline' | 'benchmark'
type LayoutMode = 'auto' | 'desktop' | 'mobile'

const ASSETS: Record<
  Variant,
  { desktopLight: string; desktopDark: string; mobileLight: string; mobileDark: string; ariaLabel: string }
> = {
  pipeline: {
    desktopLight: pipeDesktopLight,
    desktopDark: pipeDesktopDark,
    mobileLight: pipeMobileLight,
    mobileDark: pipeMobileDark,
    ariaLabel: 'AIDR 轨迹风险统一评测闭环架构图（三来源隔离装配、逐规则小模型推理与概率校准、多维可审计报告）',
  },
  benchmark: {
    desktopLight: benchDesktopLight,
    desktopDark: benchDesktopDark,
    mobileLight: benchMobileLight,
    mobileDark: benchMobileDark,
    ariaLabel: 'AIDR 8 款小模型 × 11 条规则 AUC 热力矩阵、逐规则提问增益与轨迹长度衰减诊断图',
  },
}

export default function AidrTraceFigure({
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
