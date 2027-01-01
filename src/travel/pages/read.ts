/* Turns the trip files into what the site-wide travel pages show. Pages never touch a trip file directly. */
import { bare, bits, rows, type Activity, type Known, type Meal, type Photo, type Row, type Trip as TripFile } from '../trip-model.ts'

/** The five big kinds. They hold for any trip, so this list should hardly ever change. */
export type Kind = 'places' | 'food' | 'outdoors' | 'sights' | 'fun'
/** What sits inside them: the word in the note. One shows only once a trip has it. "area" comes from the Places list in the note. */
export type Sub = Meal | Activity | 'stay' | 'area'
export type { Photo }
export type Thing = {
  id: string; name: string; kind: Kind; sub: Sub; place: string; trip: string; tripName: string; href: string
  /** the state or country it's in: the trip's own, unless its area says another. With no place, the trip */
  region: string
  /** the word for something that's a plan, in drafts and on a trip that shows its plans */
  sure?: string
  line?: string; rank?: number; photo?: Photo; price?: string; words: string
}
export type Place = { id: string; name: string; trip: string; tripName: string; region: string; href: string; things: { id: string; name: string; href: string; rank?: number }[] }
export type Day = { n: number; title: string; href: string; photo?: Photo; words: string }
export type Trip = {
  id: string; name: string; short: string; start: string; end: string; line: string
  at: [number, number]; href: string; cover?: Photo; days: Day[]; things: Thing[]
  /** areas with something in them, best first */
  places: Place[]
  /** parts of days, sub-pages and stays, for search */
  parts: { id: string; name: string; under: string; href: string; words: string }[]
}

type SubKind = { id: Sub; word: string; path: string }
const subs = (...list: [Sub, string][]): SubKind[] => list.map(([id, word]) => ({ id, word, path: word.toLowerCase().replace(/ /g, '-') }))
export const kinds: { id: Kind; word: string; path: string; many: string; subs: SubKind[] }[] = [
  { id: 'places', word: 'Places', path: 'places', many: 'places', subs: subs(['area', 'Towns and areas'], ['stay', 'Where we slept']) },
  { id: 'food', word: 'Food', path: 'food', many: 'foods', subs: subs(['breakfast', 'Breakfast'], ['lunch', 'Lunch'], ['dinner', 'Dinner'], ['snack', 'Snacks'], ['drinks', 'Drinks'], ['food', 'More food']) },
  { id: 'outdoors', word: 'Outdoors', path: 'outdoors', many: 'things outdoors', subs: subs(['hike', 'Hikes'], ['beach', 'Beaches'], ['water', 'Water'], ['wildlife', 'Wildlife']) },
  { id: 'sights', word: 'Sights', path: 'sights', many: 'sights', subs: subs(['view', 'Views'], ['landmark', 'Landmarks'], ['museum', 'Museums'], ['garden', 'Parks and gardens'], ['drive', 'Drives and rides'], ['sight', 'More sights']) },
  { id: 'fun', word: 'Fun', path: 'fun', many: 'fun things', subs: subs(['show', 'Shows and music'], ['event', 'Events'], ['game', 'Games'], ['shop', 'Shops']) },
]
/* a walk around a town belongs with the towns */
const home = (id: Sub): Sub => (id === 'town' ? 'area' : id)
export const kindOf = (id: Sub): Kind => kinds.find((kind) => kind.subs.some((sub) => sub.id === home(id)))!.id
export const subWord = (id: Sub) => (id === 'town' ? 'Towns' : kinds.flatMap((kind) => kind.subs).find((sub) => sub.id === id)!.word)

export const base = '/travel'

/** "New River Gorge, West Virginia" in the Places list is an area outside the trip's own state or country. */
const apart = (name = ''): [string, string | undefined] => { const [spot, ...more] = name.split(', '); return [spot, more.join(', ') || undefined] }
/** A public trip is all "yes", so only a draft says these, and a trip that shows its plans. */
const unsure: Partial<Record<Known, string>> = { noted: 'your last plan', planned: 'plan only' }

