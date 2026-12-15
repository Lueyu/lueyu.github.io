import type { Locale } from '../lib/locale'

export interface BlogBadgesProps {
  pinned?: boolean
  featured?: boolean
  isNew?: boolean
  size?: 'sm' | 'md'
  locale?: Locale
  className?: string
}

export default function BlogBadges({
  pinned,
  featured,
  isNew,
  size = 'md',
  locale = 'zh-CN',
  className = '',
}: BlogBadgesProps) {
  if (!pinned && !featured && !isNew) return null
  const en = locale === 'en'

  return (
    <span className={`blog-badge-group blog-badge-group-${size} ${className}`.trim()}>
      {pinned && (
        <span className="blog-badge blog-badge-pinned">
          <svg viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path
              d="M8.9 2.1L11.9 5.1L10.6 6.4L9.4 5.9L6.8 8.5L7.3 9.7L6.1 10.9L4.1 8.9L1.8 11.2L2.8 10.2L4.1 8.9L2.1 6.9L3.3 5.7L4.5 6.2L7.1 3.6L6.6 2.4L7.9 1.1L8.9 2.1Z"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>{en ? 'Pinned' : '置顶'}</span>
        </span>
      )}
      {featured && (
        <span className="blog-badge blog-badge-featured">
          <svg viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path
              d="M7 1.6L8.45 5.2L12.3 5.65L9.35 8.15L10.25 11.95L7 9.95L3.75 11.95L4.65 8.15L1.7 5.65L5.55 5.2L7 1.6Z"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
          </svg>
          <span>{en ? 'Featured' : '精选'}</span>
        </span>
      )}
      {isNew && (
        <span className="blog-badge blog-badge-new">
          <svg viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path
              d="M7 1.8V4.1M7 9.9V12.2M1.8 7H4.1M9.9 7H12.2M3.35 3.35L4.95 4.95M9.05 9.05L10.65 10.65M10.65 3.35L9.05 4.95M4.95 9.05L3.35 10.65"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
            />
          </svg>
          <span>{en ? 'New' : '新发布'}</span>
        </span>
      )}
    </span>
  )
}
