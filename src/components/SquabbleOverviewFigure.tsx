import ResponsiveSvgFigure, { type SvgVariantLoaders } from './ResponsiveSvgFigure'

const LOADERS: SvgVariantLoaders = {
  desktopLight: () => import('../assets/squabble-overview/desktop-light.svg?raw'),
  desktopDark: () => import('../assets/squabble-overview/desktop-dark.svg?raw'),
  mobileLight: () => import('../assets/squabble-overview/mobile-light.svg?raw'),
  mobileDark: () => import('../assets/squabble-overview/mobile-dark.svg?raw'),
}

export default function SquabbleOverviewFigure({ caption }: { caption: string }) {
  return (
    <ResponsiveSvgFigure
      id="squabble-overview-diagram"
      loaders={LOADERS}
      ariaLabel="Squabble 自托管多 Agent 投研工作台全景架构蓝图"
      caption={caption}
      desktopAspect="1600 / 840"
      mobileAspect="440 / 1080"
    />
  )
}
