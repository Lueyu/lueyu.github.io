import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { searchSite, type SiteSearchResult } from '../lib/siteSearch'
import { useLocale } from '../lib/locale'
import { getSiteCopy } from '../lib/siteCopy'
import '../search.css'

const KIND_LABELS: Record<SiteSearchResult['kind'], string> = {
  project: 'PROJECT',
  experience: 'EXPERIENCE',
  page: 'PAGE',
  blog: 'BLOG',
}

function isEditable(target: EventTarget | null): boolean {
  return target instanceof Element && Boolean(target.closest(
    'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]',
  ))
}

export default function SiteSearch({ autoOpenOnMount = false }: { autoOpenOnMount?: boolean }) {
  const navigate = useNavigate()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const triggerRef = useRef<HTMLElement | null>(null)
  const backdropPointerRef = useRef(false)
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const id = useId()
  const locale = useLocale()
  const copy = getSiteCopy(locale)
  const results = useMemo(() => searchSite(query), [query])
  const activeResult = results[activeIndex]
  const listId = `${id}-results`

  useEffect(() => {
    const hasOtherDialog = () => Array.from(document.querySelectorAll(
      'dialog[open], [role="dialog"], [role="alertdialog"]',
    )).some((element) => {
      if (element === dialogRef.current) return false
      if (element.closest('[aria-hidden="true"], [inert]')) return false
      const style = window.getComputedStyle(element)
      if (style.display === 'none' || style.visibility === 'hidden') return false
      return element.getClientRects().length > 0
    })
    const openSearch = () => {
      const dialog = dialogRef.current
      if (!dialog || dialog.open || hasOtherDialog()) return

      triggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      setQuery('')
      setActiveIndex(0)
      dialog.showModal()
      setIsOpen(true)
      inputRef.current?.focus({ preventScroll: true })
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.repeat || isEditable(event.target)) return
      const slash = event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey
      const commandK = event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey
      if (!slash && !commandK) return
      if (dialogRef.current?.open || hasOtherDialog()) return
      event.preventDefault()
      openSearch()
    }
    window.addEventListener('lueyu:open-search', openSearch)
    window.addEventListener('keydown', onKeyDown)
    if (autoOpenOnMount) {
      openSearch()
    }
    return () => {
      window.removeEventListener('lueyu:open-search', openSearch)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [autoOpenOnMount])

  useEffect(() => {
    if (!isOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previousOverflow }
  }, [isOpen])

  useEffect(() => {
    if (isOpen && activeResult) {
      document.getElementById(`${id}-${activeResult.id}`)?.scrollIntoView({ block: 'nearest' })
    }
  }, [activeResult, id, isOpen])

  const close = () => dialogRef.current?.close()
  const visit = (result: SiteSearchResult) => {
    close()
    void navigate(result.href)
  }

  return (
    <dialog
      ref={dialogRef}
      className="site-search"
      aria-labelledby={`${id}-title`}
      onKeyDown={(event) => {
        // Search inputs otherwise consume Escape to clear their text first.
        if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
          event.preventDefault()
          event.stopPropagation()
          close()
        }
      }}
      onClose={() => {
        setIsOpen(false)
        if (triggerRef.current?.isConnected) triggerRef.current.focus({ preventScroll: true })
        triggerRef.current = null
      }}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onPointerDown={(event) => {
        backdropPointerRef.current = event.target === event.currentTarget
      }}
      onClick={(event) => {
        if (backdropPointerRef.current && event.target === event.currentTarget) close()
        backdropPointerRef.current = false
      }}
    >
      <div className="site-search-panel">
        <header className="site-search-heading">
          <div>
            <span className="site-search-eyebrow">{copy.search.eyebrow}</span>
            <h2 id={`${id}-title`}>{copy.search.title}</h2>
          </div>
          <button type="button" className="site-search-close" onClick={close} aria-label={copy.search.closeAria}>
            <span aria-hidden="true">×</span>
          </button>
        </header>

        <div className="site-search-field">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            ref={inputRef}
            id={`${id}-input`}
            type="search"
            role="combobox"
            aria-label={copy.search.placeholder}
            aria-autocomplete="list"
            aria-expanded={isOpen}
            aria-controls={listId}
            aria-activedescendant={activeResult ? `${id}-${activeResult.id}` : undefined}
            aria-describedby={`${id}-help`}
            placeholder={copy.search.placeholder}
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActiveIndex(0)
            }}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) return
              if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault()
                if (!results.length) return
                const direction = event.key === 'ArrowDown' ? 1 : -1
                setActiveIndex((index) => (index + direction + results.length) % results.length)
              } else if (event.key === 'Enter' && activeResult) {
                event.preventDefault()
                visit(activeResult)
              }
            }}
          />
          <kbd aria-hidden="true">/</kbd>
        </div>

        <div className="site-search-summary" role="status" aria-live="polite" aria-atomic="true">
          <span>{query.trim() ? copy.search.resultsHeader : copy.search.exploreHeader}</span>
          <span>{copy.search.resultCount(results.length)}</span>
        </div>
        <div id={listId} className="site-search-results" role="listbox" aria-label="搜索结果">
          {results.map((result, index) => (
            <button
              key={result.id}
              id={`${id}-${result.id}`}
              type="button"
              role="option"
              tabIndex={-1}
              aria-selected={index === activeIndex}
              className="site-search-result"
              onPointerMove={() => setActiveIndex(index)}
              onClick={() => visit(result)}
            >
              <span className="site-search-result-heading">
                <strong>{result.title}</strong>
                <span className="site-search-kind">{KIND_LABELS[result.kind]}</span>
              </span>
              <span className="site-search-description">{result.description}</span>
              <span className="site-search-tags">
                {result.tags.map((tag) => <span key={tag}>{tag}</span>)}
              </span>
              <span className="site-search-enter" aria-hidden="true">↵</span>
            </button>
          ))}
        </div>
        {results.length === 0 && (
          <div className="site-search-empty">
            <span aria-hidden="true">?</span>
            <strong>{copy.search.emptyTitle}</strong>
            <p>{copy.search.emptyHint}</p>
          </div>
        )}
        <footer id={`${id}-help`} className="site-search-help">
          <span><kbd>↑</kbd><kbd>↓</kbd> {copy.search.selectKey}</span>
          <span><kbd>Enter</kbd> {copy.search.openKey}</span>
          <span><kbd>Esc</kbd> {copy.search.closeKey}</span>
          <span className="site-search-shortcut"><kbd>Ctrl / ⌘ K</kbd></span>
        </footer>
      </div>
    </dialog>
  )
}
