import ResponsiveSvgFigure, { type SvgVariantLoaders } from './ResponsiveSvgFigure'

const LOADERS: SvgVariantLoaders = {
  desktopLight: () => import('../assets/aidr-k8s-topology/desktop-light.svg?raw'),
  desktopDark: () => import('../assets/aidr-k8s-topology/desktop-dark.svg?raw'),
  mobileLight: () => import('../assets/aidr-k8s-topology/mobile-light.svg?raw'),
  mobileDark: () => import('../assets/aidr-k8s-topology/mobile-dark.svg?raw'),
}

export default function AidrK8sFigure({ caption }: { caption: string }) {
  return (
    <ResponsiveSvgFigure
      id="aidr-k8s-topology-diagram"
      loaders={LOADERS}
      ariaLabel="AIDR 零后门全栈 Kubernetes 与昇腾推理闭环拓扑图"
      caption={caption}
      desktopAspect="1600 / 840"
      mobileAspect="440 / 1080"
    />
  )
}
