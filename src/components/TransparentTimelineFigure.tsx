import ResponsiveSvgFigure, { type SvgVariantLoaders } from './ResponsiveSvgFigure'

type Variant = 'architecture' | 'benchmark'

const ASSETS: Record<
  Variant,
  { loaders: SvgVariantLoaders; ariaLabel: string; desktopAspect: string; mobileAspect: string }
> = {
  architecture: {
    loaders: {
      desktopLight: () => import('../assets/transparent-timeline/arch-desktop-light.svg?raw'),
      desktopDark: () => import('../assets/transparent-timeline/arch-desktop-dark.svg?raw'),
      mobileLight: () => import('../assets/transparent-timeline/arch-mobile-light.svg?raw'),
      mobileDark: () => import('../assets/transparent-timeline/arch-mobile-dark.svg?raw'),
    },
    ariaLabel:
      'InterviewBuddy 透明思考时间线三大子系统原理架构图（双模式推理与提示词解绑、两波安全并行只读 ReAct 与 24 KiB 过程时间线收集器、双角色持久化与工作台交互）',
    desktopAspect: '1600 / 920',
    mobileAspect: '440 / 1280',
  },
  benchmark: {
    loaders: {
      desktopLight: () => import('../assets/transparent-timeline/bench-desktop-light.svg?raw'),
      desktopDark: () => import('../assets/transparent-timeline/bench-desktop-dark.svg?raw'),
      mobileLight: () => import('../assets/transparent-timeline/bench-mobile-light.svg?raw'),
      mobileDark: () => import('../assets/transparent-timeline/bench-mobile-dark.svg?raw'),
    },
    ariaLabel:
      '真实公网流式 API 对照实测与诚实代价双联图（首字感知延迟、总耗时与回答深度对比、24 KiB 体积水位与三方案工程取舍）',
    desktopAspect: '1600 / 640',
    mobileAspect: '440 / 1100',
  },
}

export default function TransparentTimelineFigure({
  variant,
  caption,
}: {
  variant: Variant
  caption: string
}) {
  const asset = ASSETS[variant]
  return (
    <ResponsiveSvgFigure
      id={`transparent-timeline-${variant}`}
      loaders={asset.loaders}
      ariaLabel={asset.ariaLabel}
      caption={caption}
      desktopAspect={asset.desktopAspect}
      mobileAspect={asset.mobileAspect}
    />
  )
}
