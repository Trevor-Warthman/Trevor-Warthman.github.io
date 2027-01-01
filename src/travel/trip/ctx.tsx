import { createContext, useContext, type ReactNode } from "react"
import { SiteLink } from "../../router"
import { focusOn } from "./focus"
import { subWord } from "../pages/read"
import { activityWords, bits, clock, type Activity, type Booking, type Day, type Known, type Row, type Trip } from "../trip-model"

/** Eight day colors, checked for color blindness side by side on white and on the dark map. The day number always shows too. */
export const dayColor = (n: number) => ["#cf9833", "#4f8ff0", "#e8703a", "#1fae8c", "#a878ea", "#86aa28", "#e8628f", "#2fa9cc"][(n - 1) % 8]
/** What's picked. One thing at a time, and every view reacts to it. */
export type Pick = { kind: "all" } | { kind: "day"; n: number } | { kind: "group"; id: string } | { kind: "stop"; id: string }
export type PageId = "" | "food" | "activities" | "ranked" | "stays" | (string & {})
/** Where the article first tells each thing and each part of a day. Links from the map, the timeline and the lists land there. */
export type Told = { things: Set<string>; /** part id to the paragraph of its day where it starts */ parts: Map<string, number> }
export function toldIn(t: Trip, rows: Row[]): Told {
  const things = new Set<string>(), parts = new Map<string, number>()
  if (t.opening) for (const d of t.days) paragraphs(d.story).forEach((p, i) => bits(p).forEach(b => {
    const r = b.id ? rowFor(rows, b.id, d.n, things) : undefined, part = d.segments.find(s => s.id === b.id)?.id ?? (r?.day.n === d.n ? r.segment.id : undefined)
    if (part && !parts.has(part)) parts.set(part, i)
    if (r?.day.n === d.n) things.add(r.id)
  }))
  return { things, parts }
}
/** The thing a link means: by its own id, or the one at that stop, that day's first */
export const paragraphs = (t = "") => t.split(/\n\s*\n/).filter(Boolean)
export const rowFor = (rows: Row[], id: string, day?: number, but?: Set<string>) => rows.find(r => r.id === id) ?? rows.find(r => r.stop === id && r.day.n === day && !but?.has(r.id)) ?? rows.find(r => r.stop === id && r.day.n === day) ?? rows.find(r => r.stop === id)
export type Ctx = { told: Told; trip: Trip; rows: Row[]; total: number; draft: boolean; href: (page: PageId, anchor?: string) => string; pick: Pick; setPick: (p: Pick) => void; /** the day standing open on the timeline */ open: number | null; setOpen: (n: number | null) => void; /** open its day on the timeline and show it there */ onLine: (id: string) => void; here: PageId }
export const TripCtx = createContext<Ctx>(null!)
export const useTrip = () => useContext(TripCtx)

