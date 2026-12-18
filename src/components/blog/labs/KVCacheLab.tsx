import { useState } from 'react'

export type KvCacheMode = 'old' | 'new'
export type KvZoneStatus = 'cached' | 'partial' | 'fresh'

export interface KvZoneState {
  id: 'z1' | 'z2' | 'z3' | 'z4'
  label: string
  status: KvZoneStatus
  statusText: string
}

export interface KvCacheSimResult {
  mode: KvCacheMode
  turn: number
  zone1Mutated: boolean
  isCliff: boolean
  isSyncCompactionTurn: boolean
  hitRatePct: number
  effectiveUnitPrice: number
  syncBlockingMs: number
  cumulativeBillCny: number
  stateTag: string
  statusBanner: string
  zones: [KvZoneState, KvZoneState, KvZoneState, KvZoneState]
}

const CACHE_DISCOUNT = 0.1

const NEW_BILL_ANCHORS: ReadonlyArray<readonly [number, number]> = [
  [1, 0.001],
  [8, 0.008],
  [20, 0.0415],
  [30, 0.051],
]

const OLD_BILL_ANCHORS: ReadonlyArray<readonly [number, number]> = [
  [1, 0.0012],
  [8, 0.0167],
  [20, 0.1376],
  [30, 0.2651],
]

const NEW_HIT_ANCHORS: ReadonlyArray<readonly [number, number]> = [
  [2, 72.0],
  [8, 81.5],
  [13, 83.2],
  [20, 85.6],
  [30, 85.6],
]

const OLD_PRE_CLIFF_NORMAL_HIT_ANCHORS: ReadonlyArray<readonly [number, number]> = [
  [2, 74.0],
  [8, 79.7],
  [11, 70.5],
]

const OLD_PRE_CLIFF_SYNC_HIT_ANCHORS: ReadonlyArray<readonly [number, number]> = [
  [3, 58.0],
  [6, 56.5],
  [9, 54.0],
  [12, 50.2],
]

const OLD_CLIFF_HIT_ANCHORS: ReadonlyArray<readonly [number, number]> = [
  [13, 30.8],
  [20, 30.1],
  [30, 26.7],
]

const SLIDER_TICKS: ReadonlyArray<{ turn: number; label: string; isCliff?: boolean }> = [
  { turn: 1, label: '1' },
  { turn: 13, label: '13（滑窗悬崖）', isCliff: true },
  { turn: 20, label: '20' },
  { turn: 30, label: '30' },
]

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

function computeUnitPrice(hitRatePct: number): number {
  const h = Math.max(0, Math.min(1, hitRatePct / 100))
  return roundTo(h * CACHE_DISCOUNT + (1 - h), 2)
}

