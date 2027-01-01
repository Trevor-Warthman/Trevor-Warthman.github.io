import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as PE, type ReactNode } from "react"
import { counted, type LngLat, type Row, type Stop } from "../trip-model"
import { Icon, Rank, Sure, ToBooking, ToLine, ToThing, calm, dayColor, daysWord, inPick, reveal, some, useTrip, type Pick } from "./ctx"
import { StopShots, tiny as stamp } from "./Photos"

import { SiteLink } from "../../router"
import { useAlone, useKeepPlace } from "./focus"
import { MapPicture } from "./MapPicture"
import type { Picture } from "./maps"
type View = { x: number; y: number; k: number }
type Pt = [number, number]
const my = (la: number) => Math.asinh(Math.tan(la * Math.PI / 180))
const near = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1])

/** One pin: a whole area when its stops sit on top of each other, else one stop (or a few that still touch) */
type Pin = { key: string; at: Pt; stops: Stop[]; rows: Row[]; whole?: string }

type Box = [number, number, number, number]
const hit = (a: Box, b: Box) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]
/** What stands on a pin: its days, in words. Nothing when only one day or part is lit, or on the small map: there color and name say it */
const pinDays = (p: Pin) => daysWord([...new Set(p.rows.map(r => r.day.n))])
const pinName = (p: Pin) => p.whole ?? (p.stops.length > 1 ? some(p.stops.length, "stop") : p.stops[0].name)
/** how wide a name is on the map, measured once each */
const widths = new Map<string, number>(); let pen: CanvasRenderingContext2D | null | undefined
function wide14(s: string) { const k = widths.get(s); if (k) return k; pen ??= document.createElement("canvas").getContext("2d"); if (!pen) return s.length * 8; pen.font = `600 14px ${getComputedStyle(document.querySelector(".mt") ?? document.body).getPropertyValue("--mf") || "sans-serif"}`; const n = pen.measureText(s).width; if (document.fonts?.status !== "loading") widths.set(s, n); return n }

