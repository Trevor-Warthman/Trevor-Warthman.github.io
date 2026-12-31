// A day's stops as Google Maps directions. No key, no account: https://developers.google.com/maps/documentation/urls/get-started
import type { Day, LngLat, Row, Stop, Trip } from "../trip-model.ts"

/** Straight-line miles, only to tell "same spot" and "across the street" from a drive */
const miles = (a: LngLat, b: LngLat) => { const r = Math.PI / 180, x = (b[0] - a[0]) * r * Math.cos((a[1] + b[1]) / 2 * r), y = (b[1] - a[1]) * r; return Math.hypot(x, y) * 3959 }
/** A phone's browser takes three stops on the way and one at the end. The app takes more, but nobody can tell which one a friend has. */
const most = 4
export type Leg = { href: string; to: Stop[] }

/** Where the car goes that day, in order. Leaves out boats and flights, the same spot twice, a rough pin with no name, and strolls near the hotel at the start or the end */
export function carStops(trip: Trip, rows: Row[], d: Day, keep: (r: Row) => boolean = () => true): Stop[] {
  const S = new Map(trip.stops.map(s => [s.id, s])), before = S.get(trip.days.find(x => x.n === d.n - 1)?.sleep ?? ""), bed = S.get(d.sleep ?? "")
  const all = rows.filter(r => r.day.n === d.n && r.at && keep(r) && !(d.n === 1 && r.kind === "travel") /* the plane lands there */ && !/boat|flight/.test(r.segment.route ?? r.segment.id) && !(r.at.rough && !r.at.maps)).map(r => r.at!)
  if (bed) all.push(bed)
  const out: Stop[] = []
  for (const s of all) { const last = out[out.length - 1] ?? before; if (last && miles(last.at, s.at) < (last === before && !out.length ? 1 : .15)) continue; out.push(s) }
  const home = bed ? out.findIndex((s, i) => s.id === bed.id && out.slice(i).every(x => miles(x.at, bed.at) < 1)) : -1
  return home >= 0 ? out.slice(0, home + 1) : out
}
/** One link, or a few when the day has more stops than a phone takes in one. Each starts from wherever you are. */
export function legs(trip: Trip, stops: Stop[]): Leg[] {
  if (!stops.length) return []
  const place = trip.place.split(",")[0].normalize("NFD").replace(/[\u0300-\u036f]/g, ""), n = Math.ceil(stops.length / most), out: Leg[] = []
  const word = (s: Stop) => s.maps ? (s.maps.includes(place) ? s.maps : `${s.maps}, ${place}`) : `${s.at[1]},${s.at[0]}`
  for (let i = 0, at = 0; i < n; i++) {
    const size = Math.ceil((stops.length - at) / (n - i)), to = stops.slice(at, at + size); at += size
    const way = to.slice(0, -1).map(word).join("|")
    out.push({ to, href: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(word(to[to.length - 1]))}${way ? `&waypoints=${encodeURIComponent(way)}` : ""}&travelmode=driving` })
  }
  return out
}
