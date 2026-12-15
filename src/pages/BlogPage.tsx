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

export default function BlogPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const locale = useLocale()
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
  const groupedByYear = useMemo(() => getPostsByYear(filteredPosts), [filteredPosts])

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

      <div className="blog-archive-years">
        {groupedByYear.map(({ year, posts }) => (
          <section key={year} className="blog-year-group" aria-labelledby={`year-${year}`}>
            <h2 id={`year-${year}`} className="blog-year-heading tabular">
              {year}
            </h2>
            <div className="blog-directory-card">
              {posts.map((post) => (
                <Link key={post.slug} to={`/blog/${post.slug}`} className="blog-directory-row">
                  <div className="blog-directory-main">
                    <span className="blog-directory-title">{post.title}</span>
                    <span className="blog-directory-sub">{post.subtitle}</span>
                  </div>
                  <div className="blog-directory-meta tabular">
                    <span>{post.readingTime}</span>
                    <span>{formatDateForLocale(post.date, locale)}</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>

      <Link className="page-back" to="/">{copy.blogPage.backHome}</Link>
    </main>
  )
}
