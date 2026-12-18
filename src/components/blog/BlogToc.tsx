import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { getBlogTopicGroup, type BlogPostMeta } from '../../lib/blogPosts'
import { getBlogProjectBlueprint } from '../../lib/blogProjects'
import type { Locale } from '../../lib/locale'

export interface TocSectionItem {
  id: string
  number: string
  title: string
}

export interface BlogTocProps {
  post: BlogPostMeta
  containerSelector?: string
  locale?: Locale
  onSectionsChange?: (count: number) => void
}

export function computeScrollProgress(scrollY: number, scrollHeight: number, innerHeight: number): number {
  const scrollable = scrollHeight - innerHeight
  if (scrollable <= 0) return 0
  const ratio = (scrollY / scrollable) * 100
  return Math.max(0, Math.min(100, Math.round(ratio)))
}

function readSectionsFromContainer(container: Element | null): TocSectionItem[] {
  if (!container) return []
  const nodes = container.querySelectorAll('section[data-toc-title]')
  const items: TocSectionItem[] = []
  nodes.forEach((node) => {
    const id = node.getAttribute('id')?.trim() ?? ''
    const title = node.getAttribute('data-toc-title')?.trim() ?? ''
    const number = node.getAttribute('data-toc-number')?.trim() ?? ''
    if (id && title) {
      items.push({ id, number, title })
    }
  })
  return items
}

function sectionsSignature(items: readonly TocSectionItem[]): string {
  return items.map((item) => `${item.id}\u0000${item.number}\u0000${item.title}`).join('\n')
}

