import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addArticle } from '../src/travel/article.ts'
import { readNote, slug, writeNote } from '../src/travel/note.ts'
import { rows } from '../src/travel/trip-model.ts'
import { dayLines, nightAfter } from '../src/travel/trip/day.ts'
import { find } from '../src/travel/pages/read.ts'
import { check } from '../src/travel/trip-model.ts'

const note = (parts, places = '## Coast (1, 2)\n- Cove (1, 2)') => `---\ntitle: T\nplace: P\nstart: 2026-12-31\nend: 2027-01-01\n---\n# Day 1: One\n${parts}\n# Places\n${places}\n`
const first = (parts) => { const { trip, problems } = readNote(note(parts)); assert.deepEqual([problems, check(trip)], [[], []]); assert.deepEqual(readNote(writeNote(trip)).trip, trip); return trip.days[0].segments[0] }

test('a night that runs past midnight keeps counting', () => {
  const night = first('## 10 PM to 1 AM Out late\n- 11:30 PM to 12:15 AM Band | show\n- 12:30 AM Tacos | snack\n')
  assert.deepEqual([night.start, night.end], ['22:00', '25:00'])
  assert.deepEqual(night.things.map((x) => [x.start, x.end]), [['23:30', '24:15'], ['24:30', undefined]])
  const until = first('## Until 2 AM Party\n- 9 PM Dinner | dinner\n')
  assert.deepEqual([until.end, until.things[0].start], ['26:00', '21:00'])
})
test('mornings and middays stay on their own day', () => {
  assert.equal(first('## Until 7 AM Sunrise\n- Stars | view\n').end, '07:00')
  assert.deepEqual(first('## 3 AM to 7 AM Sunrise\n- 3:30 AM Stars | view\n').things[0].start, '03:30')
  const lunch = first('## 11 to 1 PM Lunch\n- Soup | lunch\n')
  assert.deepEqual([lunch.start, lunch.end], ['11:00', '13:00'])
  const boat = first('## 8:30-9 AM Swim\n- Swim | water\n')
  assert.deepEqual([boat.start, boat.end], ['08:30', '09:00'])
})
test('a part that ends before it starts is a mistake', () => {
  assert.deepEqual(check(readNote(note('## 3 PM to 1 PM Walk\n- Walk | hike\n')).trip), ['"walk" ends before it starts'])
})
test('a new year inside a trip gives the right dates', () => {
  assert.equal(readNote(note('## A\n- Swim | water\n').replace('# Places', '# Day 2: Two\n## B\n- Run | hike\n# Places')).trip.days[1].date, '2027-01-01')
})
test('places south of the equator are allowed, swapped numbers are not', () => {
  assert.deepEqual(check(readNote(note('## A\n- Swim | water | @ Bondi\n', '## Sydney (-33.87, 151.21)\n- Bondi (-33.89, 151.27)')).trip), [])
  assert.deepEqual(check(readNote(note('## A\n- Swim | water | @ Cove\n', '## Maui (-156.4, 20.7)\n- Cove (-156.4, 20.7)')).trip), ['stop "cove" may have its numbers swapped'])
})
test('every way to type an okina finds and names the same place', () => {
  for (const mark of ['ʻ', 'ʼ', '‘', '’', "'", '`', '']) {
    assert.equal(slug(`Ho${mark}okipa`), 'hookipa')
    assert.equal(find([{ name: 'Hoʻokipa Beach', text: '' }, { name: 'Hookup', text: '' }], `ho${mark}okipa`)[0].name, 'Hoʻokipa Beach')
    assert.equal(find([{ name: 'ʻĪao Valley', text: '' }], `${mark}Iao`).length, 1)
  }
})
test('a link that would show its brackets stops the build', () => {
  const broken = (words) => { const { trip } = readNote(note('## A\n- Swim | water ^swim\n')); addArticle(trip, `Hi.\n\n## Day 1: One\n${words}`); return check(trip).length }
  assert.equal(broken('We [swam](#swim) and **ate**.'), 0)
  assert.equal(broken('We **[swam](#swim)**.'), 1)
  assert.equal(broken('We [swam](www.example.com).'), 1)
})
test('the same thing done twice keeps two names of its own', () => {
  const { trip } = readNote(note('## A\n- Swim | water\n- Swim | water\n## B\n- Swim | water\n'))
  assert.deepEqual(check(trip), [])
})
test('a thing can not take the address of a page of the trip', () => {
  assert.equal(check(readNote(note('## A\n- Food | lunch\n')).trip).length, 1)
  assert.deepEqual(check(readNote(note('## A\n- Food | lunch ^our-food\n')).trip), [])
})

test('a day reads in order, with a time only where the note has one', () => {
  const lines = (parts) => { const { trip, problems } = readNote(note(parts)); assert.deepEqual(problems, []); assert.deepEqual(readNote(writeNote(trip)).trip, trip); return dayLines(trip.days[0], rows(trip)).map((l) => [l.label, ...l.items.map((r) => r.name), ...(l.name ? [l.name] : [])]) }
  assert.deepEqual(lines('## Drive\n- Town | town\n- 5 PM Loop | hike\n- Sunset | view\n'), [['', 'Town'], ['5 PM', 'Loop'], ['', 'Sunset']])
  assert.deepEqual(lines('## 8 AM to 1 PM Boat\n- Swim | water\n- Whales | wildlife\n## After\n- Ahi | snack | when: after lunch\n- Bikes | drive\n'), [['8 AM', 'Boat'], ['', 'Swim', 'Whales'], ['After lunch', 'Ahi', 'Bikes']])
  assert.deepEqual(lines('## South | when: morning\n- Beach | beach\n## Last morning\n- Pancake | breakfast\n- Tacos | lunch\n'), [['Morning', 'Beach', 'Pancake'], ['', 'Tacos']])
  assert.deepEqual(lines('## 11:30 PM Fly home\n- 8:53 PM Car | travel\n- Dinner | dinner\n- 11:30 PM Flight | travel\n'), [['8:53 PM', 'Car'], ['', 'Dinner'], ['11:30 PM', 'Flight']])
  assert.match(readNote(note('## A\n- Swim | water | when: soonish\n')).problems[0], /"when:" can be early morning, morning/)
})
test('a night says only what the note says', () => {
  const night = (one, two) => { const { trip } = readNote(note(`${one}\n## A\n- Swim | water\n`).replace('# Places', `# Day 2: Two\n${two}\n## B\n- Run | hike\n# Places`)); return nightAfter(trip, trip.days[0], trip.days[1]) }
  assert.equal(night('', ''), undefined)
  assert.deepEqual(night('Bed 9 PM', 'Up 3 AM'), { bed: '21:00', up: '03:00', at: undefined, nights: 1 })
})