export const inPick = (p: Pick, r: Row) => p.kind === "all" || (p.kind === "day" ? r.day.n === p.n : p.kind === "group" ? r.segment.id === p.id : r.stop === p.id)
export const calm = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches
export const actName = Object.fromEntries(activityWords.map(id => [id, subWord(id)])) as Record<Activity, string>
const D = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
export const when = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return { dow: D[new Date(Date.UTC(y, m - 1, d)).getUTCDay()], md: `${M[m - 1]} ${d}`, y } }
export { span } from "./day"
export const some = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`

/** "Day 4" on its color. The word always shows: a number alone says nothing to a stranger */
export const DayNo = ({ d, big }: { d: Day; big?: boolean }) => <i className={"mt-no" + (big ? " big" : "")} style={{ background: dayColor(d.n) }}><span>Day </span>{d.n}</i>
/** "Day 3", "Days 1, 8", "Days 6 to 8" */
export const daysWord = (ds: number[]) => { const l = [...ds].sort((a, b) => a - b), row = l.length > 2 && l.every((n, i) => !i || n === l[i - 1] + 1); return `${l.length > 1 ? "Days" : "Day"} ${row ? `${l[0]} to ${l[l.length - 1]}` : l.join(", ")}` }
/** How good it was: its place across the whole trip */
export function Rank({ r, big }: { r: { rank?: number }; big?: boolean }) {
  const { total } = useTrip()
  return r.rank ? <span className={"mt-rank" + (r.rank <= 3 ? " top" : r.rank <= 10 ? " ten" : "") + (big ? " big" : "")} title={`Number ${r.rank} of ${total} on this trip`}><span aria-hidden="true">No. </span><span className="mt-sr">Number </span>{r.rank}</span> : null
}
/** Draft only: one small mark for what isn't here yet. Friends never see it. */
export function Miss({ what }: { what: (string | undefined | false)[] }) {
  const l = what.filter(Boolean) as string[]
  return useTrip().draft && l.length ? <p className="mt-miss"><i aria-hidden="true" />Missing: {l.length > 1 ? l.slice(0, -1).join(", ") + " and " + l[l.length - 1] : l[0]}</p> : null
}
const sure: Partial<Record<Known, string>> = { booked: "booked", noted: "your last plan", planned: "plan only", lead: "maybe" }
/** How sure a whole day is, when all its parts agree. Said once at the top of the day instead of on every line. */
export const dayKnown = (d: Day): Known | undefined => { const k = new Set(d.segments.filter(s => s.known !== "slot").map(s => s.known)); return k.size === 1 ? [...k][0] : undefined }
/** A quiet word where we have a booking or a plan, not his word. Draft only, but for "plan only" on a trip that shows its plans: a public trip holds no other plan. Left out when what it sits in already says it. */
export const Sure = ({ k, than }: { k?: Known; than?: Known }) => (useTrip().draft || k === "planned") && k && k !== than && sure[k] ? <em className="mt-sure">{sure[k]}</em> : null
/** Bring a spot into view and mark it for a moment. The page also runs this when the address changes. */
export function reveal(id: string, jump = false) {
  setTimeout(() => { const e = document.getElementById(id); if (!e) return; /* a day's stops may be folded away */ for (let d = e.closest("details"); d; d = d.parentElement?.closest("details") ?? null) d.open = true; e.scrollIntoView({ block: e.matches("li, .mt-w, .mt-p") && e.offsetHeight < innerHeight * .4 ? "center" : "start", behavior: jump || calm() ? "instant" : "smooth" }); const m = (e.matches(".mt-day") && e.querySelector("header")) || e; m.classList.remove("mt-found"); void m.offsetWidth; m.classList.add("mt-found"); focusOn(e); setTimeout(() => m.classList.remove("mt-found"), 2600) }, 60)
}
/** Link to a thing's own page */
export function ToThing({ r, className, children, onClick }: { r: Row; className?: string; children: ReactNode; onClick?: () => void }) {
  return <SiteLink className={className} href={useTrip().href(r.id)} onClick={onClick}>{children}</SiteLink>
}
export const usd = (n: number) => "$" + n.toLocaleString("en-US", n % 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : {})
/** What something cost: what we paid when we know it, else what its page listed */
export const cost = (b: Booking) => b.paid ? `${b.paid.about ? "About " : ""}${usd(b.paid.usd)}${b.paid.for ? " for " + b.paid.for : ""}` : b.posted.map(p => `${usd(p.usd)} ${p.what}`).join(", ") + (b.posted.length ? ", posted" : "")
const MM = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
export const longDay = (iso: string) => { const [, m, d] = iso.split("-").map(Number); return `${MM[m - 1]} ${d}` }
/** From a thing to the line that says when, how and for how much it was booked */
export function ToBooking({ r, children }: { r: Row; children?: ReactNode }) {
  const { trip, href, here } = useTrip()
  return r.booking && trip.planning ? <SiteLink className="mt-bk" href={href("", r.booking.id)} aria-label={`How we booked it: ${r.booking.name}`} onClick={() => { if (!here) reveal(r.booking!.id) }}>{children ?? "booking"}</SiteLink> : null
}
/** The days something was used, each a way to that day: 1 to 4 in a row reads as its first and last */
export function Days({ days }: { days: number[] }) {
  const { trip, href, here } = useTrip(), D = trip.days.filter(d => days.includes(d.n)), row = D.length > 2 && D.every((d, i) => !i || d.n === D[i - 1].n + 1), L = row ? [D[0], D[D.length - 1]] : D
  return <span className="mt-days">{L.map((d, i) => <span key={d.n}>{i > 0 && row && <small>to</small>}<SiteLink href={href("", "day-" + d.n)} aria-label={`Day ${d.n}: ${d.title}`} title={`Day ${d.n}`} onClick={() => { if (!here) reveal("day-" + d.n) }}><DayNo d={d} /></SiteLink></span>)}</span>
}
/** Show where one thing was. Pressed again, the whole trip is back */
export function OnMap({ r }: { r: Row }) {
  const { pick, setPick } = useTrip(), on = pick.kind === "stop" && pick.id === r.stop
  return <button type="button" className="mt-find" aria-pressed={on} aria-label={r.at!.name + ", show on the map"} title="On the map" onClick={() => setPick(on ? { kind: "all" } : { kind: "stop", id: r.at!.id })}><Icon n="pin" /></button>
}
/** The way back: a thing, a part or a day ("day-5") at its place on the timeline */
export const lineId = (id: string) => "timeline-" + id
export function ToLine({ id, name, className, children, onClick }: { id: string; name: string; className?: string; children?: ReactNode; onClick?: () => void }) {
  const { href, here, onLine } = useTrip()
  return <SiteLink className={className} href={href("", lineId(id))} aria-label={name + ", show on the timeline"} title="On the timeline" onClick={() => { onClick?.(); if (!here) onLine(id) }}>{children ?? <Icon n="line" />}</SiteLink>
}
const P = { line: "M4 6h8M8 12h10M12 18h8", pin: "M12 21c4.5-5 7-8.3 7-11.5A7 7 0 0 0 5 9.5C5 12.7 7.5 16 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z", plus: "M12 5v14M5 12h14", minus: "M5 12h14", x: "M6 6l12 12M18 6L6 18", grow: "M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7", right: "M5 12h14M13 6l6 6-6 6", back: "M19 12H5M11 6l-6 6 6 6", down: "M6 9l6 6 6-6", out: "M7 17L17 7M9 7h8v8" }
export const Icon = ({ n }: { n: keyof typeof P }) => <svg className="mt-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" aria-hidden="true"><path d={P[n]} /></svg>
