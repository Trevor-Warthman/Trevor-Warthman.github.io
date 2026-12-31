import { useLayoutEffect, useMemo, useRef, useState } from "react"
import { SiteLink } from "../../router"
import type { LngLat, Row, Trail } from "../trip-model"
import { Icon, dayColor, useTrip } from "./ctx"
import { onto, wholeFor, type Spot } from "./spots"
import { hasPage, infoOf } from "./stops"

const nice = [50, 100, 200, 300, 500, 1000, 1320, 2640, 5280, 10560, 15840, 26400, 52800]
const far = (ft: number) => ft < 1320 ? `${ft.toLocaleString("en-US")} feet` : ft === 1320 ? "¼ mile" : ft === 2640 ? "½ mile" : ft === 5280 ? "1 mile" : `${ft / 5280} miles`

/** The Google addresses for a stop. The exact spot for directions, the place's name for looking it up. */
export function google(r: Row, info: ReturnType<typeof infoOf>) {
  const start = info.trail?.start ?? (r.at?.rough ? undefined : r.at?.at), spot = (start ?? r.at?.at)?.slice().reverse().join(","), words = info.maps ?? r.at?.maps ?? (r.at?.rough ? undefined : spot), q = words ?? spot
  if (!q) return undefined
  const e = encodeURIComponent
  return { find: "https://www.google.com/maps/search/?api=1&query=" + e(q), go: info.noDrive ? undefined : !(!start || !spot) ? "https://www.google.com/maps/dir/?api=1&destination=" + e(spot) : r.at?.rough && r.at.maps ? "https://www.google.com/maps/dir/?api=1&destination=" + e(r.at.maps) : undefined, frame: `https://www.google.com/maps?q=${e(q)}&z=${r.at?.rough ? 13 : 15}&hl=en&output=embed` }
}
/** Google's address row, on its own where a stop has no map */
export function Ways({ r }: { r: Row }) {
  const { trip } = useTrip(), g = google(r, infoOf(trip, r))
  return g ? <><a href={g.find} target="_blank" rel="noopener">Google Maps<Icon n="out" /></a>{g.go && <a href={g.go} target="_blank" rel="noopener">Directions<Icon n="out" /></a>}</> : null
}

