import ResponsiveSvgFigure, { type SvgVariantLoaders } from './ResponsiveSvgFigure'

const LOADERS: SvgVariantLoaders = {
  desktopLight: () => import('../assets/ib-harness-dag/desktop-light.svg?raw'),
  desktopDark: () => import('../assets/ib-harness-dag/desktop-dark.svg?raw'),
  mobileLight: () => import('../assets/ib-harness-dag/mobile-light.svg?raw'),
  mobileDark: () => import('../assets/ib-harness-dag/mobile-dark.svg?raw'),
}

export default function IbHarnessDagFigure({ caption }: { caption: string }) {
  return (
    <ResponsiveSvgFigure
      id="ib-harness-dag-diagram"
      loaders={LOADERS}
      ariaLabel="InterviewBuddy 无框架四层单向依赖架构与模型代码边界图"
      caption={caption}
      desktopAspect="1600 / 612"
      mobileAspect="440 / 1412"
    />
  )
}
