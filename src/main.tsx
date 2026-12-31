import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { loadTravel } from './travel/load'
import './styles.css'

const redirectedPath = window.sessionStorage.getItem('github-pages-path')
if (redirectedPath) {
  window.sessionStorage.removeItem('github-pages-path')
  window.history.replaceState({}, '', redirectedPath)
}

const start = () => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
// A travel page already shows its words. It stays as it is until the rest is in. If the signal drops before that, the words stay, and the page opens again once there's signal.
if (/^\/travel(\/|$)/.test(window.location.pathname)) loadTravel().then(start, () => window.addEventListener('online', () => window.location.reload(), { once: true }))
else start()
