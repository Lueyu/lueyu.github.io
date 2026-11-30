import React from 'react'
import ReactDOM from 'react-dom/client'
import SiteRoutes from './SiteRoutes'
import { initTheme } from './lib/theme'
import { initLocale } from './lib/locale'
import './index.css'
import './work.css'
import './site-layout.css'
import './modern-theme.css'

initTheme()
initLocale()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <SiteRoutes />
  </React.StrictMode>,
)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js')
  })
}
