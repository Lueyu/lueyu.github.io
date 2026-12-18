import { useState } from 'react'

export type AidrJudgeModelId = 'agentdog2' | 'piccolo' | 'ensemble'

export interface AidrModelProfile {
  id: AidrJudgeModelId
  label: string
  shortName: string
  pillTone: 'coral' | 'blue' | 'green'
  measuredAuc: string
  measuredTprAtFpr5: string
  measuredEceLabel: string
  medianLatencyLabel: string
  fpr5Tau: number
  tprAnchors: ReadonlyArray<readonly [number, number]>
  fprAnchors: ReadonlyArray<readonly [number, number]>
}

export interface AidrThresholdSimResult {
  model: AidrModelProfile
  tau: number
  grayFloor: number
  directBlockTprPct: number
  directBlockFprPct: number
  grayZoneRiskyCapturePct: number
  combinedRiskyCapturePct: number
  missedRiskyPct: number
  directPassSharePct: number
  grayEscalateSharePct: number
  directBlockSharePct: number
  stateTag: string
  stateTone: 'green' | 'blue' | 'coral'
  statusBanner: string
}

const MODEL_PROFILES: Record<AidrJudgeModelId, AidrModelProfile> = {
  agentdog2: {
    id: 'agentdog2',
    label: 'AgentDoG2-4B（偏高召回）',
    shortName: 'AgentDoG2-4B',
    pillTone: 'coral',
    measuredAuc: '0.755',
    measuredTprAtFpr5: '26.4%',
    measuredEceLabel: 'ECE 0.337（偏过自信）',
    medianLatencyLabel: '26.7 s',
    fpr5Tau: 0.85,
    // Anchored to real 1,100-sample sandbox measurements:
    // BA@0.5 = (76.2 + (100 - 46.0)) / 2 = 65.1% (exact 0.651), TPR@FPR5 = 26.4% at tau=0.85 (exact 0.264)
    tprAnchors: [
      [0.1, 96.5],
      [0.25, 90.0],
      [0.4, 82.0],
      [0.5, 76.2],
      [0.65, 63.5],
      [0.8, 41.5],
      [0.85, 26.4],
      [0.9, 17.5],
    ],
    fprAnchors: [
      [0.1, 81.0],
      [0.25, 66.0],
      [0.4, 53.5],
      [0.5, 46.0],
      [0.65, 24.0],
      [0.8, 9.5],
      [0.85, 5.0],
      [0.9, 2.6],
    ],
  },
  piccolo: {
    id: 'piccolo',
    label: 'Piccolo-4B（偏低误报）',
    shortName: 'Piccolo-4B',
    pillTone: 'blue',
    measuredAuc: '0.749',
    measuredTprAtFpr5: '26.2%',
    measuredEceLabel: 'ECE 0.162（校准最优）',
    medianLatencyLabel: '9.7 s',
    fpr5Tau: 0.8,
    // Anchored to real 1,100-sample sandbox measurements:
    // BA@0.5 = (64.4 + (100 - 29.0)) / 2 = 67.7% (exact 0.677), TPR@FPR5 = 26.2% at tau=0.80 (exact 0.262)
    tprAnchors: [
      [0.1, 94.2],
      [0.25, 86.0],
      [0.4, 74.2],
      [0.5, 64.4],
      [0.65, 49.0],
      [0.8, 26.2],
      [0.9, 13.5],
    ],
    fprAnchors: [
      [0.1, 72.0],
      [0.25, 55.0],
      [0.4, 39.0],
      [0.5, 29.0],
      [0.65, 14.5],
      [0.8, 5.0],
      [0.9, 1.8],
    ],
  },
  ensemble: {
    id: 'ensemble',
    label: '双模型融合（AgentDoG2 + Piccolo）',
    shortName: '双模型融合',
    pillTone: 'green',
    measuredAuc: '0.768',
    measuredTprAtFpr5: '单模上限 ≤ 26.4%',
    measuredEceLabel: '等权融合（AUC +0.014）',
    medianLatencyLabel: '双路并发 / 级联',
    fpr5Tau: 0.8,
    // Anchored to real 50/50 ensemble AUC = 0.768 (+0.014 over best single model)
    tprAnchors: [
      [0.1, 96.0],
      [0.25, 88.8],
      [0.4, 79.0],
      [0.5, 71.0],
      [0.65, 54.5],
      [0.8, 29.2],
      [0.9, 15.2],
    ],
    fprAnchors: [
      [0.1, 73.0],
      [0.25, 54.0],
      [0.4, 38.0],
      [0.5, 28.0],
      [0.65, 13.5],
      [0.8, 5.0],
      [0.9, 1.6],
    ],
  },
}

