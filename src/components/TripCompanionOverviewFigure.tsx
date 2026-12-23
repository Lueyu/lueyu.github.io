import ResponsiveSvgFigure, { type SvgVariantLoaders } from './ResponsiveSvgFigure'

const LOADERS: SvgVariantLoaders = {
  desktopLight: () => import('../assets/trip-companion-overview/desktop-light.svg?raw'),
  desktopDark: () => import('../assets/trip-companion-overview/desktop-dark.svg?raw'),
  mobileLight: () => import('../assets/trip-companion-overview/mobile-light.svg?raw'),
  mobileDark: () => import('../assets/trip-companion-overview/mobile-dark.svg?raw'),
}

export default function TripCompanionOverviewFigure({ caption }: { caption: string }) {
  return (
    <ResponsiveSvgFigure
      id="trip-companion-overview-panorama"
      loaders={LOADERS}
      ariaLabel="TripCompanion 全栈架构蓝图：零明文客户端金库、云端轻量门铃与本机单权威 Agent 闭环"
      caption={caption}
      desktopAspect="1600 / 940"
      mobileAspect="440 / 1736"
    />
  )
}
