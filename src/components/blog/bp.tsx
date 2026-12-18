import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { getGlossaryEntry } from '../../lib/blogGlossary'
import Lightbox from '../Lightbox'

export function buildSectionId(id: string | undefined, number: string | undefined, title: string): string {
  if (id && id.trim()) return id.trim()
  if (number) {
    const cleaned = number.replace(/[^a-zA-Z0-9_-]/g, '')
    if (cleaned) return `sec-${cleaned}`
  }
  const slug = title.trim().slice(0, 16).replace(/\s+/g, '-')
  return `sec-${slug || 'section'}`
}

export interface PopoverRectLike {
  left: number
  right: number
  top: number
  bottom: number
}

export interface PopoverPlacement {
  placement: 'below' | 'above'
  left: number
  top?: number
  bottom?: number
  width: number
}

export function computePopoverPosition(
  rect: PopoverRectLike,
  viewportWidth: number,
  viewportHeight: number,
  maxWidth = 440,
): PopoverPlacement {
  const margin = 12
  const gap = 10
  const width = Math.max(240, Math.min(maxWidth, viewportWidth - margin * 2))
  const maxLeft = Math.max(margin, viewportWidth - width - margin)
  const left = Math.max(margin, Math.min(rect.left, maxLeft))
  const spaceBelow = viewportHeight - rect.bottom
  const spaceAbove = rect.top
  const estimatedHeight = 220

  if (spaceBelow < estimatedHeight && spaceAbove > spaceBelow) {
    return {
      placement: 'above',
      left,
      bottom: Math.max(margin, viewportHeight - rect.top + gap),
      width,
    }
  }

  return {
    placement: 'below',
    left,
    top: Math.max(margin, rect.bottom + gap),
    width,
  }
}

