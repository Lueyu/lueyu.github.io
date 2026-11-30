import { useState } from 'react'
import Lightbox from '../Lightbox'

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
  number,
  title,
  children,
}: {
  number?: string
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="bp-section">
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
