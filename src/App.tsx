import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useNight } from './components/ThemeToggle'
import ChatReveal from './components/ChatReveal'
import ProjectVisual from './components/ProjectVisual'
import BlogBadges from './components/BlogBadges'
import BlogEntryVisual from './components/BlogEntryVisual'
import InlineAgentThread from './components/InlineAgentThread'
import { FEATURED_PROJECTS, SITE_CONTACT } from './lib/siteProfile'
import { BLOG_POSTS, getBlogTopicCounts, getBlogTopicGroup, type BlogTopicGroup } from './lib/blogPosts'
import { setLocale, useLocale, type Locale } from './lib/locale'
import { getSiteCopy } from './lib/siteCopy'
import './home.css'

const REACTION_STORAGE_KEY = 'lueyu:home-reactions'

function formatTimestamp(date: Date, locale: Locale): string {
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  if (locale === 'en') {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    return `${weekdays[date.getDay()]}, ${months[date.getMonth()]} ${date.getDate()} · ${hours}:${minutes}`
  }
  const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
  return `${date.getMonth() + 1}月${date.getDate()}日${weekdays[date.getDay()]} · ${hours}:${minutes}`
}

function loadReactions(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(REACTION_STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    if (parsed && typeof parsed === 'object') return parsed as Record<string, boolean>
  } catch {
    // Ignore unavailable storage
  }
  return {}
}

function ReactionButton({
  id,
  emoji,
  idleLabel,
  doneLabel,
}: {
  id: string
  emoji: string
  idleLabel: string
  doneLabel: string
}) {
  const [reacted, setReacted] = useState<boolean>(() => Boolean(loadReactions()[id]))
  const [popping, setPopping] = useState(false)

  function toggle() {
    const next = !reacted
    setReacted(next)
    setPopping(false)
    requestAnimationFrame(() => setPopping(true))
    try {
      const current = loadReactions()
      current[id] = next
      localStorage.setItem(REACTION_STORAGE_KEY, JSON.stringify(current))
    } catch {
      // Ignore unavailable storage
    }
  }

  return (
    <div className="reaction-row">
      <button
        type="button"
        className={`reaction-pill ${reacted ? 'is-reacted' : ''} ${popping ? 'is-pop' : ''}`}
        aria-pressed={reacted}
        onClick={toggle}
        onAnimationEnd={() => setPopping(false)}
      >
        <span aria-hidden="true">{emoji}</span>
        <span>{reacted ? doneLabel : idleLabel}</span>
        {reacted && <span className="tabular reaction-count">1</span>}
      </button>
    </div>
  )
}

