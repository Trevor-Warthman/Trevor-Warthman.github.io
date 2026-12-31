import { SiteLink } from "../../router"
import { useLayoutEffect, useMemo, useRef } from "react"
import { activities, clock, counted, mins, newDish, type Day, type Row, type Segment } from "../trip-model"
import { DayNo, Icon, Miss, OnMap, Rank, Sure, ToBooking, ToThing, dayColor, dayKnown, inPick, lineId, span, reveal, useTrip, when } from "./ctx"

/** its time, unless the part it sits in already says so */
const at = (r: Row) => r.start && r.start !== r.segment.start ? clock(r.start) : ""
type Bar = { s: Segment; a: number; b: number; loose: boolean }
/** Known times sit where they belong. Parts with no time, or no end, fill the gap to their neighbor, drawn striped. */
function place(d: Day, lo: number, hi: number): Bar[] {
  const out: Bar[] = [], S = d.segments, start = d.wake ? mins(d.wake) : Math.max(lo, 420), stop = d.bed ? mins(d.bed) : Math.min(hi, 1320)
  const t = (s: Segment) => { const first = s.start ?? s.things[0]?.start; if (!first && !s.end) return null; const xs = (first ? [s.start, ...s.things.map(x => x.start)].filter(Boolean).map(x => mins(x!)) : [mins(s.end!) - 180]), es = [s.end, ...s.things.map(x => x.end)].filter(Boolean).map(x => mins(x!)); return xs.length ? { a: Math.min(...xs), b: s.end ? Math.max(...es) : Math.max(...es, ...xs.map(x => x + 45)) } : null }
  let at = start
  for (let i = 0; i < S.length; i++) {
    const k = t(S[i]); if (k) {
      const s = S[i], next = S.slice(i + 1).map(t).find(Boolean)?.a ?? stop, open = !s.end && counted(s.things).some(x => !x.start) && !S[i + 1]?.known.match(/slot/) && (i + 1 === S.length || !!t(S[i + 1])) && next > k.b
      const b = open ? next : !s.end && next < k.b ? Math.max(next, k.a + 15) : k.b
      out.push({ s, a: k.a, b, loose: (open && b - k.b > 45) || (!!s.end && !s.start && !s.things[0]?.start) }); at = Math.max(at, b); continue
    }
    let j = i; while (j < S.length && !t(S[j])) j++
    const end = j < S.length ? t(S[j])!.a : stop, step = Math.max(30, end - at) / (j - i)
    for (let q = i; q < j; q++) out.push({ s: S[q], a: at + step * (q - i), b: at + step * (q - i + 1), loose: true })
    at = end; i = j - 1
  }
  return out
}
export function Timeline() {
  const { trip, rows, pick, setPick, open, setOpen, href, draft } = useTrip()
  const [lo, hi] = useMemo(() => { const all = trip.days.flatMap(d => [d.wake, d.bed, ...d.segments.flatMap(s => [s.start ?? (s.end && `${Math.floor(mins(s.end) / 60) - 3}:00`), s.end, ...s.things.flatMap(t => [t.start, t.end])])]).filter(Boolean).map(t => mins(t!)); return [Math.floor(Math.min(360, ...all) / 60) * 60, Math.ceil(Math.max(1380, ...all.map(x => x + 20)) / 60) * 60] }, [trip])
  // When the day above closes, the one you pressed stays under your finger. Safari doesn't do that by itself.
  const pressed = useRef<{ e: HTMLElement; top: number } | null>(null), hold = (e: HTMLElement, to: number | null) => { if (to !== open) pressed.current = { e, top: e.getBoundingClientRect().top } }
  useLayoutEffect(() => { const was = pressed.current; pressed.current = null; if (was) scrollBy({ top: was.e.getBoundingClientRect().top - was.top, behavior: "instant" }) }, [open])
  const pc = (m: number) => (m - lo) / (hi - lo) * 100 + "%", hours = [6, 9, 12, 15, 18, 21, 24].map(h => h * 60).filter(m => m > lo + (hi - lo) * .13 && m < hi - 40)
  const striped = trip.days.some(d => place(d, lo, hi).some(b => b.loose && b.s.known !== "slot"))
  return <section className="mt-tl" id="timeline" aria-label="Timeline">
    <div className="mt-tl-x" aria-hidden="true"><span>{[lo, ...hours].map(m => <i key={m} style={{ left: pc(m) }} className={m / 60 % 6 ? "odd" : ""}>{clock(`${m / 60}:00`)}</i>)}</span></div>
    <ol>{trip.days.filter(d => draft || d.segments.length).map(d => { const w = when(d.date), R = rows.filter(r => r.day.n === d.n), n = counted(activities(R)).length, is = open === d.n, dim = pick.kind !== "all" && !(pick.kind === "day" ? pick.n === d.n : R.some(r => inPick(pick, r)))
      const bars = place(d, lo, hi)
      return <li key={d.n} id={lineId("day-" + d.n)} className={(is ? "open " : "") + (dim ? "dim" : "")}>
        <div className="mt-tl-r"><button type="button" className="mt-tl-d" aria-expanded={is} onClick={e => { hold(e.currentTarget, is ? null : d.n); setOpen(is ? null : d.n); setPick(is ? { kind: "all" } : { kind: "day", n: d.n }) }}><DayNo d={d} /><span>{w.dow}<small>{w.md}</small></span></button>
          <div className="mt-tl-t">{hours.map(m => <i key={m} className="mt-tl-g" style={{ left: pc(m) }} />)}
            {d.wake && <span className="mt-tl-z" style={{ left: 0, width: pc(mins(d.wake)) }} title={"Up at " + clock(d.wake)} />}{d.bed && <span className="mt-tl-z" style={{ left: pc(mins(d.bed)), right: 0 }} title={"Bed at " + clock(d.bed)} />}
            {bars.map(({ s, a, b, loose }) => { const on = pick.kind === "group" && pick.id === s.id, gap = s.known === "slot"; return <button type="button" key={s.id} aria-pressed={on} className={"mt-tl-b " + (s.name.length < 6 ? "s" : s.name.length < 12 ? "m" : s.name.length < 17 ? "l" : "x") + (loose ? " loose" : "") + (gap ? " gap" : "") + (on ? " on" : "")} style={{ left: pc(a), width: `calc(${(b - a) / (hi - lo) * 100}% - 2px)`, ...(gap ? {} : { background: loose ? `repeating-linear-gradient(135deg, ${dayColor(d.n)} 0 8px, ${dayColor(d.n)}c4 8px 12px)` : dayColor(d.n) }) }} title={[s.name, span(s.start, s.end)].filter(Boolean).join(", ")} aria-label={`Day ${d.n}, ${s.name}${s.start ? ", " + span(s.start, s.end) : ""}${gap ? ", not filled in yet" : ""}`} onClick={e => { hold(e.currentTarget, d.n); setOpen(d.n); setPick(on ? { kind: "all" } : { kind: "group", id: s.id }) }}>{gap ? <i /> : <span>{s.name}</span>}</button> })}</div>
          <span className="mt-tl-n">{n || ""}{n > 0 && <span className="mt-sr">{n === 1 ? " thing" : " things"}</span>}</span></div>
        {is && <div className="mt-tl-o"><p>{!d.open && <SiteLink href={href("", "day-" + d.n)}><b>{d.title}</b></SiteLink>} <Sure k={dayKnown(d)} />{(d.wake || d.bed) && <small>{[d.wake && "Up at " + clock(d.wake), d.bed && "bed at " + clock(d.bed)].filter(Boolean).join(", ")}</small>}</p>
          <ol>{d.segments.map(s => { const T = R.filter(r => r.segment.id === s.id && r.known !== "slot"); return s.known === "slot" ? null : <li key={s.id} id={lineId(s.id)} className={pick.kind === "group" && pick.id === s.id ? "on" : ""}><SiteLink className="mt-tl-s" href={href("", s.id)} onClick={() => reveal(s.id)}><b>{s.name}</b><small>{span(s.start, s.end)}</small><Sure k={s.known} than={dayKnown(d)} /></SiteLink>
            <ul className={T.some(r => at(r)) ? "" : "no-t"}>{T.map(r => <li key={r.id} id={lineId(r.id)}><ToThing r={r}>{T.some(r => at(r)) && <time>{at(r)}</time>}<span>{r.name} <Sure k={r.known} than={s.known} />{newDish(r) && <small>{newDish(r)}</small>}</span><Rank r={r} /></ToThing><ToBooking r={r} />{r.at && <OnMap r={r} />}</li>)}</ul></li> })}</ol><Miss what={d.segments.flatMap(s => s.known === "slot" ? [s.ask] : R.filter(r => r.segment.id === s.id && r.known === "slot").map(r => r.ask))} />
          {!d.open && <SiteLink className="mt-go" href={href("", "day-" + d.n)} onClick={() => reveal("day-" + d.n)}>Read day {d.n}<Icon n="down" /></SiteLink>}</div>}
      </li> })}</ol>
    <p className="mt-tl-k">{striped && "Stripes mean we didn’t note the time. "}{trip.days.some(d => d.wake || d.bed) && "Gray ends are sleep. "}The number at the end is how many things we did, not counting meals.</p>
  </section>
}
