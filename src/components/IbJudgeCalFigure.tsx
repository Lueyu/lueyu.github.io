import ResponsiveSvgFigure, { type SvgVariantLoaders } from './ResponsiveSvgFigure'

const LOADERS: SvgVariantLoaders = {
  desktopLight: () => import('../assets/ib-judge-cal/desktop-light.svg?raw'),
  desktopDark: () => import('../assets/ib-judge-cal/desktop-dark.svg?raw'),
  mobileLight: () => import('../assets/ib-judge-cal/mobile-light.svg?raw'),
  mobileDark: () => import('../assets/ib-judge-cal/mobile-dark.svg?raw'),
}

export default function IbJudgeCalFigure({ caption }: { caption: string }) {
  return (
    <ResponsiveSvgFigure
      id="ib-judge-cal-diagram"
      loaders={LOADERS}
      ariaLabel="InterviewBuddy 锚点判档、原文切片防绕过与只读影子复评闭环图"
      caption={caption}
      desktopAspect="1600 / 612"
      mobileAspect="440 / 1394"
    />
  )
}
