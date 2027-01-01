// One Markdown note, the kind Obsidian makes, to one trip and back. The format is explained in content/travel/README.md.
// Runs at build time only. No dependencies.
import { activityWords, mealWords, partWords, type Activity, type Area, type Day, type DayPart, type Known, type LngLat, type Meal, type Page, type Photo, type Segment, type Stop, type Thing, type Trip } from './trip-model.ts'

const meals: readonly string[] = mealWords
const activities: readonly string[] = activityWords
/** "when: morning". The words are in partWords */
const whenField = (text: string): { part?: DayPart; bad?: string } | undefined => {
  const word = /^when:\s*(.*)$/i.exec(text)?.[1].trim().toLowerCase()
  if (word === undefined) return undefined
  const part = partWords.find((p) => p === word)
  return part ? { part } : { bad: `"when:" can be ${partWords.join(', ')}. For a clock time, put it in front of the name, like "9:45 AM Walk"` }
}
const knownWord: Record<string, Known> = { booked: 'booked', noted: 'noted', planned: 'planned', maybe: 'lead', gap: 'slot' }
const wordFor: Partial<Record<Known, string>> = { booked: 'booked', noted: 'noted', planned: 'planned', lead: 'maybe', slot: 'gap' }

export const slug = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f'’‘ʻʼ`]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

// ---- times ----
const T = String.raw`\d{1,2}(?::\d{2})?\s*(?:[ap]\.?m\.?)?`
const pad = (n: number) => String(n).padStart(2, '0')
function readTime(text: string, meridiem?: string, late = false) {
  const m = /^(\d{1,2})(?::(\d{2}))?\s*([ap])?/i.exec(text.trim())
  if (!m) return undefined
  const half = (m[3] ?? meridiem)?.toLowerCase()
  let hour = Number(m[1])
  if (half) hour = (hour % 12) + (half === 'p' ? 12 : 0)
  if (late && hour < 6) hour += 24
  return `${pad(hour)}:${m[2] ?? '00'}`
}
const isTime = (text: string) => /:|[ap]\.?m/i.test(text)
/** "8 AM to 1 PM Boat" gives the two times and "Boat". A bare number like "4 harbors" is not a time. */
function leadTime(text: string): { start?: string; end?: string; rest: string } {
  const range = new RegExp(`^(${T})\\s*(?:-|–|to)\\s*(${T})(?:\\s+|$)(.*)$`, 'i').exec(text)
  if (range && isTime(range[2])) {
    const end = readTime(range[2]), half = /([ap])\.?m/i.exec(range[2])?.[1]
    let start = readTime(range[1], half)
    // "11 to 1 PM" starts in the morning
    if (start && end && start > end && !/[ap]\.?m/i.test(range[1])) start = readTime(range[1], /p/i.test(half ?? '') ? 'a' : 'p')
    return { start, end, rest: range[3] }
  }
  const until = new RegExp(`^until\\s+(${T})(?:\\s+|$)(.*)$`, 'i').exec(text)
  if (until && isTime(until[1])) return { end: readTime(until[1]), rest: until[2] }
  const single = new RegExp(`^(${T})(?:\\s+|$)(.*)$`, 'i').exec(text)
  if (single && isTime(single[1])) return { start: readTime(single[1]), rest: single[2] }
  return { rest: text }
}
const showTime = (time: string, late = false) => {
  const [hour, minute] = time.split(':').map(Number)
  if (hour >= 24 && !(late && hour < 30)) return time
  return `${hour % 12 || 12}${minute ? `:${pad(minute)}` : ''} ${hour % 24 < 12 ? 'AM' : 'PM'}`
}

