import ResponsiveSvgFigure, { type SvgVariantLoaders } from './ResponsiveSvgFigure'

const LOADERS: SvgVariantLoaders = {
  desktopLight: () => import('../assets/squabble-contract/desktop-light.svg?raw'),
  desktopDark: () => import('../assets/squabble-contract/desktop-dark.svg?raw'),
  mobileLight: () => import('../assets/squabble-contract/mobile-light.svg?raw'),
  mobileDark: () => import('../assets/squabble-contract/mobile-dark.svg?raw'),
}

export default function SquabbleContractFigure({ caption }: { caption: string }) {
  return (
    <ResponsiveSvgFigure
      id="squabble-contract-diagram"
      loaders={LOADERS}
      ariaLabel="Squabble 双链路隔离与四级噪声发布契约架构图"
      caption={caption}
      desktopAspect="1600 / 840"
      mobileAspect="440 / 1080"
    />
  )
}
