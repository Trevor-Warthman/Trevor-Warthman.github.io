// bookings.json beside a trip's note ties the post's list of bookings to the trip, and holds what's worth knowing about each stay. Optional. Runs at build time only.
//   bookings    id, name, items (ids of things or parts it was for), the days it was used, when, how and for how much it was booked. Its words are the line in article.md that links to one of its items
//   stays       one per hotel: what it had, what we did from there, the fees its page listed
//   favorites   ids of the best things, no order. Only used until the trip has a real ranking
// Only the fields named here are ever read, so nothing else in the file can reach a page.
import type { Booking, Link, Paid, Price, StayInfo, Trip } from './trip-model.ts'

type Raw = Record<string, unknown>
const text = (x: unknown) => (typeof x === 'string' && x ? x : undefined)
const texts = (x: unknown) => (Array.isArray(x) ? x.filter((y): y is string => typeof y === 'string') : [])
const list = (x: unknown) => (Array.isArray(x) ? (x as Raw[]) : [])
const link = (x: unknown): Link | undefined => { const { label, href } = (x ?? {}) as Raw; return text(label) && /^https:\/\//.test(text(href) ?? '') ? { label: label as string, href: href as string } : undefined }
/** Leaves out what isn't there, so an empty field shows nothing. */
const full = <T extends object>(x: T): T => Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined)) as T
const paid = (x: unknown): Paid | undefined => { const p = (x ?? {}) as Raw; return typeof p.usd === 'number' ? full({ usd: p.usd, for: text(p.for), about: p.about === true || undefined }) : undefined }
const price = (x: Raw): Price[] => (typeof x.usd === 'number' && text(x.what) ? [{ what: x.what as string, usd: x.usd }] : [])

export type Plan = { checked?: string; bookings: Booking[]; stays: StayInfo[]; favorites: string[] }

/** The public part of the file. */
export function publicPlan(raw: Raw): Plan {
  return full({
    checked: text(raw.checked),
    bookings: list(raw.bookings).map((x): Booking => full({ id: text(x.id) ?? '', name: text(x.name) ?? '', items: texts(x.items), days: Array.isArray(x.days) ? x.days.filter((n): n is number => typeof n === 'number') : [], go: link(x.go), late: text(x.late), ...(list(x.release).length ? { release: list(x.release).flatMap((r) => (typeof r.days === 'number' ? [full({ days: r.days, at: text(r.at) })] : [])) } : {}), date: text(x.date ?? (x.booked as Raw | undefined)?.date), time: text(x.time ?? (x.booked as Raw | undefined)?.time), how: text(x.how), line: text(x.line), cancel: text(x.cancel), paid: paid(x.paid), posted: paid(x.paid) ? [] : list(x.posted).flatMap(price) })),
    stays: list(raw.stays).map((x): StayInfo => full({ id: text(x.id) ?? '', checkIn: text(x.checkIn), checkOut: text(x.checkOut), line: text(x.line), note: text(x.note), room: text(x.room), has: texts(x.has), from: texts(x.from), fees: list(x.fees).flatMap(price), link: link(x.link) })),
    favorites: texts(raw.favorites),
  })
}

/** Adds them to the trip. Mistakes in ids come from check(). */
export function addPlan(trip: Trip, raw: Raw) {
  const plan = publicPlan(raw)
  trip.bookings = plan.bookings
  trip.stays = plan.stays
  trip.favorites = plan.favorites
  if (plan.checked) trip.pricesOn = plan.checked
}
