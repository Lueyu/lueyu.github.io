import ResponsiveSvgFigure, { type SvgVariantLoaders } from './ResponsiveSvgFigure'

const LOADERS: SvgVariantLoaders = {
  desktopLight: () => import('../assets/ib-memory-tiers/desktop-light.svg?raw'),
  desktopDark: () => import('../assets/ib-memory-tiers/desktop-dark.svg?raw'),
  mobileLight: () => import('../assets/ib-memory-tiers/mobile-light.svg?raw'),
  mobileDark: () => import('../assets/ib-memory-tiers/mobile-dark.svg?raw'),
}

export default function IbMemoryTiersFigure({ caption }: { caption: string }) {
  return (
    <ResponsiveSvgFigure
      id="ib-memory-tiers-diagram"
      loaders={LOADERS}
      ariaLabel="InterviewBuddy 三层自主记忆、语义冲突演化与分代长对话图"
      caption={caption}
      desktopAspect="1600 / 612"
      mobileAspect="440 / 1508"
    />
  )
}
