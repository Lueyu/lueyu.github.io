import ResponsiveSvgFigure, { type SvgVariantLoaders } from './ResponsiveSvgFigure'

const LOADERS: SvgVariantLoaders = {
  desktopLight: () => import('../assets/ib-outbox-sec/desktop-light.svg?raw'),
  desktopDark: () => import('../assets/ib-outbox-sec/desktop-dark.svg?raw'),
  mobileLight: () => import('../assets/ib-outbox-sec/mobile-light.svg?raw'),
  mobileDark: () => import('../assets/ib-outbox-sec/mobile-dark.svg?raw'),
}

export default function IbOutboxSecFigure({ caption }: { caption: string }) {
  return (
    <ResponsiveSvgFigure
      id="ib-outbox-sec-diagram"
      loaders={LOADERS}
      ariaLabel="InterviewBuddy 强杀零重付费事务发件箱与四道纵深防御架构图"
      caption={caption}
      desktopAspect="1600 / 612"
      mobileAspect="440 / 1508"
    />
  )
}
