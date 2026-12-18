import ResponsiveSvgFigure, { type SvgVariantLoaders } from './ResponsiveSvgFigure'

const LOADERS: SvgVariantLoaders = {
  desktopLight: () => import('../assets/hybrid-routing/desktop-light.svg?raw'),
  desktopDark: () => import('../assets/hybrid-routing/desktop-dark.svg?raw'),
  mobileLight: () => import('../assets/hybrid-routing/mobile-light.svg?raw'),
  mobileDark: () => import('../assets/hybrid-routing/mobile-dark.svg?raw'),
}

export default function HybridRoutingFigure({ caption }: { caption: string }) {
  return (
    <ResponsiveSvgFigure
      id="hybrid-routing-architecture"
      loaders={LOADERS}
      ariaLabel="三级混合意图路由与语义信号解耦条件状态机架构图"
      caption={caption}
      desktopAspect="1600 / 840"
      mobileAspect="440 / 1080"
    />
  )
}
