// The one shape every trip view reads: timeline, map, write-up, food, activities, rankings, and the site's own lists.
// No imports, JSON-safe data, so notes can be turned into it at build time.

/** Lowercase words joined by dashes. Unique in the whole trip, because it is also the anchor: #harbor */
export type Id = string
/** [longitude, latitude] */
export type LngLat = [number, number]
/** Local time at the place, 24-hour "HH:MM". After midnight keeps counting, so a 12:30 AM bedtime is "24:30". */
export type Time = string

/** How we know it. Friends see everything but "lead" and "slot", with no word on how sure that is, except "plan only" on a trip that shows its plans. The draft says it quietly. */
export type Known =
  | "yes" // our own words, or proof from afterwards
  | "booked" // a booking or calendar entry, not proof they did it
  | "noted" // the last plan in the notes, made on the day or just before. Not proof
  | "planned" // in the itinerary only, nothing later says it happened
  | "lead" // mentioned, but the details or the place still need checking
  | "slot" // a gap: we know something belongs here, not what

export type Photo = { src: string; alt: string; w: number; h: number; /** the same photo, small enough for a phone */ small?: string; /** and as small as a stamp, for the map and the lists */ tiny?: string }
export type Link = { label: string; href: string }

/** Level 1 on the map. A big place you'd name to a friend: Haleakalā, Kīhei, Hāna. */
export type Area = { id: Id; name: string; at: LngLat }
/** Level 2 on the map. One exact spot inside an area: a lookout, a beach, a restaurant. */
export type Stop = { id: Id; name: string; area: Id; at: LngLat; /** the pin is a rough spot */ rough?: boolean; /** search words for a maps link */ maps?: string }

/** Every word a note can use for what a thing is, in the order pages list them. A new one goes here, with its heading in pages/read.ts. */
export const mealWords = ["breakfast", "lunch", "dinner", "snack", "drinks", /* which meal it was isn't known */ "food"] as const
export const activityWords = ["town", "hike", "beach", "water", "wildlife", "view", "landmark", "museum", "garden", "drive", "sight", "show", "shop", "game", "event"] as const
/** Parts of a day a note can give with "when:", for something with no clock time */
export const partWords = ["early morning", "morning", "midday to afternoon", "midday", "after lunch", "late afternoon", "afternoon", "early evening", "evening", "night"] as const
export type DayPart = (typeof partWords)[number]
export type Meal = (typeof mealWords)[number]
export type Activity = (typeof activityWords)[number]
/** Level 3. One thing done, seen or eaten. Several can share a stop. */
export type Thing = {
  id: Id
  name: string
  /** "meal" and "activity" feed their own views. "stay" is a check in, "travel" is a flight. The last two are never ranked. */
  kind: "meal" | "activity" | "stay" | "travel"
  meal?: Meal
  activity?: Activity
  /** where it happened. Left out when we don't know yet, or when it has no one spot */
  stop?: Id
  start?: Time
  end?: Time
  /** "morning", when that's known and the clock time isn't */
  part?: DayPart
  /** 1 is the best thing of the whole trip. Unique across the trip. Gaps are fine, the pages close them up */
  rank?: number
  /** one plain sentence for a friend. Shown everywhere */
  line?: string
  /** the longer story, blank line between paragraphs. Shown in one place only */
  story?: string
  dish?: string
  price?: string
  photos?: Photo[]
  link?: Link
  known: Known
  /** what's missing, in a few words: "what you saw". Shows as a small mark, in draft only */
  ask?: string
}
/** A big chunk of a day: "Boat", "South coast". Tapping it anywhere selects all its things. */
export type Segment = {
  id: Id
  name: string
  start?: Time
  end?: Time
  /** "morning", for all its things, when that's known and the clock time isn't */
  part?: DayPart
  line?: string
  story?: string
  things: Thing[]
  /** key into Trip.routes, for the line on the map */
  route?: string
  known: Known
  ask?: string
}
export type Day = {
  /** 1, 2, 3 */
  n: number
  /** "2026-12-12" */
  date: string
  title: string
  wake?: Time
  bed?: Time
  /** the stop they slept at */
  sleep?: Id
  story?: string
  segments: Segment[]
  photos?: Photo[]
  /** the title is a gap filler, not a real title */
  open?: boolean
}
/** A sub-article: one or more segments a friend would want on their own, plus the how-to that only fits there. */
export type Page = { id: Id; title: string; line: string; segments: Id[]; /** what to book, bring and know */ tips: { t: string; d: string; link?: Link; known: Known }[] }