export function BpTable({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return (
    <div className="bp-table-wrap">
      <table className="bp-table">
        <thead>
          <tr>
            {headers.map((header) => (
              <th key={header} scope="col">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]}>
              {row.map((cell, index) =>
                index === 0 ? (
                  <th key={`${row[0]}-${index}`} scope="row">
                    {cell}
                  </th>
                ) : (
                  <td key={`${row[0]}-${index}`}>{cell}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function BpSection({
  id,
  number,
  title,
  children,
}: {
  id?: string
  number?: string
  title: string
  children: React.ReactNode
}) {
  const sectionId = buildSectionId(id, number, title)
  return (
    <section
      className="bp-section"
      id={sectionId}
      data-toc-title={title}
      data-toc-number={number ?? ''}
    >
      <h2>
        {number && <span className="bp-no">{number}</span>}
        <span>{title}</span>
      </h2>
      {children}
    </section>
  )
}

export function BpQuote({ tone = 'ok', children }: { tone?: 'ok' | 'bad'; children: React.ReactNode }) {
  return <blockquote className={`bp-quote${tone === 'bad' ? ' bp-quote-bad' : ''}`}>{children}</blockquote>
}

function inferCodeLang(label?: string): string {
  if (!label) return 'CODE'
  const lower = label.toLowerCase()
  if (lower.includes('.ts') || lower.includes('typescript')) return 'TypeScript'
  if (lower.includes('.py') || lower.includes('python')) return 'Python'
  if (lower.includes('.yaml') || lower.includes('.yml') || lower.includes('k8s')) return 'YAML'
  if (lower.includes('.json') || lower.includes('schema')) return 'JSON'
  if (lower.includes('.sh') || lower.includes('bash') || lower.includes('shell')) return 'Shell'
  if (lower.includes('.sql')) return 'SQL'
  return 'SNIPPET'
}

export function BpCode({ label, children }: { label?: string; children: string }) {
  return (
    <figure className="bp-code">
      <div className="bp-code-bar">
        <div className="bp-code-left">
          <span className="bp-code-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <figcaption>{label ?? 'code'}</figcaption>
        </div>
        <span className="bp-code-lang">{inferCodeLang(label)}</span>
      </div>
      <pre>
        <code>{children}</code>
      </pre>
    </figure>
  )
}

export function BpFlow({ label, steps }: { label: string; steps: string[] }) {
  return (
    <div className="bp-flow">
      <span className="bp-flow-label">{label}</span>
      <div className="bp-flow-steps">
        {steps.map((step, index) => (
          <span className="bp-flow-step" key={step}>
            {index > 0 && <b aria-hidden="true">→</b>}
            {step}
          </span>
        ))}
      </div>
    </div>
  )
}

export function BpFigure({
  src,
  caption,
  alt,
  narrow = false,
}: {
  src: string
  caption: string
  alt: string
  narrow?: boolean
}) {
  const [zoom, setZoom] = useState(false)
  return (
    <figure className={`bp-figure${narrow ? ' bp-figure-narrow' : ''}`}>
      <button
        type="button"
        className="bp-figure-image"
        onClick={() => setZoom(true)}
        aria-label={`放大查看：${caption}`}
        title="点击放大"
      >
        <img src={src} alt={alt} loading="lazy" />
      </button>
      <figcaption>{caption}</figcaption>
      {zoom && <Lightbox src={src} alt={alt} caption={caption} onClose={() => setZoom(false)} />}
    </figure>
  )
}

export function BpTerm({
  id,
  label,
  children,
}: {
  id: string
  label?: string
  children?: React.ReactNode
}) {
  const entry = getGlossaryEntry(id)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const overlayRef = useRef<HTMLDivElement | null>(null)
  const [open, setOpen] = useState(false)
  const [isNarrow, setIsNarrow] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
    return window.matchMedia('(max-width: 820px)').matches
  })
  const [placement, setPlacement] = useState<PopoverPlacement | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const mql = window.matchMedia('(max-width: 820px)')
    const onChange = (event: MediaQueryListEvent) => setIsNarrow(event.matches)
    setIsNarrow(mql.matches)
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [])

  const measurePopover = useCallback(() => {
    if (typeof window === 'undefined' || !triggerRef.current) return
    const rect = triggerRef.current.getBoundingClientRect()
    setPlacement(computePopoverPosition(rect, window.innerWidth, window.innerHeight))
  }, [])

  const closeOverlay = useCallback((restoreFocus = false) => {
    setOpen(false)
    if (restoreFocus) {
      triggerRef.current?.focus({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    if (!open) return
    if (!isNarrow) {
      measurePopover()
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeOverlay(true)
      }
    }

    document.addEventListener('keydown', onKeyDown)

    if (isNarrow) {
      return () => {
        document.removeEventListener('keydown', onKeyDown)
      }
    }

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (!target) return
      if (overlayRef.current?.contains(target) || triggerRef.current?.contains(target)) return
      setOpen(false)
    }

    const onScroll = (event: Event) => {
      const target = event.target as Node | null
      if (target && overlayRef.current?.contains(target)) return
      setOpen(false)
    }

    const onResize = () => setOpen(false)

    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('scroll', onScroll, { passive: true, capture: true })
    window.addEventListener('resize', onResize, { passive: true })

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('scroll', onScroll, { capture: true })
      window.removeEventListener('resize', onResize)
    }
  }, [open, isNarrow, measurePopover, closeOverlay])

  if (!entry) {
    return <span>{children ?? label ?? id}</span>
  }

  const displayLabel = children ?? label ?? entry.term

  const handleToggle = () => {
    if (!open && !isNarrow) {
      measurePopover()
    }
    setOpen((prev) => !prev)
  }

  const overlayContent = (
    <>
      <div className="bp-term-head">
        <span className="bp-term-kicker">
          术语速解 · {entry.term}（{entry.zhName}）
        </span>
        <button
          type="button"
          className="bp-term-close"
          onClick={() => closeOverlay(true)}
          aria-label="关闭术语解释"
        >
          {isNarrow ? '关闭 ×' : 'Esc 关闭'}
        </button>
      </div>
      <p className="bp-term-analogy">
        <strong>生活类比：</strong>
        {entry.analogy}
      </p>
      <p className="bp-term-meaning">
        <strong>工程含义：</strong>
        {entry.meaning}
      </p>
    </>
  )

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="bp-term-trigger"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={handleToggle}
      >
        {displayLabel}
      </button>
      {open && typeof document !== 'undefined' &&
        createPortal(
          isNarrow ? (
            <div className="bp-term-sheet-backdrop" onClick={() => closeOverlay(false)}>
              <div
                ref={overlayRef}
                className="bp-term-sheet"
                role="dialog"
                aria-modal="true"
                aria-label={`术语速解：${entry.term}`}
                onClick={(event) => event.stopPropagation()}
              >
                <span className="bp-term-sheet-grab" aria-hidden="true" />
                {overlayContent}
              </div>
            </div>
          ) : (
            <div
              ref={overlayRef}
              className="bp-term-popover"
              role="dialog"
              aria-label={`术语速解：${entry.term}`}
              data-placement={placement?.placement ?? 'below'}
              style={
                placement
                  ? {
                      left: `${placement.left}px`,
                      width: `${placement.width}px`,
                      ...(placement.top !== undefined ? { top: `${placement.top}px` } : {}),
                      ...(placement.bottom !== undefined ? { bottom: `${placement.bottom}px` } : {}),
                    }
                  : undefined
              }
            >
              {overlayContent}
            </div>
          ),
          document.body,
        )}
    </>
  )
}

export interface BpTakeawayItem {
  value: string
  label: string
  tone: 'green' | 'blue' | 'coral'
}

export function BpTakeaways({
  items,
  note,
  bullets,
}: {
  items: BpTakeawayItem[]
  note?: string
  bullets?: React.ReactNode[]
}) {
  return (
    <section className="bp-takeaways" aria-label="核心结论">
      <div className="bp-takeaways-head">
        <span className="bp-takeaways-pill">核心结论 · 实测带走</span>
        {note && <span className="bp-takeaways-note">{note}</span>}
      </div>
      <div
        className="bp-takeaways-grid"
        data-cols={items.length <= 2 ? '2' : items.length === 3 ? '3' : '4'}
      >
        {items.map((item) => (
          <div className="bp-takeaway-item" key={`${item.value}-${item.label}`}>
            <strong className={`bp-takeaway-value is-${item.tone}`}>{item.value}</strong>
            <span className="bp-takeaway-label">{item.label}</span>
          </div>
        ))}
      </div>
      {bullets && bullets.length > 0 && (
        <ul className="bp-takeaways-bullets">
          {bullets.map((bullet, index) => (
            <li key={index}>{bullet}</li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function BpDeepDive({
  title,
  subtitle,
  defaultOpen = false,
  children,
}: {
  title: string
  subtitle?: string
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen)
  return (
    <details
      className="bp-deep-dive"
      open={isOpen}
      onToggle={(event) => setIsOpen(event.currentTarget.open)}
    >
      <summary className="bp-deep-dive-summary">
        <span className="bp-deep-dive-heading">
          <span className="bp-deep-dive-title">{title}</span>
          {subtitle && <span className="bp-deep-dive-subtitle">{subtitle}</span>}
        </span>
        <span className="bp-deep-dive-toggle" aria-hidden="true">
          <span className="bp-deep-dive-label-closed">展开细节 ▾</span>
          <span className="bp-deep-dive-label-open">收起 ▴</span>
        </span>
      </summary>
      <div className="bp-deep-dive-body">{children}</div>
    </details>
  )
}

export function BpBoundary({
  title = '代价清单 · 刻意放弃了什么，以及何时不要用这套架构',
  children,
}: {
  title?: string
  children: React.ReactNode
}) {
  return (
    <aside className="bp-boundary" aria-label={title}>
      <h3 className="bp-boundary-title">{title}</h3>
      <div className="bp-boundary-body">{children}</div>
    </aside>
  )
}
