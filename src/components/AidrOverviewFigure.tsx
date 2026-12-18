import ResponsiveSvgFigure, { type SvgVariantLoaders } from './ResponsiveSvgFigure'

const LOADERS: SvgVariantLoaders = {
  desktopLight: () => import('../assets/aidr-overview/desktop-light.svg?raw'),
  desktopDark: () => import('../assets/aidr-overview/desktop-dark.svg?raw'),
  mobileLight: () => import('../assets/aidr-overview/mobile-light.svg?raw'),
  mobileDark: () => import('../assets/aidr-overview/mobile-dark.svg?raw'),
}

export default function AidrOverviewFigure({ caption }: { caption: string }) {
  return (
    <ResponsiveSvgFigure
      id="aidr-overview-diagram"
      loaders={LOADERS}
      ariaLabel="AIDR AI 智能体数据韧性平台全景架构蓝图"
      caption={caption}
      desktopAspect="1600 / 840"
      mobileAspect="440 / 1080"
    />
  )
}
