import ResponsiveSvgFigure, { type SvgVariantLoaders } from './ResponsiveSvgFigure'

const LOADERS: SvgVariantLoaders = {
  desktopLight: () => import('../assets/ib-token-econ/desktop-light.svg?raw'),
  desktopDark: () => import('../assets/ib-token-econ/desktop-dark.svg?raw'),
  mobileLight: () => import('../assets/ib-token-econ/mobile-light.svg?raw'),
  mobileDark: () => import('../assets/ib-token-econ/mobile-dark.svg?raw'),
}

export default function IbTokenEconFigure({ caption }: { caption: string }) {
  return (
    <ResponsiveSvgFigure
      id="ib-token-econ-diagram"
      loaders={LOADERS}
      ariaLabel="InterviewBuddy 前缀缓存分层布局、千块级延迟拆解与预留账本图"
      caption={caption}
      desktopAspect="1600 / 612"
      mobileAspect="440 / 1436"
    />
  )
}
