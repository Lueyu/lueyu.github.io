import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { askAgent, setDrawerOpen } from '../lib/useAgentSession'
import { useLocale } from '../lib/locale'

export function triggerAgentQuestion(prompt: string) {
  setDrawerOpen(true)
  void askAgent(prompt)
}

export function DetailTopMeta({
  backTo,
  backLabel,
  badge,
  alias,
  rightTag,
}: {
  backTo: string
  backLabel: string
  badge: string
  alias?: string
  rightTag?: string
}) {
  return (
    <div className="ed-top-meta">
      <div className="ed-top-meta-left">
        <Link className="ed-back-pill" to={backTo}>
          {backLabel}
        </Link>
        <span className="ed-badge">{badge}</span>
        {alias && <span className="ed-alias">{alias}</span>}
      </div>
      {rightTag && <span className="ed-mono-kicker">{rightTag}</span>}
    </div>
  )
}

export function DetailConvoNote({ question, answer }: { question: string; answer: string }) {
  return (
    <section className="ed-convo" aria-label="设计自述">
      <div className="ed-convo-q-row">
        <p className="ed-convo-q">{question}</p>
      </div>
      <p className="ed-convo-a">{answer}</p>
    </section>
  )
}

export function DetailMetrics({
  items,
  columns = 4,
}: {
  items: Array<{ value: string; label: string }>
  columns?: 4 | 5
}) {
  return (
    <section className={`ed-metrics${columns === 5 ? ' ed-metrics-5' : ''}`} aria-label="核心指标">
      {items.map((item) => (
        <div className="ed-metric-card" key={item.label}>
          <strong>{item.value}</strong>
          <span>{item.label}</span>
        </div>
      ))}
    </section>
  )
}

export interface PipelineStep {
  num: string
  title: string
  desc: string
  accent?: boolean
}

