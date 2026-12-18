import ResponsiveSvgFigure, { type SvgVariantLoaders } from './ResponsiveSvgFigure'

const LOADERS: SvgVariantLoaders = {
  desktopLight: () => import('../assets/ib-otel-obs/desktop-light.svg?raw'),
  desktopDark: () => import('../assets/ib-otel-obs/desktop-dark.svg?raw'),
  mobileLight: () => import('../assets/ib-otel-obs/mobile-light.svg?raw'),
  mobileDark: () => import('../assets/ib-otel-obs/mobile-dark.svg?raw'),
}

export default function IbOtelObsFigure({ caption }: { caption: string }) {
  return (
    <ResponsiveSvgFigure
      id="ib-otel-obs-diagram"
      loaders={LOADERS}
      ariaLabel="InterviewBuddy 跨进程指标聚合、OTel 追踪与双角色透视台架构图"
      caption={caption}
      desktopAspect="1600 / 612"
      mobileAspect="440 / 1436"
    />
  )
}