// ---- small pieces ----
const plain = (text: string) => text.replace(/!?\[\[[^\]|]*\|([^\]]+)\]\]/g, '$1').replace(/\[\[([^\]]+)\]\]/g, '$1').replace(/\*\*|__/g, '').trim()
const image = (text: string): Photo | undefined => {
  const wiki = /^!\[\[([^\]|]+)(?:\|([^\]]*))?\]\]$/.exec(text)
  const md = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(text)
  const src = wiki?.[1] ?? md?.[2]
  if (!src) return undefined
  const alt = (wiki ? wiki[2] : md?.[1]) ?? ''
  return { src: decodeURI(src).replace(/^.*\//, ''), alt: /^\d*(x\d+)?$/.test(alt) ? '' : alt, w: 0, h: 0 }
}
function headline(text: string) {
  const id = /\s\^([\w-]+)\s*$/.exec(text)
  const [first, ...fields] = (id ? text.slice(0, id.index) : text).split(/\s+\|\s+/).map((part) => part.trim())
  return { first, fields, id: id?.[1] }
}
const linkField = (text: string) => {
  const md = /^\[([^\]]+)\]\((https?:[^)\s]+)\)$/.exec(text)
  return md ? { label: md[1], href: md[2] } : undefined
}
const coords = (text: string): LngLat | undefined => {
  const m = /\((-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\)/.exec(text)
  return m ? [Number(m[2]), Number(m[1])] : undefined
}
const plusDays = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 864e5).toISOString().slice(0, 10)