export default function App() {
  const isNight = useNight()
  const locale = useLocale()
  const copy = getSiteCopy(locale)
  const [wechatOpen, setWechatOpen] = useState(false)
  const [wechatStatus, setWechatStatus] = useState('')
  const [selectedTopic, setSelectedTopic] = useState<BlogTopicGroup | null>(null)
  const wechatRef = useRef<HTMLDivElement>(null)

  const timestamp = useMemo(() => formatTimestamp(new Date(), locale), [locale])
  const [flagshipProject, ...secondaryProjects] = FEATURED_PROJECTS
  const visiblePosts = useMemo(
    () =>
      selectedTopic
        ? BLOG_POSTS.filter((post) => getBlogTopicGroup(post) === selectedTopic)
        : BLOG_POSTS.slice(0, 4),
    [selectedTopic],
  )
  const topicCounts = useMemo(() => getBlogTopicCounts(), [])

  useEffect(() => {
    const onOpenWechat = () => {
      setWechatOpen(true)
      setWechatStatus('')
      wechatRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
    window.addEventListener('lueyu-agent:open-wechat', onOpenWechat)
    return () => {
      window.removeEventListener('lueyu-agent:open-wechat', onOpenWechat)
    }
  }, [])

  useEffect(() => {
    if (!wechatOpen) return
    const onPointerDown = (event: PointerEvent) => {
      if (!wechatRef.current?.contains(event.target as Node)) setWechatOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setWechatOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [wechatOpen])

  async function handleCopyWechat() {
    try {
      await navigator.clipboard.writeText(SITE_CONTACT.wechatId)
      setWechatStatus(copy.turns.wechatCopied)
    } catch {
      setWechatStatus(copy.turns.wechatCopyFallback)
    }
  }

  const flagshipCopy = flagshipProject ? copy.projectsBySlug[flagshipProject.slug] : undefined

  return (
    <div className={`site-shell modern-home ${isNight ? 'night' : ''}`}>
      <main id="main-content" tabIndex={-1} className="stream-container">
        {/* Hero + Opening Accent Bubble */}
        <section id="home" className="home-hero-block" aria-labelledby="home-title">
          <ChatReveal direction="up">
            <header className="hero-header">
              <div className="hero-copy">
                <h1 id="home-title">{copy.hero.name}</h1>
                <p className="hero-subtitle">{copy.hero.subtitle}</p>
              </div>
              <button
                type="button"
                className="hero-sticker-btn"
                title={copy.hero.stickerTitle}
                aria-label={copy.hero.stickerTitle}
                onClick={() => {
                  const input = document.getElementById('home-agent-input')
                  input?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                  window.setTimeout(() => input?.focus({ preventScroll: true }), 360)
                }}
              >
                <img
                  className="hero-sticker-img"
                  src="/images/hero-sticker.webp"
                  alt={copy.hero.stickerAlt}
                  width={144}
                  height={144}
                  fetchPriority="high"
                  decoding="async"
                />
              </button>
            </header>
          </ChatReveal>

          <ChatReveal direction="up" delayMs={60}>
            <p className="chat-timestamp tabular">{timestamp}</p>
          </ChatReveal>

          <ChatReveal direction="left" delayMs={110}>
            <div className="bubble-row bubble-row-left">
              <p className="chat-bubble chat-bubble-reply chat-bubble-welcome">{copy.hero.introBubble}</p>
            </div>
          </ChatReveal>
        </section>

        {/* Turn 1: Featured Projects */}
        <section id="work" className="chat-turn" aria-labelledby="work-prompt">
          <ChatReveal direction="right">
            <div className="bubble-row bubble-row-right">
              <h2 id="work-prompt" className="chat-bubble chat-bubble-prompt">
                {copy.turns.workPrompt}
              </h2>
            </div>
          </ChatReveal>

          <ChatReveal direction="left" delayMs={80}>
            <div className="bubble-row bubble-row-left">
              <p className="chat-bubble chat-bubble-reply">{copy.turns.workReply}</p>
            </div>
          </ChatReveal>

          {flagshipProject && (
            <ChatReveal direction="up" delayMs={130}>
              <Link
                to={`/projects/${flagshipProject.slug}`}
                data-project-slug={flagshipProject.slug}
                className="soft-card project-lead-card"
              >
                <ProjectVisual slug={flagshipProject.slug} />
                <div className="project-lead-body">
                  <div className="project-lead-top">
                    <span className="project-flagship-badge">{copy.turns.flagshipBadge}</span>
                    {(flagshipCopy?.formerTitle ?? flagshipProject.formerTitle) && (
                      <span className="project-former">
                        {flagshipCopy?.formerTitle ?? flagshipProject.formerTitle}
                      </span>
                    )}
                  </div>
                  <h3>{flagshipCopy?.title ?? flagshipProject.title}</h3>
                  <p className="project-card-summary">
                    {flagshipCopy?.shortSummary ?? flagshipProject.shortSummary}
                  </p>
                  <div className="project-card-foot">
                    <span>{flagshipCopy?.homeMeta ?? flagshipProject.homeMeta}</span>
                    <span className="project-card-cta">{copy.turns.viewDetail}</span>
                  </div>
                </div>
              </Link>
            </ChatReveal>
          )}

          <ChatReveal direction="up" delayMs={180}>
            <div className="project-grid-2up">
              {secondaryProjects.map((project) => {
                const localized = copy.projectsBySlug[project.slug]
                return (
                  <Link
                    key={project.slug}
                    to={`/projects/${project.slug}`}
                    data-project-slug={project.slug}
                    className={`soft-card project-mini-card tone-${project.color}`}
                  >
                    <div>
                      <ProjectVisual slug={project.slug} />
                      <div className="project-mini-head">
                        <h3>{localized?.title ?? project.title}</h3>
                        <span>{localized?.miniLabel ?? project.eyebrow}</span>
                      </div>
                      <p className="project-card-summary">
                        {localized?.shortSummary ?? project.shortSummary}
                      </p>
                    </div>
                    <div className="project-card-foot">
                      <span>{localized?.homeMeta ?? project.homeMeta}</span>
                      <span className="project-card-cta">{copy.turns.viewDetailShort}</span>
                    </div>
                  </Link>
                )
              })}
            </div>
          </ChatReveal>

          <ChatReveal direction="up" delayMs={210}>
            <div className="turn-meta-bar">
              <Link className="turn-more-link" to="/projects">
                {copy.turns.allProjects}
              </Link>
              <ReactionButton
                id="work"
                emoji="👏"
                idleLabel={copy.turns.reactIdle}
                doneLabel={copy.turns.reactDone}
              />
            </div>
          </ChatReveal>
        </section>

        {/* Turn 2: Experience & Education Timeline */}
        <section id="experience" className="chat-turn" aria-labelledby="exp-prompt">
          <ChatReveal direction="right">
            <div className="bubble-row bubble-row-right">
              <h2 id="exp-prompt" className="chat-bubble chat-bubble-prompt">
                {copy.turns.expPrompt}
              </h2>
            </div>
          </ChatReveal>

          <ChatReveal direction="left" delayMs={80}>
            <div className="bubble-row bubble-row-left">
              <p className="chat-bubble chat-bubble-reply">
                {copy.turns.expReply.map((segment, idx) =>
                  typeof segment === 'string' ? (
                    segment
                  ) : (
                    <a
                      key={idx}
                      className="chat-inline-link"
                      href={segment.href}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {segment.label}
                    </a>
                  ),
                )}
              </p>
            </div>
          </ChatReveal>

          <ChatReveal direction="up" delayMs={140}>
            <div className="soft-card list-card">
              {copy.timeline.map((item) => (
                <div className="list-card-row" key={item.org}>
                  <div className="timeline-left">
                    <span
                      className={`timeline-dot ${item.current ? 'is-current' : ''}`}
                      aria-hidden="true"
                    />
                    <div>
                      <strong>{item.org}</strong>
                      <p>{item.detail}</p>
                    </div>
                  </div>
                  <span className="row-date tabular">{item.period}</span>
                </div>
              ))}
              <div className="list-card-foot">
                <Link className="turn-more-link" to="/resume">
                  {copy.turns.fullResume}
                </Link>
              </div>
            </div>
          </ChatReveal>
        </section>

        {/* Turn 3: Recent Writing */}
        <section id="blog" className="chat-turn" aria-labelledby="blog-prompt">
          <ChatReveal direction="right">
            <div className="bubble-row bubble-row-right">
              <h2 id="blog-prompt" className="chat-bubble chat-bubble-prompt">
                {copy.turns.blogPrompt}
              </h2>
            </div>
          </ChatReveal>

          <ChatReveal direction="left" delayMs={80}>
            <div className="bubble-row bubble-row-left">
              <p className="chat-bubble chat-bubble-reply">{copy.turns.blogReply}</p>
            </div>
          </ChatReveal>

          <ChatReveal direction="up" delayMs={140}>
            <div className="soft-card list-card">
              <div className="writing-topic-bar" role="group" aria-label={locale === 'en' ? 'Filter articles by project' : '按项目筛选文章'}>
                <button
                  type="button"
                  className={`soft-chip ${selectedTopic === null ? 'is-active' : ''}`}
                  aria-pressed={selectedTopic === null}
                  onClick={() => setSelectedTopic(null)}
                >
                  <span>{locale === 'en' ? 'Recent' : '最新'}</span>
                  <span className="tabular chip-count">{BLOG_POSTS.length}</span>
                </button>
                {topicCounts.map(({ group, count }) => {
                  const active = selectedTopic === group
                  return (
                    <button
                      type="button"
                      key={group}
                      className={`soft-chip ${active ? 'is-active' : ''}`}
                      aria-pressed={active}
                      onClick={() => setSelectedTopic(active ? null : group)}
                    >
                      <span>{group}</span>
                      <span className="tabular chip-count">{count}</span>
                    </button>
                  )
                })}
              </div>

              {visiblePosts.map((post) => (
                <Link key={post.slug} to={`/blog/${post.slug}`} className="list-card-row is-link writing-row">
                  <div className="writing-row-lead">
                    <BlogEntryVisual
                      kind={post.visualKind}
                      topic={getBlogTopicGroup(post)}
                      variant="mini"
                    />
                    <div className="writing-row-copy">
                      <div className="writing-row-head">
                        <span className="writing-row-title">{post.title}</span>
                        <BlogBadges
                          pinned={post.pinned}
                          featured={post.featured}
                          isNew={post.isNew}
                          size="sm"
                          locale={locale}
                        />
                      </div>
                      <span className="writing-row-sub">{post.subtitle}</span>
                    </div>
                  </div>
                  <span className="row-date tabular">{post.dateLabel}</span>
                </Link>
              ))}

              <div className="list-card-foot">
                <Link
                  className="turn-more-link"
                  to={selectedTopic ? `/blog?topic=${encodeURIComponent(selectedTopic)}` : '/blog'}
                >
                  {copy.turns.allPosts(BLOG_POSTS.length)}
                </Link>
              </div>
            </div>
          </ChatReveal>

          <ChatReveal direction="up" delayMs={180}>
            <ReactionButton
              id="blog"
              emoji="❤️"
              idleLabel={copy.turns.reactIdle}
              doneLabel={copy.turns.reactDone}
            />
          </ChatReveal>
        </section>

        {/* Turn 4: Social Links + Language Switch + Seamless Live AI Agent Continuation */}
        <section id="contact" className="chat-turn" aria-labelledby="contact-prompt">
          <ChatReveal direction="right">
            <div className="bubble-row bubble-row-right">
              <h2 id="contact-prompt" className="chat-bubble chat-bubble-prompt">
                {copy.turns.linksPrompt}
              </h2>
            </div>
          </ChatReveal>

          <ChatReveal direction="up" delayMs={80}>
            <div className="social-pill-row" ref={wechatRef}>
              <a
                className="social-pill"
                href={SITE_CONTACT.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub <span aria-hidden="true">↗</span>
              </a>
              <a
                className="social-pill"
                href={SITE_CONTACT.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                LinkedIn <span aria-hidden="true">↗</span>
              </a>
              <button
                type="button"
                className={`social-pill ${wechatOpen ? 'is-active' : ''}`}
                aria-expanded={wechatOpen}
                aria-controls="home-wechat-popover"
                onClick={() => {
                  setWechatOpen((prev) => !prev)
                  setWechatStatus('')
                }}
              >
                {copy.turns.wechatLabel}
              </button>
              <a className="social-pill" href={`mailto:${SITE_CONTACT.email}`}>
                Email
              </a>

              {wechatOpen && (
                <div id="home-wechat-popover" className="home-wechat-card" role="region" aria-label={copy.turns.wechatLabel}>
                  <div className="home-wechat-row">
                    <code>{SITE_CONTACT.wechatId}</code>
                    <button type="button" onClick={() => void handleCopyWechat()}>
                      {copy.turns.wechatCopy}
                    </button>
                  </div>
                  <span role="status">{wechatStatus || copy.turns.wechatHint}</span>
                </div>
              )}
            </div>
          </ChatReveal>

          <ChatReveal direction="right" delayMs={120}>
            <div className="bubble-row bubble-row-right">
              <p className="chat-bubble chat-bubble-prompt">{copy.turns.closingPrompt}</p>
            </div>
          </ChatReveal>

          <ChatReveal direction="up" delayMs={150}>
            <div className="locale-slot-wrap">
              <div className="locale-slot" role="group" aria-label="Language switcher">
                <button
                  type="button"
                  className={`locale-pill ${locale === 'zh-CN' ? 'is-active' : ''}`}
                  aria-pressed={locale === 'zh-CN'}
                  onClick={() => setLocale('zh-CN')}
                >
                  简
                </button>
                <button
                  type="button"
                  className={`locale-pill ${locale === 'en' ? 'is-active' : ''}`}
                  aria-pressed={locale === 'en'}
                  onClick={() => setLocale('en')}
                >
                  EN
                </button>
              </div>
            </div>
          </ChatReveal>

          <ChatReveal direction="left" delayMs={190}>
            <div className="bubble-row bubble-row-left">
              <p className="chat-bubble chat-bubble-reply chat-bubble-welcome">{copy.turns.closingBubble}</p>
            </div>
          </ChatReveal>

          <ChatReveal direction="up" delayMs={220}>
            <InlineAgentThread />
          </ChatReveal>
        </section>

        <footer className="modern-home-footer">
          <span>{copy.footer.copyright(new Date().getFullYear())}</span>
          <a href="#home">{copy.footer.backToTop}</a>
        </footer>
      </main>
    </div>
  )
}
