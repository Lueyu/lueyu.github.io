import ResponsiveSvgFigure, { type SvgVariantLoaders } from './ResponsiveSvgFigure'

type Variant = 'pareto' | 'architecture'

const ASSETS: Record<
  Variant,
  { loaders: SvgVariantLoaders; ariaLabel: string; desktopAspect: string; mobileAspect: string }
> = {
  pareto: {
    loaders: {
      desktopLight: () => import('../assets/context-cache/pareto-desktop-light.svg?raw'),
      desktopDark: () => import('../assets/context-cache/pareto-desktop-dark.svg?raw'),
      mobileLight: () => import('../assets/context-cache/pareto-mobile-light.svg?raw'),
      mobileDark: () => import('../assets/context-cache/pareto-mobile-dark.svg?raw'),
    },
    ariaLabel: '四选手盲测帕累托热力矩阵与 30 轮真实前缀缓存命中率、有效首字延迟遥测曲线',
    desktopAspect: '1600 / 820',
    mobileAspect: '440 / 1340',
  },
  architecture: {
    loaders: {
      desktopLight: () => import('../assets/context-cache/arch-desktop-light.svg?raw'),
      desktopDark: () => import('../assets/context-cache/arch-desktop-dark.svg?raw'),
      mobileLight: () => import('../assets/context-cache/arch-mobile-light.svg?raw'),
      mobileDark: () => import('../assets/context-cache/arch-mobile-dark.svg?raw'),
    },
    ariaLabel: '缓存优先四区上下文内存带、四级渐进异步单调压缩与分支安全检查点架构全景图',
    desktopAspect: '1600 / 940',
    mobileAspect: '440 / 1500',
  },
}

export default function ContextCacheFigure({
  variant,
  caption,
}: {
  variant: Variant
  caption: string
}) {
  const asset = ASSETS[variant]
  return (
    <ResponsiveSvgFigure
      id={`context-cache-${variant}`}
      loaders={asset.loaders}
      ariaLabel={asset.ariaLabel}
      caption={caption}
      desktopAspect={asset.desktopAspect}
      mobileAspect={asset.mobileAspect}
    />
  )
}
