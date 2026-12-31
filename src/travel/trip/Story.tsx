import { SiteLink } from "../../router"
import { clock, type Day, type Row, type Segment } from "../trip-model"
import { DayNo, Icon, Miss, OnMap, Rank, Sure, ToBooking, ToLine, ToThing, dayColor, dayKnown, span, useTrip, when } from "./ctx"
const Paras = ({ t }: { t?: string }) => t ? <>{t.split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}</> : null

/** One thing. The better it ranks, the more room its photo gets. */
export function ThingItem({ r, deep }: { r: Row; deep?: boolean }) {
  const { trip } = useTrip(), ph = r.photos ?? [], big = ph.length > 0 && (deep || (r.rank ?? 99) <= 10), t = [r.start && r.start !== r.segment.start && clock(r.start), r.dish && !r.name.toLowerCase().includes(r.dish.toLowerCase()) && r.dish, r.price].filter(Boolean).join(", ")
  // the place, unless the name already says it or it's where they slept that night or the night before
  const beds = trip.days.filter(d => d.n === r.day.n || d.n === r.day.n - 1).map(d => d.sleep), far = r.at && !beds.includes(r.stop) && !r.name.includes(r.at.name.split(" ")[0]) ? r.at.name : ""
  return <li id={r.id} className={"mt-th" + (big ? " big" : ph.length ? " pic" : "") + (r.at ? " at" : "")}>
    {ph.length > 0 && <div className="mt-ph">{(big ? ph : ph.slice(0, 1)).map(p => <img key={p.src} src={p.src} alt={p.alt} width={p.w} height={p.h} loading="lazy" />)}</div>}
    <div><h4><Rank r={r} big={big} /><ToThing r={r}>{r.name}</ToThing> <Sure k={r.known} than={r.segment.known} /><ToBooking r={r} /></h4>
      {(far || t) && <p className="mt-meta">{far}{far && t && ", "}{t}</p>}
      {r.line && <p>{r.line}</p>}{(deep || !r.page) && <Paras t={r.story} />}{r.link && <p><a href={r.link.href} target="_blank" rel="noopener">{r.link.label}</a></p>}</div><div className="mt-go2"><ToLine id={r.id} name={r.name} className="mt-find" />{r.at && <OnMap r={r} />}</div></li>
}
export function SegmentBlock({ s, d, deep }: { s: Segment; d: Day; deep?: boolean }) {
  const { rows, pick, setPick, trip, href } = useTrip(), R = rows.filter(r => r.segment.id === s.id), L = R.filter(r => r.known !== "slot"), one = L.length === 1 && L[0].kind === "travel" && !L[0].line && !L[0].photos?.length ? L[0] : null, pg = trip.pages.find(p => p.segments[0] === s.id), on = pick.kind === "group" && pick.id === s.id, inPg = trip.pages.some(p => p.segments.includes(s.id))
  return <section className="mt-sg" id={s.id} data-seg={s.id}><header id={one?.id}>{(deep || s.name !== d.title) ? <h3><i style={{ background: dayColor(d.n) }} />{s.name}</h3> : <h3 className="mt-sr">{s.name}</h3>}<p className="mt-meta">{span(s.start, s.end)}{L.filter(r => r.at).length > (one ? 0 : 1) && <button type="button" aria-pressed={on} onClick={() => setPick(on ? { kind: "all" } : { kind: "group", id: s.id })}>{on ? "Show the whole trip" : "Show on the map"}</button>}{(one || !L.length) && <ToLine id={one?.id ?? s.id} name={s.name}>Show on the timeline</ToLine>}<Sure k={s.known} than={deep ? undefined : dayKnown(d)} /></p></header>
    {s.line && <p>{s.line}</p>}{(deep || !inPg) && <Paras t={s.story} />}
    {L.length > 0 && !one && <ul>{L.map(r => <ThingItem key={r.id} r={r} deep={deep} />)}</ul>}{deep && <Miss what={[s.ask, ...R.map(r => r.ask)]} />}
    {!deep && pg && <SiteLink className="mt-more" href={href(pg.id)}><b>{pg.title}</b><span>{pg.line}</span><Icon n="right" /></SiteLink>}</section>
}
export function Story() {
  const { trip, draft } = useTrip()
  return <div className="mt-st" id="story">{trip.days.map(d => { const w = when(d.date), slept = trip.stops.find(s => s.id === d.sleep), bits = [d.wake && "Up at " + clock(d.wake), d.bed && "bed at " + clock(d.bed), slept && "slept at " + slept.name].filter(Boolean).join(", ")
    if (!draft && !d.segments.length) return null
    const blank = d.segments.every(s => s.known === "slot")
    if (d.open) return <section key={d.n} className="mt-day slim" id={"day-" + d.n}><DayNo d={d} /><b>{w.dow}, {w.md}</b><Miss what={d.segments.map(s => s.ask)} /></section>
    return <section key={d.n} className="mt-day" id={"day-" + d.n}><header><ToLine id={"day-" + d.n} name={"Day " + d.n} className="mt-no-a"><DayNo d={d} big /></ToLine><div><h2>{d.title}</h2><p className="mt-meta">{w.dow}, {w.md}{bits && ". " + bits[0].toUpperCase() + bits.slice(1)} <Sure k={dayKnown(d)} /></p></div></header>
      {d.photos?.map(p => <img key={p.src} className="mt-wide" src={p.src} alt={p.alt} width={p.w} height={p.h} loading="lazy" />)}<Paras t={d.story} />
      {!blank && d.segments.filter(s => s.known !== "slot").map(s => <SegmentBlock key={s.id} s={s} d={d} />)}<Miss what={d.segments.flatMap(s => [...s.things.map(t => t.ask), s.ask])} /></section> })}
    {draft && trip.asks?.length ? <section className="mt-asks" id="only-you"><h2>Only you know these</h2><ol>{trip.asks.map(a => <li key={a}>{a}</li>)}</ol></section> : trip.loose.length > 0 && <div className="mt-loose"><Miss what={trip.loose.map(t => `${t.ask} for “${t.name}”`)} /></div>}
  </div>
}
