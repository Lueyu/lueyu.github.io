import { useSyncExternalStore } from "react"
import { isNightTheme, subscribeTheme, toggleTheme } from "../lib/theme"
import { useLocale } from "../lib/locale"
import { getSiteCopy } from "../lib/siteCopy"

export function useNight(): boolean {
  return useSyncExternalStore(subscribeTheme, isNightTheme)
}

function SunIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41" />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  )
}

export default function ThemeToggle() {
  const isNight = useNight()
  const locale = useLocale()
  const copy = getSiteCopy(locale)
  const label = isNight ? copy.nav.themeToLight : copy.nav.themeToDark
  return (
    <button
      type="button"
      className="pill-icon-button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
    >
      {isNight ? <SunIcon /> : <MoonIcon />}
    </button>
  )
}
