import ResponsiveSvgFigure, { type SvgVariantLoaders } from './ResponsiveSvgFigure'

const LOADERS: SvgVariantLoaders = {
  desktopLight: () => import('../assets/ib-rag-v2/desktop-light.svg?raw'),
  desktopDark: () => import('../assets/ib-rag-v2/desktop-dark.svg?raw'),
  mobileLight: () => import('../assets/ib-rag-v2/mobile-light.svg?raw'),
  mobileDark: () => import('../assets/ib-rag-v2/mobile-dark.svg?raw'),
}

export default function IbRagV2Figure({ caption }: { caption: string }) {
  return (
    <ResponsiveSvgFigure
      id="ib-rag-v2-diagram"
      loaders={LOADERS}
      ariaLabel="InterviewBuddy RAG v2 读写解耦父子混合检索流水线图"
      caption={caption}
      desktopAspect="1600 / 612"
      mobileAspect="440 / 1490"
    />
  )
}
