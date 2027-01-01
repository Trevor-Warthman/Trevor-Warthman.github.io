import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addArticle } from '../src/travel/article.ts'
import { readNote, writeNote } from '../src/travel/note.ts'
import { check, publicTrip } from '../src/travel/trip-model.ts'
import { readFileSync } from 'node:fs'
import { cleanJpeg, phoneData, turned } from '../scripts/photo.mjs'
import { privateParts, tidy } from '../scripts/travel.mjs'

const note = `---
title: Test trip
place: Nowhere
start: 2026-01-30
end: 2026-02-01
cover: "![[Pier.jpg|The pier]]"
tags: [travel]
---
Text before the first day is ignored.

# Day 1: Getting there
Up 4:30 AM, bed 12:30 AM, slept at [[Small Hotel]]
We were tired.

## 8 AM to 1 PM Boat
Out past the reef.

? Which company?

- 8:30-9 AM Swam with **seals** | water | #2 | @ Seal Rock
  - The best hour.
  - Then more about it.
  - ![[seal.jpg]]
- 12 PM Tacos | lunch | dish: Bean tacos | $15 | [Menu](https://example.com/menu)

## Sunset | booked
- 4 harbors | sight | maybe
  - ? Which ones?

# Day 3: Tacos again
%% private: do not publish %%
## Midday
- Tacos | lunch | @ Taco Stand
- Something | gap | sight

# Pages
## The boat day ^boat-day
How to do it.
parts: Boat
- Book early: It sells out | booked | [Book](https://example.com/)

# Places
## Coast (20.7, -156.4)
- Seal Rock (20.63, -156.45) | rough | maps: Seal Rock Maui
- Small Hotel (20.72, -156.45)
## Town
- Taco Stand (20.9, -156.4)

# Scratch
- none of this
`
const { trip, problems, skipped } = readNote(note, 'Test Trip')

test('reads a note', () => {
  assert.deepEqual(problems, [])
  assert.deepEqual(skipped, ['Scratch'])
  assert.deepEqual(check(trip), [])
  const [first, third] = trip.days
  assert.deepEqual([trip.id, first.wake, first.bed, first.sleep, first.story], ['test-trip', '04:30', '24:30', 'small-hotel', 'We were tired.'])
  assert.equal(third.date, '2026-02-01')
  const [boat, sunset] = first.segments
  assert.deepEqual([boat.start, boat.end, boat.line, boat.ask], ['08:00', '13:00', 'Out past the reef.', 'Which company?'])
  const [seals, tacos] = boat.things
  assert.deepEqual(seals, { id: 'swam-with-seals', name: 'Swam with seals', kind: 'activity', known: 'yes', start: '08:30', end: '09:00', activity: 'water', rank: 2, stop: 'seal-rock', line: 'The best hour.', story: 'Then more about it.', photos: [{ src: 'seal.jpg', alt: 'Swam with seals', w: 0, h: 0 }] })
  assert.deepEqual([tacos.start, tacos.meal, tacos.dish, tacos.price, tacos.link.label], ['12:00', 'lunch', 'Bean tacos', '$15', 'Menu'])
  assert.deepEqual([sunset.known, sunset.things[0].name, sunset.things[0].start], ['booked', '4 harbors', undefined])
  assert.equal(third.segments[0].things[0].id, 'tacos-day-3')
  assert.deepEqual(trip.areas[1].at, [-156.4, 20.9])
  assert.deepEqual(trip.pages[0], { id: 'boat-day', title: 'The boat day', line: 'How to do it.', segments: ['boat'], tips: [{ t: 'Book early', d: 'It sells out', known: 'booked', link: { label: 'Book', href: 'https://example.com/' } }] })
})

test('writing and reading back gives the same trip', () => {
  assert.deepEqual(readNote(writeNote(trip)).trip, trip)
})

test('the public version holds no gaps, maybes, questions or private text', () => {
  const text = writeNote(tidy(publicTrip(trip)))
  for (const word of ['private', 'harbors', 'Something', 'Which', 'Scratch', '| maybe']) assert.ok(!text.includes(word), word)
})

test('says what is wrong in plain words', () => {
  const bad = readNote('---\ntitle: X\nplace: Y\nstart: 2026-01-01\nend: Jan 2\n---\n# Day 1: A\n## B\n- Swim | wet | @ Nowhere\n')
  assert.deepEqual(bad.problems, ['"end:" should look like 2026-12-12', 'Line 9: I don\'t know what "wet" means', 'Line 9: "Nowhere" isn\'t in the Places list', 'Line 9: say what "Swim" is: breakfast, lunch, dinner, snack, drinks, food, town, hike, beach, water, wildlife, view, landmark, museum, garden, drive, sight, show, shop, game, event, stay or travel'])
})