/** Lines that stand alone, so nobody has to remember a blank line around them. */
const solo = /^\s*(?:parts:|\?\s|!\[|(?:up|wake|woke(?: up)?|bed|date)\s+(?:at\s+)?\d|slept at\s)/i

const late = (time: string) => `${Number(time.slice(0, 2)) + 24}${time.slice(2)}`
/** "10 PM to 1 AM" ends the next day, and so does 12:30 AM in a part that began in the evening. Such a time keeps counting past 24. */
function pastMidnight(part: Segment) {
  const first = part.start ?? part.things.find((thing) => thing.start)?.start
  const evening = !!first && first >= '17:00'
  for (const x of [part, ...part.things]) {
    if (evening && x.start && x.start < '06:00') x.start = late(x.start)
    if (x.end && x.end < '12:00' && ((x.start && x.end < x.start) || (evening && x.end < '06:00'))) x.end = late(x.end)
  }
}

type Block = { line: number; text: string; children: string[] }
/** Bullets with what's indented under them, and loose paragraphs, in order. */
function blocks(lines: { n: number; text: string }[]) {
  const out: (Block & { bullet: boolean })[] = []
  let fresh = true
  for (const { n, text } of lines) {
    if (!text.trim()) { fresh = true; continue }
    if (solo.test(text)) fresh = true
    const indented = /^(\s{2,}|\t)/.test(text)
    const bullet = /^\s*[-*]\s+(.*)$/.exec(text)
    const last = out[out.length - 1]
    if (indented && last?.bullet) {
      if (bullet || fresh || !last.children.length) last.children.push((bullet ? bullet[1] : text).trim())
      else last.children[last.children.length - 1] += ` ${text.trim()}`
    } else if (bullet) out.push({ line: n, text: bullet[1].trim(), children: [], bullet: true })
    else if (last && !last.bullet && !fresh) last.text += ` ${text.trim()}`
    else out.push({ line: n, text: text.trim(), children: [], bullet: false })
    fresh = solo.test(text)
  }
  return out
}

/** The words under something: one sentence, then the longer story, plus photos and an open question. */
function words(parts: string[], name: string) {
  const out: { line?: string; story?: string; ask?: string; photos?: Photo[] } = {}
  const story: string[] = []
  for (const part of parts) {
    const photo = image(part)
    if (photo) (out.photos ??= []).push({ ...photo, alt: photo.alt || name })
    else if (/^\?\s/.test(part)) out.ask = part.slice(2).trim()
    else if (/^story:/i.test(part)) story.push(plain(part.slice(6)))
    else if (!out.line && !story.length) out.line = plain(part)
    else story.push(plain(part))
  }
  if (story.length) out.story = story.join('\n\n')
  return out
}

export type NoteResult = { trip: Trip; problems: string[]; skipped: string[] }

export function readNote(source: string, fallbackId = '', routes: Record<string, LngLat[]> = {}): NoteResult {
  const problems: string[] = []
  const skipped: string[] = []
  const blank = (text: string) => text.replace(/[^\n]/g, '')
  const text = source.replace(/\r/g, '').replace(/%%[\s\S]*?%%/g, blank).replace(/<!--[\s\S]*?-->/g, blank)
  const front = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(text)
  const props: Record<string, string> = {}
  for (const line of front?.[1].split('\n') ?? []) {
    const m = /^(\w+):\s*(.*)$/.exec(line)
    if (m) props[m[1]] = m[2].trim().replace(/^(["'])(.*)\1$/, '$2')
  }
  for (const key of ['title', 'place', 'start', 'end']) if (!props[key]) problems.push(`The top of the note needs "${key}:"`)
  for (const key of ['start', 'end']) if (props[key] && !/^\d{4}-\d{2}-\d{2}$/.test(props[key])) { problems.push(`"${key}:" should look like 2026-12-12`); props[key] = '' }

  const trip: Trip = { id: props.id || slug(fallbackId || props.title || 'trip'), title: props.title ?? '', place: props.place ?? '', start: props.start || '1970-01-01', end: props.end || '1970-01-01', line: props.line ?? '', areas: [], stops: [], days: [], pages: [], routes, loose: [] }
  if (/^final$/i.test(props.ranks ?? '')) trip.ranksFinal = true
  if (/^shown$/i.test(props.plans ?? '')) trip.plans = true
  if (props.cover) {
    const cover = image(props.cover) ?? { src: props.cover.replace(/^.*\//, ''), alt: '', w: 0, h: 0 }
    trip.cover = { ...cover, alt: props.coverAlt || cover.alt || trip.title }
  }

  // Cut the note into # sections, each with its ## parts.
  type Part = { line: number; head: string; lines: { n: number; text: string }[] }
  const sections: (Part & { parts: Part[] })[] = []
  const skip = front ? front[0].split('\n').length - 1 : 0
  text.split('\n').forEach((line, index) => {
    if (index < skip) return
    const h1 = /^#\s+(.*)$/.exec(line), h2 = /^##\s+(.*)$/.exec(line), section = sections[sections.length - 1]
    if (h1) sections.push({ line: index + 1, head: h1[1].trim(), lines: [], parts: [] })
    else if (h2 && section) section.parts.push({ line: index + 1, head: h2[1].trim(), lines: [] })
    else if (section) (section.parts[section.parts.length - 1] ?? section).lines.push({ n: index + 1, text: line })
  })

  // Places come first, so everything else can point at them.
  const find = new Map<string, string>()
  for (const section of sections.filter((s) => /^places$/i.test(s.head))) for (const part of section.parts) {
    const head = headline(part.head), at = coords(head.first), name = plain(head.first.replace(/\([^)]*\)\s*$/, ''))
    const area: Area = { id: head.id ?? slug(name), name, at: at ?? [0, 0] }
    const stops: Stop[] = []
    for (const block of blocks(part.lines)) {
      if (!block.bullet) continue
      const h = headline(block.text), spot = coords(h.first), stopName = plain(h.first.replace(/\(-?\d[^)]*\)\s*$/, ''))
      if (!spot) { problems.push(`Line ${block.line}: "${stopName}" needs its map numbers, like (20.71, -156.25)`); continue }
      const stop: Stop = { id: h.id ?? slug(stopName), name: stopName, area: area.id, at: spot }
      for (const field of h.fields) {
        if (/^rough$/i.test(field)) stop.rough = true
        else if (/^maps:/i.test(field)) stop.maps = field.slice(5).trim()
        else problems.push(`Line ${block.line}: I don't know what "${field}" means`)
      }
      stops.push(stop)
      find.set(slug(stopName), stop.id); find.set(stop.id, stop.id)
    }
    if (!at) {
      if (stops.length) area.at = [0, 1].map((axis) => Number((stops.reduce((sum, stop) => sum + stop.at[axis], 0) / stops.length).toFixed(5))) as LngLat
      else problems.push(`Line ${part.line}: "${name}" needs its map numbers, like (20.71, -156.25)`)
    }
    trip.areas.push(area); trip.stops.push(...stops)
  }
  const place = (name: string, line: number) => {
    const id = find.get(slug(plain(name)))
    if (!id) problems.push(`Line ${line}: "${plain(name)}" isn't in the Places list`)
    return id
  }

  const used = new Set<string>()
  const unique = (wanted: string | undefined, name: string, day?: number) => {
    if (wanted) { used.add(wanted); return wanted }
    const base = slug(name) || 'item'
    let id = base
    if (used.has(id) && day) id = `${base}-day-${day}`
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`
    used.add(id)
    return id
  }
  // Ids written by hand win over ones made from names.
  for (const section of sections.filter((s) => !/^places$/i.test(s.head))) for (const { text: line } of [...section.lines, ...section.parts.flatMap((p) => [{ text: p.head }, ...p.lines])]) {
    const id = /\s\^([\w-]+)\s*$/.exec(line)?.[1]
    if (id) used.add(id)
  }

  const readThing = (block: Block, day?: number): Thing => {
    const { first, fields, id } = headline(block.text)
    const { start, end, rest } = leadTime(plain(first))
    const thing: Thing = { id: unique(id, rest, day), name: rest, kind: 'activity', known: 'yes' }
    if (start) thing.start = start
    if (end) thing.end = end
    let typed = false
    for (const field of fields) {
      const word = field.toLowerCase(), rank = /^#(\d+)$/.exec(field), pair = /^(dish|price|maps):\s*(.+)$/i.exec(field), link = linkField(field), when = whenField(field)
      if (meals.includes(word)) { thing.kind = 'meal'; thing.meal = word as Meal; typed = true }
      else if (activities.includes(word)) { thing.kind = 'activity'; thing.activity = word as Activity; typed = true }
      else if (word === 'stay' || word === 'travel') { thing.kind = word; typed = true }
      else if (rank) thing.rank = Number(rank[1])
      else if (when?.part) thing.part = when.part
      else if (when) problems.push(`Line ${block.line}: ${when.bad}`)
      else if (field.startsWith('@')) { const stop = place(field.slice(1).trim(), block.line); if (stop) thing.stop = stop }
      else if (field.startsWith('$')) thing.price = field
      else if (pair) thing[pair[1].toLowerCase() as 'dish' | 'price'] = pair[2]
      else if (link) thing.link = link
      else if (knownWord[word]) thing.known = knownWord[word]
      else problems.push(`Line ${block.line}: I don't know what "${field}" means`)
    }
    if (!typed) problems.push(`Line ${block.line}: say what "${rest}" is: ${[...meals, ...activities].join(', ')}, stay or travel`)
    return Object.assign(thing, words(block.children, rest))
  }

  for (const section of sections) {
    const dayHead = /^Day\s+(\d+)\s*(?::\s*(.*))?$/i.exec(section.head)
    if (dayHead) {
      const n = Number(dayHead[1])
      const h = headline(dayHead[2] ?? '')
      const day: Day = { n, date: plusDays(trip.start, n - 1), title: plain(h.first), segments: [] }
      if (h.fields.some((field) => /^(gap|maybe)$/i.test(field))) day.open = true
      const story: string[] = []
      for (const block of blocks(section.lines)) {
        const photo = image(block.text)
        const facts = solo.test(block.text)
        if (photo) (day.photos ??= []).push({ ...photo, alt: photo.alt || day.title })
        else if (facts) {
          const wake = new RegExp(`\\b(?:up|wake|woke(?: up)?)\\s+(?:at\\s+)?(${T})`, 'i').exec(block.text)
          const bed = new RegExp(`\\bbed\\s+(?:at\\s+)?(${T})`, 'i').exec(block.text)
          const slept = /\bslept at\s+(.+)$/i.exec(block.text)
          const date = /\bdate:?\s+(\d{4}-\d{2}-\d{2})/i.exec(block.text)
          if (wake) day.wake = readTime(wake[1])
          if (bed) day.bed = readTime(bed[1], undefined, true)
          if (date) day.date = date[1]
          if (slept) { const stop = place(slept[1], block.line); if (stop) day.sleep = stop }
          // a question to yourself is never the day's words
          if (!wake && !bed && !slept && !date && !/^\?\s/.test(block.text)) story.push(plain(block.text))
        } else if (block.bullet) {
          // something you did needs a ## part. A maybe or a gap without one just stays in the note
          const thing = readThing(block, n)
          if (thing.known !== 'lead' && thing.known !== 'slot') problems.push(`Line ${block.line}: put "${thing.name}" under a ## part of the day`)
        } else story.push(plain(block.text))
      }
      if (story.length) day.story = story.join('\n\n')
      for (const part of section.parts) {
        const head = headline(part.head), time = leadTime(plain(head.first))
        const segment: Segment = { id: unique(head.id, time.rest, n), name: time.rest, things: [], known: 'yes' }
        if (time.start) segment.start = time.start
        if (time.end) segment.end = time.end
        for (const field of head.fields) {
          const when = whenField(field)
          if (when?.part) segment.part = when.part
          else if (when) problems.push(`Line ${part.line}: ${when.bad}`)
          else if (knownWord[field.toLowerCase()]) segment.known = knownWord[field.toLowerCase()]
          else if (/^route:/i.test(field)) segment.route = field.slice(6).trim()
          else problems.push(`Line ${part.line}: I don't know what "${field}" means`)
        }
        const all = blocks(part.lines)
        const { photos, ...said } = words(all.filter((b) => !b.bullet).map((b) => b.text), segment.name)
        if (photos) problems.push(`Line ${part.line}: put the photos under one of the things in "${segment.name}"`)
        Object.assign(segment, said)
        segment.things = all.filter((b) => b.bullet).map((block) => readThing(block, n))
        pastMidnight(segment)
        day.segments.push(segment)
      }
      trip.days.push(day)
    } else if (/^maybe$/i.test(section.head)) trip.loose.push(...blocks(section.lines).filter((b) => b.bullet).map((block) => readThing(block)))
    else if (!/^(places|pages)$/i.test(section.head)) skipped.push(section.head)
  }

  for (const section of sections.filter((s) => /^pages$/i.test(s.head))) for (const part of section.parts) {
    const head = headline(part.head)
    const page: Page = { id: unique(head.id, head.first), title: plain(head.first), line: '', segments: [], tips: [] }
    for (const block of blocks(part.lines)) {
      const parts = /^parts:\s*(.+)$/i.exec(block.text)
      if (parts) for (const name of parts[1].split(',')) {
        const segment = trip.days.flatMap((day) => day.segments).find((s) => s.id === name.trim() || slug(s.name) === slug(name))
        if (segment) page.segments.push(segment.id)
        else problems.push(`Line ${block.line}: no part of a day is called "${name.trim()}"`)
      } else if (block.bullet) {
        const h = headline(block.text), cut = /^(.*?):\s+(.*)$/.exec(plain(h.first))
        const tip: Page['tips'][number] = { t: cut?.[1] ?? plain(h.first), d: cut?.[2] ?? '', known: 'yes' }
        for (const field of h.fields) {
          const link = linkField(field)
          if (link) tip.link = link
          else if (knownWord[field.toLowerCase()]) tip.known = knownWord[field.toLowerCase()]
          else problems.push(`Line ${block.line}: I don't know what "${field}" means`)
        }
        page.tips.push(tip)
      } else page.line = page.line ? `${page.line} ${plain(block.text)}` : plain(block.text)
    }
    trip.pages.push(page)
  }
  trip.days.sort((a, b) => a.n - b.n)
  return { trip, problems, skipped }
}

/** The same trip as a note. Reading it back gives the same trip. */
export function writeNote(trip: Trip): string {
  const out: string[] = []
  const stop = new Map(trip.stops.map((s) => [s.id, s]))
  const taken = new Set<string>()
  const tag = (id: string, name: string) => { const own = slug(name) === id && !taken.has(id); taken.add(id); return own ? '' : ` ^${id}` }
  const known = (k: Known) => (wordFor[k] ? ` | ${wordFor[k]}` : '')
  const when = (x: { start?: string; end?: string }) => (x.start ? `${showTime(x.start)}${x.end ? ` to ${showTime(x.end)}` : ''} ` : x.end ? `until ${showTime(x.end)} ` : '')
  const at = (p: LngLat) => `(${p[1]}, ${p[0]})`
  const photo = (p: Photo, name: string) => `![[${p.src.replace(/^.*\//, '')}${p.alt && p.alt !== name ? `|${p.alt}` : ''}]]`
  const said = (x: { line?: string; story?: string; ask?: string; photos?: Photo[] }, name: string) => [
    ...(x.line ? [x.line] : []),
    ...(x.story ? x.story.split('\n\n').map((p, i) => (!x.line && !i ? `story: ${p}` : p)) : []),
    ...(x.photos ?? []).map((p) => photo(p, name)),
    ...(x.ask ? [`? ${x.ask}`] : []),
  ]
  /** A place by its name when that reads back the same, else by its id. */
  const placeName = (id: string) => { const s = stop.get(id); return s && slug(s.name) === id ? s.name : id }
  const thing = (x: Thing) => {
    const fields = [x.meal ?? x.activity ?? x.kind, x.stop && `@ ${placeName(x.stop)}`, x.part && `when: ${x.part}`, x.rank && `#${x.rank}`, x.dish && `dish: ${x.dish}`, x.price && (x.price.startsWith('$') ? x.price : `price: ${x.price}`), x.link && `[${x.link.label}](${x.link.href})`].filter(Boolean)
    out.push(`- ${when(x)}${x.name} | ${fields.join(' | ')}${known(x.known)}${tag(x.id, x.name)}`, ...said(x, x.name).map((p) => `  - ${p}`))
  }

  out.push('---', ...([['id', trip.id], ['title', trip.title], ['place', trip.place], ['start', trip.start], ['end', trip.end], ['line', trip.line], ['ranks', trip.ranksFinal && 'final'], ['plans', trip.plans && 'shown'], ['cover', trip.cover?.src.replace(/^.*\//, '')], ['coverAlt', trip.cover?.alt !== trip.title && trip.cover?.alt]] as const).filter(([, v]) => v).map(([k, v]) => `${k}: ${/[:#"']/.test(String(v)) ? `"${v}"` : v}`), '---')
  for (const day of trip.days) {
    out.push('', `# Day ${day.n}: ${day.title}${day.open ? ' | gap' : ''}`)
    const facts = [day.date !== plusDays(trip.start, day.n - 1) && `date ${day.date}`, day.wake && `up ${showTime(day.wake)}`, day.bed && `bed ${showTime(day.bed, true)}`, day.sleep && `slept at ${placeName(day.sleep)}`].filter(Boolean) as string[]
    if (facts.length) { const line = facts.join(', '); out.push(line[0].toUpperCase() + line.slice(1)) }
    if (day.story) out.push('', day.story)
    for (const p of day.photos ?? []) out.push('', photo(p, day.title))
    for (const segment of day.segments) {
      out.push('', `## ${when(segment)}${segment.name}${segment.route ? ` | route: ${segment.route}` : ''}${segment.part ? ` | when: ${segment.part}` : ''}${known(segment.known)}${tag(segment.id, segment.name)}`)
      const text = said(segment, segment.name)
      if (text.length) out.push(text.join('\n\n'), ...(segment.things.length ? [''] : []))
      segment.things.forEach(thing)
    }
  }
  if (trip.pages.length) {
    out.push('', '# Pages')
    for (const page of trip.pages) {
      out.push('', `## ${page.title}${tag(page.id, page.title)}`)
      if (page.line) out.push(page.line, '')
      out.push(`parts: ${page.segments.join(', ')}`, '')
      for (const tip of page.tips) out.push(`- ${tip.t}${tip.d ? `: ${tip.d}` : ''}${tip.link ? ` | [${tip.link.label}](${tip.link.href})` : ''}${known(tip.known)}`)
    }
  }
  if (trip.loose.length) { out.push('', '# Maybe'); trip.loose.forEach(thing) }
  if (trip.areas.length) {
    out.push('', '# Places')
    for (const area of trip.areas) {
      out.push('', `## ${area.name} ${at(area.at)}${slug(area.name) === area.id ? '' : ` ^${area.id}`}`)
      for (const s of trip.stops.filter((x) => x.area === area.id)) out.push(`- ${s.name} ${at(s.at)}${s.rough ? ' | rough' : ''}${s.maps ? ` | maps: ${s.maps}` : ''}${slug(s.name) === s.id ? '' : ` ^${s.id}`}`)
    }
  }
  return `${out.join('\n')}\n`
}
