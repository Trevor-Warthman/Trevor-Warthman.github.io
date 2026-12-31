// npm run trip -- "path to the trip's folder in Obsidian"
// Checks the note, then copies only what's public into content/travel/, with smaller photos and no location data in them.
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { addArticle, withoutPrivate } from '../src/travel/article.ts'
import { addPlan, publicPlan } from '../src/travel/bookings.ts'
import { publicDetails } from '../src/travel/details.ts'
import { readNote, slug, writeNote } from '../src/travel/note.ts'
import { check, counted, publicTrip, rows } from '../src/travel/trip-model.ts'
import { cleanJpeg, smaller, tiniest, turned } from './photo.mjs'
import { imageSize, photosOf, reservedIds, tidy } from './travel.mjs'

const say = (text) => console.log(text)
const stop = (text) => { console.error(text); process.exit(1) }
const target = process.argv[2] ? resolve(process.argv[2]) : stop('Say which note: npm run trip -- "path/to/Maui.md"')
if (!existsSync(target)) stop(`Nothing at ${target}`)
const isFile = statSync(target).isFile()
const folder = isFile ? dirname(target) : target
const notes = isFile ? [basename(target)] : readdirSync(folder).filter((name) => name.endsWith('.md') && name !== 'article.md')
if (notes.length !== 1) stop(`${folder} has ${notes.length} notes. Point at the one for this trip.`)

const routesFile = join(folder, 'routes.json')
const { trip, problems, skipped } = readNote(readFileSync(join(folder, notes[0]), 'utf8'), basename(notes[0], '.md'), existsSync(routesFile) ? JSON.parse(readFileSync(routesFile, 'utf8')) : {})
const articleFile = join(folder, 'article.md'), article = existsSync(articleFile) ? withoutPrivate(readFileSync(articleFile, 'utf8')) : ''
const whole = structuredClone(trip)
if (article) problems.push(...addArticle(whole, article))
const planFile = join(folder, 'bookings.json'), plan = existsSync(planFile) ? JSON.parse(readFileSync(planFile, 'utf8')) : undefined
if (plan) addPlan(whole, plan)
problems.push(...check(whole))
if (reservedIds.has(trip.id)) problems.push(`A trip can't be called "${trip.id}". Add "id:" at the top of the note.`)

// Obsidian keeps pictures wherever its settings say, so look through the note's folder and what's under it.
const found = new Map()
const look = (dir, depth = 0) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue
    if (entry.isDirectory()) { if (depth < 4) look(join(dir, entry.name), depth + 1) }
    else if (!found.has(entry.name)) found.set(entry.name, join(dir, entry.name))
  }
}
look(folder)
const open = tidy(publicTrip(trip))
const names = new Set(photosOf(open).map((photo) => photo.src))
for (const name of names) if (!found.has(name)) problems.push(`The photo ${name} isn't in ${folder}`)
if (problems.length) stop(`Nothing was copied. Fix these in the note first:\n  - ${problems.join('\n  - ')}`)

