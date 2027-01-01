import { Icon, useTrip } from "./ctx"
import "./night.css"

type Look = { /** the days it matters for */ days: number[]; name: string; /** whose page it is */ who: string; href: string }
const files = import.meta.glob<Look[]>("./nights/*.json", { eager: true, import: "default" })
/** Official pages with today’s roads, surf and weather, once */
export function Night() {
  const { trip } = useTrip(), L = files[`./nights/${trip.id}.json`] ?? []
  return L.length ? <section className="mt-night"><h2>Conditions now</h2><ul>{L.map(l => <li key={l.href}><a href={l.href} target="_blank" rel="noopener" title={l.who}>{l.name}<Icon n="out" /></a></li>)}</ul></section> : null
}
