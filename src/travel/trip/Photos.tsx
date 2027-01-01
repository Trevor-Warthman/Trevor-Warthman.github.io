import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type MouseEvent as ME, type ReactNode, type TouchEvent as TE } from "react"
import { navigate } from "../../router"
import type { Day, Photo, Row, Trip } from "../trip-model"
import { Icon, calm, dayColor, reveal, some, useTrip } from "./ctx"
import "./trip.css"
import "./photos.css"

/** A photo and what it belongs to. `of` is the thing's or the day's name, `id` its spot in the write-up */
export type Shown = Photo & { of: string; day?: number; id?: string }
export const ofRow = (r: Row): Shown[] => (r.photos ?? []).map(p => ({ ...p, of: r.name, day: r.day.n, id: r.id }))
export const ofDay = (d: Day): Shown[] => (d.photos ?? []).map(p => ({ ...p, of: d.title, day: d.n, id: "day-" + d.n }))
export const ofTrip = (t: Trip, rows: Row[]): Shown[] => [...(t.cover ? [{ ...t.cover, of: t.title }] : []), ...t.days.flatMap(d => [...ofDay(d), ...rows.filter(r => r.day.n === d.n).flatMap(ofRow)])]
/** For anything shown smaller than a stamp: pins and lists */
export const tiny = (p: Photo) => p.tiny ?? p.small ?? p.src
const said = (p: Shown) => p.alt && p.alt !== p.of ? p.alt : ""
const ratio = (p: Photo) => p.w / p.h || 1.5

const View = createContext<(list: Shown[], at: number, from?: HTMLElement) => void>(() => {})
/** Around a trip's pages. Any photo inside can open full screen, and Back closes it. */
export function PhotoView({ children }: { children: ReactNode }) {
  const [on, setOn] = useState<{ list: Shown[]; at: number } | null>(null), from = useRef<HTMLElement>(undefined), then = useRef<() => void>(undefined), leaving = useRef(false)
  const open = (list: Shown[], at: number, el?: HTMLElement) => {
    from.current = el; leaving.current = false
    try { history.replaceState({ ...history.state, scroll: scrollY }, ""); history.pushState({ ...history.state, photo: true }, "") } catch { /* Back leaves the page then */ }
    setOn({ list, at })
  }
  const shut = (next?: () => void) => {
    if (leaving.current) return
    leaving.current = true; then.current = next
    if (history.state?.photo) { history.back(); setTimeout(() => { if (leaving.current) setOn(null) }, 400) } else setOn(null)
  }
  useEffect(() => {
    if (!on) return
    const back = () => setOn(null), root = document.documentElement
    addEventListener("popstate", back); root.classList.add("mt-held")
    return () => {
      removeEventListener("popstate", back); root.classList.remove("mt-held")
      const next = then.current; then.current = undefined
      // after the router has put the page back where it was
      setTimeout(() => {
        if (next) return next()
        try { const { scroll: _, ...rest } = history.state ?? {}; history.replaceState(rest, "") } catch { /* kept */ }
        from.current?.focus({ preventScroll: true })
      }, 60)
    }
  }, [on])
  return <View.Provider value={open}>{children}{on && <Full list={on.list} first={on.at} shut={shut} />}</View.Provider>
}

