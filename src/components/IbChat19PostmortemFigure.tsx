import ResponsiveSvgFigure, { type SvgVariantLoaders } from './ResponsiveSvgFigure'

const LOADERS: SvgVariantLoaders = {
  desktopLight: () => import('../assets/ib-chat19-postmortem/desktop-light.svg?raw'),
  desktopDark: () => import('../assets/ib-chat19-postmortem/desktop-dark.svg?raw'),
  mobileLight: () => import('../assets/ib-chat19-postmortem/mobile-light.svg?raw'),
  mobileDark: () => import('../assets/ib-chat19-postmortem/mobile-dark.svg?raw'),
}

export default function IbChat19PostmortemFigure({ caption }: { caption: string }) {
  return (
    <ResponsiveSvgFigure
      id="ib-chat19-postmortem-diagram"
      loaders={LOADERS}
      ariaLabel="InterviewBuddy 线上差评全链路尸检与六条架构不变量根治图"
      caption={caption}
      desktopAspect="1600 / 612"
      mobileAspect="440 / 1472"
    />
  )
}