export function DetailPipelineCard({
  id,
  kicker,
  title,
  steps,
}: {
  id?: string
  kicker: string
  title: string
  steps: PipelineStep[]
}) {
  return (
    <section className="ed-card" id={id}>
      <div className="ed-card-head">
        <p className="ed-card-kicker">{kicker}</p>
        <h2 className="ed-card-title">{title}</h2>
      </div>
      <div className="ed-pipeline-grid">
        {steps.map((step) => (
          <div className={`ed-step-card${step.accent ? ' is-accent' : ''}`} key={step.num + step.title}>
            <div className="ed-step-top">
              <span className="ed-step-num">{step.num}</span>
              <span className="ed-step-title">{step.title}</span>
            </div>
            <p className="ed-step-desc">{step.desc}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

export function DetailCallout({
  title,
  body,
  tone = 'sage',
}: {
  title: string
  body: string
  tone?: 'sage' | 'coral'
}) {
  return (
    <aside className={`ed-callout${tone === 'coral' ? ' ed-callout-coral' : ''}`}>
      <div className="ed-callout-bar" aria-hidden="true" />
      <div className="ed-callout-body">
        <p className="ed-callout-title">{title}</p>
        <p className="ed-callout-text">{body}</p>
      </div>
    </aside>
  )
}

export function DetailStack({
  items,
  note,
}: {
  items: string[]
  note?: string
}) {
  const locale = useLocale()
  return (
    <section className="ed-stack-section">
      <span className="ed-mono-kicker">
        {locale === 'en' ? 'TECH STACK' : 'TECH STACK · 技术栈'}
      </span>
      <div className="ed-pills">
        {items.map((item) => (
          <span className="ed-pill" key={item}>
            {item}
          </span>
        ))}
      </div>
      {note && <p className="ed-note">{note}</p>}
    </section>
  )
}

export function DetailAgentCard({
  heading,
  chips,
  placeholder,
}: {
  heading: string
  chips: Array<{ label: string; prompt: string }>
  placeholder: string
}) {
  const [query, setQuery] = useState('')

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = query.trim()
    if (!trimmed) return
    setQuery('')
    triggerAgentQuestion(trimmed)
  }

  return (
    <section className="ed-agent-card" aria-label="向 Agent 追问项目细节">
      <div className="ed-agent-head">
        <span className="ed-agent-dot" aria-hidden="true" />
        <p>{heading}</p>
      </div>
      <div className="ed-agent-chips">
        {chips.map((chip) => (
          <button
            type="button"
            className="ed-agent-chip"
            key={chip.label}
            onClick={() => triggerAgentQuestion(chip.prompt)}
          >
            {chip.label}
          </button>
        ))}
      </div>
      <form className="ed-agent-form" onSubmit={handleSubmit}>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
        />
        <button type="submit" className="ed-agent-send" aria-label="发送问题给 Agent">
          ↑
        </button>
      </form>
    </section>
  )
}

export function DetailCompactAgentBar({
  label,
  buttonText,
  prompt,
}: {
  label: string
  buttonText: string
  prompt: string
}) {
  return (
    <section className="ed-agent-bar" aria-label="向 Agent 追问文章源码">
      <div className="ed-agent-bar-left">
        <span className="ed-agent-dot" aria-hidden="true" />
        <span>{label}</span>
      </div>
      <button
        type="button"
        className="ed-btn-primary"
        onClick={() => triggerAgentQuestion(prompt)}
      >
        {buttonText}
      </button>
    </section>
  )
}

export function DetailNextCard({
  kicker,
  title,
  to,
}: {
  kicker: string
  title: string
  to: string
}) {
  return (
    <Link className="ed-next-card" to={to}>
      <div className="ed-next-text">
        <span className="ed-next-kicker">{kicker}</span>
        <span className="ed-next-title">{title}</span>
      </div>
      <span className="ed-next-arrow" aria-hidden="true">
        →
      </span>
    </Link>
  )
}

export function DetailFooter({
  left,
  secondaryTo,
  secondaryLabel,
}: {
  left: string
  secondaryTo: string
  secondaryLabel: string
}) {
  const locale = useLocale()
  return (
    <footer className="ed-footer">
      <span>{left}</span>
      <div className="ed-footer-links">
        <Link to="/">{locale === 'en' ? 'Home' : '返回首页'}</Link>
        <span aria-hidden="true">·</span>
        <Link to={secondaryTo}>{secondaryLabel}</Link>
      </div>
    </footer>
  )
}

export function InterviewBuddyHeroSchematic() {
  return (
    <svg viewBox="0 0 700 248" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="cp-g1" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(150 40) rotate(28) scale(380 200)">
          <stop stopColor="var(--accent)" stopOpacity="0.16" />
          <stop offset="1" stopColor="var(--surface)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="cp-g2" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(560 210) rotate(-145) scale(300 180)">
          <stop stopColor="var(--blue)" stopOpacity="0.14" />
          <stop offset="1" stopColor="var(--surface)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="700" height="248" fill="var(--paper)" />
      <rect width="700" height="248" fill="url(#cp-g1)" />
      <rect width="700" height="248" fill="url(#cp-g2)" />
      <g opacity="0.2" fill="var(--muted)">
        <circle cx="40" cy="36" r="1.2" /><circle cx="80" cy="36" r="1.2" /><circle cx="120" cy="36" r="1.2" /><circle cx="160" cy="36" r="1.2" />
        <circle cx="540" cy="36" r="1.2" /><circle cx="580" cy="36" r="1.2" /><circle cx="620" cy="36" r="1.2" /><circle cx="660" cy="36" r="1.2" />
        <circle cx="40" cy="212" r="1.2" /><circle cx="80" cy="212" r="1.2" /><circle cx="620" cy="212" r="1.2" /><circle cx="660" cy="212" r="1.2" />
      </g>
      <rect x="34" y="42" width="186" height="164" rx="14" fill="var(--surface)" stroke="var(--border-hover)" strokeWidth="1" />
      <rect x="48" y="56" width="84" height="20" rx="10" fill="var(--accent)" fillOpacity="0.16" />
      <circle cx="60" cy="66" r="3" fill="var(--accent)" />
      <rect x="69" y="63" width="52" height="6" rx="3" fill="var(--accent)" fillOpacity="0.85" />
      <rect x="48" y="90" width="158" height="44" rx="10" fill="var(--surface-nested)" stroke="var(--border-soft)" />
      <circle cx="64" cy="112" r="6" fill="var(--green)" fillOpacity="0.22" />
      <circle cx="64" cy="112" r="2.8" fill="var(--green)" />
      <rect x="78" y="104" width="66" height="6" rx="3" fill="var(--ink)" fillOpacity="0.85" />
      <rect x="78" y="116" width="110" height="5" rx="2.5" fill="var(--muted)" fillOpacity="0.5" />
      <rect x="48" y="144" width="158" height="48" rx="10" fill="var(--surface-nested)" stroke="var(--accent)" strokeOpacity="0.5" />
      <circle cx="64" cy="168" r="6" fill="var(--accent)" fillOpacity="0.22" />
      <circle cx="64" cy="168" r="2.8" fill="var(--accent)" />
      <rect x="78" y="160" width="76" height="6" rx="3" fill="var(--ink)" />
      <rect x="78" y="172" width="114" height="5" rx="2.5" fill="var(--accent)" fillOpacity="0.72" />
      <path d="M220 112 C250 112 248 94 274 94" stroke="var(--green)" strokeWidth="1.6" strokeDasharray="4 4" strokeLinecap="round" />
      <path d="M220 168 C250 168 248 156 274 156" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="274" y="28" width="224" height="192" rx="16" fill="var(--surface)" stroke="var(--border-hover)" strokeWidth="1.2" />
      <rect x="342" y="44" width="140" height="28" rx="12" fill="var(--accent)" />
      <rect x="356" y="55" width="96" height="6" rx="3" fill="var(--accent-bubble-ink)" fillOpacity="0.82" />
      <rect x="290" y="84" width="192" height="32" rx="10" fill="var(--surface-nested)" stroke="var(--border-soft)" />
      <circle cx="305" cy="100" r="3" fill="var(--blue)" />
      <rect x="316" y="97" width="92" height="5.5" rx="2.75" fill="var(--blue)" fillOpacity="0.85" />
      <rect x="444" y="97" width="26" height="5.5" rx="2.75" fill="var(--subtle)" fillOpacity="0.7" />
      <rect x="290" y="126" width="192" height="78" rx="12" fill="var(--surface-nested)" stroke="var(--border-soft)" />
      <rect x="304" y="140" width="142" height="6" rx="3" fill="var(--ink)" fillOpacity="0.88" />
      <rect x="304" y="154" width="160" height="5.5" rx="2.75" fill="var(--muted)" fillOpacity="0.65" />
      <rect x="304" y="166" width="118" height="5.5" rx="2.75" fill="var(--muted)" fillOpacity="0.5" />
      <rect x="304" y="180" width="54" height="14" rx="7" fill="var(--green)" fillOpacity="0.2" />
      <rect x="313" y="185" width="36" height="4" rx="2" fill="var(--green)" />
      <rect x="364" y="180" width="60" height="14" rx="7" fill="var(--blue)" fillOpacity="0.2" />
      <rect x="373" y="185" width="42" height="4" rx="2" fill="var(--blue)" />
      <path d="M498 124 L532 124" stroke="var(--blue)" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="532" cy="124" r="3" fill="var(--blue)" />
      <rect x="536" y="48" width="130" height="152" rx="14" fill="var(--surface)" stroke="var(--border-hover)" />
      <rect x="550" y="64" width="44" height="16" rx="8" fill="var(--green)" fillOpacity="0.2" />
      <rect x="558" y="70" width="28" height="4" rx="2" fill="var(--green)" />
      <rect x="550" y="96" width="102" height="7" rx="3.5" fill="var(--surface-nested)" />
      <rect x="550" y="96" width="82" height="7" rx="3.5" fill="var(--accent)" />
      <rect x="550" y="114" width="102" height="7" rx="3.5" fill="var(--surface-nested)" />
      <rect x="550" y="114" width="90" height="7" rx="3.5" fill="var(--green)" />
      <rect x="550" y="132" width="102" height="7" rx="3.5" fill="var(--surface-nested)" />
      <rect x="550" y="132" width="76" height="7" rx="3.5" fill="var(--blue)" />
      <rect x="550" y="158" width="102" height="26" rx="8" fill="var(--surface-nested)" stroke="var(--border-soft)" />
      <circle cx="564" cy="171" r="4" fill="var(--green)" />
      <rect x="574" y="168" width="66" height="5.5" rx="2.75" fill="var(--ink)" fillOpacity="0.78" />
    </svg>
  )
}

export function AidrHeroSchematic() {
  return (
    <svg viewBox="0 0 700 220" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="aidr-g1" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(350 110) scale(260 130)">
          <stop stopColor="var(--accent)" stopOpacity="0.16" />
          <stop offset="1" stopColor="var(--surface)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="700" height="220" fill="var(--paper)" />
      <rect width="700" height="220" fill="url(#aidr-g1)" />
      {/* Left: OTel Traces */}
      <rect x="38" y="42" width="164" height="136" rx="14" fill="var(--surface)" stroke="var(--border-hover)" />
      <rect x="52" y="56" width="76" height="18" rx="9" fill="var(--blue)" fillOpacity="0.18" />
      <rect x="62" y="62.5" width="56" height="5" rx="2.5" fill="var(--blue)" />
      <rect x="52" y="88" width="136" height="22" rx="7" fill="var(--surface-nested)" />
      <circle cx="64" cy="99" r="3" fill="var(--green)" />
      <rect x="74" y="96.5" width="92" height="5" rx="2.5" fill="var(--ink)" fillOpacity="0.78" />
      <rect x="52" y="116" width="136" height="22" rx="7" fill="var(--surface-nested)" />
      <circle cx="64" cy="127" r="3" fill="var(--accent)" />
      <rect x="74" y="124.5" width="102" height="5" rx="2.5" fill="var(--ink)" fillOpacity="0.78" />
      <rect x="52" y="144" width="136" height="22" rx="7" fill="var(--surface-nested)" />
      <circle cx="64" cy="155" r="3" fill="var(--blue)" />
      <rect x="74" y="152.5" width="84" height="5" rx="2.5" fill="var(--muted)" fillOpacity="0.7" />
      {/* Flow arrow */}
      <path d="M202 110 H248" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="248" cy="110" r="3" fill="var(--accent)" />
      {/* Center: Blast Radius Graph */}
      <circle cx="350" cy="110" r="78" stroke="var(--accent)" strokeOpacity="0.28" strokeDasharray="4 5" strokeWidth="1.5" />
      <circle cx="350" cy="110" r="46" stroke="var(--accent)" strokeOpacity="0.55" strokeWidth="1.5" />
      <path d="M350 110 L294 72 M350 110 L408 74 M350 110 L404 150 M350 110 L296 148" stroke="var(--muted)" strokeOpacity="0.45" strokeWidth="1.5" />
      <circle cx="294" cy="72" r="8" fill="var(--surface)" stroke="var(--blue)" strokeWidth="1.6" />
      <circle cx="408" cy="74" r="8" fill="var(--surface)" stroke="var(--green)" strokeWidth="1.6" />
      <circle cx="404" cy="150" r="8" fill="var(--surface)" stroke="var(--blue)" strokeWidth="1.6" />
      <circle cx="296" cy="148" r="8" fill="var(--surface)" stroke="var(--green)" strokeWidth="1.6" />
      <circle cx="350" cy="110" r="14" fill="var(--accent)" />
      <circle cx="350" cy="110" r="5" fill="var(--accent-bubble-ink)" />
      {/* Flow arrow */}
      <path d="M452 110 H498" stroke="var(--green)" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="498" cy="110" r="3" fill="var(--green)" />
      {/* Right: Atomic Protection Group Restore */}
      <rect x="502" y="42" width="160" height="136" rx="14" fill="var(--surface)" stroke="var(--border-hover)" />
      <rect x="516" y="56" width="84" height="18" rx="9" fill="var(--green)" fillOpacity="0.18" />
      <rect x="526" y="62.5" width="64" height="5" rx="2.5" fill="var(--green)" />
      <rect x="516" y="88" width="132" height="36" rx="9" fill="var(--surface-nested)" stroke="var(--green)" strokeOpacity="0.45" />
      <rect x="528" y="99" width="76" height="5.5" rx="2.75" fill="var(--ink)" fillOpacity="0.88" />
      <rect x="528" y="110" width="98" height="4.5" rx="2.25" fill="var(--green)" fillOpacity="0.75" />
      <rect x="516" y="132" width="132" height="34" rx="9" fill="var(--surface-nested)" stroke="var(--border-soft)" />
      <rect x="528" y="143" width="64" height="5" rx="2.5" fill="var(--muted)" />
      <rect x="528" y="153" width="90" height="4.5" rx="2.25" fill="var(--subtle)" />
    </svg>
  )
}

export function SquabbleHeroSchematic() {
  return (
    <svg viewBox="0 0 700 220" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="sq-g1" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(180 110) scale(260 140)">
          <stop stopColor="var(--green)" stopOpacity="0.15" />
          <stop offset="1" stopColor="var(--surface)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="sq-g2" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(540 110) scale(240 140)">
          <stop stopColor="var(--accent)" stopOpacity="0.14" />
          <stop offset="1" stopColor="var(--surface)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="700" height="220" fill="var(--paper)" />
      <rect width="700" height="220" fill="url(#sq-g1)" />
      <rect width="700" height="220" fill="url(#sq-g2)" />
      {/* Left: Bull / Bear / Critic */}
      <rect x="38" y="34" width="174" height="44" rx="12" fill="var(--surface)" stroke="var(--green)" strokeOpacity="0.55" />
      <circle cx="58" cy="56" r="5" fill="var(--green)" />
      <rect x="72" y="48" width="70" height="6" rx="3" fill="var(--ink)" fillOpacity="0.9" />
      <rect x="72" y="60" width="120" height="4.5" rx="2.25" fill="var(--muted)" fillOpacity="0.55" />
      <rect x="38" y="88" width="174" height="44" rx="12" fill="var(--surface)" stroke="var(--accent)" strokeOpacity="0.55" />
      <circle cx="58" cy="110" r="5" fill="var(--accent)" />
      <rect x="72" y="102" width="76" height="6" rx="3" fill="var(--ink)" fillOpacity="0.9" />
      <rect x="72" y="114" width="114" height="4.5" rx="2.25" fill="var(--muted)" fillOpacity="0.55" />
      <rect x="38" y="142" width="174" height="44" rx="12" fill="var(--surface)" stroke="var(--blue)" strokeOpacity="0.55" />
      <circle cx="58" cy="164" r="5" fill="var(--blue)" />
      <rect x="72" y="156" width="66" height="6" rx="3" fill="var(--ink)" fillOpacity="0.9" />
      <rect x="72" y="168" width="122" height="4.5" rx="2.25" fill="var(--muted)" fillOpacity="0.55" />
      {/* Converging curves */}
      <path d="M212 56 C254 56 264 110 302 110" stroke="var(--green)" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M212 110 H302" stroke="var(--accent)" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M212 164 C254 164 264 110 302 110" stroke="var(--blue)" strokeWidth="1.6" strokeLinecap="round" />
      {/* Risk Hard Gate */}
      <rect x="302" y="44" width="118" height="132" rx="14" fill="var(--surface)" stroke="var(--accent)" strokeOpacity="0.5" strokeDasharray="4 4" />
      <rect x="318" y="60" width="86" height="18" rx="9" fill="var(--accent)" fillOpacity="0.16" />
      <rect x="330" y="66.5" width="62" height="5" rx="2.5" fill="var(--accent)" />
      <rect x="318" y="92" width="86" height="28" rx="8" fill="var(--surface-nested)" />
      <rect x="328" y="103" width="66" height="5" rx="2.5" fill="var(--ink)" fillOpacity="0.82" />
      <rect x="318" y="128" width="86" height="32" rx="8" fill="var(--surface-nested)" />
      <rect x="328" y="141" width="54" height="5" rx="2.5" fill="var(--green)" />
      {/* Arrow to Decision */}
      <path d="M420 110 H466" stroke="var(--green)" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="466" cy="110" r="3" fill="var(--green)" />
      {/* Right: 14-Section Report + Human Decision */}
      <rect x="470" y="34" width="192" height="152" rx="16" fill="var(--surface)" stroke="var(--border-hover)" />
      <rect x="486" y="50" width="92" height="18" rx="9" fill="var(--green)" fillOpacity="0.18" />
      <rect x="496" y="56.5" width="72" height="5" rx="2.5" fill="var(--green)" />
      <rect x="486" y="82" width="160" height="52" rx="10" fill="var(--surface-nested)" stroke="var(--border-soft)" />
      <rect x="498" y="94" width="118" height="5.5" rx="2.75" fill="var(--ink)" fillOpacity="0.9" />
      <rect x="498" y="106" width="136" height="4.5" rx="2.25" fill="var(--muted)" fillOpacity="0.6" />
      <rect x="498" y="116" width="96" height="4.5" rx="2.25" fill="var(--muted)" fillOpacity="0.45" />
      <rect x="486" y="144" width="160" height="28" rx="14" fill="var(--accent)" />
      <rect x="524" y="155" width="84" height="6" rx="3" fill="var(--accent-bubble-ink)" fillOpacity="0.85" />
    </svg>
  )
}