/** One thing booked ahead. Its words are a line in article.md, this ties it to what it was for */
export type Booking = { id: Id; name: string; /** ids of things or parts of a day */ items: Id[]; /** the days it was used */ days: number[]; /** the page where it can be booked */ go?: Link; /** what the official page says about booking it close to the day */ late?: string; /** when it can first be booked, in days before the day it is for. More than one when more come out later */ release?: { days: number; at?: string }[]; /** the day it was made, "2026-11-04", and the time where we know it */ date?: string; time?: Time; /** with whom: "Expedia" */ how?: string; line?: string; /** how it could be cancelled */ cancel?: string; paid?: Paid; /** only where we don't know what we paid */ posted: Price[] }
/** What we paid. `about` when it's worked out */
export type Paid = { usd: number; for?: string; about?: boolean }
/** A price an official page listed, never what we paid */
export type Price = { what: string; usd: number }
/** A walk: numbers from the page in `source`, and its real line on the ground. `part` when we did some of it: the line is the trail, not how far we got */
export type Trail = { name?: string; miles?: number; climbFeet?: number; minutes?: number; timeText?: string; shape?: string; level?: string; part?: boolean; note?: string; source?: Link; lines?: LngLat[][]; start?: LngLat; end?: LngLat; startName?: string; endName?: string; marks?: { name: string; at: LngLat }[]; /** the ground along the walk, evenly spaced */ heights?: { miles: number; feet: number[] } }
type Had = { what: string; note?: string; usd?: number }
/** What a stop's own page shows beyond its line in the note. Every part is optional and shows only when it's there */
export type StopInfo = { did?: string; trail?: Trail; ate?: Had[]; bought?: Had[]; paid?: Paid; posted?: (Price & { for?: string })[]; know?: { label: string; text: string }[]; address?: string; /** search words for a maps link */ maps?: string; links?: Link[]; noDrive?: boolean }
/** More on one stay. `id` is the check in it belongs to */
export type StayInfo = { id: Id; checkIn?: string; checkOut?: string; line?: string; note?: string; room?: string; has: string[]; /** things or parts of a day done from here */ from: Id[]; fees: Price[]; link?: Link }

export type Trip = {
  id: Id
  title: string
  place: string
  /** dates as "2026-12-12" */
  start: string
  end: string
  line: string
  cover?: Photo
  /** the opening of the post. With one, the trip page is an article: each day's `story` is what you read, and its stops follow in a light list */
  opening?: string
  /** what was booked ahead, between the opening and the first day. Its "- " lines each start with a link to what was booked */
  planning?: { id: Id; title: string; story: string }
  bookings?: Booking[]
  stays?: StayInfo[]
  /** more on single things, by thing id. From stops.json */
  details?: Record<Id, StopInfo>
  /** the day the facts in there were read, "2026-12-31" */
  detailsOn?: string
  /** the best things in no order, for as long as there's no real ranking */
  favorites?: Id[]
  /** the day the listed prices were read, "2026-12-30" */
  pricesOn?: string
  /** the end of the post, under its own heading */
  closing?: { id: Id; title: string; story: string }
  areas: Area[]
  stops: Stop[]
  days: Day[]
  pages: Page[]
  /** true once we have settled the order. Until then friends see no ranks at all */
  ranksFinal?: boolean
  /** the write-up is still mostly the plan, so the public page says "plan only" on each thing that is */
  plans?: boolean
  routes: Record<string, LngLat[]>
  /** things mentioned that we can't put on a day yet. Draft only */
  loose: Thing[]
  /** the few things only we can fill in, for the end of the private page. Draft only, never in the note */
  asks?: string[]
}