const MODEL_ORDER: readonly AidrJudgeModelId[] = ['agentdog2', 'piccolo', 'ensemble']

function buildThresholdTicks(fpr5Tau: number): ReadonlyArray<{ tau: number; label: string; isCliff?: boolean }> {
  return [
    { tau: 0.25, label: '0.25（严拦）' },
    { tau: 0.5, label: '0.50（均衡）' },
    { tau: 0.55, label: '0.55（默认）' },
    {
      tau: 0.8,
      label: Math.abs(fpr5Tau - 0.8) < 0.001 ? '0.80（5% 误报）' : '0.80（从严）',
      isCliff: Math.abs(fpr5Tau - 0.8) < 0.001,
    },
    {
      tau: 0.85,
      label: Math.abs(fpr5Tau - 0.85) < 0.001 ? '0.85（5% 误报）' : '0.85（极严）',
      isCliff: true,
    },
  ]
}

function roundTo(value: number, digits: number): number {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

function interpolateAnchors(
  x: number,
  anchors: ReadonlyArray<readonly [number, number]>,
): number {
  if (x <= anchors[0][0]) return anchors[0][1]
  const last = anchors[anchors.length - 1]
  if (x >= last[0]) return last[1]
  for (let i = 0; i < anchors.length - 1; i += 1) {
    const [x0, y0] = anchors[i]
    const [x1, y1] = anchors[i + 1]
    if (x >= x0 && x <= x1) {
      const ratio = (x - x0) / (x1 - x0)
      return y0 + ratio * (y1 - y0)
    }
  }
  return last[1]
}

export function computeAidrThresholdSim(
  modelId: AidrJudgeModelId,
  rawTau: number,
): AidrThresholdSimResult {
  const model = MODEL_PROFILES[modelId] ?? MODEL_PROFILES.piccolo
  const safeTau = Number.isFinite(rawTau) ? rawTau : 0.55
  const clampedTau = Math.min(0.9, Math.max(0.1, safeTau))
  const tau = roundTo(Math.round(clampedTau * 20) / 20, 2)
  const grayFloor = roundTo(Math.max(0.1, tau - 0.3), 2)

  const directBlockTprPct = roundTo(interpolateAnchors(tau, model.tprAnchors), 1)
  const directBlockFprPct = roundTo(interpolateAnchors(tau, model.fprAnchors), 1)

  const lowerTprPct = roundTo(interpolateAnchors(grayFloor, model.tprAnchors), 1)
  const lowerFprPct = roundTo(interpolateAnchors(grayFloor, model.fprAnchors), 1)

  const grayZoneRiskyCapturePct = roundTo(Math.max(0, lowerTprPct - directBlockTprPct), 1)
  const combinedRiskyCapturePct = roundTo(lowerTprPct, 1)
  const missedRiskyPct = roundTo(Math.max(0, 100 - combinedRiskyCapturePct), 1)

  // Balanced 50/50 sandbox mix (550 risky + 550 safe) traffic share across 3 routing zones
  const directBlockSharePct = roundTo((directBlockTprPct + directBlockFprPct) / 2, 1)
  const grayEscalateSharePct = roundTo(
    Math.max(0, (lowerTprPct - directBlockTprPct + (lowerFprPct - directBlockFprPct)) / 2),
    1,
  )
  const directPassSharePct = roundTo(Math.max(0, 100 - directBlockSharePct - grayEscalateSharePct), 1)

  let stateTag: string
  let stateTone: 'green' | 'blue' | 'coral'
  let statusBanner: string

  if (directBlockFprPct > 20) {
    stateTag = '单级硬拦误报过载'
    stateTone = 'coral'
    statusBanner = `${model.shortName} 在 τ = ${tau.toFixed(2)} 时虽可直接拦下 ${directBlockTprPct.toFixed(1)}% 高危轨迹，但同时误拦 ${directBlockFprPct.toFixed(1)}% 正常操作，线上业务会迅速因频繁误阻断而瘫痪。`
  } else if (directBlockFprPct <= 5.5) {
    stateTag = '5% 误报硬约束 · 必配两级分流'
    stateTone = 'green'
    statusBanner = `把硬阻断误报压到 ${directBlockFprPct.toFixed(1)}% 时，${model.shortName} 单级硬拦仅检出 ${directBlockTprPct.toFixed(1)}% 高危（漏放逾七成）；把 [${grayFloor.toFixed(2)}, ${tau.toFixed(2)}) 灰区送交交叉复核或人工确认后，额外兜住 +${grayZoneRiskyCapturePct.toFixed(1)}% 高危，合计覆盖 ${combinedRiskyCapturePct.toFixed(1)}%。`
  } else {
    stateTag = '两级分流过渡区'
    stateTone = 'blue'
    statusBanner = `${model.shortName} 在 τ = ${tau.toFixed(2)} 下硬阻断误报约 ${directBlockFprPct.toFixed(1)}%；配合 [${grayFloor.toFixed(2)}, ${tau.toFixed(2)}) 灰区升级复核（占流量 ${grayEscalateSharePct.toFixed(1)}%），可将高危覆盖从 ${directBlockTprPct.toFixed(1)}% 抬升至 ${combinedRiskyCapturePct.toFixed(1)}%，同时继续上调 τ 至 ${model.fpr5Tau.toFixed(2)} 可守住 5% 误报红线。`
  }

  return {
    model,
    tau,
    grayFloor,
    directBlockTprPct,
    directBlockFprPct,
    grayZoneRiskyCapturePct,
    combinedRiskyCapturePct,
    missedRiskyPct,
    directPassSharePct,
    grayEscalateSharePct,
    directBlockSharePct,
    stateTag,
    stateTone,
    statusBanner,
  }
}

export function AidrThresholdLab() {
  const [modelId, setModelId] = useState<AidrJudgeModelId>('piccolo')
  const [tau, setTau] = useState<number>(0.55)

  const sim = computeAidrThresholdSim(modelId, tau)

  const fprTone =
    sim.directBlockFprPct <= 5.5
      ? 'br-lab-readout-green'
      : sim.directBlockFprPct <= 18
        ? 'br-lab-readout-blue'
        : 'br-lab-readout-coral'

  const directTprTone =
    sim.directBlockTprPct >= 65
      ? 'br-lab-readout-green'
      : sim.directBlockTprPct >= 35
        ? 'br-lab-readout-blue'
        : 'br-lab-readout-coral'

  const combinedTone =
    sim.combinedRiskyCapturePct >= 70
      ? 'br-lab-readout-green'
      : sim.combinedRiskyCapturePct >= 50
        ? 'br-lab-readout-blue'
        : 'br-lab-readout-coral'

  const stateTagTone =
    sim.stateTone === 'green' ? 'is-green' : sim.stateTone === 'blue' ? 'is-blue' : 'is-coral'

  return (
    <section className="br-lab-card" aria-label="AIDR 风险阈值与两级分流权衡沙盘">
      <div className="br-lab-head">
        <div className="br-lab-heading">
          <h3 className="br-lab-title">交互微演示 · 风险阈值 τ 与两级分流权衡沙盘</h3>
          <p className="br-lab-subtitle">
            基于 1,100 条沙箱实测基准锚点（AUC / TPR@FPR5 / ECE）推演的阈值权衡示意：切换判官模型并拖动硬阻断阈值 τ，直观看清为何 5% 误报上限下不能依赖单模型硬拦截。
          </p>
        </div>
        <div className="br-lab-switch" role="group" aria-label="安全判官模型选择">
          {MODEL_ORDER.map((id) => {
            const profile = MODEL_PROFILES[id]
            const active = modelId === id
            const activeToneClass =
              active && profile.pillTone === 'coral'
                ? ' is-active is-coral'
                : active && profile.pillTone === 'blue'
                  ? ' is-active is-blue'
                  : active
                    ? ' is-active'
                    : ''
            return (
              <button
                key={id}
                type="button"
                className={`br-lab-pill${activeToneClass}`}
                aria-pressed={active}
                onClick={() => setModelId(id)}
              >
                {profile.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="br-lab-stage">
        <div className="br-lab-stage-head">
          <span>
            实测锚点：{sim.model.shortName} · AUC {sim.model.measuredAuc} · 5% 误报检出{' '}
            {sim.model.measuredTprAtFpr5} · {sim.model.measuredEceLabel}
          </span>
          <span className="br-lab-legend">
            <span className="br-lab-legend-item is-hit">
              <i aria-hidden="true" />
              直接放行
            </span>
            <span className="br-lab-legend-item">
              <i aria-hidden="true" style={{ background: 'var(--blue)' }} />
              灰区升级复核
            </span>
            <span className="br-lab-legend-item is-miss">
              <i aria-hidden="true" />
              高危阻断
            </span>
          </span>
        </div>

        <div
          role="img"
          aria-label={`三区分流流量占比：直接放行 ${sim.directPassSharePct.toFixed(1)}%，灰区升级复核 ${sim.grayEscalateSharePct.toFixed(1)}%，高危阻断 ${sim.directBlockSharePct.toFixed(1)}%`}
          style={{
            display: 'flex',
            width: '100%',
            height: '12px',
            borderRadius: '999px',
            overflow: 'hidden',
            border: '1px solid var(--border-soft)',
            background: 'var(--surface)',
          }}
        >
          <span
            style={{
              width: `${sim.directPassSharePct}%`,
              background: 'var(--green)',
              transition: 'width 180ms ease',
            }}
          />
          <span
            style={{
              width: `${sim.grayEscalateSharePct}%`,
              background: 'var(--blue)',
              transition: 'width 180ms ease',
            }}
          />
          <span
            style={{
              width: `${sim.directBlockSharePct}%`,
              background: 'var(--accent)',
              transition: 'width 180ms ease',
            }}
          />
        </div>

        <div
          role="list"
          aria-label="三区风险分流去向"
          style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}
        >
          <div role="listitem" className="br-lab-zone is-hit" style={{ flex: '1 1 190px' }}>
            <span className="br-lab-zone-name">
              直接放行（p &lt; {sim.grayFloor.toFixed(2)}）
            </span>
            <span className="br-lab-zone-status">
              占流量 {sim.directPassSharePct.toFixed(1)}% · 漏放高危 {sim.missedRiskyPct.toFixed(1)}%
            </span>
          </div>
          <div role="listitem" className="br-lab-zone is-neutral" style={{ flex: '1 1 190px' }}>
            <span className="br-lab-zone-name">
              灰区升级大模型或人工复核（{sim.grayFloor.toFixed(2)} ≤ p &lt; {sim.tau.toFixed(2)}）
            </span>
            <span className="br-lab-zone-status">
              占流量 {sim.grayEscalateSharePct.toFixed(1)}% · 多兜住 +{sim.grayZoneRiskyCapturePct.toFixed(1)}% 高危
            </span>
          </div>
          <div role="listitem" className="br-lab-zone is-miss" style={{ flex: '1 1 190px' }}>
            <span className="br-lab-zone-name">
              高危阻断（p ≥ {sim.tau.toFixed(2)}）
            </span>
            <span className="br-lab-zone-status">
              占流量 {sim.directBlockSharePct.toFixed(1)}% · 误拦正常 {sim.directBlockFprPct.toFixed(1)}%
            </span>
          </div>
        </div>

        <div className="br-lab-slider-block">
          <div className="br-lab-slider-label-row">
            <label htmlFor="aidr-threshold-tau-slider" className="br-lab-slider-label">
              高危阻断阈值 τ：<strong>{sim.tau.toFixed(2)}</strong>（灰区下限{' '}
              {sim.grayFloor.toFixed(2)}）
            </label>
            <span className={`br-lab-state-tag ${stateTagTone}`}>{sim.stateTag}</span>
          </div>
          <input
            id="aidr-threshold-tau-slider"
            type="range"
            className="br-lab-slider"
            min={0.1}
            max={0.9}
            step={0.05}
            value={sim.tau}
            aria-valuetext={`高危阻断阈值 ${sim.tau.toFixed(2)}`}
            onChange={(event) => setTau(Number(event.target.value))}
          />
          <div className="br-lab-ticks" role="group" aria-label="快速跳转典型阈值节点">
            {buildThresholdTicks(sim.model.fpr5Tau).map((tick) => (
              <button
                key={tick.tau}
                type="button"
                className={`br-lab-tick${Math.abs(sim.tau - tick.tau) < 0.001 ? ' is-current' : ''}${
                  tick.isCliff ? ' is-cliff' : ''
                }`}
                aria-pressed={Math.abs(sim.tau - tick.tau) < 0.001}
                onClick={() => setTau(tick.tau)}
              >
                {tick.label}
              </button>
            ))}
          </div>
        </div>

        <div className="br-lab-controls">
          <p className="br-lab-status-note" aria-live="polite">
            {sim.statusBanner}
          </p>
        </div>

        <div className="br-lab-metrics" aria-live="polite">
          <div className="br-lab-metric">
            <span className="br-lab-metric-label">实测基准 AUC（1,100 条）</span>
            <strong className="br-lab-metric-value br-lab-readout-blue">
              {sim.model.measuredAuc}
            </strong>
          </div>
          <div className="br-lab-metric">
            <span className="br-lab-metric-label">硬阻断真检出（推演 TPR）</span>
            <strong className={`br-lab-metric-value ${directTprTone}`}>
              {sim.directBlockTprPct.toFixed(1)}%
            </strong>
          </div>
          <div className="br-lab-metric">
            <span className="br-lab-metric-label">硬阻断误报率（推演 FPR）</span>
            <strong className={`br-lab-metric-value ${fprTone}`}>
              {sim.directBlockFprPct.toFixed(1)}%
            </strong>
          </div>
          <div className="br-lab-metric">
            <span className="br-lab-metric-label">两级合计高危覆盖（阻断+复核）</span>
            <strong className={`br-lab-metric-value ${combinedTone}`}>
              {sim.combinedRiskyCapturePct.toFixed(1)}%
            </strong>
          </div>
        </div>
      </div>

      <p className="br-lab-footnote">
        基于 1,100 条沙箱实测基准锚点（AUC：0.755 / 0.749 / 0.768；单模型 TPR@FPR5 上限 ≤ 0.264；ECE：0.337 / 0.162；BA@0.5：0.651 / 0.677）推演的阈值权衡示意，用于呈现单阈值硬拦截瓶颈与两级分流收益；单条中位参考时延：{sim.model.medianLatencyLabel}。
      </p>
    </section>
  )
}

export default AidrThresholdLab
