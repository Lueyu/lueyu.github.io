import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import {
  EVOLUTION_DOMAIN_LABELS,
  EVOLUTION_ENTRIES,
  EVOLUTION_FLYWHEEL_STEPS,
  EVOLUTION_HERO_STATS,
  EVOLUTION_RELEASE_META,
  EVOLUTION_VERDICT_LABELS,
  type EvolutionDomain,
} from '../lib/evolutionLogs'
import { useLocale } from '../lib/locale'
import { getSiteCopy } from '../lib/siteCopy'
import '../content-pages.css'
import '../evolution.css'

const DOMAIN_ORDER: readonly EvolutionDomain[] = ['routing', 'rag', 'react', 'platform']

export default function EvolutionPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { hash } = useLocation()
  const locale = useLocale()
  const en = locale === 'en'
  const copy = getSiteCopy(locale)

  const rawDomain = searchParams.get('domain')
  const activeDomain: 'all' | EvolutionDomain =
    rawDomain && (DOMAIN_ORDER as readonly string[]).includes(rawDomain)
      ? (rawDomain as EvolutionDomain)
      : 'all'

  // Open the newest entry by default so readers immediately see one full receipt;
  // also auto-open a hash-targeted entry when deep-linked.
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {}
    const first = EVOLUTION_ENTRIES[0]
    if (first) initial[first.id] = true
    return initial
  })

  useEffect(() => {
    if (!hash) return
    const targetId = decodeURIComponent(hash.slice(1))
    if (EVOLUTION_ENTRIES.some((entry) => entry.id === targetId)) {
      setExpandedIds((prev) => ({ ...prev, [targetId]: true }))
    }
  }, [hash])

  const domainCounts = useMemo(
    () =>
      DOMAIN_ORDER.map((domain) => ({
        domain,
        count: EVOLUTION_ENTRIES.filter((entry) => entry.domain === domain).length,
      })).filter((item) => item.count > 0),
    [],
  )

  const filteredEntries = useMemo(
    () =>
      activeDomain === 'all'
        ? EVOLUTION_ENTRIES
        : EVOLUTION_ENTRIES.filter((entry) => entry.domain === activeDomain),
    [activeDomain],
  )

  function selectDomain(domain: 'all' | EvolutionDomain) {
    if (domain === 'all') {
      setSearchParams({}, { replace: true })
    } else {
      setSearchParams({ domain }, { replace: true })
    }
  }

  function toggleDrawer(id: string) {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const domainLabels = EVOLUTION_DOMAIN_LABELS[locale]
  const verdictLabels = EVOLUTION_VERDICT_LABELS[locale]

  return (
    <main id="project-content" tabIndex={-1} className="content-page modern-subpage evo-page">
      <header className="evo-hero">
        <div className="evo-kicker-row">
          <span className="evo-kicker">INTERVIEWBUDDY · SELF-EVOLUTION LOG</span>
          <span className="evo-live-pill">
            <span className="evo-live-dot" aria-hidden="true" />
            <span>
              ECS LIVE · {EVOLUTION_RELEASE_META.releaseSha} · Watchdog{' '}
              {EVOLUTION_RELEASE_META.watchdogInterval}
            </span>
          </span>
        </div>
        <h1>{copy.evolutionPage.title}</h1>
        <p className="page-lead">{copy.evolutionPage.lead}</p>
      </header>

      <section className="evo-stats-grid" aria-label={copy.evolutionPage.statsAria}>
        {EVOLUTION_HERO_STATS.map((stat) => (
          <div key={stat.label} className="evo-stat-tile">
            <span className="evo-stat-label">{en ? stat.labelEn : stat.label}</span>
            <span className="evo-stat-value">{stat.value}</span>
            <span className={`evo-stat-delta tone-${stat.tone}`}>
              {en ? stat.deltaEn : stat.delta}
            </span>
          </div>
        ))}
      </section>

      <section className="evo-flywheel-card" aria-label={copy.evolutionPage.flywheelCaption}>
        <p className="evo-flywheel-caption">{copy.evolutionPage.flywheelCaption}</p>
        <div className="evo-flywheel-steps">
          {EVOLUTION_FLYWHEEL_STEPS.map((step) => (
            <div key={step.code} className="evo-step-chip">
              <span className="evo-step-code">{step.code}</span>
              <span className="evo-step-title">{en ? step.titleEn : step.title}</span>
              <span className="evo-step-hint">{en ? step.hintEn : step.hint}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="filter-pill-bar" role="group" aria-label={copy.evolutionPage.filterAria}>
        <button
          type="button"
          className={`filter-pill ${activeDomain === 'all' ? 'is-active' : ''}`}
          aria-pressed={activeDomain === 'all'}
          onClick={() => selectDomain('all')}
        >
          <span>{domainLabels.all}</span>
          <span className="tabular filter-pill-count">{EVOLUTION_ENTRIES.length}</span>
        </button>
        {domainCounts.map(({ domain, count }) => (
          <button
            key={domain}
            type="button"
            className={`filter-pill ${activeDomain === domain ? 'is-active' : ''}`}
            aria-pressed={activeDomain === domain}
            onClick={() => selectDomain(domain)}
          >
            <span>{domainLabels[domain]}</span>
            <span className="tabular filter-pill-count">{count}</span>
          </button>
        ))}
      </div>

      <div className="evo-timeline">
        {filteredEntries.map((entry) => {
          const isOpen = Boolean(expandedIds[entry.id])
          const story = en ? entry.storyEn : entry.story
          const callout = entry.callout
          return (
            <article key={entry.id} id={entry.id} className="evo-row">
              <aside className="evo-rail" aria-label={entry.dateLabel}>
                <div className="evo-rail-date">
                  <span className={`evo-rail-dot verdict-${entry.verdict}`} aria-hidden="true" />
                  <time dateTime={entry.date}>{en ? entry.dateLabelEn : entry.dateLabel}</time>
                </div>
                <div className="evo-rail-meta">
                  <span>
                    {entry.prNumber ? `${entry.prNumber} · ` : ''}
                    {entry.commitSha}
                  </span>
                  {entry.gateCost && (
                    <span>
                      {en ? `Gate ${entry.gateCost}` : `门禁 ${entry.gateCost}`}
                    </span>
                  )}
                </div>
              </aside>

              <div className="evo-card">
                <div className="evo-card-meta">
                  <span className={`evo-verdict-badge verdict-${entry.verdict}`}>
                    <span className="dot" aria-hidden="true" />
                    <span>{verdictLabels[entry.verdict]}</span>
                  </span>
                  <span className="evo-domain-tag">{entry.domain}</span>
                  <span className="evo-tier-label">
                    {en ? entry.tierLabelEn : entry.tierLabel}
                  </span>
                  <span className="evo-mobile-rail">
                    {en ? entry.dateLabelEn : entry.dateLabel}
                    {entry.prNumber ? ` · ${entry.prNumber}` : ''}
                  </span>
                </div>

                <h2 className="evo-card-title">{en ? entry.titleEn : entry.title}</h2>

                <div className="evo-metric-strip">
                  {entry.metrics.map((metric) => (
                    <div key={metric.label} className="evo-metric-item">
                      <span className="evo-metric-label">
                        {en ? metric.labelEn : metric.label}
                      </span>
                      <div className="evo-metric-values">
                        <span className="evo-metric-before">{metric.before}</span>
                        <span className="evo-metric-arrow" aria-hidden="true">
                          →
                        </span>
                        <span className="evo-metric-after">{metric.after}</span>
                      </div>
                      <div className="evo-metric-bar-track" aria-hidden="true">
                        <div
                          className={`evo-metric-bar-fill tone-${metric.tone}`}
                          style={{ width: `${Math.max(8, Math.round(metric.barRatio * 100))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="evo-story">
                  {story.map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
                </div>

                {callout && (
                  <div className={`evo-callout kind-${callout.kind}`}>
                    <span className="evo-callout-label">
                      {en ? callout.labelEn : callout.label}
                    </span>
                    <ul className="evo-callout-lines">
                      {(en ? callout.linesEn : callout.lines).map((line, idx) => (
                        <li key={idx}>{line}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="evo-drawer-wrap">
                  <button
                    type="button"
                    className="evo-drawer-toggle"
                    aria-expanded={isOpen}
                    onClick={() => toggleDrawer(entry.id)}
                  >
                    <span>
                      {isOpen
                        ? copy.evolutionPage.hideReceipt
                        : copy.evolutionPage.showReceipt}
                    </span>
                    {!isOpen && (
                      <span className="evo-drawer-hint">
                        {en
                          ? `${entry.filesChanged.length} file groups · ${entry.commitSha}`
                          : `${entry.filesChanged.length} 组文件 · ${entry.commitSha}`}
                      </span>
                    )}
                  </button>

                  {isOpen && (
                    <div className="evo-drawer-body">
                      <ul className="evo-files-list">
                        {entry.filesChanged.map((file) => (
                          <li key={file.path}>
                            <code className="evo-file-path">{file.path}</code>
                            <span>{en ? file.noteEn : file.note}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="evo-receipt-block">
                        <div>
                          <strong>{copy.evolutionPage.gateLabel}</strong>
                          <span>{en ? entry.gateReceiptEn : entry.gateReceipt}</span>
                        </div>
                        <div>
                          <strong>{copy.evolutionPage.rollbackLabel}</strong>
                          <span>{en ? entry.rollbackNoteEn : entry.rollbackNote}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </article>
          )
        })}
      </div>

      <div className="evo-footer-links">
        <Link className="page-back" to="/projects/agent-interview">
          {copy.evolutionPage.viewInterviewBuddy}
        </Link>
        <Link className="page-back" to="/">
          {copy.evolutionPage.backHome}
        </Link>
      </div>
    </main>
  )
}
