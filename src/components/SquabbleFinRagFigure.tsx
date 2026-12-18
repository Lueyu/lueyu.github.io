import ResponsiveSvgFigure, { type SvgVariantLoaders } from './ResponsiveSvgFigure'

const LOADERS: SvgVariantLoaders = {
  desktopLight: () => import('../assets/squabble-fin-rag/desktop-light.svg?raw'),
  desktopDark: () => import('../assets/squabble-fin-rag/desktop-dark.svg?raw'),
  mobileLight: () => import('../assets/squabble-fin-rag/mobile-light.svg?raw'),
  mobileDark: () => import('../assets/squabble-fin-rag/mobile-dark.svg?raw'),
}

export default function SquabbleFinRagFigure({ caption }: { caption: string }) {
  return (
    <ResponsiveSvgFigure
      id="squabble-fin-rag-diagram"
      loaders={LOADERS}
      ariaLabel="Squabble 双语财报入库、盲重排与原文引文核验流水线图"
      caption={caption}
      desktopAspect="1600 / 840"
      mobileAspect="440 / 1080"
    />
  )
}