export function computeKvCacheSim(
  mode: KvCacheMode,
  rawTurn: number,
  zone1Mutated: boolean,
): KvCacheSimResult {
  const turn = Math.min(30, Math.max(1, Math.round(rawTurn)))
  const isCliff = mode === 'old' && turn >= 13
  const isSyncCompactionTurn = mode === 'old' && turn >= 3 && turn % 3 === 0
  const syncBlockingMs = isSyncCompactionTurn ? (turn >= 12 ? 10450 : 5440) : 0
  const baseBill = interpolateAnchors(turn, mode === 'new' ? NEW_BILL_ANCHORS : OLD_BILL_ANCHORS)

  if (zone1Mutated) {
    const mutatedBill =
      turn === 1 ? roundTo(baseBill, 4) : roundTo(baseBill * (mode === 'new' ? 3.15 : 1.24), 4)
    return {
      mode,
      turn,
      zone1Mutated: true,
      isCliff,
      isSyncCompactionTurn,
      hitRatePct: 0,
      effectiveUnitPrice: 1,
      syncBlockingMs,
      cumulativeBillCny: mutatedBill,
      stateTag: 'Zone 1 改动 · 全线失效',
      statusBanner:
        '改动第 0 字节起的工具列表后，整条前缀哈希从 Zone 1 到 Zone 4 瞬间 100% 作废，全部历史按 1.00× 原价重算。',
      zones: [
        {
          id: 'z1',
          label: 'Zone 1 · 冻结工具与系统提示',
          status: 'fresh',
          statusText: '前缀被改动 · 原价重算',
        },
        {
          id: 'z2',
          label: 'Zone 2 · 整代锁定摘要与禁令',
          status: 'fresh',
          statusText: '级联失效 · 原价重算',
        },
        {
          id: 'z3',
          label: 'Zone 3 · 近期完整对话流',
          status: 'fresh',
          statusText: '级联失效 · 原价重算',
        },
        {
          id: 'z4',
          label: 'Zone 4 · 本轮新问',
          status: 'fresh',
          statusText: '本轮新增 · 原价重算',
        },
      ],
    }
  }

  if (turn === 1) {
    return {
      mode,
      turn,
      zone1Mutated: false,
      isCliff: false,
      isSyncCompactionTurn: false,
      hitRatePct: 0,
      effectiveUnitPrice: 1,
      syncBlockingMs: 0,
      cumulativeBillCny: roundTo(baseBill, 4),
      stateTag: '第 1 轮冷启动',
      statusBanner:
        '首轮请求尚无可复用前缀，全部 4 区按原价完成首次预填充；从第 2 轮起前缀开始进入缓存核对。',
      zones: [
        {
          id: 'z1',
          label: 'Zone 1 · 冻结工具与系统提示',
          status: 'fresh',
          statusText: '首轮建仓 · 原价',
        },
        {
          id: 'z2',
          label: 'Zone 2 · 整代锁定摘要与禁令',
          status: 'fresh',
          statusText: '尚无摘要 · 原价',
        },
        {
          id: 'z3',
          label: 'Zone 3 · 近期完整对话流',
          status: 'fresh',
          statusText: '首轮建仓 · 原价',
        },
        {
          id: 'z4',
          label: 'Zone 4 · 本轮新问',
          status: 'fresh',
          statusText: '本轮新增 · 原价',
        },
      ],
    }
  }

  if (mode === 'new') {
    const hitRatePct = roundTo(interpolateAnchors(turn, NEW_HIT_ANCHORS), 1)
    const effectiveUnitPrice = computeUnitPrice(hitRatePct)
    const isEpochFrozen = turn >= 16
    return {
      mode,
      turn,
      zone1Mutated: false,
      isCliff: false,
      isSyncCompactionTurn: false,
      hitRatePct,
      effectiveUnitPrice,
      syncBlockingMs: 0,
      cumulativeBillCny: roundTo(baseBill, 4),
      stateTag: isEpochFrozen ? '整代冻结 · 异步旁路' : '零压缩热区 · 稳态命中',
      statusBanner: isEpochFrozen
        ? 'Zone 1–2 整代字节冻结、Zone 3 纯追加，异步单次压缩在回答流结束后旁路完成，首字边界阻塞恒为 +0 ms。'
        : '短中会话停留在零压缩热区，Zones 1–3 全段稳定命中 0.1 折前缀缓存，仅本轮新问按原价计算。',
      zones: [
        {
          id: 'z1',
          label: 'Zone 1 · 冻结工具与系统提示',
          status: 'cached',
          statusText: '0.1 折命中',
        },
        {
          id: 'z2',
          label: 'Zone 2 · 整代锁定摘要与禁令',
          status: 'cached',
          statusText: isEpochFrozen ? '整代冻结 · 0.1 折' : '热区稳态 · 0.1 折',
        },
        {
          id: 'z3',
          label: 'Zone 3 · 近期完整对话流',
          status: 'cached',
          statusText: '纯追加 · 0.1 折',
        },
        {
          id: 'z4',
          label: 'Zone 4 · 本轮新问',
          status: 'fresh',
          statusText: '原价计算',
        },
      ],
    }
  }

  // mode === 'old' && !zone1Mutated && turn >= 2
  if (isCliff) {
    const hitRatePct = roundTo(interpolateAnchors(turn, OLD_CLIFF_HIT_ANCHORS), 1)
    const effectiveUnitPrice = computeUnitPrice(hitRatePct)
    return {
      mode,
      turn,
      zone1Mutated: false,
      isCliff: true,
      isSyncCompactionTurn,
      hitRatePct,
      effectiveUnitPrice,
      syncBlockingMs,
      cumulativeBillCny: roundTo(baseBill, 4),
      stateTag: isSyncCompactionTurn ? '滑窗悬崖 + 同步阻塞尖峰' : '第 13 轮滑窗悬崖',
      statusBanner: isSyncCompactionTurn
        ? '旧滑窗每轮挤掉最老 2 条消息令 Zone 2–4 全线原价重算，本轮恰好撞上每 3 轮同步双调用压缩，首字额外卡顿 +10,450 ms。'
        : '进入第 13 轮滑窗悬崖：Zone 3 头部每轮左移，导致 Zone 1 之后全部缓存 100% 击穿（且每 3 轮额外叠压 +10,450 ms 阻塞）。',
      zones: [
        {
          id: 'z1',
          label: 'Zone 1 · 冻结工具与系统提示',
          status: 'cached',
          statusText: '仅首段 0.1 折',
        },
        {
          id: 'z2',
          label: 'Zone 2 · 整代锁定摘要与禁令',
          status: 'fresh',
          statusText: '动态尾区 · 原价重算',
        },
        {
          id: 'z3',
          label: 'Zone 3 · 近期完整对话流',
          status: 'fresh',
          statusText: '头部左移 · 100% 击穿',
        },
        {
          id: 'z4',
          label: 'Zone 4 · 本轮新问',
          status: 'fresh',
          statusText: '原价计算',
        },
      ],
    }
  }

  // mode === 'old' && turns 2..12
  const hitRatePct = roundTo(
    interpolateAnchors(
      turn,
      isSyncCompactionTurn ? OLD_PRE_CLIFF_SYNC_HIT_ANCHORS : OLD_PRE_CLIFF_NORMAL_HIT_ANCHORS,
    ),
    1,
  )
  const effectiveUnitPrice = computeUnitPrice(hitRatePct)
  return {
    mode,
    turn,
    zone1Mutated: false,
    isCliff: false,
    isSyncCompactionTurn,
    hitRatePct,
    effectiveUnitPrice,
    syncBlockingMs,
    cumulativeBillCny: roundTo(baseBill, 4),
    stateTag: isSyncCompactionTurn ? '每 3 轮同步压缩阻塞' : '滑窗前 · 摘要重复计费',
    statusBanner: isSyncCompactionTurn
      ? `第 ${turn} 轮触发旧版每 3 轮同步双调用压缩：摘要塞在动态尾区原地覆写，首字前被迫同步阻塞 +${syncBlockingMs.toLocaleString('en-US')} ms。`
      : '尚未撞上第 13 轮滑窗悬崖，但滚动摘要仍塞在动态尾区且未过滤已压缩旧文，Zone 2 持续原价重算。',
    zones: [
      {
        id: 'z1',
        label: 'Zone 1 · 冻结工具与系统提示',
        status: 'cached',
        statusText: '0.1 折命中',
      },
      {
        id: 'z2',
        label: 'Zone 2 · 整代锁定摘要与禁令',
        status: 'fresh',
        statusText: isSyncCompactionTurn ? '每 3 轮改写 · 原价' : '尾区漂移 · 原价',
      },
      {
        id: 'z3',
        label: 'Zone 3 · 近期完整对话流',
        status: isSyncCompactionTurn ? 'fresh' : 'partial',
        statusText: isSyncCompactionTurn ? '同步压缩 · 原价重算' : '部分命中 · 含重复旧文',
      },
      {
        id: 'z4',
        label: 'Zone 4 · 本轮新问',
        status: 'fresh',
        statusText: '原价计算',
      },
    ],
  }
}

