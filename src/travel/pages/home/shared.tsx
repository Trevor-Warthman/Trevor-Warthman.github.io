import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { SiteLink } from '../../../router'
import { base, type Kind, type Photo, type Sub, type Thing, type Travel } from '../read'

export type HomeProps = { travel: Travel }
/** State that is still there after Back: written into this page's place in the history as a link is followed. */
export function useKept<T>(key: string, start: T) {
  const [value, setValue] = useState<T>(() => (window.history.state?.[key] as T | undefined) ?? start), now = useRef(value)
  useEffect(() => { now.current = value }, [value])
  useEffect(() => {
    const keep = () => { try { window.history.replaceState({ ...window.history.state, [key]: now.current }, '') } catch { /* not kept */ } }
    window.addEventListener('click', keep, true)
    return () => window.removeEventListener('click', keep, true)
  }, [key])
  return [value, setValue] as const
}

export type Pic = { src: string; alt: string }
export type Item = { id: string; name: string; under: string; /** the word for a plan, when it says so */ sure?: string; trip: string; line?: string; href: string; pic?: Pic; rank?: number }
/** One smaller kind inside a big one, like Beaches inside Outdoors. */
export type Part = { id: Sub; word: string; href: string; color: string; items: Item[] }
export type Group = { id: Kind; word: string; href: string; color: string; count: number; parts: Part[] }

/* The colors of the Maui map. The four outdoor ones keep the four they had; the rest sit close to their big kind's own. */
export const colors: Record<Kind, string> = { places: '#2fa9cc', food: '#e8703a', outdoors: '#86aa28', sights: '#a878ea', fun: '#e8628f' }
export const own: Partial<Record<Sub, string>> = {
  hike: '#86aa28', beach: '#d9a441', water: '#4f8ff0', wildlife: '#1fae8c',
  area: '#2fa9cc', stay: '#6fc3dd', breakfast: '#f2a06f', lunch: '#e8703a', dinner: '#ee8a55', snack: '#f4b48c', drinks: '#f2a06f',
  view: '#a878ea', landmark: '#bd97f0', museum: '#d0b3f5', garden: '#b388ec', drive: '#c5a4f2', sight: '#d0b3f5',
  show: '#e8628f', event: '#ee86a9', game: '#f3a6c0', shop: '#eb749c',
}
/* "Town Beach, North shore" is just "North shore" here; a thing with no place says nothing */
const area = (place: string) => /^Day \d+$/.test(place) ? '' : place.split(', ').at(-1)!
/* the area, then the trip, unless one already says the other */
const where = (thing: Thing) => { const spot = area(thing.place); return [spot && !thing.region.startsWith(spot) && !spot.startsWith(thing.region) && spot !== title(thing) ? spot : '', thing.name === thing.region ? '' : thing.region].filter(Boolean).join(', ') }
/* "Dinner at The Corner Cafe" is The Corner Cafe here, so somewhere we ate twice is listed once */
const title = (thing: Thing) => { const short = thing.kind === 'food' ? thing.name.replace(/^(Breakfast|Brunch|Lunch|Dinner|Snack|Coffee) at (?!an? )/, '') : thing.name; return short[0].toUpperCase() + short.slice(1) }
/* time at the hotel, errands and quick breaks go last, never at the top of a list */
const minor = (thing: Thing) => thing.sub === 'stay' ? 0 : /\b(hotel|resort|pool)\b/i.test(thing.name) ? 2 : Number(/\b(hotel|resort|lodge)\b/i.test(thing.place) || /\brun$|^Break at|^Walked around|\bstore$/i.test(thing.name) || /^an? |\bat an? |^(Breakfast|Brunch|Lunch|Dinner|Coffee)$/i.test(thing.name) || /\bairport\b/i.test(thing.line ?? ''))
/* lines that lean on the rest of the trip make no sense on their own here */
const aside = /\b(the lodge|the hotel|airport|home)\b/i
const real = (photo?: Photo): Pic | undefined => photo && { src: photo.small ?? photo.src, alt: photo.alt }

