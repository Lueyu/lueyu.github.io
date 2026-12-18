import React from 'react'
import ReactDOM from 'react-dom/client'
import SiteRoutes from './SiteRoutes'
import { initTheme } from './lib/theme'
import { initLocale } from './lib/locale'
import './index.css'
import './modern-theme.css'

initTheme()
initLocale()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <SiteRoutes />
  </React.StrictMode>,
)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  const isLocalLoopback =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  window.addEventListener('load', () => {
    if (isLocalLoopback) {
      void navigator.serviceWorker
        .getRegistrations()
        .then((regs) => Promise.all(regs.map((reg) => reg.unregister())))
        .catch(() => {})
      if ('caches' in window) {
        void caches
          .keys()
          .then((keys) =>
            Promise.all(keys.filter((k) => k.startsWith('lueyu-site-')).map((k) => caches.delete(k))),
          )
          .catch(() => {})
      }
      return
    }
    void navigator.serviceWorker.register('/sw.js')
  })
}
