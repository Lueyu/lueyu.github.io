import { useState } from 'react'
import { Link } from 'react-router'
import ProjectVisual from '../components/ProjectVisual'
import { FEATURED_PROJECTS, WORK_PROJECTS } from '../lib/siteProfile'
import { useLocale } from '../lib/locale'
import { getSiteCopy } from '../lib/siteCopy'
import '../content-pages.css'

type ProjectCategoryKey = 'all' | 'agent' | 'infra'
const CATEGORY_KEYS: readonly ProjectCategoryKey[] = ['all', 'agent', 'infra']

function matchesFeatured(slug: string, filter: ProjectCategoryKey): boolean {
  if (filter === 'all') return true
  if (filter === 'infra') return slug === 'aidr'
  return slug === 'agent-interview' || slug === 'squabble'
}

function matchesWork(filter: ProjectCategoryKey): boolean {
  return filter === 'all' || filter === 'infra'
}

export default function ProjectsPage() {
  const [category, setCategory] = useState<ProjectCategoryKey>('all')
  const locale = useLocale()
  const copy = getSiteCopy(locale)

  const visibleFeatured = FEATURED_PROJECTS.filter((project) => matchesFeatured(project.slug, category))
  const visibleWork = matchesWork(category) ? WORK_PROJECTS : []

  function countFor(filter: ProjectCategoryKey): number {
    return (
      FEATURED_PROJECTS.filter((project) => matchesFeatured(project.slug, filter)).length +
      (matchesWork(filter) ? WORK_PROJECTS.length : 0)
    )
  }

  return (
    <main id="project-content" tabIndex={-1} className="content-page modern-subpage projects-page">
      <header className="subpage-head">
        <h1>{copy.projectsPage.title}</h1>
        <p className="page-lead">{copy.projectsPage.lead}</p>
      </header>

      <div className="filter-pill-bar" role="group" aria-label={copy.projectsPage.title}>
        {CATEGORY_KEYS.map((key) => (
          <button
            key={key}
            type="button"
            className={`filter-pill ${category === key ? 'is-active' : ''}`}
            aria-pressed={category === key}
            onClick={() => setCategory(key)}
          >
            <span>{copy.projectsPage.categories[key]}</span>
            <span className="tabular filter-pill-count">{countFor(key)}</span>
          </button>
        ))}
      </div>

      {visibleFeatured.length > 0 && (
        <section className="projects-group" aria-label={copy.projectsPage.personalGroup}>
          <h2 className="projects-group-label">{copy.projectsPage.personalGroup}</h2>
          <div className="projects-stack">
            {visibleFeatured.map((project, index) => {
              const localized = copy.projectsBySlug[project.slug]
              return (
                <article
                  className={`showcase-card tone-${project.color}`}
                  key={project.slug}
                  data-project-slug={project.slug}
                >
                  <div className="showcase-card-top">
                    <ProjectVisual slug={project.slug} />
                    <div className="showcase-card-intro">
                      <div className="showcase-meta-row">
                        {index === 0 && category === 'all' && (
                          <span className="showcase-flagship">{copy.turns.flagshipBadge}</span>
                        )}
                        <span className="showcase-eyebrow">{localized?.eyebrow ?? project.eyebrow}</span>
                        {(localized?.formerTitle ?? project.formerTitle) && (
                          <span className="showcase-former">
                            {localized?.formerTitle ?? project.formerTitle}
                          </span>
                        )}
                      </div>
                      <h3>
                        <Link to={`/projects/${project.slug}`}>
                          <span>{localized?.title ?? project.title}</span>
                          <span className="showcase-arrow" aria-hidden="true">↗</span>
                        </Link>
                      </h3>
                      <p className="showcase-desc">{localized?.description ?? project.description}</p>
                    </div>
                  </div>

                  <ul className="showcase-highlights">
                    {(localized?.highlights ?? project.highlights).map((highlight) => (
                      <li key={highlight}>{highlight}</li>
                    ))}
                  </ul>

                  <div className="showcase-foot">
                    <div className="showcase-tags">
                      {project.tags.map((tag) => (
                        <span key={tag}>{tag}</span>
                      ))}
                    </div>
                    <Link className="showcase-open" to={`/projects/${project.slug}`}>
                      {copy.projectsPage.readArchive}
                    </Link>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      )}

      {visibleWork.length > 0 && (
        <section className="projects-group" aria-label={copy.projectsPage.enterpriseGroup}>
          <h2 className="projects-group-label">{copy.projectsPage.enterpriseGroup}</h2>
          <div className="projects-stack">
            {visibleWork.map((work) => {
              const wCopy = copy.projectsPage.work
              return (
                <article className="showcase-card showcase-card-work" key={work.id}>
                  <div className="showcase-meta-row">
                    <span className="showcase-eyebrow">{wCopy.eyebrow}</span>
                    <span className="showcase-period tabular">{wCopy.period}</span>
                  </div>
                  <h3 className="showcase-work-title">{wCopy.title}</h3>
                  <p className="showcase-role-line">{wCopy.role}</p>
                  <p className="showcase-desc">{wCopy.description}</p>
                  <ul className="showcase-highlights">
                    {wCopy.highlights.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  <div className="showcase-foot">
                    <div className="showcase-tags">
                      {work.tags.map((tag) => (
                        <span key={tag}>{tag}</span>
                      ))}
                    </div>
                    <div className="showcase-ext-links">
                      {work.links.map((link, idx) => (
                        <a
                          key={link.href}
                          className="showcase-open"
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {wCopy.linkLabels[idx] ?? link.label} ↗
                        </a>
                      ))}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      )}

      <Link className="page-back" to="/">{copy.projectsPage.backHome}</Link>
    </main>
  )
}
