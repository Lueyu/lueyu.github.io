import ResponsiveSvgFigure, { type SvgVariantLoaders } from './ResponsiveSvgFigure'

const LOADERS: SvgVariantLoaders = {
  desktopLight: () => import('../assets/ib-rsi-flywheel/desktop-light.svg?raw'),
  desktopDark: () => import('../assets/ib-rsi-flywheel/desktop-dark.svg?raw'),
  mobileLight: () => import('../assets/ib-rsi-flywheel/mobile-light.svg?raw'),
  mobileDark: () => import('../assets/ib-rsi-flywheel/mobile-dark.svg?raw'),
}

export default function IbRsiFlywheelFigure({ caption }: { caption: string }) {
  return (
    <ResponsiveSvgFigure
      id="ib-rsi-flywheel-diagram"
      loaders={LOADERS}
      ariaLabel="InterviewBuddy 离线单变量自进化与跨家族异构门禁飞轮图"
      caption={caption}
      desktopAspect="1600 / 612"
      mobileAspect="440 / 1418"
    />
  )
}