/** So a search for Tuesday or December 15 finds its day */
const dayWords = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' }).replace(',', '')

/** `trip` comes in already stripped of gaps and leads, unless this is a draft view. */
export function readTrip(trip: TripFile): Trip {
  const named = trip.place === trip.title, state = (area: string) => apart(area)[1] ?? (named ? apart(area)[0] : trip.place.split(',')[0])
  const href = `${base}/${trip.id}`
  const mid = (i: 0 | 1) => trip.areas.reduce((sum, area) => sum + area.at[i], 0) / Math.max(1, trip.areas.length)
  const subOf = (row: Row): Sub | undefined => (row.kind === 'meal' ? row.meal : row.kind === 'activity' ? row.activity : row.kind === 'stay' ? 'stay' : undefined)
  /* a maybe stays on its own trip's draft, never on a list across trips */
  const all = rows(trip).filter((row) => row.known !== 'slot' && row.known !== 'lead')
  const things = all.flatMap((row): Thing[] => {
    const sub = subOf(row)
    if (!sub) return []
    const kind = kindOf(sub)
    const place = [row.at && row.name.includes(row.at.name) ? undefined : row.at?.name, apart(row.area?.name)[0]].filter((x, i, a) => x && !(i && a[0]?.includes(x)))
    return [{
      id: `${trip.id}/${row.id}`, name: sub === 'stay' ? row.at?.name ?? row.name : row.name, kind, sub: home(sub), place: place.join(', ') || `Day ${row.day.n}`, trip: trip.id, tripName: trip.place.split(',')[0], href: `${href}/${row.id}`,
      region: !row.area ? (named ? trip.title : `${trip.place.split(',')[0]} trip`) : state(row.area.name), sure: unsure[row.known],
      line: row.line, rank: row.rank, photo: row.photos?.[0], price: row.price,
      words: [row.dish, row.meal, row.kind === 'stay' && 'hotel stay slept', row.kind === 'meal' && 'where to eat food restaurant', row.segment.name, row.area?.name, trip.title, trip.place, row.line].filter(Boolean).join(' '),
    }]
  })
  const days = trip.days.map((day) => ({
    n: day.n, title: day.open || !day.segments.length ? '' : day.title, href: `${href}#day-${day.n}`, words: `${dayWords(day.date)} ${bare(day.story)}`,
    photo: day.photos?.[0] ?? day.segments.flatMap((segment) => segment.things).find((thing) => thing.photos?.length)?.photos?.[0],
  }))
  const town = trip.place.split(',')[0]
  const places = trip.areas.flatMap((area): Place[] => {
    const here = all.filter((row) => row.area?.id === area.id && row.kind !== 'travel').sort((a, b) => (a.rank ?? 1e6 + a.n) - (b.rank ?? 1e6 + b.n))
    return here.length ? [{ id: `${trip.id}/${area.id}`, name: apart(area.name)[0], trip: trip.id, tripName: town, region: state(area.name), href: `${href}/${here[0].id}`, things: here.map((row) => ({ id: row.id, name: row.name, href: `${href}/${row.id}`, rank: row.rank })) }] : []
  }).sort((a, b) => (a.things[0].rank ?? 1e6) - (b.things[0].rank ?? 1e6))
  /* the line in the list of bookings that starts with one of these */
  const told = (ids: string[]) => bare((trip.planning?.story ?? '').split('\n').find((line) => line.startsWith('- ') && ids.includes(bits(line).find((bit) => bit.id)?.id ?? '')))
  const parts = [
    ...trip.pages.map((page) => ({ id: page.id, name: page.title, under: `${town}, its own page`, href: `${href}/${page.id}`, words: `${page.line} ${page.tips.filter((tip) => tip.known !== 'slot').map((tip) => `${tip.t} ${tip.d}`).join(' ')}` })),
    ...(trip.planning ? (trip.bookings ?? []).map((booking) => ({ id: booking.id, name: booking.name, under: `${town}, booked ahead`, href: `${href}#${booking.id}`, words: `booking booked reservation price cost ${told(booking.items)}` })) : []),
    ...(trip.planning ? [{ id: trip.planning.id, name: trip.planning.title, under: town, href: `${href}#${trip.planning.id}`, words: `how much price cost total ${bare((trip.planning.story ?? '').split('\n').filter((line) => !line.startsWith('- ')).join('\n'))}` }] : []),
    ...trip.days.flatMap((day) => day.segments.filter((part) => part.known !== 'slot').map((part) => ({ id: part.id, name: part.name, under: `${town}, day ${day.n}`, href: `${href}#${part.id}`, words: part.line ?? '' }))),
  ]
  return { id: trip.id, name: trip.title, short: town, start: trip.start, end: trip.end, line: trip.line, at: [mid(0), mid(1)], href, cover: trip.cover, days, things, places, parts }
}

