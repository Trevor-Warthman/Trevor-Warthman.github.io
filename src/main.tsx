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
// A travel page already shows its words. It stays as it is until the rest is in. If the signal drops before that, the words stay, and it tries again: after 4 seconds, then 8, up to a minute apart, and at once when the phone says it's back online.
const openTravel = (pause = 4000) => {
  loadTravel().then(start, () => {
    const retry = () => { window.clearTimeout(timer); window.removeEventListener('online', retry); openTravel(Math.min(pause * 2, 60000)) }
    const timer = window.setTimeout(retry, pause)
    window.addEventListener('online', retry)
  })
}
if (/^\/travel(\/|$)/.test(window.location.pathname)) openTravel()
else start()
