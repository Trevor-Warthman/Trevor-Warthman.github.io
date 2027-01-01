import { clock, partWords, type Day, type DayPart, type Meal, type Row, type Segment, type Trip } from "../trip-model.ts"

export const span = (a?: string, b?: string) => a && b ? `${clock(a)} to ${clock(b)}` : a ? clock(a) : b ? `Until ${clock(b)}` : ""

/** A line of a day: what stands in front, and the stops it is true for. Nothing here works out a time: it's in the note, or there's none. */
export type Line = { kind: "time" | "part" | "then" | ""; label: string; items: Row[]; /** said when the time has no stops of its own */ name?: string; known?: Segment["known"] }
/** The list shows when something began. Opening the day says until when */
const first = (x: { start?: string; end?: string }) => x.start ? clock(x.start) : span(undefined, x.end)
const cap = (t: string) => t[0].toUpperCase() + t.slice(1)
/** The part of the day in the part's own name: "Last morning in Kīhei" */
const inName = (s: Segment): DayPart | undefined => { const n = s.name.toLowerCase(); return partWords.find(p => new RegExp(`\\b${p}\\b`).test(n)) }
/** A name only speaks for what it can hold: a lunch isn't "morning" */
const over: Partial<Record<DayPart, Meal[]>> = { "early morning": ["lunch", "dinner"], morning: ["lunch", "dinner"], midday: ["dinner"], "after lunch": ["dinner"], afternoon: ["dinner"] }
/** What's known of when one thing was, past what its part already says: "5 PM", or "Morning" */
export const whenOf = (r: Row) => r.start && (r.start !== r.segment.start || (r.end && !r.segment.end)) ? span(r.start, r.end) : r.part && !r.start ? cap(r.part) : ""
/** The same for a part of the day: "8 AM to 1 PM", or "Morning" when the note says so and its name doesn't */
export const whenPart = (s: Segment) => span(s.start, s.end) || (s.part && !inName(s) ? cap(s.part) : "")

export function dayLines(d: Day, rows: Row[]): Line[] {
  const out: Line[] = []
  for (const s of d.segments) {
    if (s.known === "slot") continue
    const T = rows.filter(r => r.segment.id === s.id && r.known !== "slot"), named = s.start || s.end ? undefined : s.part ?? inName(s), held = !s.part && named ? over[named] : undefined
    // `open`: more stops can follow on this line. A single clock time belongs to one stop only
    let cur: Line | undefined, open = false
    const line = (kind: Line["kind"], label: string, more: boolean) => { const last = out[out.length - 1]; if (kind === "then" && last?.kind === "then") cur = last; else if (kind === "part" && last?.kind === "part" && last.label === label) cur = last; else out.push(cur = { kind, label, items: [], known: s.known }); open = more }
    if (s.start && s.end && T.length > 1 && !T[0].start) { line("time", first(s), false); cur!.name = s.name } // "8 AM Boat", then what happened on it
    else if (s.start || s.end) line("time", first(s), true)
    else if (named) line("part", cap(named), true)
    for (const r of T) {
      const own = r.start && !(r.start === s.start && cur?.kind === "time" && open && (!cur.items.length || s.end)) ? first(r) : "", part = !r.start && r.part ? cap(r.part) : ""
      if (own) line("time", own, false)
      else if (part) line("part", part, true)
      else if (!open || !cur || (held && r.meal && held.includes(r.meal))) line(out.length ? "then" : "", "", true)
      cur!.items.push(r)
      if (cur!.kind === "time") open = false
    }
    // a part whose stops all have times of their own needs no line; a stretch like "8 AM to 1 PM" keeps its name
    for (const l of out.filter(l => !l.items.length && !l.name)) { if (!T.length || (s.end && s.start)) l.name = s.name; else out.splice(out.indexOf(l), 1) }
  }
  return out
}
export type Night = { bed?: string; up?: string; /** the stop slept at */ at?: string; nights: number }
/** The night after a day, from what the note says: where, and bed and wake times where it has them. Days with nothing in them are passed over, and their nights count here. */
export function nightAfter(trip: Trip, d: Day, next?: Day): Night | undefined {
  const last = trip.days[trip.days.length - 1].n, D = trip.days.filter(x => x.n >= d.n && x.n < (next?.n ?? last + 1)), beds = [...new Set(D.map(x => x.sleep))], bed = D[D.length - 1].bed, up = next?.wake, at = beds.length === 1 ? beds[0] : undefined
  return at || bed || up ? { bed, up, at, nights: D.length } : undefined
}
