import type { BlogTopicGroup, BlogVisualKind } from '../lib/blogPosts'

export interface BlogEntryVisualProps {
  kind: BlogVisualKind
  topic?: BlogTopicGroup
  variant?: 'card' | 'mini' | 'hero'
}

function getToneClass(topic?: BlogTopicGroup): string {
  if (topic === 'AIDR') return 'bv-tone-coral'
  if (topic === 'Squabble') return 'bv-tone-green'
  if (topic === 'TripCompanion') return 'bv-tone-coral'
  return 'bv-tone-blue'
}

function RagV3HeroSchematic() {
  return (
    <svg viewBox="0 0 460 286" fill="none" aria-hidden="true" className="blog-hero-svg">
      {/* Subtle architectural dot grid */}
      <defs>
        <pattern id="rag3-hero-dots" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="0.9" fill="currentColor" fillOpacity="0.14" />
        </pattern>
      </defs>
      <rect x="0" y="0" width="460" height="286" rx="14" fill="url(#rag3-hero-dots)" />

      {/* Top kicker bar */}
      <text x="20" y="26" className="bvh-kicker">
        INTERVIEWBUDDY · RAG V3 ARCHITECTURE
      </text>
      <rect x="336" y="13" width="104" height="20" rx="10" className="bvh-pill-green" />
      <text x="388" y="26.5" textAnchor="middle" className="bvh-pill-text-green">
        97.5% · 0.54s
      </text>

      {/* Stage 1: Dual Retrieval Channels */}
      <rect x="20" y="48" width="144" height="58" rx="10" className="bvh-node" />
      <rect x="20" y="48" width="4" height="58" rx="2" className="bvh-bar-blue" />
      <text x="34" y="69" className="bvh-node-title">BM25 Lexical</text>
      <text x="34" y="85" className="bvh-node-sub">PG tsvector · 0.35</text>
      <rect x="34" y="92" width="114" height="4" rx="2" className="bvh-track" />
      <rect x="34" y="92" width="44" height="4" rx="2" className="bvh-bar-blue" />

      <rect x="20" y="122" width="144" height="62" rx="10" className="bvh-node" />
      <rect x="20" y="122" width="4" height="62" rx="2" className="bvh-bar-coral" />
      <text x="34" y="143" className="bvh-node-title">Dense Vector</text>
      <text x="34" y="159" className="bvh-node-sub">Qwen3-4B 512d · 0.65</text>
      <rect x="34" y="168" width="114" height="4" rx="2" className="bvh-track" />
      <rect x="34" y="168" width="84" height="4" rx="2" className="bvh-bar-coral" />

      {/* Connectors Stage 1 -> Stage 2 */}
      <path d="M164 77H182V115H196" className="bvh-wire" />
      <path d="M164 153H182V115H196" className="bvh-wire" />
      <circle cx="196" cy="115" r="3" className="bvh-dot-coral" />

      {/* Stage 2: Weighted RRF */}
      <rect x="196" y="79" width="102" height="72" rx="11" className="bvh-node bvh-node-accent" />
      <text x="247" y="103" textAnchor="middle" className="bvh-node-title">Weighted RRF</text>
      <text x="247" y="119" textAnchor="middle" className="bvh-mono-accent">k = 20 · DEV 校准</text>
      <text x="247" y="137" textAnchor="middle" className="bvh-node-sub">Top-12 候选池</text>

      {/* Connector Stage 2 -> Stage 3 */}
      <path d="M298 115H324" className="bvh-wire bvh-wire-accent" />
      <path d="M319 111L325 115L319 119" className="bvh-wire bvh-wire-accent" />

      {/* Stage 3: Rerank + NLI Grounding */}
      <rect x="326" y="54" width="114" height="122" rx="11" className="bvh-node" />
      <rect x="326" y="54" width="114" height="24" rx="10" className="bvh-head-green" />
      <text x="383" y="70" textAnchor="middle" className="bvh-pill-text-green">Plan D · 精排收口</text>
      <text x="340" y="99" className="bvh-node-title">Qwen3-Reranker</text>
      <text x="340" y="115" className="bvh-node-sub">4B Cross-Encoder</text>
      <line x1="340" y1="126" x2="426" y2="126" className="bvh-divider" />
      <text x="340" y="143" className="bvh-mono-green">Faithfulness 100%</text>
      <text x="340" y="159" className="bvh-node-sub">Citation Acc 98.53%</text>

      {/* Bottom Production Rail: Dual Track & Local Guard */}
      <rect x="20" y="204" width="420" height="64" rx="11" className="bvh-rail" />
      <text x="36" y="226" className="bvh-kicker">PRODUCTION TOPOLOGY · 2C2G CLOUD + LOCAL NO-KEY</text>

      <rect x="36" y="236" width="122" height="22" rx="6" className="bvh-chip" />
      <text x="97" y="250.5" textAnchor="middle" className="bvh-chip-text">增量哈希复用 · PG16</text>

      <rect x="168" y="236" width="124" height="22" rx="6" className="bvh-chip" />
      <text x="230" y="250.5" textAnchor="middle" className="bvh-chip-text">双层 TTL · 零 Redis</text>

      <rect x="302" y="236" width="122" height="22" rx="6" className="bvh-chip" />
      <text x="363" y="250.5" textAnchor="middle" className="bvh-chip-text">IDF 拒答 · 11.4ms</text>
    </svg>
  )
}

