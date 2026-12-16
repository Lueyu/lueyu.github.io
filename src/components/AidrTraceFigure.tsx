import ResponsiveSvgFigure, { type SvgVariantLoaders } from './ResponsiveSvgFigure'

type Variant = 'pipeline' | 'benchmark'

const ASSETS: Record<
  Variant,
  { loaders: SvgVariantLoaders; ariaLabel: string; desktopAspect: string; mobileAspect: string }
> = {
  pipeline: {
    loaders: {
      desktopLight: () => import('../assets/aidr-trace-eval/pipeline-desktop-light.svg?raw'),
      desktopDark: () => import('../assets/aidr-trace-eval/pipeline-desktop-dark.svg?raw'),
      mobileLight: () => import('../assets/aidr-trace-eval/pipeline-mobile-light.svg?raw'),
      mobileDark: () => import('../assets/aidr-trace-eval/pipeline-mobile-dark.svg?raw'),
    },
    ariaLabel: 'AIDR 轨迹风险统一评测闭环架构图（三来源隔离装配、逐规则小模型推理与概率校准、多维可审计报告）',
    desktopAspect: '1600 / 900',
    mobileAspect: '440 / 1240',
  },
  benchmark: {
    loaders: {
      desktopLight: () => import('../assets/aidr-trace-eval/benchmark-desktop-light.svg?raw'),
      desktopDark: () => import('../assets/aidr-trace-eval/benchmark-desktop-dark.svg?raw'),
      mobileLight: () => import('../assets/aidr-trace-eval/benchmark-mobile-light.svg?raw'),
      mobileDark: () => import('../assets/aidr-trace-eval/benchmark-mobile-dark.svg?raw'),
    },
    ariaLabel: 'AIDR 8 款小模型 × 11 条规则 AUC 热力矩阵、逐规则提问增益与轨迹长度衰减诊断图',
    desktopAspect: '1600 / 660',
    mobileAspect: '440 / 1180',
  },
}

export default function AidrTraceFigure({
  variant,
  caption,
}: {
  variant: Variant
  caption: string
}) {
  const asset = ASSETS[variant]
  return (
    <ResponsiveSvgFigure
      id={`aidr-trace-${variant}`}
      loaders={asset.loaders}
      ariaLabel={asset.ariaLabel}
      caption={caption}
      desktopAspect={asset.desktopAspect}
      mobileAspect={asset.mobileAspect}
    />
  )
}
