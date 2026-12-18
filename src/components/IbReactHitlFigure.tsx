import ResponsiveSvgFigure, { type SvgVariantLoaders } from './ResponsiveSvgFigure'

const LOADERS: SvgVariantLoaders = {
  desktopLight: () => import('../assets/ib-react-hitl/desktop-light.svg?raw'),
  desktopDark: () => import('../assets/ib-react-hitl/desktop-dark.svg?raw'),
  mobileLight: () => import('../assets/ib-react-hitl/mobile-light.svg?raw'),
  mobileDark: () => import('../assets/ib-react-hitl/mobile-dark.svg?raw'),
}

export default function IbReactHitlFigure({ caption }: { caption: string }) {
  return (
    <ResponsiveSvgFigure
      id="ib-react-hitl-diagram"
      loaders={LOADERS}
      ariaLabel="InterviewBuddy 读写物理隔离的有界 ReAct 与人工审批闭环图"
      caption={caption}
      desktopAspect="1600 / 612"
      mobileAspect="440 / 1418"
    />
  )
}
