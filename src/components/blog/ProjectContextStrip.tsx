import { Link } from 'react-router'
import {
  getBlogPost,
  getBlogTopicGroup,
  getSubsystemLabel,
  type BlogPostMeta,
} from '../../lib/blogPosts'
import { getBlogProjectBlueprint } from '../../lib/blogProjects'
import type { Locale } from '../../lib/locale'

export interface ProjectContextStripProps {
  post: BlogPostMeta
  locale?: Locale
}

export default function ProjectContextStrip({ post, locale = 'zh-CN' }: ProjectContextStripProps) {
  const group = getBlogTopicGroup(post)
  const blueprint = getBlogProjectBlueprint(group)
  const subsystemLabel = getSubsystemLabel(post, 'full')
  const isOverviewPost = Boolean(blueprint.overviewSlug && post.slug === blueprint.overviewSlug)
  const isOverviewScope = post.subsystemId === 'overview'
  const isEn = locale === 'en'

  const ctaTo =
    blueprint.overviewReady && blueprint.overviewSlug
      ? `/blog/${blueprint.overviewSlug}`
      : blueprint.projectPagePath

  const ctaDesktopLabel =
    blueprint.overviewReady && blueprint.overviewSlug
      ? isEn
        ? `Read ${blueprint.displayName} Overview →`
        : `先读《${blueprint.displayName} 全景导读》 →`
      : isEn
        ? `${blueprint.displayName} Project Page →`
        : `查看 ${blueprint.displayName} 项目主页 →`

  const ctaCompactLabel =
    blueprint.overviewReady && blueprint.overviewSlug
      ? isEn
        ? 'Overview →'
        : '读全景导读 →'
      : isEn
        ? 'Project →'
        : '项目主页 →'

  const isEvolved = post.lineage?.status === 'evolved'
  const supersededBy = isEvolved && post.lineage.supersededBy ? post.lineage.supersededBy : undefined
  const successor = supersededBy ? getBlogPost(supersededBy) : undefined

  return (
    <aside
      className="br-context-strip"
      data-tone={blueprint.tone}
      aria-label={isEn ? '30-second project context' : '30 秒项目坐标'}
    >
      <div className="br-context-head">
        <span className="br-context-kicker">
          {isEn ? (
            '30s Project Context'
          ) : (
            <>
              30 秒项目坐标
              <span className="br-context-kicker-extra"> · 不了解本项目先看这里</span>
            </>
          )}
        </span>
        {!isOverviewPost && (
          <Link className="br-context-cta" to={ctaTo}>
            <span className="br-context-cta-full">{ctaDesktopLabel}</span>
            <span className="br-context-cta-short">{ctaCompactLabel}</span>
          </Link>
        )}
      </div>

      <p className="br-context-body">
        <strong>{blueprint.displayName}</strong>：{blueprint.oneLiner}{' '}
        {isOverviewScope
          ? isEn
            ? 'This article serves as the full-system architecture overview and reading map.'
            : '本文为该项目全局架构总览与阅读入口。'
          : isEn
            ? `This article focuses on the "${subsystemLabel}" module.`
            : `本文位于「${subsystemLabel}」模块。`}
      </p>

      <div
        className="br-subsystem-row"
        role="list"
        aria-label={isEn ? 'Project subsystems' : '项目子系统坐标'}
      >
        {blueprint.subsystems.map((node) => {
          const isCurrent = !isOverviewScope && post.subsystemId === node.id
          const chipClass = isCurrent
            ? 'br-subsystem-chip is-active'
            : isOverviewScope
              ? 'br-subsystem-chip is-overview'
              : 'br-subsystem-chip'

          return (
            <span
              key={node.id}
              role="listitem"
              className={chipClass}
              aria-current={isCurrent ? 'location' : undefined}
            >
              <span className="br-subsystem-label-full">
                {isCurrent
                  ? isEn
                    ? `${node.label} · Here`
                    : `${node.label} · 本文坐标`
                  : node.label}
              </span>
              <span className="br-subsystem-label-short">
                {isCurrent
                  ? isEn
                    ? `${node.shortLabel} · Here`
                    : `${node.shortLabel} · 本文`
                  : node.shortLabel}
              </span>
            </span>
          )
        })}
      </div>

      {isEvolved && (
        <div className="br-evolution-banner" role="note">
          <p className="br-evolution-note">
            <strong>{isEn ? 'Historical Evolution' : '历史演进篇'}</strong>
            {' · '}
            {post.lineage.note ??
              (isEn
                ? 'This design has been superseded in a newer architecture iteration and is kept for lineage reference.'
                : '本方案已在后续架构迭代中升级，保留以供追踪演进脉络。')}
          </p>
          {successor && (
            <Link
              className="br-evolution-link"
              to={`/blog/${successor.slug}`}
              title={successor.title}
            >
              {isEn ? 'Read Latest Architecture →' : '直达最新主力架构 →'}
            </Link>
          )}
        </div>
      )}
    </aside>
  )
}
