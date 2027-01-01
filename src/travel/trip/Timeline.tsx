import { SiteLink } from "../../router"
import { useLayoutEffect, useRef } from "react"
import { clock, newDish, type Day, type Row } from "../trip-model"
import { DayNo, Icon, Miss, OnMap, Rank, Sure, ToBooking, ToThing, dayColor, dayKnown, inPick, lineId, reveal, span, useTrip, when } from "./ctx"
import { dayLines, nightAfter, whenOf, whenPart } from "./day"

/** The trip day by day: each day's stops in order, with a clock time only where we have one, and the nights between. Press a day for its links, bookings and places on the map. */
export function Timeline() {
  const { trip, rows, pick, setPick, open, setOpen, href, draft } = useTrip()
  // When the day above closes, the one you pressed stays under your finger. Safari doesn't do that by itself.
  const pressed = useRef<{ e: HTMLElement; top: number } | null>(null), hold = (e: HTMLElement, to: number | null) => { if (to !== open) pressed.current = { e, top: e.getBoundingClientRect().top } }
  useLayoutEffect(() => { const was = pressed.current; pressed.current = null; if (was) scrollBy({ top: was.e.getBoundingClientRect().top - was.top, behavior: "instant" }) }, [open])
  const D = trip.days.filter(d => draft || d.segments.length)
  if (!D.length) return null
  return <section className="mt-tl" id="timeline" aria-labelledby="timeline-h"><h2 id="timeline-h">Day by day</h2>
    <ol>{D.map((d, i) => { const w = when(d.date), R = rows.filter(r => r.day.n === d.n), is = open === d.n, dim = pick.kind !== "all" && !(pick.kind === "day" ? pick.n === d.n : R.some(r => inPick(pick, r)))
      return <li key={d.n} id={lineId("day-" + d.n)} className={(is ? "open " : "") + (dim ? "dim" : "")} style={{ ["--c" as string]: dayColor(d.n) }}>
        <div className="mt-tl-r"><button type="button" className="mt-tl-d" aria-expanded={is} onClick={e => { hold(e.currentTarget, is ? null : d.n); setOpen(is ? null : d.n); setPick(is ? { kind: "all" } : { kind: "day", n: d.n }) }}><DayNo d={d} /><span>{!d.open && <b>{d.title}</b>}<small>{w.dow}, {w.md} <Sure k={dayKnown(d)} /></small></span><Icon n={is ? "minus" : "plus"} /></button>
          {!is && <Lines d={d} R={R} first={!i} />}</div>
        {is && <Open d={d} R={R} />}
        <Slept d={d} next={D[i + 1]} /></li> })}</ol>
  </section>
}
/** opened, a stop says its clock time even when its part starts with it */
const timeOf = (r: Row) => r.start ? span(r.start, r.end) : whenOf(r)
function Open({ d, R }: { d: Day; R: Row[] }) {
  const { pick, href } = useTrip()
  return <div className="mt-tl-o">
    <ol>{d.segments.map(s => { const T = R.filter(r => r.segment.id === s.id && r.known !== "slot"); return s.known === "slot" ? null : <li key={s.id} id={lineId(s.id)} className={pick.kind === "group" && pick.id === s.id ? "on" : ""}><SiteLink className="mt-tl-s" href={href("", s.id)} onClick={() => reveal(s.id)}><b>{s.name}</b><small>{whenPart(s)}</small><Sure k={s.known} than={dayKnown(d)} /></SiteLink>
      <ul className={T.some(r => timeOf(r)) ? "" : "no-t"}>{T.map(r => <li key={r.id} id={lineId(r.id)}><ToThing r={r}>{T.some(r => timeOf(r)) && <time>{timeOf(r)}</time>}<span>{r.name} <Sure k={r.known} than={s.known} />{newDish(r) && <small>{newDish(r)}</small>}</span><Rank r={r} /></ToThing><ToBooking r={r} />{r.at && <OnMap r={r} />}</li>)}</ul></li> })}</ol><Miss what={d.segments.flatMap(s => s.known === "slot" ? [s.ask] : R.filter(r => r.segment.id === s.id && r.known === "slot").map(r => r.ask))} />
    {!d.open && <SiteLink className="mt-go" href={href("", "day-" + d.n)} onClick={() => reveal("day-" + d.n)}>Read day {d.n}<Icon n="down" /></SiteLink>}</div>
}
function Lines({ d, R, first }: { d: Day; R: Row[]; first: boolean }) {
  const L = dayLines(d, R), all = dayKnown(d), up = first && d.wake
  return <ul className="mt-tl-l">{up && <li className="time"><b>{clock(up)}</b><span>Got up</span></li>}{L.map((l, i) => <li key={i} className={l.kind}><b>{l.label.replace(/ (?=[AP]M)/g, "\u00a0")}</b><span>{l.items.length ? l.items.map(r => <span key={r.id}>{r.name} <Sure k={r.known} than={all} /></span>) : l.name}</span></li>)}</ul>
}
const Moon = () => <svg className="mt-ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" /></svg>
/** The night between two days: where, and when to bed and up, each only where we wrote it down */
function Slept({ d, next }: { d: Day; next?: Day }) {
  const { trip, rows, href } = useTrip(), n = nightAfter(trip, d, next)
  if (!n) return null
  const at = n.at && trip.stops.find(s => s.id === n.at), stay = rows.find(r => r.kind === "stay" && r.stop === n.at), t = [n.bed && "bed at " + clock(n.bed), n.up && "up at " + clock(n.up)].filter(Boolean).join(", ")
  return <p className="mt-tl-z"><Moon /><span><span>{at ? <>{n.nights > 1 ? `Slept ${n.nights} nights at ` : "Slept at "}{stay ? <SiteLink href={href("stays", stay.id)}>{at.name}</SiteLink> : at.name}</> : "Night"}</span>{t && <small>{t[0].toUpperCase() + t.slice(1)}</small>}</span></p>
}
