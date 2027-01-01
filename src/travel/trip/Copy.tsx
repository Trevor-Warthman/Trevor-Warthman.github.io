import { useEffect, useMemo, useRef, useState } from "react"
import { SiteLink } from "../../router"
import { counted, type Booking, type Day, type Link, type Row, type Trip } from "../trip-model"
import { DayNo, Icon, useTrip, when } from "./ctx"
import { carStops, legs } from "./drive"
import "./copy.css"

/** A trip gets a "Copy our trip" page once it has bookings: that's when it's a plan someone else can follow */
export const canCopy = (t: Trip) => !!t.bookings?.length && t.days.length > 1

type Kept = { /** things and days left out */ skip: string[]; /** bookings made */ done: string[]; /** their first day, "2027-01-02" */ start: string }
const none: Kept = { skip: [], done: [], start: "" }
const read = (id: string): Kept => { try { const k = JSON.parse(localStorage.getItem("copy-" + id) ?? "{}"); return { skip: Array.isArray(k.skip) ? k.skip : [], done: Array.isArray(k.done) ? k.done : [], start: /^\d{4}-\d\d-\d\d$/.test(k.start) ? k.start : "" } } catch { return none } }
/** What a friend picked. It stays on their own phone or computer. */
export function useCopy(trip: Trip) {
  const [k, set] = useState<Kept>(() => read(trip.id))
  const change = (next: Partial<Kept>) => set(o => { const n = { ...o, ...next }; try { localStorage.setItem("copy-" + trip.id, JSON.stringify(n)) } catch { /* works until the page is closed */ } return n })
  const flip = (l: string[], id: string) => l.includes(id) ? l.filter(x => x !== id) : [...l, id]
  return { ...k, change, keeps: (r: Row) => !k.skip.includes(r.id), skipIt: (id: string) => change({ skip: flip(k.skip, id) }), didIt: (id: string) => change({ done: flip(k.done, id) }) }
}
export type Copying = ReturnType<typeof useCopy>

