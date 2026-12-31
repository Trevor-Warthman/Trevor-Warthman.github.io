// stops.json beside a trip's note holds what each stop's own page shows beyond its line in the note. Optional. Runs at build time only.
//   stops   by thing id: did, trail, ate, bought, paid, posted, know, address, maps, links
// Only the fields named here are ever read, so nothing else in the file can reach a page.
import type { LngLat, Link, StopInfo, Trail, Trip } from './trip-model.ts'

type Raw = Record<string, unknown>
const text = (x: unknown) => (typeof x === 'string' && x.trim() ? x.trim().replace(/(?<=[\p{L}\p{N}.])'/gu, '’') : undefined)
const num = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : undefined)
const list = (x: unknown) => (Array.isArray(x) ? (x as Raw[]).filter((y) => y && typeof y === 'object') : [])
const link = (x: unknown): Link | undefined => { const { label, href } = (x ?? {}) as Raw; return text(label) && /^https:\/\//.test(String(href ?? '')) ? { label: text(label)!, href: String(href) } : undefined }
/** Leaves out what isn't there, so an empty field shows nothing. */
const full = <T extends object>(x: T): T => Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined && !(Array.isArray(v) && !v.length))) as T
const lines = (x: unknown): LngLat[][] | undefined => {
  const l = (Array.isArray(x) ? x : []).map((line) => (Array.isArray(line) ? line : []).filter((p): p is LngLat => Array.isArray(p) && p.length === 2 && p.every((n) => typeof n === 'number')).map(([a, b]): LngLat => [+a.toFixed(5), +b.toFixed(5)])).filter((line) => line.length > 1)
  return l.length ? l : undefined
}
const spot = (x: unknown): LngLat | undefined => (Array.isArray(x) && x.length === 2 && x.every((n) => typeof n === 'number') ? [x[0], x[1]] : undefined)
const climb = (x: unknown): Trail['heights'] => { const h = (x ?? {}) as Raw, feet = Array.isArray(h.feet) ? h.feet.filter((n): n is number => typeof n === 'number').map(Math.round) : []; return num(h.miles) && feet.length > 5 ? { miles: num(h.miles)!, feet } : undefined }
const trail = (x: unknown): Trail | undefined => {
  const t = (x ?? {}) as Raw, source = link(t.source), way = lines(t.lines)
  // numbers without a source are nobody's numbers
  if (!source && !way) return undefined
  return full({ name: text(t.name), ...(source ? { miles: num(t.miles), climbFeet: num(t.climbFeet), minutes: num(t.minutes), timeText: text(t.timeText), shape: text(t.shape), level: text(t.level), source } : {}), part: t.walked === 'part' || t.part === true || undefined, note: text(t.note), lines: way, start: spot(t.start), end: spot(t.end), startName: text(t.startName), endName: text(t.endName), marks: list(t.marks).flatMap((m) => (text(m.name) && spot(m.at) ? [{ name: text(m.name)!, at: spot(m.at)! }] : [])), heights: climb(t.heights) })
}
const stuff = (x: unknown) => list(x).flatMap((y) => (text(y.what) ? [full({ what: text(y.what)!, note: text(y.note), usd: num(y.usd) })] : []))

/** The public part of one stop. Reads its own result too, because the file goes through here once on its way into the repo and again in the build. */
export function publicInfo(raw: Raw): StopInfo {
  const paid = (raw.paid ?? {}) as Raw
  return full({
    did: text(raw.did), trail: trail(raw.trail), ate: stuff(raw.ate), bought: stuff(raw.bought),
    paid: num(paid.usd) !== undefined ? full({ usd: num(paid.usd)!, for: text(paid.for), about: paid.about === true || undefined }) : undefined,
    posted: list(raw.posted).flatMap((y) => (text(y.what) && num(y.usd) !== undefined ? [full({ what: text(y.what)!, usd: num(y.usd)!, for: text(y.for) })] : [])),
    know: list(raw.know).flatMap((y) => (text(y.label) && text(y.text) ? [{ label: text(y.label)!, text: text(y.text)! }] : [])),
    address: text(raw.address), maps: text(raw.maps), links: list(raw.links).flatMap((y) => link(y) ?? []),
    // no road goes there, or nobody knows the exact spot
    noDrive: raw.noDrive === true || undefined,
  })
}
export type Details = { checked?: string; stops: Record<string, StopInfo> }
/** The public part of the file, for the things in `ids`. */
export function publicDetails(raw: Raw, ids?: Set<string>): Details {
  return full({ checked: text(raw.checked), stops: Object.fromEntries(Object.entries((raw.stops ?? {}) as Record<string, Raw>).filter(([id]) => !ids || ids.has(id)).map(([id, x]) => [id, publicInfo(x)] as const).filter(([, x]) => Object.keys(x).length)) })
}
/** Adds them to the trip. A stop the trip doesn't have is left out by itself. */
export function addDetails(trip: Trip, raw: Raw) {
  const ids = new Set(trip.days.flatMap((day) => day.segments.flatMap((part) => part.things.map((thing) => thing.id)))), { stops, checked } = publicDetails(raw, ids)
  trip.details = stops
  if (checked) trip.detailsOn = checked
}
