import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { SiteLink } from "../../router"
import { activities, counted, meals, ranked, rows as toRows, type Page, type Trip } from "../trip-model"
import { DayNo, Icon, Miss, TripCtx, dayColor, inPick, lineId, reveal, toldIn, useTrip, when, type PageId, type Pick } from "./ctx"
import { AllPhotos, PhotoView } from "./Photos"
import { Article, Closing, Opening, Planning, ToPlanning } from "./Article"
import { Activities, Food, Ranked, Stays } from "./Lists"
import { SegmentBlock, Story } from "./Story"
import { SpotMap } from "./SpotMap"
import { spotFor } from "./spots"
import { StopPage, StopTop } from "./Stop"
import { hasPage } from "./stops"
import { Timeline } from "./Timeline"
import { TripMap } from "./TripMap"
import { Copy, ToCopy, canCopy, useCopy } from "./Copy"
import { pictureFor } from "./maps"
import { tripPages } from "./pages"
import "./trip.css"
import "./access.css"
import "./look.css"

export type TripPagesProps = {
  /** already through publicTrip() unless drafts is on */
  trip: Trip
  /** true shows gaps, leads and questions */
  drafts?: boolean
  /** "/travel/maui" */
  base: string
  /** "", "/food", "/activities", "/stays", "/ranked" or "/" and a sub-page id */
  path: string
  /** the spot to open at, with or without the # */
  hash?: string
}

/** The trip's own part of the travel menu. A page with nothing on it stays out, unless this is a draft. */
export function tripTabs(t: Trip, draft = false): { id: PageId; word: string }[] {
  const r = toRows(t)
  return [...(ranked(r).length ? [{ id: "ranked", word: "Ranked" }] : []), ...(activities(r).length ? [{ id: "activities", word: "Activities" }] : []), ...(draft || meals(r).length ? [{ id: "food", word: "Food" }] : []), ...(r.some(x => x.kind === "stay") ? [{ id: "stays", word: "Stays" }] : []), ...(canCopy(t) ? [{ id: "copy", word: "Copy trip" }] : [])]
}