/** Already upright and the right size, so only its tags have to go. */
const ready = (path) => { const b = readFileSync(path); if (!/\.jpe?g$/i.test(path) || turned(b) !== 1) return undefined; const size = imageSize(path); return size && Math.max(size.w, size.h) <= 2400 ? cleanJpeg(b) : undefined }
const { default: sharp } = [...names].some((name) => !ready(found.get(name))) ? await import('sharp').catch(() => stop('Photos need one package first: npm install --save-dev sharp')) : {}
const out = join('content/travel', trip.id)
// Everything is made off to the side first, so a photo that won't open leaves the trip on the site as it was.
const made = mkdtempSync(join(tmpdir(), 'trip-photos-'))
const renamed = new Map()
for (const name of names) {
  let file = `${slug(basename(name, extname(name)))}.jpg`
  for (let n = 2; [...renamed.values()].includes(file); n++) file = `${slug(basename(name, extname(name)))}-${n}.jpg`
  const path = found.get(name), clean = ready(path)
  if (clean) {
    writeFileSync(join(made, file), clean)
    for (const size of [smaller, tiniest]) { const little = existsSync(size(path)) && ready(size(path)); if (little) writeFileSync(join(made, size(file)), little) }
    const share = join(dirname(path), 'share.jpg')
    if (open.cover?.src === name && existsSync(share)) writeFileSync(join(made, '.share.jpg'), ready(share))
  } else try {
    await sharp(found.get(name)).rotate().resize(2000, 2000, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 80, mozjpeg: true }).toFile(join(made, file))
    // The wide crop that shows when someone shares a link.
    if (open.cover?.src === name) await sharp(found.get(name)).rotate().resize(1200, 630, { fit: 'cover', position: 'attention' }).jpeg({ quality: 82, mozjpeg: true }).toFile(join(made, '.share.jpg'))
  } catch { stop(`Nothing was copied, because I couldn't open the photo ${name}. If it's a HEIC from a phone, export it as a JPG first.`) }
  renamed.set(name, file)
}
rmSync(join(out, 'photos'), { recursive: true, force: true })
rmSync(join(out, 'share.jpg'), { force: true })
mkdirSync(join(out, 'photos'), { recursive: true })
for (const file of [...renamed.values()].flatMap((name) => [name, smaller(name), tiniest(name)])) if (existsSync(join(made, file))) copyFileSync(join(made, file), join(out, 'photos', file))
if (existsSync(join(made, '.share.jpg'))) copyFileSync(join(made, '.share.jpg'), join(out, 'share.jpg'))
rmSync(made, { recursive: true, force: true })
for (const photo of photosOf(open)) photo.src = renamed.get(photo.src) ?? photo.src
for (const name of readdirSync(out)) if (name.endsWith('.md')) rmSync(join(out, name))
writeFileSync(join(out, 'trip.md'), writeNote(open))
if (article) {
  // words that point at something kept back stay, without the link
  const ids = new Set([...(plan ? publicPlan(plan).bookings.map((booking) => booking.id) : []), ...rows(open).flatMap((row) => [row.id, row.stop]), ...open.days.flatMap((day) => [`day-${day.n}`, ...day.segments.map((part) => part.id)]), ...open.pages.map((page) => page.id), ...[...article.matchAll(/\{#([\w-]+)\}/g)].map((m) => m[1])])
  writeFileSync(join(out, 'article.md'), article.replace(/\[([^\]]+)\]\(#([\w-]+)\)/g, (all, words, to) => (ids.has(to) ? all : words)))
}
const detailsFile = join(folder, 'stops.json')
rmSync(join(out, 'stops.json'), { force: true })
if (existsSync(detailsFile)) writeFileSync(join(out, 'stops.json'), JSON.stringify(publicDetails(JSON.parse(readFileSync(detailsFile, 'utf8')), new Set(rows(open).map((row) => row.id)))) + '\n')
rmSync(join(out, 'bookings.json'), { force: true })
if (plan) writeFileSync(join(out, 'bookings.json'), JSON.stringify(publicPlan(plan), null, 1) + '\n')
rmSync(join(out, 'routes.json'), { force: true })
if (Object.keys(open.routes).length) writeFileSync(join(out, 'routes.json'), JSON.stringify(open.routes))

const held = rows(trip).length + trip.loose.length - rows(open).length
say(`${trip.title}: ${open.days.length} days, ${counted(rows(open)).length} things, ${names.size} photos.`)
if (held) say(`Kept back ${held} marked maybe or gap.`)
const empty = open.days.filter((day) => !day.segments.length).map((day) => day.n)
if (empty.length) say(`Still empty: day ${empty.join(', ')}.`)
if (skipped.length) say(`Not part of the trip, so left out: ${skipped.join(', ')}.`)
say(`It's in ${out}. Look at it with: npm run dev`)
