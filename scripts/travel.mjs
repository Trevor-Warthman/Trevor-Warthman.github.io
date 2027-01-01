// Reads content/travel/<trip>/ at build time and gives the site its trips and pages.
// Each trip folder holds one note (*.md), photos/ and, if there are lines on the map, routes.json.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { addArticle } from '../src/travel/article.ts'
import { addPlan } from '../src/travel/bookings.ts'
import { addDetails } from '../src/travel/details.ts'
import { readNote } from '../src/travel/note.ts'
import { kinds } from '../src/travel/pages/read.ts'
import { travelRoutes } from '../src/travel/pages/routes.ts'
import { tripPages } from '../src/travel/trip/pages.ts'
import { stopPages } from '../src/travel/trip/stops.ts'
import { phoneData, smaller, tiniest } from './photo.mjs'
import { check, publicTrip, rows } from '../src/travel/trip-model.ts'

const repoDir = resolve('content/travel')
/** Point TRAVEL_NOTES at a folder of trip folders to look at notes that aren't in the repo. */
export const contentDir = resolve(process.env.TRAVEL_NOTES ?? repoDir)
/** Shows gaps, maybes and open questions. Never set for the live site. */
export const drafts = process.env.TRAVEL_DRAFTS === '1'

/** Addresses the travel section uses itself, so no trip can have them as its name. */
export const reservedIds = new Set([...kinds.map((kind) => kind.path), 'trips', 'photos', 'search'])

/** Width and height of a jpg, png or webp, from its first bytes. */
export function imageSize(file) {
  const b = readFileSync(file)
  if (b.readUInt32BE(0) === 0x89504e47) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }
  if (b.toString('latin1', 8, 12) === 'WEBP') {
    const kind = b.toString('latin1', 12, 16)
    if (kind === 'VP8X') return { w: b.readUIntLE(24, 3) + 1, h: b.readUIntLE(27, 3) + 1 }
    if (kind === 'VP8L') { const bits = b.readUInt32LE(21); return { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 } }
    return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff }
  }
  if (b.readUInt16BE(0) === 0xffd8) for (let i = 2; i < b.length - 9;) {
    if (b[i] !== 0xff) { i++; continue }
    const marker = b[i + 1]
    if (marker === 0xff) { i++; continue }
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) }
    i += 2 + b.readUInt16BE(i + 2)
  }
  return undefined
}

/** Drops places and lines on the map that nothing public points at, so they can't give away a maybe. */
export function tidy(trip) {
  const stops = new Set(rows(trip).map((row) => row.stop).concat(trip.days.map((day) => day.sleep)))
  const segments = trip.days.flatMap((day) => day.segments)
  const kept = trip.stops.filter((stop) => stops.has(stop.id))
  const ids = new Set(segments.map((segment) => segment.id)), routes = new Set(segments.map((segment) => segment.route))
  return {
    ...trip,
    days: trip.days.map((day) => (day.open || !day.segments.length ? { ...day, title: `Day ${day.n}`, open: true } : day)),
    stops: kept,
    areas: kept.length ? trip.areas.filter((area) => kept.some((stop) => stop.area === area.id)) : trip.areas,
    routes: Object.fromEntries(Object.entries(trip.routes).filter(([key]) => routes.has(key))),
    pages: trip.pages.map((page) => ({ ...page, segments: page.segments.filter((id) => ids.has(id)) })).filter((page) => page.segments.length),
  }
}

export const photosOf = (trip) => [trip.cover, ...trip.days.flatMap((day) => [...(day.photos ?? []), ...day.segments.flatMap((segment) => segment.things.flatMap((thing) => thing.photos ?? []))]), ...trip.loose.flatMap((thing) => thing.photos ?? [])].filter(Boolean)

/**
 * What must never sit in this public repo: gaps, maybes, questions, private text, and headings that aren't part of the trip.
 * `npm run trip` leaves them out. This stops the build if a note was copied here by hand.
 */
export function privateParts(text) {
  const found = []
  text.split('\n').forEach((line, index) => {
    const what = /\s\|\s+maybe\b/i.test(line) ? 'a maybe'
      : /\s\|\s+gap\b/i.test(line) && !/^#\s+Day\s/i.test(line) ? 'a gap'
        : /^\s*(?:[-*]\s+)?\?\s/.test(line) ? 'a question'
          : /%%|<!--/.test(line) ? 'private text'
            : /^#\s+/.test(line) && !/^#\s+(?:Day\s+\d+\b|Pages\s*$|Places\s*$)/i.test(line) ? 'a heading that isn\'t part of the trip'
              : undefined
    if (what) found.push(`Line ${index + 1} holds ${what}. This folder is public. Bring the note in with: npm run trip -- "path/to/the note"`)
  })
  return found
}