function Full({ list, first, shut }: { list: Shown[]; first: number; shut: (next?: () => void) => void }) {
  const { href, here, rows } = useTrip(), box = useRef<HTMLDialogElement>(null), strip = useRef<HTMLDivElement>(null), [i, setI] = useState(first), want = useRef(first), width = useRef(0), rest = useRef(0), down = useRef<[number, number] | null>(null)
  const jump = (n: number) => { const s = strip.current!; s.scrollTo({ left: n * s.clientWidth, behavior: "instant" }) }
  useLayoutEffect(() => {
    const s = strip.current!; if (!box.current!.open) box.current!.showModal()
    width.current = s.clientWidth; jump(first)
    // turned sideways: stay on the same picture
    const o = new ResizeObserver(() => { if (s.clientWidth === width.current) return; width.current = s.clientWidth; jump(want.current) }); o.observe(s)
    return () => { o.disconnect(); clearTimeout(rest.current) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const go = (n: number) => { const s = strip.current!, to = Math.max(0, Math.min(list.length - 1, n)); want.current = to; s.scrollTo({ left: to * s.clientWidth, behavior: calm() ? "instant" : "smooth" }) }
  const slid = () => { const s = strip.current!; if (s.clientWidth !== width.current) return; const n = Math.round(s.scrollLeft / (s.clientWidth || 1)); setI(n); clearTimeout(rest.current); rest.current = window.setTimeout(() => { want.current = n }, 140) }
  // At the first and last photo its button switches off, and the arrow keys would go dead with it
  useEffect(() => { const e = document.activeElement; if (!e || e === document.body || (e as HTMLButtonElement).disabled) box.current?.querySelector<HTMLElement>("button:not(:disabled)")?.focus({ preventScroll: true }) }, [i])
  const p = list[i] ?? list[0], words = said(p), many = list.length > 1, own = !!here && !!p.id && rows.find(r => r.id === p.id)?.page?.id === here
  const read = (e: ME) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); shut(() => { navigate(href(own ? here : "", p.id)); if (!here || own) reveal(p.id!) }) }
  // a pull down closes it, unless the picture is zoomed in
  const touch = (e: TE) => { const t = e.changedTouches[0]; if (e.type === "touchstart") { down.current = e.touches.length === 1 && (visualViewport?.scale ?? 1) < 1.05 ? [t.clientX, t.clientY] : null; return } const d = down.current; down.current = null; if (d && t.clientY - d[1] > 90 && Math.abs(t.clientX - d[0]) < 60) shut() }
  return <dialog ref={box} className="mt-full" aria-label="Photos" onCancel={e => { e.preventDefault(); shut() }} onClose={() => shut()}
    onKeyDown={e => { e.stopPropagation(); const n = { ArrowRight: want.current + 1, ArrowLeft: want.current - 1, Home: 0, End: list.length - 1 }[e.key]; if (n !== undefined && many) { e.preventDefault(); go(n) } }}>
    <header><span>{many && <>Photo {i + 1} of {list.length}</>}</span><button type="button" onClick={() => shut()} aria-label="Close" autoFocus><Icon n="x" /></button></header>
    <div className="mt-strip" ref={strip} onScroll={slid} onTouchStart={touch} onTouchEnd={touch} onTouchCancel={() => { down.current = null }} onClick={e => { if (!(e.target as Element).closest("img")) shut() }}>
      {list.map((q, n) => <figure key={n} aria-hidden={n !== i}>{Math.abs(n - i) < 3 && <img src={q.src} srcSet={q.small ? `${q.small} ${Math.round(q.w * Math.min(1, 900 / Math.max(q.w, q.h)))}w, ${q.src} ${q.w}w` : undefined} sizes={`min(100vw, ${Math.round(ratio(q) * 86)}vh)`} alt={q.alt || q.of} width={q.w} height={q.h} draggable={false} style={{ ["--r" as string]: ratio(q), ["--w" as string]: q.w + "px", backgroundImage: `url("${tiny(q)}")` }} />}</figure>)}
    </div>
    {many && <><button type="button" className="mt-prev" onClick={() => go(want.current - 1)} disabled={i === 0} aria-label="Photo before"><Icon n="back" /></button><button type="button" className="mt-next" onClick={() => go(want.current + 1)} disabled={i === list.length - 1} aria-label="Next photo"><Icon n="right" /></button></>}
    <footer aria-live="polite">{p.day && <i style={{ background: dayColor(p.day) }}>Day {p.day}</i>}<p>{words && <span>{words}</span>}{p.id ? <a href={href(own ? here : "", p.id)} onClick={read}>{p.of}</a> : !words && <span>{p.of}</span>}</p></footer>
  </dialog>
}

/** One photo you can open. `list` is what you can slide through from there. */
function Tile({ p, list, sizes, more, small }: { p: Shown; list: Shown[]; sizes?: string; more?: number; small?: boolean }) {
  const open = useContext(View), n = Math.max(0, list.findIndex(x => x.src === p.src))
  return <button type="button" className="mt-tile" onClick={e => open(list, n, e.currentTarget)}>
    <img src={small ? tiny(p) : p.small ?? p.src} srcSet={!small && p.small ? `${p.tiny ? `${p.tiny} ${Math.round(p.w * Math.min(1, 360 / Math.max(p.w, p.h)))}w, ` : ""}${p.small} ${Math.round(p.w * Math.min(1, 900 / Math.max(p.w, p.h)))}w, ${p.src} ${p.w}w` : undefined} sizes={sizes} alt={p.alt || p.of} width={p.w} height={p.h} loading="lazy" />
    {more ? <><em aria-hidden="true"><span>+{more}<small>{more === 1 ? "photo" : "photos"}</small></span></em><span className="mt-sr">{some(more, "more photo")}</span></> : null}</button>
}
/** Photos after the words about them, side by side at one height. Six at most, the rest are a tap away. `all` is what they open into. */
export function Shots({ photos, all = photos }: { photos: Shown[]; all?: Shown[] }) {
  if (!photos.length) return null
  const show = photos.slice(0, photos.length > 6 ? 5 : 6), n = show.length, wide = show.reduce((s, p) => s + ratio(p), 0) / n > 1.1
  const lines = (n === 3 && wide ? [1, 2] : n === 4 ? [2, 2] : n === 5 ? [2, 3] : n === 6 ? [3, 3] : [n]).reduce<Shown[][]>((l, k) => [...l, show.slice(l.flat().length, l.flat().length + k)], [])
  return <div className={"mt-shots" + (n === 1 ? " one" : "")}>{lines.map(l => { const sum = l.reduce((s, p) => s + ratio(p), 0); return <div key={l[0].src}>{l.map(p => { const r = ratio(p), part = r / sum
    return <figure key={p.src} style={{ flex: `${r} 1 0`, maxWidth: l.length === 1 ? `min(100%, ${Math.round(74 * r)}vh, ${p.w}px)` : undefined }}>
      <Tile p={p} list={all} more={p === show[n - 1] ? photos.length - n : 0} sizes={`(max-width: 899px) ${Math.round(100 * part)}vw, ${Math.round(50 * part)}vw`} />{said(p) && <figcaption>{p.alt}</figcaption>}</figure> })}</div> })}</div>
}
/** What a stop, a meal or any few things have, in one sliding row. Goes in the map's stop card. */
export function StopShots({ rows }: { rows: Row[] }) {
  const all = rows.flatMap(ofRow)
  return all.length ? <div className={"mt-row" + (all.length === 1 ? " one" : "")}>{all.map(p => <Tile key={p.src} p={p} list={all} sizes={all.length === 1 ? "460px" : "220px"} />)}</div> : null
}
/** The little picture at the end of a line in a list */
export function Thumb({ r }: { r: Row }) {
  const all = ofRow(r)
  return all.length ? <div className="mt-thumb"><Tile p={all[0]} list={all} small={!!all[0].tiny} sizes="96px" />{all.length > 1 && <small aria-hidden="true">{all.length} photos</small>}</div> : null
}
/** Every photo of the trip in one go */
export function AllPhotos() {
  const { trip, rows } = useTrip(), open = useContext(View), all = ofTrip(trip, rows)
  return all.length > 5 ? <p className="mt-allp"><button type="button" onClick={e => open(all, 0, e.currentTarget)}>See all {some(all.length, "photo")}<Icon n="right" /></button></p> : null
}
