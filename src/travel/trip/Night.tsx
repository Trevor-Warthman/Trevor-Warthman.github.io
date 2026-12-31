import type { Day } from "../trip-model"
import { Icon, useTrip } from "./ctx"
import "./night.css"

type Look = { /** the days it matters for */ days: number[]; name: string; /** whose page it is */ who: string; href: string }
const files = import.meta.glob<Look[]>("./nights/*.json", { eager: true, import: "default" })
/** Official pages with today’s roads, surf and weather, under that day's stops */
export function Night({ d }: { d: Day }) {
  const { trip } = useTrip(), L = (files[`./nights/${trip.id}.json`] ?? []).filter(l => l.days.includes(d.n))
  return L.length ? <div className="mt-night"><h3>Roads, surf and weather now</h3><ul>{L.map(l => <li key={l.href}><a href={l.href} target="_blank" rel="noopener" title={l.who}>{l.name}<Icon n="out" /></a></li>)}</ul></div> : null
}