export function SpotMap({ r, spot }: { r: Row; spot: Spot }) {
  const { trip, rows, href } = useTrip(), info = infoOf(trip, r), g = google(r, info), whole = wholeFor(trip), box = useRef<HTMLDivElement>(null), [[w, h], size] = useState([0, 0]), [live, setLive] = useState(false), [step, setStep] = useState<number | null>(null)
  useLayoutEffect(() => { const e = box.current!, f = () => size([e.clientWidth, e.clientHeight]); f(); const o = new ResizeObserver(f); o.observe(e); return () => o.disconnect() }, [])
  const at = useMemo(() => onto(spot), [spot]), [a, b] = [at([spot.box[0], spot.box[1]]), at([spot.box[2], spot.box[3]])]
  // the box fills the window, and the picture around it fills the rest
  const S = w ? Math.max(Math.min(w / (b[0] - a[0]), h / (b[1] - a[1])), Math.max(w, h)) : 0, hold = (c: number, room: number) => Math.min(0, Math.max(room - S, room / 2 - c * S)), x0 = hold((a[0] + b[0]) / 2, w), y0 = hold((a[1] + b[1]) / 2, h)
  const px = (c: LngLat): [number, number] => { const [x, y] = at(c); return [x * S + x0, y * S + y0] }
  const color = dayColor(r.day.n), t = info.trail, lines = t?.lines ?? [], from = t?.start ?? (r.at?.rough ? undefined : r.at?.at), pin = from && px(from), rough = !from && r.at?.rough ? px(r.at.at) : undefined, H = t?.heights, dot = H && step !== null ? px(along(lines, step / (H.feet.length - 1))) : undefined
  const loop = t?.start && t.end && gap(t.start, t.end) < .0006, ends = [...(t?.end && !loop ? [{ name: t.endName ?? "", p: px(t.end) }] : []), ...(t?.marks ?? []).filter(m => m.name !== t?.endName).map(m => ({ name: m.name, p: px(m.at) }))]
  // the trip's other stops that happen to be in the picture
  const near = [...new Map(rows.filter(x => x.at && !x.at.rough && x.stop !== r.stop && hasPage(x) && x.kind !== "travel").map(x => [x.stop!, x])).values()].map(x => ({ x, p: px(x.at!.at) })).filter(({ p }) => p[0] > 12 && p[0] < w - 12 && p[1] > 12 && p[1] < h - 12)
  // a name goes right of its square, or left near the edge, and stays off where it would run into something
  const taken: number[][] = [...(pin ? [[pin[0] - 20, pin[1] - 20, pin[0] + 20, pin[1] + 20]] : []), ...[...ends, ...near].map(({ p }) => [p[0] - 9, p[1] - 9, p[0] + 9, p[1] + 9])]
  const place = (name: string, p: [number, number], room = 12) => { const n = name.length * 7.6 + 6, way = name && ([["r", p[0] + room, p[0] + room + n], ["l", p[0] - room - n, p[0] - room]] as const).find(([, a, b]) => a > 4 && b < w - 4 && !taken.some(q => a < q[2] && b > q[0] && p[1] - 9 < q[3] && p[1] + 9 > q[1])); if (way) taken.push([way[1], p[1] - 9, way[2], p[1] + 9]); return way ? way[0] : "" }
  const start = pin && t?.startName ? place(t.startName, pin, 22) : "", ended = ends.map(e => ({ ...e, side: place(e.name, e.p) })), named = near.map(n => ({ ...n, side: place(n.x.at!.name, n.p) }))
  const wide = Math.cos((spot.north + spot.south) / 360 * Math.PI) * (spot.east - spot.west) * 111320 * 3.28084, ft = S ? nice.filter(n => n / wide * S <= 120).pop() ?? nice[0] : 0
  // the small map of the whole place goes to the corner with nothing in it
  const inset = whole && whole.east - whole.west > (spot.east - spot.west) * 3.5 && w ? (() => { const iw = Math.min(132, w * .3), ih = iw * whole.h / whole.w, marks = [...lines.flat().map(px), ...(pin ? [pin] : []), ...ends.map(e => e.p), ...near.map(n => n.p), ...taken.flatMap(([x0, y0, x1, y1]) => [0, .5, 1].map((k): [number, number] => [x0 + (x1 - x0) * k, (y0 + y1) / 2]))], d = (cx: number, cy: number) => Math.min(9e9, ...marks.map(m => Math.hypot(m[0] - cx, m[1] - cy))), corners = ([["right", "top"], ["left", "top"], ["right", "bottom"]] as const).map(([sx, sy]) => ({ sx, sy, d: d(sx === "left" ? iw / 2 : w - iw / 2, sy === "top" ? ih / 2 : h - ih / 2) })).sort((p, q) => q.d - p.d)[0], dot = onto(whole)([(spot.west + spot.east) / 2, (spot.north + spot.south) / 2]); return { iw, ih, corner: corners, dot } })() : undefined
  return <div className="sp"><div ref={box} className="sp-b" role="group" aria-label={`Map of ${r.at?.name ?? r.name}`}>
    {live && g ? <iframe src={g.frame} title={`Google Maps: ${r.at?.name ?? r.name}`} allowFullScreen referrerPolicy="no-referrer-when-downgrade" /> : <>
      <img src={spot.src} alt="" width={spot.size} height={spot.size} draggable={false} style={{ width: S, height: S, transform: `translate(${x0}px,${y0}px)`, visibility: S ? undefined : "hidden" }} />
      {S > 0 && <><svg width={w} height={h} aria-hidden="true">{["#0b1214", color].map((c, i) => lines.map((l, j) => <polyline key={i + "-" + j} points={l.map(p => px(p).map(n => n.toFixed(1)).join()).join(" ")} fill="none" stroke={c} strokeWidth={i ? 4 : 8} opacity={i ? 1 : .55} strokeLinejoin="round" strokeLinecap="round" />))}
        {rough && <circle cx={rough[0]} cy={rough[1]} r={Math.min(w, h) * .2} fill={color} fillOpacity=".16" stroke={color} strokeWidth="2" strokeDasharray="5 6" />}</svg>
        {named.map(n => <SiteLink key={n.x.id} className="sp-n" href={href(n.x.id)} aria-label={n.x.at!.name} title={n.x.at!.name} style={{ left: n.p[0], top: n.p[1] }}><i style={{ background: dayColor(n.x.day.n) }} />{n.side && <span className={n.side}>{n.x.at!.name}</span>}</SiteLink>)}
        {ended.map(e => <span key={e.name + e.p[0]} className="sp-n sp-e" style={{ left: e.p[0], top: e.p[1] }}><i style={{ background: color }} />{e.side && <span className={e.side}>{e.name}</span>}</span>)}
        {pin && <span className="sp-p" style={{ left: pin[0], top: pin[1] }}><i style={{ background: color }}>{r.day.n}</i>{start && <b className={start}>{t!.startName}</b>}</span>}
        {dot && <span className="sp-d" style={{ left: dot[0], top: dot[1], background: color }} />}
        {ft > 0 && <span className="sp-s" style={{ width: ft / wide * S }}>{far(ft)}</span>}
        {inset && <span className={`sp-w ${inset.corner.sx} ${inset.corner.sy}`} style={{ width: inset.iw, height: inset.ih }} aria-hidden="true"><img src={whole!.src} alt="" /><i style={{ left: inset.dot[0] * 100 + "%", top: inset.dot[1] * 100 + "%", background: color }} /></span>}</>}</>}
  </div>{H && !live && <Climb H={H} name={t?.name ?? r.name} color={color} step={step} setStep={setStep} />}{g && <div className="sp-g"><Ways r={r} /><button type="button" aria-pressed={live} onClick={() => setLive(!live)}>{live ? "Our map" : "Look around"}</button></div>}</div>
}

