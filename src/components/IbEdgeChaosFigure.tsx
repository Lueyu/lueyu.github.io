import ResponsiveSvgFigure, { type SvgVariantLoaders } from './ResponsiveSvgFigure'

const LOADERS: SvgVariantLoaders = {
  desktopLight: () => import('../assets/ib-edge-chaos/desktop-light.svg?raw'),
  desktopDark: () => import('../assets/ib-edge-chaos/desktop-dark.svg?raw'),
  mobileLight: () => import('../assets/ib-edge-chaos/mobile-light.svg?raw'),
  mobileDark: () => import('../assets/ib-edge-chaos/mobile-dark.svg?raw'),
}

export default function IbEdgeChaosFigure({ caption }: { caption: string }) {
  return (
    <ResponsiveSvgFigure
      id="ib-edge-chaos-architecture"
      loaders={LOADERS}
      ariaLabel="零源码上云边缘代码探针、商用混沌五重防线与看门狗自动回滚架构图"
      caption={caption}
      desktopAspect="1600 / 760"
      mobileAspect="440 / 1240"
    />
  )
}