// ---- Reading it. Every view goes through these, so nothing is counted twice. ----

/** A thing with everything above it */
export type Row = Thing & { /** place in the trip, from 1 */ n: number; day: Day; segment: Segment; at?: Stop; area?: Area; page?: Page; /** what we booked ahead for it */ booking?: Booking }

const open = (k: Known) => k !== "lead" && k !== "slot"

// ---- Words, from article.md. An opening, a closing and a day's story are plain paragraphs that can hold [words](#thing-id), [words](https://...), **bold** and lines starting with "- ". ----
/** A piece of a paragraph. `id` is a thing, a stop, a part, a page or "day-3" */
export type Bit = { text: string; id?: string; href?: string; strong?: boolean }
export function bits(text: string): Bit[] {
  const out: Bit[] = []
  let at = 0
  for (const m of text.matchAll(/\[([^\]]+)\]\((#[\w-]+|https?:[^)\s]+)\)|\*\*([^*]+)\*\*/g)) {
    if (m.index > at) out.push({ text: text.slice(at, m.index) })
    out.push(m[3] ? { text: m[3], strong: true } : m[2][0] === "#" ? { text: m[1], id: m[2].slice(1) } : { text: m[1], href: m[2] })
    at = m.index + m[0].length
  }
  if (at < text.length) out.push({ text: text.slice(at) })
  return out
}
/** The words alone, for search and for pages without scripts */
export const bare = (text = "") => bits(text).map(b => b.text).join("").replace(/^(?:- |### )/gm, "")
const paragraphs = (t: Trip) => [t.opening, t.planning?.story, ...t.days.map(d => d.story), t.closing?.story].filter(Boolean) as string[]
/** The public version of a trip: no gaps, no leads, no questions, no ranks that are not settled. Nothing on how sure we are either, unless the trip shows its plans */
export function publicTrip(t: Trip): Trip {
  const say = (k: Known): Known => (t.plans && k === "planned" ? k : "yes")
  const things = (l: Thing[]) => l.filter(x => open(x.known)).map(({ ask: _, rank, ...x }) => ({ ...x, ...(rank && t.ranksFinal ? { rank } : {}), known: say(x.known) }))
  const days = t.days.map(({ story, ...d }) => ({ ...d, ...(story && !d.open ? { story } : {}), segments: d.segments.filter(s => open(s.known)).map(({ ask: _, ...s }) => ({ ...s, known: say(s.known), things: things(s.things) })) }))
  const kept = new Set(days.flatMap(d => d.segments.map(s => s.id)))
  const pages = t.pages.map(p => ({ ...p, segments: p.segments.filter(id => kept.has(id)), tips: p.tips.filter(x => open(x.known)).map(x => ({ ...x, known: "yes" as const })) })).filter(p => p.segments.length > 0)
  const { asks: _, ...rest } = t
  // words that pointed at something kept back stay, without the link
  const here = new Set([...kept, ...days.flatMap(d => d.segments.flatMap(s => s.things.map(x => x.id)))]), only = (l: Id[]) => l.filter(x => here.has(x))
  const bookings = t.bookings?.map(b => ({ ...b, items: only(b.items) })).filter(b => b.items.length)
  const ids = new Set([...here, ...pages.map(p => p.id), t.closing?.id ?? "", t.planning?.id ?? "", ...(bookings ?? []).map(b => b.id), ...days.flatMap(d => ["day-" + d.n, ...d.segments.flatMap(s => s.things.map(x => x.stop ?? ""))])])
  const said = (text: string) => text.replace(/\[([^\]]+)\]\(#([\w-]+)\)/g, (all, words, to) => ids.has(to) ? all : words)
  const plan = { ...(bookings ? { bookings } : {}), ...(t.stays ? { stays: t.stays.filter(s => here.has(s.id)).map(s => ({ ...s, from: only(s.from) })) } : {}), ...(t.details ? { details: Object.fromEntries(Object.entries(t.details).filter(([id]) => here.has(id))) } : {}), ...(t.favorites ? { favorites: only(t.favorites) } : {}), ...(t.planning ? { planning: { ...t.planning, story: said(t.planning.story) } } : {}) }
  return { ...rest, ...plan, ...(t.opening ? { opening: said(t.opening) } : {}), ...(t.closing ? { closing: { ...t.closing, story: said(t.closing.story) } } : {}), loose: [], pages, days: days.map(d => d.story ? { ...d, story: said(d.story) } : d) }
}
export function rows(t: Trip): Row[] {
  const S = new Map(t.stops.map(s => [s.id, s])), A = new Map(t.areas.map(a => [a.id, a]))
  // Ranks close up: 1, 2, 3, 6, 65 reads as 1 to 5 until the ones between are ranked
  const order = t.days.flatMap(d => d.segments.flatMap(s => s.things)).filter(x => x.rank && x.known !== "slot").sort((a, b) => a.rank! - b.rank!).map(x => x.id)
  let n = 0
  return t.days.flatMap(day => day.segments.flatMap(segment => segment.things.map(x => {
    const at = x.stop ? S.get(x.stop) : undefined
    return { ...x, rank: x.rank && x.known !== "slot" ? order.indexOf(x.id) + 1 : undefined, n: ++n, day, segment, at, area: at && A.get(at.area), page: t.pages.find(p => p.segments.includes(segment.id)), booking: t.bookings?.find(b => b.items.includes(x.id)) }
  })))
}
/** The best of the trip: its top ten once the ranks are real, else the favorites, in the order they happened */
export const best = (t: Trip, r: Row[]) => t.ranksFinal ? ranked(r).slice(0, 10) : r.filter(x => t.favorites?.includes(x.id))
/** Things you did, not flights, check ins, maybes or gaps */
export const counted = <T extends Thing>(r: T[]) => r.filter(x => (x.kind === "meal" || x.kind === "activity") && open(x.known))
export const meals = (r: Row[]) => r.filter(x => x.kind === "meal")
export const activities = (r: Row[]) => r.filter(x => x.kind === "activity")
export const ranked = (r: Row[]) => r.filter(x => x.rank).sort((a, b) => a.rank! - b.rank!)
export const unranked = (r: Row[]) => counted(r).filter(x => !x.rank)
/** "24:30" to minutes after that day's midnight */
export const mins = (t: Time) => { const [h, m] = t.split(":").map(Number); return h * 60 + m }
export const clock = (t: Time) => { const m = mins(t) % 1440, h = Math.floor(m / 60); return `${h % 12 || 12}${m % 60 ? ":" + String(m % 60).padStart(2, "0") : ""} ${h < 12 ? "AM" : "PM"}` }

/** Mistakes that would break a link, a count or the map. Empty when all is well. Run it in the build. */
export function check(t: Trip): string[] {
  const bad: string[] = [], seen = new Set<string>(), rank = new Map<number, string>(), stop = new Set(t.stops.map(s => s.id)), area = new Set(t.areas.map(a => a.id)), seg = new Set<string>()
  const id = (x: string, what: string) => { if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(x)) bad.push(`${what} id "${x}" needs lowercase words and dashes`); if (seen.has(x)) bad.push(`id "${x}" is used twice`); seen.add(x) }
  const time = (x: Time | undefined, w: string) => { if (x && !/^[0-2]\d:[0-5]\d$/.test(x)) bad.push(`${w}: time "${x}" should look like 07:30`) }
  const order = (x: { start?: Time; end?: Time }, w: string) => { if (x.start && x.end && x.end < x.start) bad.push(`${w} ends before it starts`) }
  t.stops.forEach(s => { if (!area.has(s.area)) bad.push(`stop "${s.id}" is in an unknown area "${s.area}"`); if (Math.abs(s.at[1]) > 90 || Math.abs(s.at[0]) > 180) bad.push(`stop "${s.id}" may have its numbers swapped`) })
  const thing = (x: Thing) => {
    id(x.id, "thing"); time(x.start, x.id); time(x.end, x.id); order(x, `"${x.id}"`)
    if (["food", "activities", "ranked", "stays", "copy"].includes(x.id)) bad.push(`thing "${x.id}" has the name of one of the trip's own pages. Give it another, like ^our-${x.id}`)
    if (x.stop && !stop.has(x.stop)) bad.push(`thing "${x.id}" is at an unknown stop "${x.stop}"`)
    if (x.kind === "meal" && !x.meal) bad.push(`meal "${x.id}" needs ${mealWords.join(", ")}`)
    if (x.kind === "activity" && !x.activity) bad.push(`activity "${x.id}" needs a type`)
    if (x.rank) { const o = rank.get(x.rank); if (o) bad.push(`"${x.id}" and "${o}" are both number ${x.rank}`); rank.set(x.rank, x.id) }
  }
  t.days.forEach(d => { time(d.wake, "day " + d.n); time(d.bed, "day " + d.n); if (d.sleep && !stop.has(d.sleep)) bad.push(`day ${d.n} sleeps at an unknown stop`); d.segments.forEach(s => { id(s.id, "segment"); seg.add(s.id); time(s.start, s.id); time(s.end, s.id); order(s, `"${s.id}"`); if (s.route && !t.routes[s.route]) bad.push(`segment "${s.id}" has an unknown route`); s.things.forEach(thing) }) })
  t.loose.forEach(thing)
  t.pages.forEach(p => { id(p.id, "page"); p.segments.forEach(s => { if (!seg.has(s)) bad.push(`page "${p.id}" points at an unknown segment "${s}"`) }) })
  if (t.closing) id(t.closing.id, "closing")
  if (t.planning) id(t.planning.id, "planning")
  t.bookings?.forEach(b => id(b.id, "booking"))
  const need = (l: Id[] = [], what: string) => l.forEach(x => { if (!seen.has(x)) bad.push(`${what} points at "${x}", which isn't in the trip`) })
  t.bookings?.forEach(b => { need(b.items, `booking "${b.id}"`); b.days.forEach(n => { if (!t.days.some(d => d.n === n)) bad.push(`booking "${b.id}" is used on day ${n}, which isn't in the trip`) }) })
  t.stays?.forEach(s => need([s.id, ...s.from], `stay "${s.id}"`)); need(t.favorites, "favorites")
  const all = new Set([...seen, ...stop, ...t.days.map(d => "day-" + d.n)])
  paragraphs(t).forEach(p => bits(p).forEach(b => { if (b.id && !all.has(b.id)) bad.push(`"${b.text}" links to "#${b.id}", which isn't in the trip`) }))
  // a link that didn't read as one would show its brackets on the page
  paragraphs(t).forEach(p => bits(p).forEach(b => { if (/\]\(|\*\*/.test(b.text)) bad.push(`"${b.text.slice(0, 60)}" has a link or bold text that doesn't close, or one inside the other`) }))
  return bad
}
/** What a meal was, only when its name doesn't say it already */
export function newDish({ name, dish }: { name: string; dish?: string }) { const said = name.toLowerCase(); return dish && dish.toLowerCase().split(/[^\p{L}’']+/u).some(w => w.length > 3 && !said.includes(w)) ? dish : undefined }