/** One trip from its folder, with every mistake in plain words. */
export function readTrip(dir, id) {
  const note = readdirSync(dir).filter((name) => name.endsWith('.md') && !['readme.md', 'article.md'].includes(name.toLowerCase()))
  if (note.length !== 1) return { problems: [`${dir} needs exactly one note, and it has ${note.length}`] }
  const file = join(dir, note[0])
  const routesFile = join(dir, 'routes.json')
  const { trip, problems, skipped } = readNote(readFileSync(file, 'utf8'), id, existsSync(routesFile) ? JSON.parse(readFileSync(routesFile, 'utf8')) : {})
  const article = join(dir, 'article.md')
  if (existsSync(article)) problems.push(...addArticle(trip, readFileSync(article, 'utf8')))
  const plan = join(dir, 'bookings.json')
  if (existsSync(plan)) addPlan(trip, JSON.parse(readFileSync(plan, 'utf8')))
  const details = join(dir, 'stops.json')
  if (existsSync(details)) addDetails(trip, JSON.parse(readFileSync(details, 'utf8')))
  problems.push(...check(trip))
  if (reservedIds.has(trip.id)) problems.push(`A trip can't be called "${trip.id}", because that's one of the site's own pages`)
  for (const photo of photosOf(trip)) {
    const path = join(dir, 'photos', photo.src)
    if (!existsSync(path)) { problems.push(`The photo ${photo.src} isn't in the photos folder`); continue }
    const size = imageSize(path)
    if (!size) problems.push(`The photo ${photo.src} isn't a jpg, png or webp`)
    else Object.assign(photo, size)
    if (dir.startsWith(repoDir) && [path, smaller(path), tiniest(path)].some((file) => existsSync(file) && phoneData(readFileSync(file)))) problems.push(`The photo ${photo.src} still holds phone data, like where it was taken. Bring it in with npm run trip`)
  }
  return { trip, problems, skipped, file }
}

export function loadTrips({ dir = contentDir, draft = drafts } = {}) {
  if (!existsSync(dir)) return []
  const trips = readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => {
    const { trip, problems, file } = readTrip(join(dir, entry.name), entry.name)
    if (dir === repoDir) problems.push(...privateParts(readFileSync(file, 'utf8')), ...(existsSync(join(dir, entry.name, 'article.md')) && /%%|<!--/.test(readFileSync(join(dir, entry.name, 'article.md'), 'utf8')) ? ['article.md holds private text'] : []), ...(existsSync(join(dir, entry.name, 'bookings.json')) && /"private"/.test(readFileSync(join(dir, entry.name, 'bookings.json'), 'utf8')) ? ['bookings.json holds private text. Bring it in with npm run trip'] : []), ...(existsSync(join(dir, entry.name, 'stops.json')) && /"private"/.test(readFileSync(join(dir, entry.name, 'stops.json'), 'utf8')) ? ['stops.json holds private text. Bring it in with npm run trip'] : []))
    if (problems.length) throw new Error(`Trip "${entry.name}" has something to fix:\n  - ${problems.join('\n  - ')}`)
    return { ...(draft ? trip : tidy(publicTrip(trip))), folder: join(dir, entry.name) }
  })
  return trips.sort((a, b) => b.start.localeCompare(a.start))
}

/** Every travel page: what it's called, what a shared link says, and its picture. The pages themselves decide what exists. */
export function travelPages(trips, draft = drafts) {
  return [...travelRoutes(trips), ...trips.flatMap((trip) => {
    const list = rows(trip)
    const has = { food: list.some((row) => row.kind === 'meal'), activities: list.some((row) => row.kind === 'activity'), ranked: list.some((row) => row.rank), stays: list.some((row) => row.kind === 'stay') }
    return tripPages(trip).filter((page) => draft || has[page.id] !== false).map((page) => ({
      path: `/travel/${trip.id}${page.id && `/${page.id}`}`,
      title: page.title,
      description: page.line || trip.title,
      trip: trip.id,
    })).concat(stopPages(trip).map((page) => ({ path: `/travel/${trip.id}/${page.id}`, title: page.title, description: page.line, trip: trip.id })))
  })]
}

/** The trips as code, with each photo as an import, so the build gives it an address. */
export function asCode(trips) {
  const photos = new Map(), name = (path) => { if (!photos.has(path)) photos.set(path, `photo${photos.size}`); return `@@${photos.get(path)}@@` }
  const data = trips.map(({ folder, ...trip }) => {
    for (const photo of photosOf(trip)) {
      const path = join(folder, 'photos', photo.src), small = smaller(path), tiny = tiniest(path)
      photo.src = name(path)
      if (existsSync(small)) photo.small = name(small)
      if (existsSync(tiny)) photo.tiny = name(tiny)
    }
    return trip
  })
  return { imports: [...photos].map(([path, id]) => `import ${id} from ${JSON.stringify(path)}`).join('\n'), trips: JSON.stringify(data).replace(/"@@(photo\d+)@@"/g, '$1') }
}

/** Vite: `virtual:trips` is every trip in full, `virtual:travel-pages` is the short list the titles need. */
export function travel() {
  const full = '\0virtual:trips', short = '\0virtual:travel-pages'
  return {
    name: 'travel',
    resolveId: (id) => (id === 'virtual:trips' ? full : id === 'virtual:travel-pages' ? short : undefined),
    load(id) {
      if (id !== full && id !== short) return undefined
      const trips = loadTrips()
      if (id === short) return `export const travelPages = ${JSON.stringify(travelPages(trips))}`
      for (const { folder } of trips) this.addWatchFile(folder)
      const code = asCode(trips)
      return `${code.imports}\nexport const trips = ${code.trips}\nexport const drafts = ${drafts}`
    },
    handleHotUpdate({ file, server }) {
      if (!file.startsWith(contentDir)) return
      for (const id of [full, short]) { const mod = server.moduleGraph.getModuleById(id); if (mod) server.moduleGraph.invalidateModule(mod) }
      server.ws.send({ type: 'full-reload' })
    },
  }
}
