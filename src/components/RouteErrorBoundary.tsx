import { isRouteErrorResponse, Link, useRouteError } from "react-router"
import { useLocale } from "../lib/locale"
import { getSiteCopy } from "../lib/siteCopy"

const CHUNK_FAIL =
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|Loading (?:CSS )?chunk [\w-]+ failed|ChunkLoadError|Load failed/i

const RELOAD_FLAG = "site:chunk-reload"

export function isChunkLoadError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false
  const name = "name" in err && typeof err.name === "string" ? err.name : ""
  const message = "message" in err && typeof err.message === "string" ? err.message : String(err)
  return name === "ChunkLoadError" || CHUNK_FAIL.test(message)
}

export function triggerChunkReloadOnce(): boolean {
  try {
    if (!sessionStorage.getItem(RELOAD_FLAG)) {
      sessionStorage.setItem(RELOAD_FLAG, "1")
      window.location.reload()
      return true
    }
  } catch {
    // sessionStorage unavailable (private mode etc.)
  }
  return false
}

export function clearChunkReloadFlag() {
  try {
    sessionStorage.removeItem(RELOAD_FLAG)
  } catch {
    // sessionStorage unavailable (private mode etc.)
  }
}

export default function RouteErrorBoundary() {
  const error = useRouteError()
  const locale = useLocale()
  const copy = getSiteCopy(locale)

  if (isChunkLoadError(error) && triggerChunkReloadOnce()) {
    return null
  }

  const notFound = isRouteErrorResponse(error) && error.status === 404

  return (
    <main id="project-content" tabIndex={-1} className="modern-error-page">
      <div className="modern-error-card">
        <span className="modern-error-badge">
          {notFound ? copy.error.notFoundBadge : copy.error.crashBadge}
        </span>
        <h1>{notFound ? copy.error.notFoundTitle : copy.error.crashTitle}</h1>
        <p>{notFound ? copy.error.notFoundDesc : copy.error.crashDesc}</p>
        <div className="modern-error-actions">
          <button
            type="button"
            className="modern-btn-primary"
            onClick={() => window.location.reload()}
          >
            {copy.error.reload}
          </button>
          <Link className="modern-btn-ghost" to="/">
            {copy.error.backHome}
          </Link>
        </div>
      </div>
    </main>
  )
}