test('the example in the guide works as written', () => {
  const [example, page] = [...readFileSync('content/travel/README.md', 'utf8').matchAll(/```markdown\n([\s\S]*?)```/g)].map((m) => m[1])
  const read = readNote(`${example}\n${page}`, 'Iceland')
  assert.deepEqual([read.problems, read.skipped, check(read.trip)], [[], [], []])
  assert.deepEqual([read.trip.days[0].sleep, read.trip.stops.length, read.trip.pages[0].segments], ['name-of-hotel', 3, ['south-coast']])
})

test('a note copied into the repo by hand stops the build', () => {
  assert.equal(privateParts(note).length, 6)
  assert.deepEqual(privateParts(writeNote(tidy(publicTrip(trip)))), [])
})

test('an article joins its trip, and its links have to lead somewhere', () => {
  const trip = () => readNote('---\ntitle: T\nplace: P\nstart: 2026-01-01\nend: 2026-01-01\n---\n# Day 1: One\n## Morning\n- Swim | water | @ Cove ^swim\n- Secret | water | maybe ^secret\n# Places\n## Coast (1, 2)\n- Cove (1, 2)\n', 'x').trip
  const words = "Hello.\n\n%% private %%\n## Day 1: First\nWe [swam](#swim) at [the cove](#cove), and [more](#secret).\n\n## Before you go {#before}\n- **Boat:** book it\n- **Car:** too\n"
  const good = trip()
  assert.deepEqual([...addArticle(good, words), ...check(good)], [])
  assert.equal(good.opening, 'Hello.')
  assert.equal(good.days[0].title, 'First')
  assert.deepEqual(good.closing, { id: 'before', title: 'Before you go', story: '- **Boat:** book it\n- **Car:** too' })
  assert.equal(publicTrip(good).days[0].story, 'We [swam](#swim) at [the cove](#cove), and more.')
  const bad = trip()
  addArticle(bad, 'Hi.\n\n## Day 1: A\n[Gone](#gone)')
  assert.deepEqual(check(bad), ['"Gone" links to "#gone", which isn\'t in the trip'])
})

test('a photo loses its phone data and stays the same picture', () => {
  const part = (marker, body) => Buffer.concat([Buffer.from([0xff, marker, (body.length + 2) >> 8, (body.length + 2) & 255]), body])
  const picture = Buffer.concat([part(0xda, Buffer.from([1, 1, 0, 0, 63, 0])), Buffer.from([1, 2, 0xff, 0, 3, 0xff, 0xd9])])
  const table = part(0xdb, Buffer.from('table')), exif = part(0xe1, Buffer.from('Exif\0\0MM\0*\0\0\0\x08\0\x01\x01\x12\0\x03\0\0\0\x01\0\x06\0\0\0\0\0\0', 'latin1'))
  const start = Buffer.from([0xff, 0xd8]), photo = Buffer.concat([start, exif, table, picture, Buffer.from('a video after the picture')])
  assert.equal(phoneData(photo), true)
  assert.equal(turned(photo), 6)
  assert.deepEqual(cleanJpeg(photo), Buffer.concat([start, table, picture]))
})

test('a part with only an end keeps it', () => {
  const { trip, problems } = readNote(note.replace('## 8 AM to 1 PM Boat', '## Until 1 PM Boat'))
  assert.deepEqual(problems, [])
  assert.deepEqual([trip.days[0].segments[0].start, trip.days[0].segments[0].end], [undefined, '13:00'])
  assert.match(writeNote(trip), /## until 1 PM Boat/)
})

test('a trip that is mostly plan says so on each thing, and any other trip never does', () => {
  const planned = note.replace('- 12 PM Tacos | lunch |', '- 12 PM Tacos | lunch | planned |')
  const known = (text) => publicTrip(readNote(text).trip).days[0].segments[0].things.map((thing) => thing.known)
  assert.deepEqual(known(planned), ['yes', 'yes'])
  const shown = planned.replace('tags: [travel]', 'plans: shown')
  assert.deepEqual(known(shown), ['yes', 'planned'])
  assert.equal(readNote(writeNote(publicTrip(readNote(shown).trip))).trip.plans, true)
})

test('a question or a maybe right under a day stays private', () => {
  const read = (day) => readNote(`---\ntitle: T\nplace: P\nstart: 2026-01-01\nend: 2026-01-01\n---\n# Day 1: One | gap\n${day}\n`, 'x')
  const kept = read('A slow day.\n\n- ? who came along\n? and what it cost\n- A shop | shop | maybe')
  assert.deepEqual(kept.problems, [])
  assert.equal(kept.trip.days[0].story, 'A slow day.')
  assert.match(read('- Swim | water').problems[0], /under a ## part/)
})