function CardSchematic({ kind }: { kind: BlogVisualKind }) {
  switch (kind) {
    case 'system-overview':
      return (
        <>
          {/* 6-Subsystem Interconnected Panorama Blueprint */}
          <rect x="18" y="20" width="50" height="24" rx="6" className="bv-box" />
          <rect x="85" y="20" width="50" height="24" rx="6" className="bv-box-accent" />
          <rect x="152" y="20" width="50" height="24" rx="6" className="bv-box bv-green-stroke" />
          <rect x="18" y="64" width="50" height="24" rx="6" className="bv-box bv-accent-stroke" />
          <rect x="85" y="64" width="50" height="24" rx="6" className="bv-box" />
          <rect x="152" y="64" width="50" height="24" rx="6" className="bv-box" />
          <path d="M68 32H85M135 32H152M68 76H85M135 76H152" className="bv-line-accent" />
          <path d="M43 44V64M110 44V64M177 44V64" className="bv-line" />
          <text x="43" y="35" textAnchor="middle" className="bv-label">UI</text>
          <text x="110" y="35" textAnchor="middle" className="bv-label bv-label-strong">ROUTE</text>
          <text x="177" y="35" textAnchor="middle" className="bv-label">RAG</text>
          <text x="43" y="79" textAnchor="middle" className="bv-label">CTX</text>
          <text x="110" y="79" textAnchor="middle" className="bv-label">EVAL</text>
          <text x="177" y="79" textAnchor="middle" className="bv-label">OBS</text>
          <text x="110" y="116" textAnchor="middle" className="bv-label">6 MODULES · BLUEPRINT</text>
        </>
      )
    case 'transparent-timeline':
      return (
        <>
          {/* Interleaved Thought Stream + 2-Wave Parallel Tool Cards */}
          <rect x="18" y="20" width="184" height="20" rx="5" className="bv-box bv-accent-stroke" />
          <line x1="28" y1="30" x2="112" y2="30" className="bv-line-accent" />
          <text x="172" y="33" textAnchor="middle" className="bv-label bv-label-strong">1.2s</text>
          <path d="M56 40V52M164 40V52" className="bv-line" strokeDasharray="2 2" />
          <rect x="18" y="52" width="84" height="30" rx="6" className="bv-box bv-green-stroke" />
          <rect x="118" y="52" width="84" height="30" rx="6" className="bv-box bv-green-stroke" />
          <text x="60" y="71" textAnchor="middle" className="bv-label bv-label-strong">W1 · 47ms</text>
          <text x="160" y="71" textAnchor="middle" className="bv-label bv-label-strong">W2 · 78ms</text>
          <rect x="18" y="92" width="184" height="14" rx="4" className="bv-box-accent" />
          <text x="110" y="102" textAnchor="middle" className="bv-label">5.7× · ≤24KB</text>
        </>
      )
    case 'context-cache':
      return (
        <>
          {/* 4-Zone Prefix KV-Cache Tape + Post-Turn Async Loop */}
          <rect x="16" y="28" width="44" height="34" rx="6" className="bv-box bv-accent-stroke" />
          <rect x="64" y="28" width="42" height="34" rx="6" className="bv-box bv-green-stroke" />
          <rect x="110" y="28" width="46" height="34" rx="6" className="bv-box" />
          <rect x="160" y="28" width="44" height="34" rx="6" className="bv-box-accent" />
          <text x="38" y="49" textAnchor="middle" className="bv-label bv-label-strong">Z0</text>
          <text x="85" y="49" textAnchor="middle" className="bv-label bv-label-strong">Z1</text>
          <text x="133" y="49" textAnchor="middle" className="bv-label">Z2</text>
          <text x="182" y="49" textAnchor="middle" className="bv-label">Z3</text>
          <path d="M182 62V84H85V66" className="bv-line-accent" strokeDasharray="3 2" />
          <path d="M81 70L85 64L89 70" className="bv-line-accent" />
          <rect x="108" y="75" width="54" height="16" rx="5" className="bv-box bv-green-stroke" />
          <text x="135" y="86" textAnchor="middle" className="bv-label">ASYNC</text>
          <text x="110" y="116" textAnchor="middle" className="bv-label">85.6% · +0ms</text>
        </>
      )
    case 'rag-v3':
      return (
        <>
          <rect x="18" y="24" width="54" height="28" rx="6" className="bv-box" />
          <rect x="18" y="64" width="54" height="28" rx="6" className="bv-box bv-accent-stroke" />
          <path d="M72 38H90V58H102M72 78H90V58H102" className="bv-line" />
          <rect x="102" y="40" width="44" height="36" rx="7" className="bv-box-accent" />
          <path d="M146 58H160" className="bv-line-accent" />
          <rect x="160" y="34" width="42" height="48" rx="7" className="bv-box bv-green-stroke" />
          <line x1="169" y1="49" x2="193" y2="49" className="bv-bar-green" />
          <line x1="169" y1="59" x2="188" y2="59" className="bv-line" />
          <line x1="169" y1="69" x2="182" y2="69" className="bv-line" />
          <text x="45" y="41" textAnchor="middle" className="bv-label">BM25</text>
          <text x="45" y="81" textAnchor="middle" className="bv-label">512d</text>
          <text x="124" y="62" textAnchor="middle" className="bv-label bv-label-strong">RRF</text>
          <text x="110" y="116" textAnchor="middle" className="bv-label">97.5% · 0.54s</text>
        </>
      )
    case 'aidr-eval':
      return (
        <>
          {/* 3-source dataset stack + 4x3 benchmark heatmap */}
          <rect x="18" y="26" width="46" height="18" rx="5" className="bv-box" />
          <rect x="18" y="50" width="46" height="18" rx="5" className="bv-box" />
          <rect x="18" y="74" width="46" height="18" rx="5" className="bv-box bv-accent-stroke" />
          <path d="M64 59H84" className="bv-line-accent" />
          {/* Heatmap matrix */}
          <rect x="86" y="24" width="114" height="72" rx="8" className="bv-box" />
          {[0, 1, 2, 3].map((col) =>
            [0, 1, 2].map((row) => {
              const hot = (col === 2 && row === 1) || (col === 3 && row === 2)
              const good = (col === 0 && row === 0) || (col === 1 && row === 0) || (col === 0 && row === 1)
              return (
                <rect
                  key={`${col}-${row}`}
                  x={96 + col * 24}
                  y={34 + row * 19}
                  width="18"
                  height="13"
                  rx="3"
                  className={hot ? 'bv-cell-coral' : good ? 'bv-cell-green' : 'bv-cell-muted'}
                />
              )
            }),
          )}
          <text x="41" y="38" textAnchor="middle" className="bv-label">1100</text>
          <text x="41" y="62" textAnchor="middle" className="bv-label">220</text>
          <text x="41" y="86" textAnchor="middle" className="bv-label">455</text>
          <text x="110" y="117" textAnchor="middle" className="bv-label">8 MODELS × 11 RULES</text>
        </>
      )
    case 'postmortem':
      return (
        <>
          {/* Trace timeline with 3 fault pulses + lens */}
          <line x1="20" y1="64" x2="200" y2="64" className="bv-line" />
          <path
            d="M22 64H48L54 40L60 80L66 64H104L110 34L116 74L122 64H154L160 44L166 72L172 64H198"
            className="bv-line-accent"
          />
          <circle cx="54" cy="40" r="4" className="bv-dot-coral" />
          <circle cx="110" cy="34" r="4" className="bv-dot-coral" />
          <circle cx="160" cy="44" r="4" className="bv-dot-coral" />
          <circle cx="110" cy="54" r="26" className="bv-ring-dashed" />
          <text x="110" y="115" textAnchor="middle" className="bv-label">7 DOMAINS · 23 FIXES</text>
        </>
      )
    case 'otel':
      return (
        <>
          {/* OTel span waterfall */}
          <rect x="22" y="24" width="176" height="12" rx="4" className="bv-cell-blue" />
          <rect x="38" y="43" width="92" height="12" rx="4" className="bv-cell-green" />
          <rect x="54" y="62" width="118" height="12" rx="4" className="bv-cell-coral" />
          <rect x="82" y="81" width="68" height="12" rx="4" className="bv-cell-muted" />
          <path d="M30 36V87H82M30 49H38M30 68H54" className="bv-line" />
          <text x="110" y="116" textAnchor="middle" className="bv-label">OTEL SPAN TREE · 10/10</text>
        </>
      )
    case 'token-cache':
      return (
        <>
          {/* Prefix KV-Cache stacked bars */}
          <rect x="22" y="30" width="176" height="22" rx="6" className="bv-box" />
          <rect x="24" y="32" width="136" height="18" rx="4" className="bv-cell-green" />
          <rect x="164" y="32" width="32" height="18" rx="4" className="bv-cell-coral" />
          <rect x="22" y="64" width="176" height="22" rx="6" className="bv-box" />
          <rect x="24" y="66" width="148" height="18" rx="4" className="bv-cell-green" />
          <rect x="176" y="66" width="20" height="18" rx="4" className="bv-cell-blue" />
          <text x="92" y="45" textAnchor="middle" className="bv-label bv-label-strong">KV PREFIX HIT</text>
          <text x="110" y="115" textAnchor="middle" className="bv-label">PREFIX CACHE · TTFT</text>
        </>
      )
    case 'memory':
      return (
        <>
          {/* 3-tier memory pyramid */}
          <rect x="66" y="22" width="88" height="20" rx="6" className="bv-box-accent" />
          <rect x="44" y="48" width="132" height="20" rx="6" className="bv-box bv-blue-stroke" />
          <rect x="22" y="74" width="176" height="22" rx="6" className="bv-box bv-green-stroke" />
          <path d="M110 42V48M110 68V74" className="bv-line" />
          <text x="110" y="35" textAnchor="middle" className="bv-label">L1 WINDOW</text>
          <text x="110" y="61" textAnchor="middle" className="bv-label">L2 EPISODIC</text>
          <text x="110" y="88" textAnchor="middle" className="bv-label">L3 PGVECTOR PROFILE</text>
          <text x="110" y="116" textAnchor="middle" className="bv-label">3-TIER MEMORY</text>
        </>
      )
    case 'routing-sm':
      return (
        <>
          {/* State machine diamond router */}
          <rect x="18" y="48" width="38" height="24" rx="6" className="bv-box" />
          <polygon points="94,34 120,60 94,86 68,60" className="bv-box-accent" />
          <path d="M56 60H68M120 60H136M136 32V88M136 32H154M136 60H154M136 88H154" className="bv-line" />
          <rect x="154" y="22" width="48" height="20" rx="5" className="bv-box bv-green-stroke" />
          <rect x="154" y="50" width="48" height="20" rx="5" className="bv-box bv-blue-stroke" />
          <rect x="154" y="78" width="48" height="20" rx="5" className="bv-box bv-accent-stroke" />
          <text x="110" y="116" textAnchor="middle" className="bv-label">HYBRID ROUTING FSM</text>
        </>
      )
    case 'react-hitl':
      return (
        <>
          {/* Bounded ReAct loop + HITL gate */}
          <circle cx="84" cy="58" r="30" className="bv-line-blue" />
          <circle cx="84" cy="28" r="6" className="bv-dot-blue" />
          <circle cx="110" cy="73" r="6" className="bv-dot-green" />
          <circle cx="58" cy="73" r="6" className="bv-dot-coral" />
          <path d="M114 58H146" className="bv-line-accent" />
          <rect x="146" y="38" width="52" height="40" rx="8" className="bv-box-accent" />
          <path d="M164 58L170 64L182 52" className="bv-line-accent" />
          <text x="110" y="116" textAnchor="middle" className="bv-label">BOUNDED REACT + HITL</text>
        </>
      )
    case 'rsi-flywheel':
      return (
        <>
          {/* 5-node circular flywheel */}
          <circle cx="110" cy="57" r="34" className="bv-ring-dashed" />
          <circle cx="110" cy="23" r="7" className="bv-dot-coral" />
          <circle cx="142" cy="46" r="7" className="bv-dot-blue" />
          <circle cx="130" cy="84" r="7" className="bv-dot-green" />
          <circle cx="90" cy="84" r="7" className="bv-dot-blue" />
          <circle cx="78" cy="46" r="7" className="bv-dot-green" />
          <circle cx="110" cy="57" r="10" className="bv-box-accent" />
          <text x="110" y="116" textAnchor="middle" className="bv-label">RSI FLYWHEEL · 5 STAGES</text>
        </>
      )
    case 'arch-dag':
      return (
        <>
          {/* Clean minimal 4-node DAG */}
          <rect x="20" y="45" width="38" height="26" rx="6" className="bv-box" />
          <rect x="86" y="24" width="44" height="24" rx="6" className="bv-box bv-blue-stroke" />
          <rect x="86" y="68" width="44" height="24" rx="6" className="bv-box bv-green-stroke" />
          <rect x="158" y="45" width="42" height="26" rx="6" className="bv-box-accent" />
          <path d="M58 58H72V36H86M72 58V80H86M130 36H144V58H158M130 80H144V58" className="bv-line" />
          <text x="110" y="116" textAnchor="middle" className="bv-label">THIN HARNESS DAG</text>
        </>
      )
    case 'rag-v2':
      return (
        <>
          {/* Dual channel retrieval bar chart */}
          <rect x="24" y="28" width="66" height="24" rx="6" className="bv-box bv-blue-stroke" />
          <rect x="24" y="64" width="66" height="24" rx="6" className="bv-box" />
          <path d="M90 40H112V58H126M90 76H112V58H126" className="bv-line" />
          <rect x="126" y="34" width="70" height="48" rx="8" className="bv-box" />
          <rect x="136" y="45" width="48" height="6" rx="3" className="bv-cell-green" />
          <rect x="136" y="56" width="36" height="6" rx="3" className="bv-cell-blue" />
          <rect x="136" y="67" width="24" height="6" rx="3" className="bv-cell-muted" />
          <text x="110" y="116" textAnchor="middle" className="bv-label">HYBRID RAG V2</text>
        </>
      )
    case 'outbox-sec':
      return (
        <>
          {/* Outbox queue + 3-ring security shield */}
          <rect x="22" y="30" width="64" height="58" rx="8" className="bv-box" />
          <line x1="34" y1="45" x2="74" y2="45" className="bv-line" />
          <line x1="34" y1="59" x2="74" y2="59" className="bv-line-accent" />
          <line x1="34" y1="73" x2="64" y2="73" className="bv-line" />
          <path d="M86 59H118" className="bv-line" />
          <path
            d="M158 24L192 36V60C192 78 176 89 158 96C140 89 124 78 124 60V36L158 24Z"
            className="bv-box-accent"
          />
          <path d="M147 59L155 67L171 51" className="bv-line-accent" />
          <text x="110" y="116" textAnchor="middle" className="bv-label">OUTBOX + DEFENSE</text>
        </>
      )
    case 'judge-cal':
      return (
        <>
          {/* Calibration diagonal scatter plot */}
          <path d="M44 94V24M44 94H180" className="bv-line" />
          <line x1="48" y1="90" x2="174" y2="28" className="bv-ring-dashed" />
          <circle cx="68" cy="80" r="4" className="bv-dot-blue" />
          <circle cx="92" cy="68" r="4" className="bv-dot-green" />
          <circle cx="118" cy="55" r="4.5" className="bv-dot-coral" />
          <circle cx="144" cy="43" r="4" className="bv-dot-green" />
          <circle cx="164" cy="34" r="4" className="bv-dot-blue" />
          <text x="110" y="116" textAnchor="middle" className="bv-label">JUDGE CALIBRATION</text>
        </>
      )
    case 'product-ui':
      return (
        <>
          {/* Minimalist split canvas UI */}
          <rect x="24" y="22" width="172" height="74" rx="9" className="bv-box" />
          <line x1="82" y1="22" x2="82" y2="96" className="bv-line" />
          <rect x="34" y="34" width="38" height="8" rx="4" className="bv-cell-muted" />
          <rect x="34" y="48" width="32" height="8" rx="4" className="bv-cell-blue" />
          <rect x="34" y="62" width="38" height="8" rx="4" className="bv-cell-muted" />
          <rect x="94" y="34" width="90" height="22" rx="5" className="bv-box-accent" />
          <rect x="94" y="64" width="58" height="18" rx="5" className="bv-cell-green" />
          <rect x="158" y="64" width="26" height="18" rx="5" className="bv-cell-muted" />
          <text x="110" y="116" textAnchor="middle" className="bv-label">PRODUCT SURFACE</text>
        </>
      )
    case 'workspace':
      return (
        <>
          {/* Agent workbench with diff panes */}
          <rect x="22" y="22" width="176" height="74" rx="9" className="bv-box" />
          <line x1="22" y1="38" x2="198" y2="38" className="bv-line" />
          <circle cx="34" cy="30" r="2.5" className="bv-dot-coral" />
          <circle cx="43" cy="30" r="2.5" className="bv-dot-green" />
          <circle cx="52" cy="30" r="2.5" className="bv-dot-blue" />
          <rect x="34" y="48" width="68" height="38" rx="5" className="bv-cell-muted" />
          <rect x="112" y="48" width="74" height="15" rx="4" className="bv-cell-green" />
          <rect x="112" y="69" width="54" height="15" rx="4" className="bv-cell-blue" />
          <text x="110" y="116" textAnchor="middle" className="bv-label">AGENT WORKSPACE</text>
        </>
      )
    case 'auto-route':
      return (
        <>
          {/* Dual lane fast vs deep intent switch */}
          <circle cx="34" cy="58" r="9" className="bv-box-accent" />
          <path d="M43 58C74 58 76 34 112 34H186" className="bv-line-green" />
          <path d="M43 58C74 58 76 82 112 82H186" className="bv-line-blue" />
          <rect x="136" y="24" width="56" height="20" rx="5" className="bv-box bv-green-stroke" />
          <rect x="136" y="72" width="56" height="20" rx="5" className="bv-box bv-blue-stroke" />
          <text x="164" y="37" textAnchor="middle" className="bv-label">FAST</text>
          <text x="164" y="85" textAnchor="middle" className="bv-label">DEEP</text>
          <text x="110" y="116" textAnchor="middle" className="bv-label">AUTO-ROUTING</text>
        </>
      )
    case 'fin-rag':
      return (
        <>
          {/* Filing chart + grounded citation */}
          <rect x="24" y="24" width="84" height="72" rx="8" className="bv-box" />
          <path d="M36 78L52 62L66 68L82 44L96 50" className="bv-line-green" />
          <path d="M108 58H128" className="bv-line" />
          <rect x="128" y="32" width="68" height="54" rx="8" className="bv-box bv-green-stroke" />
          <line x1="140" y1="48" x2="184" y2="48" className="bv-bar-green" />
          <line x1="140" y1="60" x2="176" y2="60" className="bv-line" />
          <line x1="140" y1="72" x2="168" y2="72" className="bv-line" />
          <text x="110" y="116" textAnchor="middle" className="bv-label">FINANCIAL RAG</text>
        </>
      )
    case 'streaming':
      return (
        <>
          {/* SSE token stream wave */}
          <path
            d="M22 60C36 30 50 30 64 60C78 90 92 90 106 60C120 30 134 30 148 60C162 90 176 90 198 52"
            className="bv-line-blue"
          />
          <circle cx="64" cy="60" r="4" className="bv-dot-blue" />
          <circle cx="106" cy="60" r="4" className="bv-dot-coral" />
          <circle cx="148" cy="60" r="4" className="bv-dot-green" />
          <circle cx="194" cy="55" r="5" className="bv-dot-coral" />
          <text x="110" y="116" textAnchor="middle" className="bv-label">SSE TOKEN STREAM</text>
        </>
      )
    case 'k8s-aidr':
      return (
        <>
          {/* Isolated K8s pods + eBPF sensor rail */}
          <rect x="24" y="24" width="46" height="36" rx="7" className="bv-box" />
          <rect x="87" y="24" width="46" height="36" rx="7" className="bv-box bv-accent-stroke" />
          <rect x="150" y="24" width="46" height="36" rx="7" className="bv-box" />
          <path d="M47 60V76M110 60V76M173 60V76" className="bv-line" />
          <rect x="24" y="76" width="172" height="18" rx="6" className="bv-box-accent" />
          <text x="110" y="88" textAnchor="middle" className="bv-label bv-label-strong">eBPF KERNEL SENSOR</text>
          <text x="110" y="116" textAnchor="middle" className="bv-label">ZERO-BACKDOOR K8S</text>
        </>
      )
    case 'squabble-daily':
      return (
        <>
          {/* Stacked daily digest cards */}
          <rect x="44" y="22" width="132" height="58" rx="9" className="bv-box" opacity="0.5" />
          <rect x="34" y="30" width="152" height="62" rx="9" className="bv-box bv-green-stroke" />
          <circle cx="52" cy="48" r="6" className="bv-dot-green" />
          <line x1="68" y1="45" x2="164" y2="45" className="bv-bar-green" />
          <line x1="68" y1="57" x2="146" y2="57" className="bv-line" />
          <line x1="48" y1="74" x2="166" y2="74" className="bv-line" />
          <text x="110" y="116" textAnchor="middle" className="bv-label">DAILY BRIEF ENGINE</text>
        </>
      )
    case 'debate-silence':
      return (
        <>
          {/* Multi-agent bubbles converging to one verdict bar */}
          <rect x="22" y="24" width="54" height="22" rx="11" className="bv-box" />
          <rect x="22" y="64" width="54" height="22" rx="11" className="bv-box" />
          <path d="M76 35H98V55H118M76 75H98V55H118" className="bv-line" />
          <rect x="118" y="40" width="80" height="30" rx="8" className="bv-box bv-green-stroke" />
          <line x1="132" y1="55" x2="184" y2="55" className="bv-bar-green" />
          <text x="110" y="116" textAnchor="middle" className="bv-label">DEBATE → SIGNAL</text>
        </>
      )
    case 'trip-companion':
      return (
        <>
          {/* Client AES-GCM Vault <-> 100B Cloud Doorbell <-> Local Single-Authority Agent */}
          <rect x="18" y="26" width="52" height="52" rx="8" className="bv-box bv-accent-stroke" />
          <text x="44" y="50" textAnchor="middle" className="bv-label bv-label-strong">VAULT</text>
          <text x="44" y="64" textAnchor="middle" className="bv-label">PWA</text>
          <path d="M70 52H88" className="bv-line-accent" />
          <rect x="88" y="34" width="44" height="36" rx="8" className="bv-box" />
          <text x="110" y="55" textAnchor="middle" className="bv-label">BELL</text>
          <path d="M132 52H150" className="bv-line-accent" />
          <rect x="150" y="26" width="52" height="52" rx="8" className="bv-box bv-green-stroke" />
          <text x="176" y="50" textAnchor="middle" className="bv-label bv-label-strong">LOCAL</text>
          <text x="176" y="64" textAnchor="middle" className="bv-label">AGENT</text>
          <text x="110" y="116" textAnchor="middle" className="bv-label">ENCRYPTED PWA · DOORBELL</text>
        </>
      )
  }
}

export default function BlogEntryVisual({
  kind,
  topic,
  variant = 'card',
}: BlogEntryVisualProps) {
  if (variant === 'hero' && kind === 'rag-v3') {
    return (
      <div className="blog-pinned-stage" aria-hidden="true">
        <RagV3HeroSchematic />
      </div>
    )
  }

  return (
    <div
      className={`blog-visual blog-visual-${variant} ${getToneClass(topic)}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 220 132" fill="none">
        <CardSchematic kind={kind} />
      </svg>
    </div>
  )
}