export type Travel = {
  trips: Trip[]
  /** Kinds that have at least one entry, in menu order. Empty kinds never show. */
  shown: typeof kinds
  /** Best first, all of a kind or one part of it. `ranked` is how many at the top have a real place in the order. */
  list: (kind: Kind, sub?: Sub) => { things: Thing[]; ranked: number }
  all: Thing[]
  places: Place[]
}

/** `favorites` is the order across trips, best first. Anything not in it follows, by its rank in its own trip. */
export function gather(files: TripFile[], favorites: Partial<Record<Kind, string[]>> = {}): Travel {
  const newest = files.map(readTrip).sort((a, b) => b.start.localeCompare(a.start))
  /* the areas from each note's Places list stand first among the places */
  const areas = newest.flatMap((trip) => trip.places.map((place): Thing => ({ id: place.id, name: place.name, kind: 'places', sub: 'area', place: '', trip: place.trip, tripName: place.tripName, region: place.region, href: place.href, line: place.things.slice(0, 3).map((thing) => thing.name).join(', '), words: '' })))
  const all = [...areas, ...newest.flatMap((trip) => trip.things)]
  const list = (kind: Kind, sub?: Sub) => {
    const order = favorites[kind] ?? []
    const place = (thing: Thing) => {
      const i = order.indexOf(thing.id)
      return i >= 0 ? i : 1000 + (thing.rank ?? 1000000)
    }
    const things = all.filter((thing) => thing.kind === kind && (!sub || thing.sub === sub)).sort((a, b) => place(a) - place(b))
    return { things, ranked: things.filter((thing) => place(thing) < 100000).length }
  }
  return { trips: newest, shown: kinds.filter((kind) => all.some((thing) => thing.kind === kind.id)), list, all, places: newest.flatMap((trip) => trip.places) }
}

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const monthYear = (iso: string) => `${months[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`
export const dayCount = (trip: Trip) => Math.round((Date.parse(trip.end) - Date.parse(trip.start)) / 86400000) + 1

const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036fʻʼ‘’'`]/g, '').toLowerCase()
function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return row[b.length]
}
/** Every word must match somewhere. If nothing does, allow a small typo in the name or place. */
export function find<T extends { name: string; text: string }>(rows: T[], query: string): T[] {
  const words = plain(query).split(/\s+/).filter(Boolean)
  if (!words.length) return rows
  const hay = rows.map((row) => ({ row, name: plain(row.name), text: plain(`${row.name} ${row.text}`) }))
  const exact = hay.filter((h) => words.every((word) => h.text.includes(word)))
  if (exact.length) return exact.sort((a, b) => Number(b.name.includes(words[0])) - Number(a.name.includes(words[0]))).map((h) => h.row)
  const close = (word: string, text: string) => word.length > 2 && text.split(/[^a-z0-9]+/).some((t) => t.length > 2 && distance(t, word) <= (word.length > 5 ? 2 : 1))
  return hay.filter((h) => words.every((word) => close(word, h.text))).map((h) => h.row)
}