export default function KVCacheLab() {
  const [mode, setMode] = useState<KvCacheMode>('new')
  const [turn, setTurn] = useState<number>(20)
  const [zone1Mutated, setZone1Mutated] = useState<boolean>(false)

  const sim = computeKvCacheSim(mode, turn, zone1Mutated)

  const hitTone =
    sim.hitRatePct >= 70
      ? 'br-lab-readout-green'
      : sim.hitRatePct >= 40
        ? 'br-lab-readout-blue'
        : 'br-lab-readout-coral'

  const priceTone =
    sim.effectiveUnitPrice <= 0.35
      ? 'br-lab-readout-green'
      : sim.effectiveUnitPrice <= 0.65
        ? 'br-lab-readout-blue'
        : 'br-lab-readout-coral'

  const blockingTone = sim.syncBlockingMs === 0 ? 'br-lab-readout-green' : 'br-lab-readout-coral'
  const billTone =
    !sim.zone1Mutated && sim.mode === 'new' ? 'br-lab-readout-green' : 'br-lab-readout-coral'

  const stateTagTone =
    sim.zone1Mutated || sim.isCliff || sim.isSyncCompactionTurn
      ? 'is-coral'
      : sim.turn === 1
        ? 'is-blue'
        : 'is-green'

  return (
    <section className="br-lab-card" aria-label="前缀缓存击穿模拟器">
      <div className="br-lab-head">
        <div className="br-lab-heading">
          <h3 className="br-lab-title">交互微演示 · 前缀缓存击穿模拟器</h3>
          <p className="br-lab-subtitle">
            切换布局策略、拖动对话轮次滑块，或点击修改前缀，直观感受缓存击穿如何拉爆账单与首字延迟。
          </p>
        </div>
        <div className="br-lab-switch" role="group" aria-label="布局策略切换">
          <button
            type="button"
            className={`br-lab-pill${mode === 'old' ? ' is-active is-coral' : ''}`}
            aria-pressed={mode === 'old'}
            onClick={() => setMode('old')}
          >
            旧版：固定滑窗同步压缩
          </button>
          <button
            type="button"
            className={`br-lab-pill${mode === 'new' ? ' is-active' : ''}`}
            aria-pressed={mode === 'new'}
            onClick={() => setMode('new')}
          >
            新版：四区冻结异步压缩
          </button>
        </div>
      </div>

      <div className="br-lab-stage">
        <div className="br-lab-stage-head">
          <span>第 {sim.turn} 轮请求上下文序列（从 Token 0 逐块比对哈希）</span>
          <span className="br-lab-legend">
            <span className="br-lab-legend-item is-hit">
              <i aria-hidden="true" />
              0.1 折命中
            </span>
            <span className="br-lab-legend-item is-miss">
              <i aria-hidden="true" />
              原价重算
            </span>
          </span>
        </div>

        <div className="br-lab-zones" role="list" aria-label="四区前缀缓存状态">
          {sim.zones.map((zone) => {
            const zoneClass =
              zone.status === 'cached'
                ? 'is-hit'
                : zone.status === 'partial'
                  ? 'is-partial'
                  : 'is-miss'
            return (
              <div
                key={zone.id}
                role="listitem"
                className={`br-lab-zone ${zoneClass}`}
              >
                <span className="br-lab-zone-name">{zone.label}</span>
                <span className="br-lab-zone-status">{zone.statusText}</span>
              </div>
            )
          })}
        </div>

        <div className="br-lab-slider-block">
          <div className="br-lab-slider-label-row">
            <label htmlFor="kv-cache-turn-slider" className="br-lab-slider-label">
              当前对话轮次：<strong>第 {sim.turn} 轮</strong>
            </label>
            <span className={`br-lab-state-tag ${stateTagTone}`}>{sim.stateTag}</span>
          </div>
          <input
            id="kv-cache-turn-slider"
            type="range"
            className="br-lab-slider"
            min={1}
            max={30}
            step={1}
            value={sim.turn}
            aria-valuetext={`第 ${sim.turn} 轮`}
            onChange={(event) => setTurn(Number(event.target.value))}
          />
          <div className="br-lab-ticks" aria-label="快速跳转轮次节点">
            {SLIDER_TICKS.map((tick) => (
              <button
                key={tick.turn}
                type="button"
                className={`br-lab-tick${sim.turn === tick.turn ? ' is-current' : ''}${
                  tick.isCliff ? ' is-cliff' : ''
                }`}
                onClick={() => setTurn(tick.turn)}
              >
                {tick.label}
              </button>
            ))}
          </div>
        </div>

        <div className="br-lab-controls">
          <button
            type="button"
            className={`br-lab-action${zone1Mutated ? ' is-active' : ''}`}
            aria-pressed={zone1Mutated}
            onClick={() => setZone1Mutated((prev) => !prev)}
          >
            {zone1Mutated ? '已改动 Zone 1（恢复稳定前缀）' : '模拟改动 Zone 1 工具列表'}
          </button>
          <p className="br-lab-status-note" aria-live="polite">
            {sim.statusBanner}
          </p>
        </div>

        <div className="br-lab-metrics" aria-live="polite">
          <div className="br-lab-metric">
            <span className="br-lab-metric-label">前缀缓存命中率</span>
            <strong className={`br-lab-metric-value ${hitTone}`}>
              {sim.hitRatePct.toFixed(1)}%
            </strong>
          </div>
          <div className="br-lab-metric">
            <span className="br-lab-metric-label">本轮等效输入单价</span>
            <strong className={`br-lab-metric-value ${priceTone}`}>
              {sim.effectiveUnitPrice.toFixed(2)}×
            </strong>
          </div>
          <div className="br-lab-metric">
            <span className="br-lab-metric-label">边界同步阻塞</span>
            <strong className={`br-lab-metric-value ${blockingTone}`}>
              +{sim.syncBlockingMs.toLocaleString('en-US')} ms
            </strong>
          </div>
          <div className="br-lab-metric">
            <span className="br-lab-metric-label">累计至第 {sim.turn} 轮估算账单</span>
            <strong className={`br-lab-metric-value ${billTone}`}>
              ¥{sim.cumulativeBillCny.toFixed(3)}
            </strong>
          </div>
        </div>
      </div>

      <p className="br-lab-footnote">
        演示参数锚定自文中 8 / 20 / 30 轮 BLIND 真实流式压测表（缓存折价按 0.1 折计）。
      </p>
    </section>
  )
}
