import ResponsiveSvgFigure, { type SvgVariantLoaders } from './ResponsiveSvgFigure'

const LOADERS: SvgVariantLoaders = {
  desktopLight: () => import('../assets/ib-memory-multihop/desktop-light.svg?raw'),
  desktopDark: () => import('../assets/ib-memory-multihop/desktop-dark.svg?raw'),
  mobileLight: () => import('../assets/ib-memory-multihop/mobile-light.svg?raw'),
  mobileDark: () => import('../assets/ib-memory-multihop/mobile-dark.svg?raw'),
}

export default function IbMemoryMultihopFigure({ caption }: { caption: string }) {
  return (
    <ResponsiveSvgFigure
      id="ib-memory-multihop-architecture"
      loaders={LOADERS}
      ariaLabel="零图库多跳长期记忆检索、双段解耦门控与置信度按需拆解架构图"
      caption={caption}
      desktopAspect="1600 / 760"
      mobileAspect="440 / 1240"
    />
  )
}