export function TripMap({ pic, list, by = "day", focus, routes = true, children }: { pic: Picture; list: Row[]; /** draw the lines between places */ routes?: boolean; by?: "day" | "rank"; /** ids of things the reader is at now */ focus?: string[]; children?: ReactNode }) {
  const { trip, rows, pick, setPick, href, here: page } = useTrip()
  const keyed = !!children && !page, wide = typeof innerWidth === "number" && innerWidth >= 900
  const box = useRef<HTMLDivElement>(null), [[w, h], size] = useState<Pt>([0, 0]), [v, setV] = useState<View>({ x: 0, y: 0, k: .3 }), [glide, setGlide] = useState(false), [full, setFull] = useState(false), [roam, setRoam] = useState(false), [bunch, setBunch] = useState<Stop[]>([])
  const px = useMemo(() => { const n = my(pic.north), s = my(pic.south); return (c: LngLat): Pt => [(c[0] - pic.west) / (pic.east - pic.west) * pic.w, (n - my(c[1])) / (n - s) * pic.h] }, [pic])
  /* the small map, and a phone on its side: little height, so less room is kept free above and below */
  const tiny = h < 320 || (!wide && h < 480)
  const vr = useRef(v); vr.current = v
  useLayoutEffect(() => { const e = box.current!, f = () => size([e.clientWidth, e.clientHeight]); f(); const o = new ResizeObserver(f); o.observe(e); return () => o.disconnect() }, [])

  const min = w ? Math.min(w / (pic.w * .62), h / (pic.h * .9)) : .2
  // Closer pictures, placed on the big one. `dens` is how much sharper one is, so how much closer it lets you go
  const closer = useMemo(() => (pic.near ?? []).map(n => { const a = px([n.west, n.north]), b = px([n.east, n.south]); return { ...n, a, b, dens: n.w / (b[0] - a[0]) } }), [pic, px]), max = 2.2 * Math.max(1, ...closer.map(n => n.dens))
  const dens = (l: LngLat[]) => Math.max(1, ...closer.filter(n => l.length && l.every(c => c[0] > n.west && c[0] < n.east && c[1] > n.south && c[1] < n.north)).map(n => n.dens))
  const hold = (n: View): View => { const k = Math.min(max, Math.max(min, n.k)), s = k / n.k, x = w / 2 - (w / 2 - n.x) * s, y = h / 2 - (h / 2 - n.y) * s; return { k, x: Math.min(w / 2, Math.max(w / 2 - pic.w * k, x)), y: Math.min(h / 2, Math.max(h / 2 - pic.h * k, y)) } }
  const move = (n: View, soft: boolean) => { setGlide(soft && !calm()); setV(hold(n)) }
  const fit = (pts: LngLat[], soft = true, cap = 1.5) => {
    if (!w || !pts.length) return
    const p = pts.map(px), xs = p.map(a => a[0]), ys = p.map(a => a[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), sm = tiny
    const low = sm || w < 700, t = sm ? (keyed && wide && !full ? 78 : 24) : keyed && wide && !full ? 165 : low ? 125 : 165, b = sm ? (keyed && wide && !full ? 36 : 62) : low ? 120 : 90, sx = Math.min(70, w * .14), k = Math.min(cap, (w - sx * 2) / Math.max(1, x1 - x0), (h - t - b) / Math.max(1, y1 - y0))
    move({ k, x: w / 2 - (x0 + x1) / 2 * k, y: t + (h - t - b) / 2 - (y0 + y1) / 2 * k }, soft)
  }
  const zoom = (f: number, cx = w / 2, cy = h / 2, soft = true) => { const o = vr.current, k = Math.min(max, Math.max(min, o.k * f)), s = k / o.k; setRoam(true); move({ k, x: cx - (cx - o.x) * s, y: cy - (cy - o.y) * s }, soft) }

  const placed = useMemo(() => list.filter(r => r.at), [list])
  const pts = (l: Row[]): LngLat[] => { const lines = [...new Set(l.map(r => r.segment.route).filter(Boolean))].flatMap(r => trip.routes[r!]); return [...l.filter(r => r.at).map(r => r.at!.at), ...lines] }
  const whole = useMemo(() => page && routes && list.some(r => r.at) ? pts(list) : (pic.view ?? trip.areas.map(a => a.at)).concat(rows.filter(r => r.at).map(r => r.at!.at)), [trip, rows, list]) // eslint-disable-line

  // Where to look: what's picked wins, then where the reader is, then everything
  const chosen = pick.kind === "all" ? [] : placed.filter(r => inPick(pick, r)), reading = focus?.length ? placed.filter(r => focus.includes(r.id)) : []
  const aim = JSON.stringify([pick, pick.kind === "all" ? focus ?? [] : 0, w, h, full])
  const first = useRef(true)
  useEffect(() => { if (!w) return; setRoam(false); setBunch([]); const l = chosen.length ? chosen : reading; if (l.length) { const to = pick.kind === "stop" ? [l[0].at!.at] : pts(l), d = dens(to); fit(to, !first.current, pick.kind === "stop" ? Math.min(2.2 * d, Math.max(1.1 * d, vr.current.k)) : (new Set(l.map(r => r.stop)).size + (l.some(r => r.segment.route) ? 1 : 0) > 1 ? 1.3 : .7) * d) } else fit(whole, !first.current); first.current = false }, [aim]) // eslint-disable-line

  const base = useMemo(() => { const p = whole.map(px), x = p.map(a => a[0]), y = p.map(a => a[1]); return Math.min(w / Math.max(1, Math.max(...x) - Math.min(...x)), h / Math.max(1, Math.max(...y) - Math.min(...y))) }, [whole, px, w, h]), far = v.k < base * 1.45 && !(page && routes) && new Set(placed.map(r => r.area?.id)).size > 1
  // Lit rows get real pins. With a day, a group or a part of the write-up in play, the rest shrink to dots.
  const picked = pick.kind === "day" || pick.kind === "group", lit = picked ? chosen : pick.kind === "all" && reading.length ? reading : placed, few = lit !== placed
  // Far out an area is one pin. Closer in it splits into its stops, joined only while they'd overlap.
  const pins = useMemo(() => {
    if (!w) return [] // not measured yet, or a page written ahead of time: nothing has its place
    const at = (s: Stop): Pt => { const [x, y] = px(s.at); return [x * v.k + v.x, y * v.k + v.y] }, by = new Map<string, Row[]>(), ph = !tiny && lit.some(r => r.photos?.length), dx = ph ? 66 : tiny ? 30 : few ? 40 : 52, dy = ph ? 62 : tiny ? 30 : 40
    lit.forEach(r => by.set(r.stop!, [...(by.get(r.stop!) ?? []), r]))
    const all: Pin[] = trip.areas.flatMap((a): Pin[] => {
      const S = trip.stops.filter(s => s.area === a.id && by.has(s.id)), P = S.map(at), out: Pin[] = []
      if (S.length && !few && far) return [{ key: "a-" + a.id, at: [P.reduce((q, p) => q + p[0], 0) / P.length, P.reduce((q, p) => q + p[1], 0) / P.length] as Pt, stops: S, rows: S.flatMap(s => by.get(s.id)!), whole: a.name }]
      S.forEach((s, i) => { const p = P[i], o = out.find(x => Math.abs(x.at[0] - p[0]) < dx && Math.abs(x.at[1] - p[1]) < dy); if (o) { o.stops.push(s); o.rows.push(...by.get(s.id)!) } else out.push({ key: s.id, at: p, stops: [s], rows: [...by.get(s.id)!] }) })
      return out
    })
    // Areas that would sit on top of each other are nudged apart just enough that each can be seen and pressed
    const W = all.filter(p => p.whole), size = (p: Pin): Pt => tiny ? [26, 26] : p.rows.some(r => r.photos?.length) ? [64, 54] : [wide14(pinDays(p)) + 20, 34]
    for (let n = 0; n < 24; n++) W.forEach((a, i) => W.slice(i + 1).forEach(b => { const A = size(a), B = size(b), x = b.at[0] - a.at[0], y = b.at[1] - a.at[1], ox = (A[0] + B[0]) / 2 - Math.abs(x), oy = (A[1] + B[1]) / 2 - Math.abs(y); if (ox <= 0 || oy <= 0) return; const side = ox < oy, qx = side ? ox / 2 * (x < 0 ? -1 : 1) : 0, qy = side ? 0 : oy / 2 * (y < 0 ? -1 : 1); a.at = [a.at[0] - qx, a.at[1] - qy]; b.at = [b.at[0] + qx, b.at[1] + qy] }))
    // and a pin near the edge keeps its words on the map
    W.forEach(p => { const x = size(p)[0] / 2; if (p.at[0] > 0 && p.at[0] < w && w > 2 * x) p.at = [Math.min(w - x, Math.max(x, p.at[0])), p.at[1]] })
    return all
  }, [lit, few, far, v, trip, px, tiny, w])
  const dots = few && w ? [...new Map(placed.filter(r => !lit.some(x => x.stop === r.stop)).map(r => [r.stop!, r])).values()].map(r => { const [x, y] = px(r.at!.at); return { r, p: [x * v.k + v.x, y * v.k + v.y] as Pt } }) : []
  // Names go where there's room: under the pin, over it, then beside it. One that fits nowhere stays off until hover or tap.
  const seen = pins.filter(p => p.at[0] > 0 && p.at[0] < w && p.at[1] > 0 && p.at[1] < h).length, names = seen < 9 && (few || !far), bare = tiny || few
  const ui = pick.kind !== "all" || roam, topKey = keyed && !full && wide
  const { spots, towns } = useMemo(() => {
    const strip = tiny, taken: Box[] = [[w - (strip ? 48 : 64), topKey ? 64 : 0, w, (topKey ? 64 : 0) + (strip ? 48 : 160)]]
    if (keyed) taken.push(topKey ? [0, 0, w, 54] : [0, h - (strip ? 44 : 54), w, h])
    if (ui) taken.push([0, topKey ? 64 : 0, strip ? 150 : 268, (topKey ? 64 : 0) + (strip ? 44 : 64)])
    const pic = (p: Pin) => !strip && p.rows.some(r => r.photos?.length), half = (p: Pin): Pt => pic(p) ? [32, 27] : strip ? [9, 9] : bare ? [13, 13] : [wide14(pinDays(p)) / 2 + 9, 16]
    const square = (p: Pin): Box => { const [x, y] = half(p); return [p.at[0] - x, p.at[1] - y, p.at[0] + x, p.at[1] + y] }
    const free = (b: Box, own?: Pin) => b[0] >= 5 && b[2] <= w - 5 && b[1] >= 3 && b[3] <= h - 3 && !taken.some(o => hit(o, b)) && !pins.some(p => p !== own && hit(square(p), b))
    const spots = new Map<string, { way: string; dx: number }>()
    const order = [...pins].sort((a, b) => +!!b.whole - +!!a.whole || (a.whole ? b.rows.length - a.rows.length : a.stops.length - b.stops.length))
    for (const p of order) {
      const on = p.at[0] > 0 && p.at[0] < w && p.at[1] > 0 && p.at[1] < h; if (!on || !(names || p.whole || p.stops.length > 1)) continue
      const n = pinName(p), a = half(p)[0] + (strip ? 3 : 5), dn = strip ? 9 : pic(p) ? 27 : bare ? 15 : 18
      {
        const tw = wide14(n) * (strip ? .86 : 1) + 2, th = strip ? 15 : 18, [x, y] = p.at, slide = Math.max(5 + tw / 2 - x, Math.min(0, w - 5 - tw / 2 - x)), dx = Math.abs(slide) < tw / 2 ? Math.round(slide) : 0
        const L: [string, Box, number][] = [["dn", [x + dx - tw / 2, y + dn, x + dx + tw / 2, y + dn + th], dx], ["up", [x + dx - tw / 2, y - dn - th, x + dx + tw / 2, y - dn], dx], ["rt", [x + a, y - th / 2, x + a + tw, y + th / 2], 0], ["lf", [x - a - tw, y - th / 2, x - a, y + th / 2], 0]]
        for (const [way, b, d] of L) if (free(b, p)) { taken.push(b); spots.set(p.key, { way, dx: d }); break }
      }
    }
    const towns = !w ? [] : trip.areas.flatMap(a => {
      if (pins.some(p => p.whole === a.name)) return []
      const [cx, cy] = px(a.at), x = cx * v.k + v.x, y = cy * v.k + v.y, tw = wide14(a.name) * (strip ? .86 : 1) + 2
      if (pins.some(p => p.stops.length === 1 && p.stops[0].name.startsWith(a.name) && spots.has(p.key))) return []
      for (const dy of [0, -17, 17]) { const b: Box = [x - tw / 2 - 7, y + dy - 9, x + tw / 2 + 7, y + dy + 9]; if (free(b) && !dots.some(d => hit([d.p[0] - 6, d.p[1] - 6, d.p[0] + 6, d.p[1] + 6], b))) { taken.push(b); return [{ ...a, p: [x, y + dy] as Pt }] } }
      return []
    })
    return { spots, towns }
  }, [pins, w, h, names, bare, tiny, ui, keyed, topKey, v]) // eslint-disable-line

  // Drag, pinch, hold
  const live = useRef(new Map<number, Pt>()), mode = useRef<{ v: View; c: Pt; d: number; moved: boolean } | null>(null), timer = useRef(0), held = useRef(false)
  const mid = (): { c: Pt; d: number } => { const p = [...live.current.values()]; return p.length > 1 ? { c: [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2], d: near(p[0], p[1]) } : { c: p[0], d: 1 } }
  const local = (e: PE): Pt => { const r = box.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  const free = full || h > 420
  const down = (e: PE) => { if (e.button || (e.target as Element).closest(".mt-map-ui")) return; if (e.isPrimary) live.current.clear() /* a finger that left the small map may never have said so */; live.current.set(e.pointerId, local(e)); mode.current = { v: vr.current, ...mid(), moved: false } }
  const drag = (e: PE) => {
    if (!live.current.has(e.pointerId) || !mode.current) return
    live.current.set(e.pointerId, local(e)); const m = mode.current, n = mid(); if (!m.moved && live.current.size < 2 && near(n.c, m.c) < 6) return
    if (e.pointerType === "touch" && !free && live.current.size < 2) return
    clearTimeout(timer.current); if (!m.moved) { m.moved = true; setRoam(true); box.current!.setPointerCapture?.(e.pointerId) }
    const s = Math.min(max, Math.max(min, m.v.k * (n.d / m.d))) / m.v.k; move({ k: m.v.k * s, x: n.c[0] - (m.c[0] - m.v.x) * s, y: n.c[1] - (m.c[1] - m.v.y) * s }, false)
  }
  const up = (e: PE) => { live.current.delete(e.pointerId); clearTimeout(timer.current); if (live.current.size) mode.current = { v: vr.current, ...mid(), moved: true }; else setTimeout(() => { mode.current = null }, 0) }
  useEffect(() => { const e = box.current!, f = (x: WheelEvent) => { if (!x.ctrlKey && !x.metaKey) return; x.preventDefault(); const r = e.getBoundingClientRect(); zoom(Math.exp(-x.deltaY * .01), x.clientX - r.left, x.clientY - r.top, false) }; e.addEventListener("wheel", f, { passive: false }); return () => e.removeEventListener("wheel", f) })
  useEffect(() => { if (!full) return; const f = (e: KeyboardEvent) => { if (e.key === "Escape") setFull(false) }; addEventListener("keydown", f); document.documentElement.classList.add("mt-lock"); return () => { removeEventListener("keydown", f); document.documentElement.classList.remove("mt-lock") } }, [full])

  const group = (p: Pin) => { const g = p.rows[0].segment.id; setPick({ kind: "group", id: g }) }
  const tap = (p: Pin) => { if (held.current) { held.current = false; return } if (mode.current?.moved) return; if (p.stops.length === 1) setPick(pick.kind === "stop" && pick.id === p.stops[0].id ? { kind: "all" } : { kind: "stop", id: p.stops[0].id }); else if (vr.current.k > 1.5 * dens(p.stops.map(s => s.at)) && !p.whole) setBunch(p.stops); else { setRoam(true); fit(p.stops.map(s => s.at), true, max) } }
  const lines = !routes || !w ? [] : [...new Map(list.filter(r => r.segment.route).map(r => [r.segment.id, r])).values()].reverse()
  const stop = pick.kind === "stop" ? trip.stops.find(s => s.id === pick.id) : undefined, at = stop ? [stop] : bunch, here = rows.filter(r => at.some(s => s.id === r.stop))

  // For the keyboard and screen readers: what the map shows now, said once, and a place to stand when a pin or a card goes away
  const root = useRef<HTMLDivElement>(null), shown = pick.kind === "all" ? "the whole trip" : pick.kind === "day" ? "day " + pick.n : pick.kind === "group" ? rows.find(r => r.segment.id === pick.id)?.segment.name : stop?.name
  useKeepPlace(root, at.map(s => s.id).join(" ")); useAlone(root, full)
  const shut = () => { setBunch([]); if (stop) setPick({ kind: "all" }) }
  return <div ref={root} id="trip-map" tabIndex={-1} onKeyDown={e => { if (e.key === "Escape" && at.length) { e.stopPropagation(); shut() } }} className={"mt-map" + (full ? " full" : "") + (free ? " free" : "") + (tiny ? " tiny" : "") + (bare ? " bare" : "")}><p className="mt-sr" role="status">Map shows {shown}</p>
    <div ref={box} className={"mt-map-b" + (glide ? " glide" : "")} role="group" aria-label={`Map of ${trip.place}`} onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up} onContextMenu={e => { if ((e.target as Element).closest(".mt-pin")) e.preventDefault() }} onClick={e => { if (!(e.target as Element).closest("button,a") && !mode.current?.moved && pick.kind !== "all") setPick({ kind: "all" }) }}>
      <div className="mt-map-p" style={{ width: pic.w, height: pic.h, transform: `translate(${v.x}px,${v.y}px) scale(${v.k})`, ...(v.k > 10 ? { display: "none" } : {}) }}>{pic.src && w > 0 && <MapPicture pic={pic} k={v.k} />}
        <svg viewBox={`0 0 ${pic.w} ${pic.h}`} aria-hidden="true">{lines.map(r => { const on = pick.kind === "all" ? reading.some(x => x.segment.id === r.segment.id) : pick.kind === "stop" ? false : inPick(pick, r); return <polyline key={r.segment.id} points={trip.routes[r.segment.route!].map(c => px(c).join()).join(" ")} fill="none" stroke={dayColor(r.day.n)} strokeWidth={on ? 4.5 : 2.5} opacity={(few || pick.kind === "stop") && !on ? .3 : 1} vectorEffect="non-scaling-stroke" strokeLinejoin="round" /> })}</svg></div>
      {closer.filter(n => w > 0 && (n.b[0] - n.a[0]) * v.k > w * .3) /* fetched once it is nearly in view */.map(n => <img key={n.src} className={"mt-near" + ((n.b[0] - n.a[0]) * v.k > w * .7 ? " in" : "")} src={n.src} alt="" width={n.w} height={n.h} draggable={false} style={{ transform: `translate(${n.a[0] * v.k + v.x}px,${n.a[1] * v.k + v.y}px) scale(${v.k / n.dens})` }} />)}
      {towns.map(a => <span key={a.id} className="mt-town" style={{ transform: `translate(${a.p[0]}px,${a.p[1]}px) translate(-50%,-50%)` }}>{a.name}</span>)}
      {dots.map(({ r, p }) => <i key={"d-" + r.stop} className="mt-dot" style={{ transform: `translate(${p[0]}px,${p[1]}px) translate(-50%,-50%)`, background: dayColor(r.day.n) }} />)}
      {pins.map(p => { const ds = [...new Set(p.rows.map(r => r.day.n))], sel = pick.kind === "stop" && p.stops.some(s => s.id === pick.id), best = Math.min(...p.rows.map(r => r.rank ?? 1e9)), ph = tiny ? undefined : p.rows.filter(r => r.photos?.length).sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9))[0]?.photos?.[0], name = pinName(p), spot = spots.get(p.key)
        const bg = ds.length > 1 ? `linear-gradient(90deg, ${ds.slice(0, 3).map((d, i, a) => `${dayColor(d)} ${i / a.length * 100}% ${(i + 1) / a.length * 100}%`).join()})` : dayColor(ds[0])
        return <button key={p.key} type="button" data-stops={p.stops.map(s => s.id).join(" ")} onFocus={e => { if (e.currentTarget.matches(":focus-visible") && (p.at[0] < 24 || p.at[0] > w - 24 || p.at[1] < 24 || p.at[1] > h - 24)) { setRoam(true); move({ k: v.k, x: v.x + w / 2 - p.at[0], y: v.y + h / 2 - p.at[1] }, true) } }} className={"mt-pin" + (ph ? " ph" : "") + (spot ? " named " + spot.way : " tight") + (sel ? " sel" : "") + (p.stops.length > 1 ? " many" : "")} style={{ transform: `translate(${p.at[0]}px,${p.at[1]}px) translate(-50%,-50%)`, zIndex: sel ? 9 : 5 }}
          aria-label={`${name}, ${daysWord(ds).toLowerCase()}, ${some(counted(p.rows).length, "thing")}${p.stops.length > 1 ? ", zoom in" : ""}`} onPointerDown={() => { held.current = false; clearTimeout(timer.current); timer.current = window.setTimeout(() => { held.current = true; group(p) }, 450) }} onPointerUp={() => clearTimeout(timer.current)} onPointerLeave={() => clearTimeout(timer.current)} onClick={() => tap(p)}>
          <span style={ph ? { borderImage: "none", borderColor: dayColor(ds[0]) } : { background: bg }}>{ph ? <img src={stamp(ph)} alt="" draggable={false} /> : null}{by === "rank" && best < 1e9 ? <em>No. {best}</em> : bare ? null : <em style={ph ? { background: bg } : undefined}>{daysWord(ds)}</em>}</span>
          <b style={spot?.dx ? { ["--dx" as string]: spot.dx + "px" } : undefined}>{name}</b></button> })}
    </div>
    <div className="mt-map-ui"><div className="mt-zoom"><button type="button" className="mt-grow" onClick={() => setFull(!full)} aria-label={full ? "Close the big map" : "Open the big map"}><Icon n={full ? "x" : "grow"} /></button><button type="button" className="z" aria-label="Zoom in" onClick={() => zoom(1.7)}><Icon n="plus" /></button><button type="button" className="z" aria-label="Zoom out" onClick={() => zoom(1 / 1.7)}><Icon n="minus" /></button></div>
      {(roam || pick.kind !== "all") && !at.length && <div className="mt-whole"><button type="button" className="w" onClick={() => { setPick({ kind: "all" }); setRoam(false); fit(whole) }}>Whole map</button>{pick.kind === "day" && !page && <SiteLink href={href("", "day-" + pick.n)} onClick={() => { setFull(false); reveal("day-" + pick.n) }}>Read day {pick.n}<Icon n="down" /></SiteLink>}{pick.kind === "group" && !page && <SiteLink href={href("", pick.id)} onClick={() => { setFull(false); reveal(pick.id) }}>Read this part<Icon n="down" /></SiteLink>}</div>}
      {at.length > 0 && <StopCard at={at} here={here} close={() => { setBunch([]); if (stop) setPick({ kind: "all" }) }} leave={() => { setFull(false); if (!wide) { setBunch([]); setPick({ kind: "all" }) } /* on a phone the card would cover where the link lands */ }} setPick={setPick} />}{children}</div>
  </div>
}
function StopCard({ at, here, close, leave, setPick }: { at: Stop[]; here: Row[]; close: () => void; leave: () => void; setPick: (p: Pick) => void }) {
  const { rows } = useTrip(), one = at.length === 1 ? at[0] : undefined, title = one?.name ?? some(at.length, "stop") + " close together", g = [...new Map(here.map(r => [r.segment.id, r])).values()]
  return <section className="mt-card" aria-label={title}><header><h3 tabIndex={-1}>{title}</h3><button type="button" onClick={close} aria-label="Close"><Icon n="x" /></button></header>
    <StopShots rows={here} />
    <ul>{here.map(r => <li key={r.id}><ToThing r={r} onClick={leave}><span><b>{r.name}</b><small>{one ? "" : r.at!.name + ", "}{one ? "Day" : "day"} {r.day.n}, {r.segment.name} <Sure k={r.known} /></small></span><Rank r={r} /></ToThing><ToBooking r={r} /><ToLine id={r.id} name={r.name} className="mt-find" onClick={leave} /></li>)}</ul>
    <footer>{g.filter(r => rows.filter(x => x.segment.id === r.segment.id && !at.some(s => s.id === x.stop) && x.at).length).map(r => <button key={r.segment.id} type="button" onClick={() => setPick({ kind: "group", id: r.segment.id })}>Show all of {r.segment.name}{g.length > 1 ? `, day ${r.day.n}` : ""}</button>)}
      {one?.maps && <a href={"https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(one.maps)} target="_blank" rel="noopener">Google Maps<Icon n="out" /></a>}
      {one?.maps && <a href={"https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(one.maps)} target="_blank" rel="noopener">Directions<Icon n="out" /></a>}</footer></section>
}