export function TripPages({ trip, drafts: draft = false, base, path, hash = "" }: TripPagesProps) {
  const page: PageId = path.replace(/^\/|\/$/g, ""), anchor = hash.replace(/^#/, ""), map = useMemo(() => pictureFor(trip), [trip]), rows = useMemo(() => toRows(trip), [trip]), told = useMemo(() => toldIn(trip, rows), [trip, rows]), [pick, setPick] = useState<Pick>({ kind: "all" }), [focus, setFocus] = useState<string[]>([]), [open, setOpen] = useState<number | null>(null)
  const onLine = (id: string, jump = false) => {
    const r = rows.find(x => x.id === id || x.segment.id === id), n = r?.day.n ?? trip.days.find(d => id === "day-" + d.n || d.segments.some(s => s.id === id))?.n
    if (!n) return
    setOpen(n); setPick(r ? { kind: "group", id: r.segment.id } : { kind: "day", n }); reveal(lineId(id), jump)
  }
  const link = (p: PageId, a?: string) => base + (p ? "/" + p : "") + (a ? "#" + a : "")
  const sub = trip.pages.find(p => p.id === page), meta = tripPages(trip).find(p => p.id === page) ?? tripPages(trip)[0]
  useEffect(() => { setPick({ kind: "all" }); setFocus([]) }, [page])
  // Which day stood open and what was picked are kept with the page's place in the history, so Back finds the page as tall as it was
  const was = useRef({ day: open, pick }); useEffect(() => { was.current = { day: open, pick } }, [open, pick])
  useEffect(() => { const keep = () => { try { history.replaceState({ ...history.state, ...was.current }, "") } catch { /* not kept */ } }; addEventListener("click", keep, true); return () => removeEventListener("click", keep, true) }, [])
  // Open at an anchor once the page has drawn
  const last = useRef<string>(undefined)
  useEffect(() => {
    const jump = last.current !== page, back = typeof history.state?.scroll === "number"; last.current = page
    if (back) { setOpen(history.state.day ?? null); setPick(history.state.pick ?? { kind: "all" }); const y = history.state.scroll; requestAnimationFrame(() => requestAnimationFrame(() => scrollTo({ top: y, behavior: "instant" }))); return }
    if (anchor.startsWith("timeline-")) onLine(anchor.slice(9), jump); else if (anchor) reveal(anchor, jump)
  }, [anchor, page]) // eslint-disable-line react-hooks/exhaustive-deps
  // The map follows the part being read, one part at a time
  useEffect(() => {
    let id = 0; const f = () => { cancelAnimationFrame(id); id = requestAnimationFrame(() => { const y = innerHeight * (innerWidth < 900 ? .6 : .42); let s = ""; document.querySelectorAll<HTMLElement>("[data-seg], [data-at]").forEach(e => { const r = e.getBoundingClientRect(); if (r.top < y && r.height) s = e.dataset.seg ?? "," + e.dataset.at }); const l = s ? rows.filter(r => r.at && (r.segment.id === s || s.split(",").includes(r.id))).map(r => r.id) : [], first = document.querySelector("[data-seg], [data-at]"), above = !first || first.getBoundingClientRect().top > y; setFocus(o => above || s === "," ? (o.length ? [] : o) : !l.length || o.join() === l.join() ? o : l) }) }
    f(); addEventListener("scroll", f, { passive: true }); return () => { cancelAnimationFrame(id); removeEventListener("scroll", f) }
  }, [rows, page])
  const stop = page ? rows.find(r => r.id === page && hasPage(r)) : undefined, close = stop && spotFor(trip, stop)
  const copy = useCopy(trip)
  const list = stop ? [stop] : page === "food" ? meals(rows) : page === "copy" ? counted(rows).filter(copy.keeps) : page === "activities" ? activities(rows) : page === "ranked" ? counted(rows) : page === "stays" ? rows.filter(r => r.kind === "stay") : sub ? rows.filter(r => sub.segments.includes(r.segment.id)) : rows
  const spots = list.some(r => r.at) || (!page && !rows.length && !!map) /* only a name, dates and the city so far */
  return <TripCtx.Provider value={{ told, trip, rows, total: Math.max(counted(rows).length, ...rows.map(r => r.rank ?? 0)), draft, href: link, pick, setPick, open, setOpen, onLine, here: page }}>
    <div className={"mt" + (spots ? "" : " solo") + (stop ? " one" : "")} data-page={stop ? "stop" : page || "trip"}><PhotoView><div className="mt-l">{spots && <button type="button" className="mt-skip" onClick={() => { const e = document.querySelector<HTMLElement>(".mt-r"); e?.scrollIntoView({ block: "center" }); e?.focus({ preventScroll: true }) }}>Go to the map</button>}{stop ? <StopTop r={stop} /> : <Top title={meta.title} line={trip.opening && !page ? "" : meta.line} />}
      {stop ? <StopPage key={page} r={stop} mapped={!!close} /> : page === "food" ? <Food /> : page === "copy" ? <Copy c={copy} /> : page === "activities" ? <Activities /> : page === "ranked" ? <Ranked /> : page === "stays" ? <Stays /> : sub ? <Sub p={sub} /> : trip.opening ? <><Timeline /><Planning /><ToCopy /><Article /><Closing /></> : <><Timeline /><Story /></>}<More /></div>
      {spots && <aside className="mt-r" aria-label="Map" tabIndex={-1}>{stop && close ? <SpotMap key={page} r={stop} spot={close} /> : <TripMap key={page} routes={!page || !!sub} pic={map} list={list} by={page === "ranked" ? "rank" : "day"} focus={focus}>{!page || sub ? <DayKey list={list.length} now={focus[0]} /> : null}</TripMap>}</aside>}</PhotoView></div></TripCtx.Provider>
}
function Top({ title, line }: { title: string; line: string }) {
  const { trip, rows, draft, href, here } = useTrip(), did = counted(activities(rows)), plans = did.filter(r => r.known === "planned").length, a = when(trip.start), b = when(trip.end), n = did.length, places = new Set(rows.filter(r => r.kind !== "travel" && r.known !== "lead").map(r => r.stop).filter(Boolean)).size, one = ranked(rows)[0]
  return <header className="mt-top">
    <h1>{title}</h1>{line && <p className="mt-line">{line}</p>}
    {!here && trip.opening && <><p className="mt-meta mt-when">{a.md} to {b.md}, {b.y}</p><ToPlanning /><Opening /></>}
    {!here && /* a trip with days nobody wrote down would only look short */ trip.days.length === Math.round((Date.parse(trip.end) - Date.parse(trip.start)) / 864e5) + 1 && <dl className="mt-num">{([[trip.days.length, trip.days.length === 1 ? "day" : "days"], [places, places === 1 ? "place" : "places"]] as [number, string][]).filter(x => x[0]).map(([v, t]) => <div key={t}><dt>{t}</dt><dd>{v}</dd></div>)}</dl>}
    {!here && <AllPhotos />}
    {!here && !trip.opening && <p className="mt-meta mt-when">{a.md} to {b.md}, {b.y}{one && <>. Number 1: <SiteLink href={href("", one.id)}>{one.name}</SiteLink></>}</p>}
    {!here && draft && plans > 1 && <p className="mt-miss"><i aria-hidden="true" />{plans === n ? "All" : plans} of {n} are plan only: did they happen?</p>}
    </header>
}
/** The way on from the end of a page: the rest of this trip, then all trips */
function More() {
  const { trip, draft, href, here } = useTrip(), name = trip.place.split(",")[0], tabs = tripTabs(trip, draft).map(t => t.id), sub = trip.pages.some(p => p.id === here)
  // a sub-page has its own way back to the days, right above this
  const l = tripPages(trip).filter(p => p.id !== here && (p.id ? tabs.includes(p.id) || trip.pages.some(x => x.id === p.id) : !sub)).sort((a, b) => +tabs.includes(a.id) - +tabs.includes(b.id))
  return <nav className="mt-on" aria-label={"More from " + name}>{l.length > 0 && <h2>{name}</h2>}<ul>{l.map(p => <li key={p.id}><SiteLink href={href(p.id)}>{p.title}</SiteLink></li>)}<li><SiteLink href={href("").replace(/\/[^/]*$/, "")}>Travel Blog</SiteLink></li></ul></nav>
}
function Sub({ p }: { p: Page }) {
  const { trip, href } = useTrip(), D = trip.days.filter(d => d.segments.some(s => p.segments.includes(s.id))), tips = p.tips.filter(t => t.known !== "slot")
  return <>{tips.length > 0 && <section className="mt-tips"><h2 className="mt-sr">Good to know</h2><dl>{tips.map(t => <div key={t.t}><dt>{t.t}</dt><dd>{t.d}{t.link && <> <a href={t.link.href} target="_blank" rel="noopener">{t.link.label}</a></>}</dd></div>)}</dl></section>}<Miss what={p.tips.filter(t => t.known === "slot").map(t => t.d)} />
    <div className="mt-st">{D.map(d => <div key={d.n}>{D.length > 1 && <p className="mt-dl"><DayNo d={d} />{when(d.date).dow}, {when(d.date).md}</p>}{d.segments.filter(s => p.segments.includes(s.id) && s.known !== "slot").map(s => <SegmentBlock key={s.id} s={s} d={d} deep />)}<Miss what={d.segments.filter(s => p.segments.includes(s.id) && s.known === "slot").map(s => s.ask)} /></div>)}</div>
    <p className="mt-back"><SiteLink href={href("", "day-" + D[0]?.n)}><Icon n="back" />Back to {D.length > 1 ? "days" : "day"} {D.map(d => d.n).join(" and ").replace(/ and (?=.* and )/g, ", ")}</SiteLink></p></>
}
function DayKey({ list, now }: { list: number; now?: string }): ReactNode {
  const { trip, rows, pick, setPick, here } = useTrip()
  const D = trip.days.filter(d => rows.some(r => r.day.n === d.n && r.at))
  if (here || !list || D.length < 2) return null
  return <div className="mt-key" role="group" aria-label="Show one day"><button type="button" aria-pressed={pick.kind === "all"} onClick={() => setPick({ kind: "all" })}>All</button>{D.map(d => { const on = pick.kind === "day" ? pick.n === d.n : pick.kind !== "all" && rows.some(r => r.day.n === d.n && inPick(pick, r)); return <button key={d.n} type="button" className={pick.kind === "all" && now && rows.find(r => r.id === now)?.day.n === d.n ? "now" : ""} aria-pressed={on} aria-label={`Day ${d.n}`} onClick={() => setPick(pick.kind === "day" && pick.n === d.n ? { kind: "all" } : { kind: "day", n: d.n })} style={{ ["--c" as string]: dayColor(d.n) }}><small>Day</small>{d.n}</button> })}</div>
}
