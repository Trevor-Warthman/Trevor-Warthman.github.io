// What stands on the picture of each travel page when its link is shared. share/draw.mjs draws them into public/share/, as card-<page>.jpg, and static-pages.mjs uses one only while it still says what the page says.
import { favorites } from '../src/travel/pages/favorites.ts'
import { gather, kinds } from '../src/travel/pages/read.ts'
import { activities, meals, rows } from '../src/travel/trip-model.ts'

const plain = (name) => name.replace(/^(Breakfast|Brunch|Lunch|Dinner|Snack|Coffee) at (?!an? )/, '')
/* hotels, errands and quick breaks say little about a trip */
const small = (name) => /\b(hotel|resort|pool|lodge|airport|safeway|store|break)\b|\b(run|again)$|^(walked around|checked|picked up|flew|fly|landed|drove (back|to|home))/i.test(name)
const pick = (names, n = 5) => { const all = [...new Set(names.map(plain))].filter((name) => name.length < 34); return [...all.filter((name) => !small(name)), ...all.filter(small)].slice(0, n) }
/* one from each trip in turn */
const mixed = (things) => { const trips = [...new Set(things.map((thing) => thing.trip))].map((id) => things.filter((thing) => thing.trip === id && !small(thing.name))); return Array.from({ length: Math.max(0, ...trips.map((own) => own.length)) }, (_, i) => trips.flatMap((own) => own[i] ?? [])).flat().map((thing) => thing.name) }
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const day = (iso) => { const [, m, d] = iso.split('-').map(Number); return `${months[m - 1]} ${d}` }

/** One card for each page: { path, look: 'globe' | 'map' | 'list' | 'stop', word, line, names, trip, parts, thing } */
export function shareCards(trips, pages) {
  const travel = gather(trips, favorites)
  const cards = pages.map(({ path, title, description, trip: id }) => {
    const trip = trips.find((one) => one.id === id), rest = path.split('/').slice(trip ? 3 : 2).join('/')
    if (!trip) {
      const kind = kinds.find((one) => one.path === rest)
      if (!kind) return { path, look: 'globe', word: rest ? title : 'Our travels', line: `${trips.length} trips`, names: [] }
      return { path, look: 'list', kind: kind.id, word: kind.word, line: 'From our travels', names: kind.id === 'places' ? pick(mixed(travel.places.map((place) => ({ ...place, name: place.name.split(',')[0] })))) : pick(mixed(travel.list(kind.id).things)) }
    }
    const place = trip.place.split(',')[0], list = rows(trip).filter((row) => row.known !== 'lead')
    if (rest === 'food') return { path, look: 'list', kind: 'food', word: 'Food', line: place, names: pick(meals(list).map((row) => row.name)) }
    if (rest === 'activities') return { path, look: 'list', kind: 'outdoors', word: 'What we did', line: place, names: pick(activities(list).map((row) => row.name)) }
    if (rest === 'ranked') return { path, look: 'list', kind: 'sights', word: 'Ranked', line: place, names: list.filter((row) => row.rank).sort((a, b) => a.rank - b.rank).slice(0, 5).map((row) => plain(row.name)) }
    const page = trip.pages.find((one) => one.id === rest)
    if (page) return { path, look: 'map', word: page.title, line: page.line || description, names: [], trip: id, parts: page.segments }
    if (rest === 'stays') return { path, look: 'list', kind: 'places', word: 'Where we slept', line: place, names: [...new Set((trip.stays ?? []).map((stay) => stay.name))].slice(0, 5) }
    const row = list.find((one) => one.id === rest)
    if (row) return { path, look: 'stop', word: row.name, line: `Day ${row.day.n}, ${trip.title}`, names: [], trip: id, thing: row.id, parts: [row.segment.id] }
    if (rest) return { path, look: 'map', word: title, line: place, names: [], trip: id }
    return { path, look: 'map', word: trip.title, line: `${trip.days.length} days, ${day(trip.start)} to ${day(trip.end)}, ${trip.end.slice(0, 4)}`, names: [], trip: id }
  })
  /* a list of one or two is thin: its trip's map, or the globe, says more */
  return cards.map((card) => { if (card.look !== 'list' || card.names.length > 2) return card; const { title, trip } = pages.find((page) => page.path === card.path); return trip ? { path: card.path, look: 'map', word: title, line: '', names: [], trip } : { path: card.path, look: 'globe', word: card.word, line: `${trips.length} trips`, names: [] } })
}
/** The words on it. When these change, the picture has to be drawn again. */
export const cardWords = (card) => [card.word, card.line, ...card.names].join(' | ')
/** What each picture said when it was drawn */
export const madeFile = 'content/travel/share-cards.json'
export const cardFile = (path) => `/share/card-${path.replace(/^\/travel\/?/, '').replace(/\//g, '-') || 'travel'}.jpg`
