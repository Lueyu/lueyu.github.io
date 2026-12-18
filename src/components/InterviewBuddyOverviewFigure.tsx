import ResponsiveSvgFigure, { type SvgVariantLoaders } from './ResponsiveSvgFigure'

const LOADERS: SvgVariantLoaders = {
  desktopLight: () => import('../assets/interviewbuddy-overview/desktop-light.svg?raw'),
  desktopDark: () => import('../assets/interviewbuddy-overview/desktop-dark.svg?raw'),
  mobileLight: () => import('../assets/interviewbuddy-overview/mobile-light.svg?raw'),
  mobileDark: () => import('../assets/interviewbuddy-overview/mobile-dark.svg?raw'),
}

export default function InterviewBuddyOverviewFigure({ caption }: { caption: string }) {
  return (
    <ResponsiveSvgFigure
      id="interviewbuddy-overview-panorama"
      loaders={LOADERS}
      ariaLabel="InterviewBuddy 六大子系统全景架构蓝图"
      caption={caption}
      desktopAspect="1600 / 900"
      mobileAspect="440 / 1180"
    />
  )
}
