/** The travel pages are their own download, so the rest of the site doesn't carry the trips and maps. */
type Section = typeof import('./TravelSection').default
let section: Section | undefined
export const setTravel = (loaded: Section) => { section = loaded }
/** A newer version of the site went up since this page was opened, so its files are gone. Opens the page again, once. */
const again = (error: unknown): Promise<never> => {
  const last = Number(window.sessionStorage.getItem('tw.reloaded') ?? 0)
  if (!window.navigator.onLine || Date.now() - last < 60000) throw error
  window.sessionStorage.setItem('tw.reloaded', String(Date.now()))
  window.location.reload()
  return new Promise(() => {})
}
export const fetchTravel = () => import('./TravelSection').catch(again)
/** Fetches them ahead of drawing, so a page that already shows its words never falls back to "Loading". */
export const loadTravel = () => fetchTravel().then((module) => setTravel(module.default))
/** The travel pages, once they are in */
export const readyTravel = () => section
