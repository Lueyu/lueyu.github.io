import ResponsiveSvgFigure, { type SvgVariantLoaders } from './ResponsiveSvgFigure'

type Variant = 'architecture' | 'evaluation'

const ASSETS: Record<
  Variant,
  { loaders: SvgVariantLoaders; ariaLabel: string; desktopAspect: string; mobileAspect: string }
> = {
  architecture: {
    loaders: {
      desktopLight: () => import('../assets/rag-v3/arch-desktop-light.svg?raw'),
      desktopDark: () => import('../assets/rag-v3/arch-desktop-dark.svg?raw'),
      mobileLight: () => import('../assets/rag-v3/arch-mobile-light.svg?raw'),
      mobileDark: () => import('../assets/rag-v3/arch-mobile-dark.svg?raw'),
    },
    ariaLabel: 'InterviewBuddy RAG v3 三大子系统原理架构图（离线增量入库、在线五阶段检索与生成、四维血缘与 ReAct 编排边界）',
    desktopAspect: '1600 / 980',
    mobileAspect: '440 / 1380',
  },
  evaluation: {
    loaders: {
      desktopLight: () => import('../assets/rag-v3/eval-matrix-desktop-light.svg?raw'),
      desktopDark: () => import('../assets/rag-v3/eval-matrix-desktop-dark.svg?raw'),
      mobileLight: () => import('../assets/rag-v3/eval-matrix-mobile-light.svg?raw'),
      mobileDark: () => import('../assets/rag-v3/eval-matrix-mobile-dark.svg?raw'),
    },
    ariaLabel: 'RAG v3 100 题盲测分层热力矩阵与 DEV 连续精排阈值工作曲线',
    desktopAspect: '1600 / 820',
    mobileAspect: '440 / 1280',
  },
}

export default function RagV3Figure({
  variant,
  caption,
}: {
  variant: Variant
  caption: string
}) {
  const asset = ASSETS[variant]
  return (
    <ResponsiveSvgFigure
      id={`rag-v3-${variant}`}
      loaders={asset.loaders}
      ariaLabel={asset.ariaLabel}
      caption={caption}
      desktopAspect={asset.desktopAspect}
      mobileAspect={asset.mobileAspect}
    />
  )
}
