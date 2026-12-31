// How long it takes by car from one stop to the next. The numbers are in roads/<trip id>.json, by stop id, so a stop that moves or goes takes its number with it.
import type { Day, LngLat, Row, Trip } from "../trip-model.ts"

export type Roads = { /** the day they were read, "2026-12-31" */ read: string; /** stops reached on foot from the car */ walk?: string[]; /** "from>to": minutes, miles */ legs: Record<string, number[]> }
export type Leg = { min: number; miles: number }
export type DayRoads = { /** by thing id: the drive that ends there */ to: Map<string, Leg>; /** back to where we slept, when that isn't a line of its own */ home?: Leg; /** only when every drive of the day is known */ all?: Leg }

const straight = (a: LngLat, b: LngLat) => { const r = Math.PI / 180, x = (b[0] - a[0]) * r * Math.cos((a[1] + b[1]) / 2 * r), y = (b[1] - a[1]) * r; return Math.hypot(x, y) * 3959 }
/** Follows the car through a day: from the last bed, stop by stop, to the next bed */
export function dayRoads(trip: Trip, rows: Row[], d: Day, roads?: Roads): DayRoads {
  const to = new Map<string, Leg>()
  if (!roads) return { to }
  const place = new Map(trip.stops.map(s => [s.id, s])), leg = (a: string, b: string): Leg | undefined => { const l = roads.legs[`${a}>${b}`]; return l && { min: l[0], miles: l[1] } }
  let car = trip.days.find(x => x.n === d.n - 1)?.sleep, whole = true
  for (const r of rows.filter(r => r.day.n === d.n && r.stop && r.at && r.known !== "slot" && r.segment.route !== "boat")) {
    const id = r.stop!
    if (id === car) continue
    const l = car ? leg(car, id) : undefined
    if (l) { to.set(r.id, l); car = id; continue }
    if (!car) { car = id; continue }
    const was = place.get(car)
    if (roads.walk?.includes(`${car}>${id}`) || r.at!.rough || (was && straight(was.at, r.at!.at) < .35)) continue // on foot, or a place that's only roughly known
    whole = false; car = id
  }
  const bed = d.sleep && car && car !== d.sleep ? place.get(d.sleep) : undefined, home = bed ? leg(car!, bed.id) : undefined, last = place.get(car ?? "")
  if (bed && last && !home && straight(last.at, bed.at) >= .35) whole = false
  const L = [...to.values(), ...(home ? [home] : [])]
  const min = L.reduce((s, l) => s + l.min, 0)
  return { to, home, all: whole && L.length > 1 && min >= 10 ? { min, miles: L.reduce((s, l) => s + l.miles, 0) } : undefined }
}
const near = (n: number, to: number) => Math.round(n / to) * to
/** "35 min", "1 hr 45 min". Under ten minutes as read, above that to the nearest five */
export function minutes(n: number, step = n < 10 ? 1 : 5) { const m = Math.max(1, near(n, step)), h = Math.floor(m / 60); return [h && `${h} hr`, m % 60 && `${m % 60} min`].filter(Boolean).join(" ") }
export const miles = (n: number) => { const m = n < 3 ? near(n * 10, 1) / 10 : Math.round(n); return `${m} ${m === 1 ? "mile" : "miles"}` }
export const say = (l: Leg, step?: number) => `${minutes(l.min, step)}, ${miles(l.miles)}`