const add = (iso: string, days: number) => { const [y, m, d] = iso.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10) }
const today = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}` }
const long = (iso: string) => { const w = when(iso); return `${w.dow}, ${w.md}` }
/** Where to book it, once bookings.json says so */
const go = (b: Booking) => (b as Booking & { go?: Link }).go
/** The day of the trip a booking is for: the first thing done with it, not the day a pass was bought */
const usedOn = (b: Booking, rows: Row[]) => { const T = rows.filter(r => b.items.includes(r.id) || b.items.includes(r.segment.id)), done = counted(T); return Math.min(...(done.length ? done : T).map(r => r.day.n)) }
/** When it can be booked, in words. With no dates it says how long ahead. With dates it says the day. */
export function opens(b: Booking, day: number, start: string, now = today()): string {
  const R = b.release ?? []
  if (!R.length) return ""
  if (!start) return "Opens " + R.map((r, i) => `${i ? "more " : ""}${r.days} days ahead${r.at && r.at !== R[i - 1]?.at ? " at " + r.at : ""}`).join(", then ")
  const use = add(start, day - 1), next = R.map(r => ({ ...r, on: add(use, -r.days) })).filter(r => r.on >= now), past = R.length > next.length
  if (use < now) return ""
  return [past && "Bookings are open, spots may be gone", ...next.map((r, i) => `${past || i ? "more on" : "Opens"} ${long(r.on)}${r.at ? " at " + r.at : ""}`)].filter(Boolean).join(", ")
}

/** Everything still ticked, as plain text for a message or a note */
export function asText(trip: Trip, rows: Row[], c: Pick<Copying, "skip" | "done" | "start">, link: string) {
  const L = rows.filter(r => !c.skip.includes(r.id)), book = needed(trip, rows, c.skip).filter(b => !c.done.includes(b.id))
  const date = (d: Day) => c.start ? ` (${long(add(c.start, d.n - 1))})` : ""
  return [
    `${trip.place.split(",")[0]}, copied from “${trip.title}”`,
    book.length ? "To book\n" + book.map(b => { const o = opens(b, usedOn(b, rows), c.start); return `- ${b.name}, day ${usedOn(b, rows)}${o ? `. ${o}` : ""}${go(b) ? `. ${go(b)!.href}` : ""}` }).join("\n") : "",
    ...trip.days.map(d => { const T = counted(L).filter(r => r.day.n === d.n), bed = trip.stops.find(s => s.id === d.sleep); return T.length ? `Day ${d.n}${date(d)}: ${d.title}\n${T.map(r => `- ${r.name}`).join("\n")}${bed ? `\nSleep: ${bed.name}` : ""}` : "" }),
    link,
  ].filter(Boolean).join("\n\n")
}
/** Bookings for something still on the list. Flights, the car and the hotels stay whatever is left out. */
const needed = (trip: Trip, rows: Row[], skip: string[]) => (trip.bookings ?? []).filter(b => { const T = counted(rows.filter(r => b.items.includes(r.id) || b.items.includes(r.segment.id))); return !T.length || T.some(r => !skip.includes(r.id)) }).filter(b => rows.some(r => b.items.includes(r.id) || b.items.includes(r.segment.id))).sort((a, b) => usedOn(a, rows) - usedOn(b, rows))

const Box = ({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) => <button type="button" role="checkbox" aria-checked={on} aria-label={label} className="mt-ck" onClick={onClick}><i>{on && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" aria-hidden="true"><path d="M5 12.5l5 5L19.5 7" /></svg>}</i></button>

export function Copy({ c }: { c: Copying }) {
  const { trip, rows, href } = useTrip(), all = counted(rows), left = all.filter(c.keeps).length, book = needed(trip, rows, c.skip), area = useRef<HTMLTextAreaElement>(null), [said, say] = useState(""), [byHand, setByHand] = useState(false)
  const text = useMemo(() => asText(trip, rows, c, typeof location === "undefined" ? "" : location.origin + href("")), [trip, rows, c.skip, c.done, c.start]) // eslint-disable-line react-hooks/exhaustive-deps
  const [canSend, setCanSend] = useState(false)
  useEffect(() => { setCanSend(typeof navigator.share === "function" && matchMedia("(pointer: coarse)").matches) }, [])
  useEffect(() => { if (!said) return; const t = setTimeout(() => say(""), 3500); return () => clearTimeout(t) }, [said])
  const copy = async () => { try { await navigator.clipboard.writeText(text); say("Copied") } catch { setByHand(true); setTimeout(() => { area.current?.focus(); area.current?.select() }, 0) } }
  const send = async () => { try { await navigator.share({ title: trip.title, text }) } catch (e) { if ((e as Error).name !== "AbortError") copy() } }
  const day = (d: Day, T: Row[]) => { const off = T.every(r => !c.keeps(r)), ids = T.map(r => r.id); return () => c.change({ skip: off ? c.skip.filter(x => !ids.includes(x)) : [...new Set([...c.skip, ...ids])] }) }
  return <div className="mt-cp">
    <p className="mt-cp-date"><label htmlFor="copy-start">Your first day</label><input id="copy-start" type="date" value={c.start} onChange={e => c.change({ start: e.currentTarget.value })} />{c.start && <button type="button" onClick={() => c.change({ start: "" })}>Clear</button>}</p>
    {book.length > 0 && <section className="mt-cp-day"><header><h2>To book</h2><small>{c.done.filter(id => book.some(b => b.id === id)).length} of {book.length} done</small></header>
      <ul>{book.map(b => { const n = usedOn(b, rows), o = opens(b, n, c.start), done = c.done.includes(b.id); return <li key={b.id} className={done ? "off" : ""}><Box on={done} label={`Booked: ${b.name}`} onClick={() => c.didIt(b.id)} /><SiteLink href={href("", b.id)}><b>{b.name}</b><small>{[c.start ? long(add(c.start, n - 1)) : `Day ${n}`, !done && o].filter(Boolean).join(". ")}</small></SiteLink>{!done && go(b) && <a className="mt-cp-go" href={go(b)!.href} target="_blank" rel="noopener" aria-label={`Book ${b.name} at ${go(b)!.label}`}>Book<Icon n="out" /></a>}</li> })}</ul></section>}
    {trip.days.map(d => { const T = all.filter(r => r.day.n === d.n); if (!T.length) return null
      const bed = trip.stops.find(s => s.id === d.sleep), off = T.every(r => !c.keeps(r)), know = trip.pages.filter(p => T.some(r => c.keeps(r) && p.segments.includes(r.segment.id)))
      return <section key={d.n} className="mt-cp-day" id={"day-" + d.n}><header><DayNo d={d} big /><div><h2>{d.title}</h2><p className="mt-meta">{[c.start ? long(add(c.start, d.n - 1)) : "", bed && "sleep at " + bed.name].filter(Boolean).join(", ")}</p></div><button type="button" onClick={day(d, T)}>{off ? "Add the day" : "Skip the day"}</button></header>
        <ul>{T.map(r => { const on = c.keeps(r); return <li key={r.id} className={on ? "" : "off"}><Box on={on} label={r.name} onClick={() => c.skipIt(r.id)} /><SiteLink href={href("", r.id)}><b>{r.name}</b>{r.at && !r.name.includes(r.at.name) && <small>{r.at.name}</small>}</SiteLink></li> })}</ul>
        {!off && <p className="mt-cp-more"><Drive d={d} keep={c.keeps} />{know.map(p => <SiteLink key={p.id} href={href(p.id)}>{p.title}</SiteLink>)}</p>}</section> })}
    {byHand && <textarea ref={area} readOnly value={text} rows={10} aria-label="The list as text" />}
    <div className="mt-cp-bar"><span>{left === all.length ? `All ${all.length} stops` : `${left} of ${all.length} stops`}</span>{c.skip.length > 0 && <button type="button" onClick={() => c.change({ skip: [] })}>Tick all</button>}<button type="button" className="go" onClick={canSend ? send : copy}>{canSend ? "Send the list" : said || "Copy the list"}</button><span className="mt-sr" role="status">{said}</span></div>
  </div>
}
/** The day's stops in Google Maps, starting from where you are */
export function Drive({ d, keep }: { d: Day; keep?: (r: Row) => boolean }) {
  const { trip, rows } = useTrip(), L = legs(trip, carStops(trip, rows, d, keep)), n = L.reduce((s, l) => s + l.to.length, 0)
  if (n < 2) return null
  return <span className="mt-drive">{L.map((l, i) => <a key={l.href} href={l.href} target="_blank" rel="noopener" title={l.to.map(s => s.name).join(", ")}>{L.length === 1 ? "Drive it in Google Maps" : `${i ? "Part" : "Drive it in Google Maps, part"} ${i + 1} to ${l.to[l.to.length - 1].name}`}<Icon n="out" /></a>)}</span>
}
/** The way in from the trip's own page */
export function ToCopy() {
  const { trip, href } = useTrip()
  return canCopy(trip) ? <SiteLink className="mt-more" href={href("copy")}><b>Copy our trip</b><span>Untick what you’d skip and send yourself the rest.</span><Icon n="right" /></SiteLink> : null
}
