import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import {
  BLOG_POSTS,
  BLOG_TOPIC_GROUPS,
  formatShortMonthDay,
  getBlogTopicCounts,
  getBlogTopicGroup,
  getPostsByYear,
  type BlogTopicGroup,
} from '../lib/blogPosts'
import { useLocale } from '../lib/locale'
import { getSiteCopy } from '../lib/siteCopy'
import BlogBadges from '../components/BlogBadges'
import BlogEntryVisual from '../components/BlogEntryVisual'
import '../content-pages.css'

function formatDateForLocale(date: string, locale: 'zh-CN' | 'en'): string {
  if (locale === 'en') {
    const [, m, d] = date.split('-')
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const idx = Number(m) - 1
    if (idx >= 0 && idx < 12 && d) return `${months[idx]} ${Number(d)}`
  }
  return formatShortMonthDay(date)
}

function getTopicDotClass(group: BlogTopicGroup): string {
  if (group === 'AIDR') return 'is-coral'
  if (group === 'Squabble') return 'is-green'
  return 'is-blue'
}

export default function BlogPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const locale = useLocale()
  const en = locale === 'en'
  const copy = getSiteCopy(locale)
  const rawTopic = searchParams.get('topic')
  const normalizedTopic = rawTopic === 'CareerPilot' ? 'InterviewBuddy' : rawTopic
  const activeTopic: 'all' | BlogTopicGroup =
    normalizedTopic && (BLOG_TOPIC_GROUPS as readonly string[]).includes(normalizedTopic)
      ? (normalizedTopic as BlogTopicGroup)
      : 'all'

  const topicCounts = useMemo(() => getBlogTopicCounts(), [])
  const filteredPosts = useMemo(
    () =>
      activeTopic === 'all'
        ? BLOG_POSTS
        : BLOG_POSTS.filter((post) => getBlogTopicGroup(post) === activeTopic),
    [activeTopic],
  )
  const pinnedPost = useMemo(
    () => filteredPosts.find((post) => post.pinned),
    [filteredPosts],
  )
  const archivePosts = useMemo(
    () => (pinnedPost ? filteredPosts.filter((post) => post.slug !== pinnedPost.slug) : filteredPosts),
    [filteredPosts, pinnedPost],
  )
  const groupedByYear = useMemo(() => getPostsByYear(archivePosts), [archivePosts])

  function selectTopic(topic: 'all' | BlogTopicGroup) {
    if (topic === 'all') {
      setSearchParams({}, { replace: true })
    } else {
      setSearchParams({ topic }, { replace: true })
    }
  }

  return (
    <main id="project-content" tabIndex={-1} className="content-page modern-subpage blog-page">
      <header className="subpage-head">
        <h1>{copy.blogPage.title}</h1>
        <p className="page-lead">{copy.blogPage.lead}</p>
      </header>

      <div className="filter-pill-bar" role="group" aria-label={copy.blogPage.title}>
        <button
          type="button"
          className={`filter-pill ${activeTopic === 'all' ? 'is-active' : ''}`}
          aria-pressed={activeTopic === 'all'}
          onClick={() => selectTopic('all')}
        >
          <span>{copy.blogPage.allFilter}</span>
          <span className="tabular filter-pill-count">{BLOG_POSTS.length}</span>
        </button>
        {topicCounts.map(({ group, count }) => (
          <button
            key={group}
            type="button"
            className={`filter-pill ${activeTopic === group ? 'is-active' : ''}`}
            aria-pressed={activeTopic === group}
            onClick={() => selectTopic(group)}
          >
            <span>{group}</span>
            <span className="tabular filter-pill-count">{count}</span>
          </button>
        ))}
      </div>

      {pinnedPost && (
        <section className="blog-pinned-section" aria-label={en ? 'Pinned flagship article' : '置顶精选文章'}>
          <Link to={`/blog/${pinnedPost.slug}`} className="blog-pinned-hero">
            <div className="blog-pinned-content">
              <div className="blog-pinned-top">
                <BlogBadges
                  pinned={pinnedPost.pinned}
                  featured={pinnedPost.featured}
                  isNew={pinnedPost.isNew}
                  locale={locale}
                />
                <span className="blog-pinned-topic">{pinnedPost.topic}</span>
              </div>

              {pinnedPost.flagshipNote && (
                <p className="blog-pinned-note">{pinnedPost.flagshipNote}</p>
              )}

              <h2 className="blog-pinned-title">{pinnedPost.title}</h2>
              <p className="blog-pinned-sub">{pinnedPost.subtitle}</p>

              {pinnedPost.heroMetrics && pinnedPost.heroMetrics.length > 0 && (
                <div className="blog-pinned-metrics">
                  {pinnedPost.heroMetrics.map((metric) => (
                    <div key={metric.label} className={`blog-metric-chip tone-${metric.tone}`}>
                      <strong className="tabular">{metric.value}</strong>
                      <span>{metric.label}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="blog-pinned-foot">
                <span className="blog-pinned-date tabular">
                  {pinnedPost.dateLabel} · {pinnedPost.readingTime}
                </span>
                <span className="blog-pinned-cta">
                  {en ? 'Read architecture teardown →' : '阅读旗舰架构复盘 →'}
                </span>
              </div>
            </div>

            <div className="blog-pinned-visual">
              <BlogEntryVisual
                kind={pinnedPost.visualKind}
                topic={getBlogTopicGroup(pinnedPost)}
                variant="hero"
              />
            </div>
          </Link>
        </section>
      )}

      <div className="blog-archive-years">
        {groupedByYear.map(({ year, posts }) => (
          <section key={year} className="blog-year-group" aria-labelledby={`year-${year}`}>
            <div className="blog-year-head">
              <h2 id={`year-${year}`} className="blog-year-heading tabular">
                {year}
              </h2>
              <span className="blog-year-rule" aria-hidden="true" />
              <span className="blog-year-count tabular">
                {en ? `${posts.length} posts` : `${posts.length} 篇`}
              </span>
            </div>

            <div className="blog-archive-grid">
              {posts.map((post) => {
                const group = getBlogTopicGroup(post)
                return (
                  <Link key={post.slug} to={`/blog/${post.slug}`} className="blog-entry-card">
                    <BlogEntryVisual kind={post.visualKind} topic={group} variant="card" />
                    <div className="blog-entry-body">
                      <div className="blog-entry-top">
                        <span className={`blog-entry-topic ${getTopicDotClass(group)}`}>
                          <i aria-hidden="true" />
                          {group}
                        </span>
                        <BlogBadges
                          featured={post.featured}
                          isNew={post.isNew}
                          size="sm"
                          locale={locale}
                        />
                      </div>
                      <h3 className="blog-entry-title">{post.title}</h3>
                      <p className="blog-entry-sub">{post.subtitle}</p>
                      <div className="blog-entry-foot tabular">
                        <span>
                          {formatDateForLocale(post.date, locale)} · {post.readingTime}
                        </span>
                        <span className="blog-entry-arrow" aria-hidden="true">→</span>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          </section>
        ))}
      </div>

      <Link className="page-back" to="/">{copy.blogPage.backHome}</Link>
    </main>
  )
}
