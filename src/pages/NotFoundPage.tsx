import { Link } from "react-router"
import { useLocale } from "../lib/locale"
import { getSiteCopy } from "../lib/siteCopy"

export default function NotFoundPage() {
  const locale = useLocale()
  const copy = getSiteCopy(locale)

  return (
    <main id="project-content" tabIndex={-1} className="modern-error-page">
      <div className="modern-error-card">
        <span className="modern-error-badge">{copy.error.notFoundBadge}</span>
        <h1>{copy.error.notFoundTitle}</h1>
        <p>{copy.error.notFoundDesc}</p>
        <div className="modern-error-actions">
          <Link className="modern-btn-primary" to="/">
            {copy.error.backHome} →
          </Link>
        </div>
      </div>
    </main>
  )
}