const gap = (a: LngLat, b: LngLat) => Math.hypot((a[0] - b[0]) * Math.cos(a[1] * Math.PI / 180), a[1] - b[1])
/** The point a share of the way along the walk */
function along(lines: LngLat[][], part: number): LngLat {
  const l = lines.flat(), len = l.slice(1).map((c, i) => gap(l[i], c)); let left = len.reduce((a, b) => a + b, 0) * part
  for (let i = 0; i < len.length; i++) { if (left <= len[i] && len[i]) { const k = left / len[i]; return [l[i][0] + (l[i + 1][0] - l[i][0]) * k, l[i][1] + (l[i + 1][1] - l[i][1]) * k] } left -= len[i] }
  return l[l.length - 1]
}
/** The ground along the walk. Slide along it, with a finger, a mouse or the arrow keys, and a dot moves on the map */
function Climb({ H, name, color, step, setStep }: { H: NonNullable<Trail["heights"]>; name: string; color: string; step: number | null; setStep: (n: number | null) => void }) {
  const lo = Math.min(...H.feet), hi = Math.max(...H.feet), last = H.feet.length - 1, x = (i: number) => i / last * 1000, y = (f: number) => 8 + (hi - f) / Math.max(1, hi - lo) * 84, line = H.feet.map((f, i) => `${x(i).toFixed(1)} ${y(f).toFixed(1)}`).join("L"), feet = (n: number) => Math.round(n).toLocaleString("en-US")
  const say = step === null ? `From ${feet(lo)} to ${feet(hi)} feet high` : `${(step / last * H.miles).toFixed(1)} miles in, ${feet(H.feet[step])} feet high`
  return <div className="sp-c"><p>{say}</p><div><svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path d={`M0 100L${line}L1000 100Z`} fill={color} fillOpacity=".3" /><path d={`M${line}`} fill="none" stroke={color} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />{step !== null && <path d={`M${x(step)} 0V100`} stroke="#fff" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />}</svg>
    <input type="range" min={0} max={last} value={step ?? 0} aria-label={`Along ${name}`} aria-valuetext={say} onChange={e => setStep(+e.target.value)} onPointerMove={e => { if (e.pointerType === "mouse") { const b = e.currentTarget.getBoundingClientRect(); setStep(Math.round(Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)) * last)) } }} onPointerLeave={e => { if (e.pointerType === "mouse") setStep(null) }} onBlur={() => setStep(null)} /></div></div>
}