/* Malta, in Malta, says how much is there instead */
const some = (travel: Travel, thing: Thing) => { const n = travel.places.find((place) => place.id === thing.id)?.things.length ?? 0; return n ? `${n} ${n === 1 ? 'thing' : 'things'}` : '' }

/** Everything the home page lists: the big kinds, and inside each one the smaller kinds that some trip has. Ranked first, then those with a picture, then those we wrote a line about. */
export function groups(travel: Travel): Group[] {
  return travel.shown.map((kind): Group => {
    const href = `${base}/${kind.path}`
    const parts = kind.subs.flatMap((sub): Part[] => {
      const { things, ranked } = travel.list(kind.id, sub.id)
      if (!things.length) return []
      const last = new Map(things.map((thing) => [thing.id, minor(thing)]))
      const items = things.filter((thing, i) => things.findIndex((x) => title(x) === title(thing) && (x.trip === thing.trip || (where(x) === where(thing) && sub.id !== 'area'))) === i).map((thing): Item => ({
        id: thing.id, name: title(thing), under: where(thing) || (sub.id === 'area' ? some(travel, thing) : ''), sure: thing.sure, trip: thing.tripName, line: aside.test(thing.line ?? '') ? undefined : thing.line, href: thing.href,
        pic: real(thing.photo), rank: things.indexOf(thing) < ranked ? things.indexOf(thing) + 1 : undefined,
      }))
      const rest = items.filter((item) => !item.rank).sort((a, b) => last.get(a.id)! - last.get(b.id)! || Number(!a.pic) - Number(!b.pic) || (sub.id === 'area' ? 0 : Number(!a.line) - Number(!b.line)))
      return [{ id: sub.id, word: sub.word, href: items.length === 1 ? items[0].href : `${href}#${sub.path}`, color: own[sub.id] ?? colors[kind.id], items: [...items.filter((item) => item.rank), ...mixed(rest)] }]
    })
    return { id: kind.id, word: kind.word, href, color: colors[kind.id], count: parts.reduce((sum, part) => sum + part.items.length, 0), parts }
  })
}

/** With several trips, take one from each in turn, so no list opens with a single trip. */
function mixed<T extends { id: string }>(items: T[]): T[] {
  const trips = [...new Set(items.map((item) => item.id.split('/')[0]))].map((trip) => items.filter((item) => item.id.startsWith(`${trip}/`)))
  return Array.from({ length: Math.max(0, ...trips.map((own) => own.length)) }, (_, i) => trips.flatMap((own) => own[i] ?? [])).flat()
}

/** A photo with its bar of color under it, holding the name of what's in it. */
export const Shot = ({ item, color, eager }: { item: Item; color: string; eager?: boolean }) => <SiteLink className="hx-shot" href={item.href} style={{ '--c': color } as CSSProperties}><span><img src={item.pic!.src} alt={item.pic!.alt} loading={eager ? undefined : 'lazy'} /></span><b>{item.name}<small>{item.under}</small></b></SiteLink>
/** One entry: its name, and under it where that was. */
export const Entry = ({ item }: { item: Item }) => <SiteLink className="hx-in" href={item.href}><b>{item.rank ? `${item.rank}. ` : ''}{item.name}</b>{item.under || item.sure ? <span>{item.under}{item.sure ? <>{' '}<em className="tv-sure">{item.sure}</em></> : null}</span> : null}</SiteLink>
export const Mark = ({ open }: { open: boolean }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d={open ? 'M5 12h14' : 'M12 5v14M5 12h14'} /></svg>
const Arrow = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
export const Go = ({ href, children }: { href: string; children: ReactNode }) => <SiteLink className="hx-go" href={href}>{children}<Arrow /></SiteLink>
export const Find = () => <SiteLink className="hx-find" href={`${base}/search`}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></svg>Search</SiteLink>
