import '../aidr-architecture.css'
import { useNight } from './ThemeToggle'
import { useLazyRawSvg, useMediaQuery, type SvgVariantKey, type SvgVariantLoaders } from './ResponsiveSvgFigure'

const description =
  'AIDR 架构：Agent 的真实工具调用进入 AIDR Core，自动推导保护组；保护组交给可插拔备份引擎，原子恢复 Agent 与数据。行为轨迹同时进入观测与风险分级链路。'

const AIDR_LOADERS: SvgVariantLoaders = {
  desktopDark: () => import('../assets/aidr-architecture/desktop-dark.svg?raw'),
  desktopLight: () => import('../assets/aidr-architecture/desktop-light.svg?raw'),
  mobileDark: () => import('../assets/aidr-architecture/mobile-dark.svg?raw'),
  mobileLight: () => import('../assets/aidr-architecture/mobile-light.svg?raw'),
}

function Flow({ mobile }: { mobile: boolean }) {
  return (
    <svg className="ad-architecture-motion" viewBox={mobile ? '0 0 440 1800' : '0 0 1600 900'} aria-hidden="true" focusable="false">
      {mobile ? (
        <>
          <rect width="7" height="7" fill="var(--arch-green)"><animateMotion dur="10s" repeatCount="indefinite" path="M232 328 V374" /></rect>
          <rect width="7" height="7" fill="var(--arch-red)"><animateMotion dur="10s" repeatCount="indefinite" path="M232 804 V850 M232 1102 V1148 M232 1356 V1402" /></rect>
          <rect width="7" height="7" fill="var(--arch-blue)"><animateMotion dur="10s" repeatCount="indefinite" path="M342 308 H424 V762 H412" /></rect>
          <rect width="7" height="7" fill="var(--arch-red)"><animateMotion dur="10s" repeatCount="indefinite" path="M44 1564 H16 V274 H44" /></rect>
        </>
      ) : (
        <>
          <rect width="8" height="8" fill="var(--arch-green)"><animateMotion dur="10s" repeatCount="indefinite" path="M226 421 H300" /></rect>
          <rect width="8" height="8" fill="var(--arch-red)"><animateMotion dur="10s" repeatCount="indefinite" path="M810 421 H888 M1088 421 H1151 M1314 421 H1381" /></rect>
          <rect width="8" height="8" fill="var(--arch-blue)"><animateMotion dur="10s" repeatCount="indefinite" path="M136 520 V716 H300" /></rect>
          <rect width="8" height="8" fill="var(--arch-red)"><animateMotion dur="10s" repeatCount="indefinite" path="M1551 438 H1574 V770 H136 V520" /></rect>
        </>
      )}
    </svg>
  )
}

export default function AidrPixelMap() {
  const isNight = useNight()
  const isMobile = useMediaQuery('(max-width: 1099px) and (pointer: coarse) and (any-hover: none)')
  const variantKey: SvgVariantKey = isMobile
    ? isNight
      ? 'mobileDark'
      : 'mobileLight'
    : isNight
      ? 'desktopDark'
      : 'desktopLight'

  const activeSvg = useLazyRawSvg(`aidr-arch:${variantKey}`, AIDR_LOADERS[variantKey])

  return (
    <section className="ad-architecture" tabIndex={0} aria-label="AIDR 原理架构图">
      <div className="ad-architecture-figure" role="img" aria-label={description}>
        {activeSvg ? (
          <div
            className={isMobile ? 'ad-architecture-mobile' : 'ad-architecture-desktop'}
            aria-hidden="true"
            dangerouslySetInnerHTML={{ __html: activeSvg }}
          />
        ) : (
          <div
            className={isMobile ? 'ad-architecture-mobile' : 'ad-architecture-desktop'}
            style={{ aspectRatio: isMobile ? '440 / 1800' : '1600 / 900' }}
            aria-hidden="true"
          />
        )}
        <Flow mobile={isMobile} />
      </div>
    </section>
  )
}