export default function BlogToc({
  post,
  containerSelector = '#blog-article-body',
  locale = 'zh-CN',
  onSectionsChange,
}: BlogTocProps) {
  const isEn = locale === 'en'
  const group = getBlogTopicGroup(post)
  const blueprint = getBlogProjectBlueprint(group)
  const isOverviewPost = Boolean(blueprint.overviewSlug && post.slug === blueprint.overviewSlug)
  const overviewLinkTo =
    blueprint.overviewReady && blueprint.overviewSlug
      ? `/blog/${blueprint.overviewSlug}`
      : blueprint.projectPagePath
  const overviewLinkLabel =
    blueprint.overviewReady && blueprint.overviewSlug
      ? isEn
        ? 'Project Overview ↗'
        : '读《项目全景导读》 ↗'
      : isEn
        ? 'Project Page ↗'
        : '查看项目主页 ↗'

  const [sections, setSections] = useState<TocSectionItem[]>([])
  const [activeId, setActiveId] = useState<string>('')
  const [progress, setProgress] = useState<number>(0)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const signatureRef = useRef<string | null>(null)
  const sectionsRef = useRef<TocSectionItem[]>([])
  const visibleIdsRef = useRef<Set<string>>(new Set())
  const mobileTriggerRef = useRef<HTMLButtonElement | null>(null)
  const onSectionsChangeRef = useRef(onSectionsChange)
  onSectionsChangeRef.current = onSectionsChange

  useEffect(() => {
    setDrawerOpen(false)
    signatureRef.current = null
    sectionsRef.current = []
    visibleIdsRef.current.clear()
    setSections([])
    setActiveId('')
  }, [post.slug, containerSelector])

  useEffect(() => {
    if (typeof document === 'undefined') return

    let activeObserver: MutationObserver | null = null
    let observedTarget: Element | null = null

    const syncSections = () => {
      const container = document.querySelector(containerSelector)
      if (container && observedTarget !== container && activeObserver) {
        activeObserver.disconnect()
        observedTarget = container
        activeObserver.observe(container, { childList: true, subtree: true })
      }
      const next = readSectionsFromContainer(container)
      const sig = sectionsSignature(next)
      if (sig === signatureRef.current) return
      signatureRef.current = sig
      sectionsRef.current = next
      setSections(next)
      onSectionsChangeRef.current?.(next.length)
      if (next.length > 0) {
        setActiveId((prev) => (next.some((item) => item.id === prev) ? prev : next[0].id))
      } else {
        setActiveId('')
      }
    }

    syncSections()

    if (typeof MutationObserver !== 'undefined') {
      activeObserver = new MutationObserver(syncSections)
      const initialTarget = document.querySelector(containerSelector) ?? document.body
      if (initialTarget) {
        observedTarget = initialTarget
        activeObserver.observe(initialTarget, { childList: true, subtree: true })
      }
    }

    return () => {
      activeObserver?.disconnect()
    }
  }, [post.slug, containerSelector])

  const isAtPageBottom = useCallback((): boolean => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return false
    const doc = document.documentElement
    return doc.scrollHeight > window.innerHeight && doc.scrollHeight - (window.scrollY + window.innerHeight) <= 8
  }, [])

  const resolveActiveId = useCallback(
    (items: readonly TocSectionItem[]): string => {
      if (typeof document === 'undefined' || items.length === 0) return ''
      if (isAtPageBottom()) {
        return items[items.length - 1].id
      }
      const matched = items.find((item) => visibleIdsRef.current.has(item.id))
      if (matched) {
        return matched.id
      }
      let candidate = items[0].id
      for (const item of items) {
        const el = document.getElementById(item.id)
        if (!el) continue
        if (el.getBoundingClientRect().top <= 120) {
          candidate = item.id
        } else {
          break
        }
      }
      return candidate
    },
    [isAtPageBottom],
  )

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return

    let rafId = 0
    const updateScroll = () => {
      rafId = 0
      const doc = document.documentElement
      const nextProgress = computeScrollProgress(window.scrollY, doc.scrollHeight, window.innerHeight)
      setProgress(nextProgress)
      if (sectionsRef.current.length > 0 && (isAtPageBottom() || visibleIdsRef.current.size === 0)) {
        const nextActive = resolveActiveId(sectionsRef.current)
        if (nextActive) {
          setActiveId((prev) => (prev === nextActive ? prev : nextActive))
        }
      }
    }

    const scheduleUpdate = () => {
      if (rafId !== 0) return
      rafId = window.requestAnimationFrame(updateScroll)
    }

    updateScroll()
    window.addEventListener('scroll', scheduleUpdate, { passive: true })
    window.addEventListener('resize', scheduleUpdate, { passive: true })

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', scheduleUpdate)
      window.removeEventListener('resize', scheduleUpdate)
    }
  }, [post.slug, isAtPageBottom, resolveActiveId])

  useEffect(() => {
    if (typeof document === 'undefined' || typeof IntersectionObserver === 'undefined') return
    if (sections.length === 0) return

    visibleIdsRef.current.clear()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.getAttribute('id')
          if (!id) continue
          if (entry.isIntersecting) visibleIdsRef.current.add(id)
          else visibleIdsRef.current.delete(id)
        }

        const nextActive = resolveActiveId(sections)
        if (nextActive) {
          setActiveId((prev) => (prev === nextActive ? prev : nextActive))
        }
      },
      {
        rootMargin: '-110px 0px -60% 0px',
        threshold: [0, 0.1],
      },
    )

    for (const item of sections) {
      const el = document.getElementById(item.id)
      if (el) observer.observe(el)
    }

    return () => {
      observer.disconnect()
      visibleIdsRef.current.clear()
    }
  }, [sections, resolveActiveId])

  useEffect(() => {
    if (!drawerOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setDrawerOpen(false)
        mobileTriggerRef.current?.focus({ preventScroll: true })
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [drawerOpen])

  const activeSection = useMemo(
    () => sections.find((item) => item.id === activeId) ?? sections[0],
    [sections, activeId],
  )

  const handleJump = (id: string) => {
    setActiveId(id)
    setDrawerOpen(false)
    const target = document.getElementById(id)
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const handleBackToTop = () => {
    setDrawerOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const progressHairline = (
    <div className="br-progress-track" aria-hidden="true">
      <div className="br-progress-fill" style={{ width: `${progress}%` }} />
    </div>
  )

  if (sections.length === 0) {
    return progressHairline
  }

  return (
    <>
      {progressHairline}

      <aside className="br-toc-rail" aria-label={isEn ? 'Table of contents' : '文章目录'}>
        <div className="br-toc-header">
          {isEn ? `Contents · ${post.readingTime}` : `目录 · ${post.readingTime}`}
        </div>
        <nav aria-label={isEn ? 'Section navigation' : '章节导航'}>
          <ol className="br-toc-list">
            {sections.map((item) => {
              const isActive = item.id === activeSection?.id
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`br-toc-item${isActive ? ' is-active' : ''}`}
                    aria-current={isActive ? 'location' : undefined}
                    onClick={() => handleJump(item.id)}
                  >
                    {item.number && <span className="br-toc-num">{item.number}</span>}
                    <span className="br-toc-text">{item.title}</span>
                  </button>
                </li>
              )
            })}
          </ol>
        </nav>

        <hr className="br-toc-divider" />

        <div className="br-toc-meta">
          <div className="br-toc-project">
            {isEn ? `Project: ${blueprint.displayName}` : `所属项目：${blueprint.displayName}`}
          </div>
          {!isOverviewPost && (
            <Link className="br-toc-overview-link" to={overviewLinkTo}>
              {overviewLinkLabel}
            </Link>
          )}
          <div className="br-toc-foot-row">
            <span className="br-toc-progress-label">
              {isEn ? `Progress ${progress}%` : `阅读进度 ${progress}%`}
            </span>
            <span aria-hidden="true">·</span>
            <button type="button" className="br-toc-top-btn" onClick={handleBackToTop}>
              {isEn ? '↑ Top' : '↑ 回到顶部'}
            </button>
          </div>
        </div>
      </aside>

      <div className="br-mobile-toc-bar">
        <button
          ref={mobileTriggerRef}
          type="button"
          className="br-mobile-toc-trigger"
          aria-expanded={drawerOpen}
          aria-controls="br-mobile-toc-drawer"
          onClick={() => setDrawerOpen((prev) => !prev)}
        >
          <span className="br-mobile-toc-current">
            <span className="br-mobile-toc-icon" aria-hidden="true">
              ≡
            </span>
            <span>
              {isEn ? 'Contents' : '目录'} ·{' '}
              {activeSection?.number ? `${activeSection.number} ` : ''}
              {activeSection?.title ?? ''}
            </span>
          </span>
          <span className="br-mobile-toc-pct">
            {progress}% {drawerOpen ? '▴' : '▾'}
          </span>
        </button>
        <div className="br-mobile-toc-progress" aria-hidden="true">
          <span style={{ width: `${progress}%` }} />
        </div>
      </div>

      {drawerOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="br-mobile-toc-backdrop"
            onClick={() => setDrawerOpen(false)}
          >
            <div
              id="br-mobile-toc-drawer"
              className="br-mobile-toc-drawer"
              role="dialog"
              aria-modal="true"
              aria-label={isEn ? 'Article table of contents' : '文章目录导航'}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="br-mobile-toc-drawer-head">
                <span className="br-mobile-toc-drawer-kicker">
                  {isEn
                    ? `Contents · ${post.readingTime} · ${progress}%`
                    : `目录 · ${post.readingTime} · ${progress}%`}
                </span>
                <button
                  type="button"
                  className="br-mobile-toc-close"
                  onClick={() => {
                    setDrawerOpen(false)
                    mobileTriggerRef.current?.focus({ preventScroll: true })
                  }}
                  aria-label={isEn ? 'Close contents' : '关闭目录'}
                >
                  {isEn ? 'Close ×' : '关闭 ×'}
                </button>
              </div>
              <ol className="br-mobile-toc-list">
                {sections.map((item) => {
                  const isActive = item.id === activeSection?.id
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        className={`br-mobile-toc-item${isActive ? ' is-active' : ''}`}
                        aria-current={isActive ? 'location' : undefined}
                        onClick={() => handleJump(item.id)}
                      >
                        {item.number && <span className="br-toc-num">{item.number}</span>}
                        <span className="br-toc-text">{item.title}</span>
                      </button>
                    </li>
                  )
                })}
              </ol>
              <div className="br-mobile-toc-drawer-foot">
                {!isOverviewPost ? (
                  <Link
                    className="br-toc-overview-link"
                    to={overviewLinkTo}
                    onClick={() => setDrawerOpen(false)}
                  >
                    {overviewLinkLabel}
                  </Link>
                ) : (
                  <span className="br-toc-project">{blueprint.displayName}</span>
                )}
                <button type="button" className="br-toc-top-btn" onClick={handleBackToTop}>
                  {isEn ? '↑ Back to top' : '↑ 回到顶部'}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
