import { useLayoutEffect, useMemo, useRef, useState } from "react"
import { SiteLink } from "../../router"
import type { LngLat, Row } from "../trip-model"
import { Icon, dayColor, useTrip } from "./ctx"
import { onto, wholeFor, type Spot } from "./spots"
import { hasPage, infoOf } from "./stops"

const nice = [50, 100, 200, 300, 500, 1000, 1320, 2640, 5280, 10560, 15840, 26400, 52800]
const far = (ft: number) => ft < 1320 ? `${ft.toLocaleString("en-US")} feet` : ft === 1320 ? "¼ mile" : ft === 2640 ? "½ mile" : ft === 5280 ? "1 mile" : `${ft / 5280} miles`

/** The Google addresses for a stop. The exact spot for directions, the place's name for looking it up. */
export function google(r: Row, info: ReturnType<typeof infoOf>) {
  const spot = r.at && r.at.at.slice().reverse().join(","), words = info.maps ?? r.at?.maps ?? (r.at?.rough ? undefined : spot), q = words ?? spot
  if (!q) return undefined
  const e = encodeURIComponent
  return { find: "https://www.google.com/maps/search/?api=1&query=" + e(q), go: info.noDrive || r.at?.rough || !spot ? undefined : "https://www.google.com/maps/dir/?api=1&destination=" + e(spot), frame: `https://www.google.com/maps?q=${e(q)}&z=${r.at?.rough ? 13 : 15}&hl=en&output=embed` }
}
/** Google's address row, on its own where a stop has no map */
export function Ways({ r }: { r: Row }) {
  const { trip } = useTrip(), g = google(r, infoOf(trip, r))
  return g ? <><a href={g.find} target="_blank" rel="noopener">Google Maps<Icon n="out" /></a>{g.go && <a href={g.go} target="_blank" rel="noopener">Directions<Icon n="out" /></a>}</> : null
}

export function SpotMap({ r, spot }: { r: Row; spot: Spot }) {
  const { trip, rows, href } = useTrip(), info = infoOf(trip, r), g = google(r, info), whole = wholeFor(trip), box = useRef<HTMLDivElement>(null), [[w, h], size] = useState([0, 0]), [live, setLive] = useState(false)
  useLayoutEffect(() => { const e = box.current!, f = () => size([e.clientWidth, e.clientHeight]); f(); const o = new ResizeObserver(f); o.observe(e); return () => o.disconnect() }, [])
  const at = useMemo(() => onto(spot), [spot]), [a, b] = [at([spot.box[0], spot.box[1]]), at([spot.box[2], spot.box[3]])]
  // the box fills the window, and the picture around it fills the rest
  const S = w ? Math.max(Math.min(w / (b[0] - a[0]), h / (b[1] - a[1])), Math.max(w, h)) : 0, hold = (c: number, room: number) => Math.min(0, Math.max(room - S, room / 2 - c * S)), x0 = hold((a[0] + b[0]) / 2, w), y0 = hold((a[1] + b[1]) / 2, h)
  const px = (c: LngLat): [number, number] => { const [x, y] = at(c); return [x * S + x0, y * S + y0] }
  const color = dayColor(r.day.n), lines = info.trail?.lines ?? [], pin = r.at && px(r.at.at)
  // the trip's other stops that happen to be in the picture
  const near = [...new Map(rows.filter(x => x.at && !x.at.rough && x.stop !== r.stop && hasPage(x) && x.kind !== "travel").map(x => [x.stop!, x])).values()].map(x => ({ x, p: px(x.at!.at) })).filter(({ p }) => p[0] > 12 && p[0] < w - 12 && p[1] > 12 && p[1] < h - 12)
  // a name goes right of its square, or left near the edge, and stays off where it would run into something
  const taken: number[][] = [...(pin ? [[pin[0] - 20, pin[1] - 20, pin[0] + 20, pin[1] + 20]] : []), ...near.map(({ p }) => [p[0] - 9, p[1] - 9, p[0] + 9, p[1] + 9])]
  const named = new Map(near.flatMap(({ x, p }) => { const n = x.at!.name.length * 7.6 + 6, way = [["", p[0] + 12, p[0] + 12 + n], ["l", p[0] - 12 - n, p[0] - 12]].find(([, l, r]) => +l > 4 && +r < w - 4 && !taken.some(q => +l < q[2] && +r > q[0] && p[1] - 9 < q[3] && p[1] + 9 > q[1])); if (!way) return []; taken.push([+way[1], p[1] - 9, +way[2], p[1] + 9]); return [[x.id, way[0] as string] as const] }))
  const wide = Math.cos((spot.north + spot.south) / 360 * Math.PI) * (spot.east - spot.west) * 111320 * 3.28084, ft = S ? nice.filter(n => n / wide * S <= 120).pop() ?? nice[0] : 0
  // the small map of the whole place goes to the corner with nothing in it
  const inset = whole && whole.east - whole.west > (spot.east - spot.west) * 3.5 && w ? (() => { const iw = Math.min(132, w * .3), ih = iw * whole.h / whole.w, marks = [...lines.flat().map(px), ...(pin ? [pin] : []), ...near.map(n => n.p)], d = (cx: number, cy: number) => Math.min(9e9, ...marks.map(m => Math.hypot(m[0] - cx, m[1] - cy))), corners = ([["right", "top"], ["left", "top"], ["right", "bottom"]] as const).map(([sx, sy]) => ({ sx, sy, d: d(sx === "left" ? iw / 2 : w - iw / 2, sy === "top" ? ih / 2 : h - ih / 2) })).sort((p, q) => q.d - p.d)[0], dot = onto(whole)([(spot.west + spot.east) / 2, (spot.north + spot.south) / 2]); return { iw, ih, corner: corners, dot } })() : undefined
  return <div className="sp"><div ref={box} className="sp-b" role="group" aria-label={`Map of ${r.at?.name ?? r.name}`}>
    {live && g ? <iframe src={g.frame} title={`Google Maps: ${r.at?.name ?? r.name}`} allowFullScreen referrerPolicy="no-referrer-when-downgrade" /> : <>
      <img src={spot.src} alt="" width={spot.size} height={spot.size} draggable={false} style={{ width: S, height: S, transform: `translate(${x0}px,${y0}px)`, visibility: S ? undefined : "hidden" }} />
      {S > 0 && <><svg width={w} height={h} aria-hidden="true">{["#0b1214", color].map((c, i) => lines.map((l, j) => <polyline key={i + "-" + j} points={l.map(p => px(p).map(n => n.toFixed(1)).join()).join(" ")} fill="none" stroke={c} strokeWidth={i ? 4 : 8} opacity={i ? 1 : .55} strokeLinejoin="round" strokeLinecap="round" />))}
        {r.at?.rough && pin && <circle cx={pin[0]} cy={pin[1]} r={Math.min(w, h) * .2} fill={color} fillOpacity=".16" stroke={color} strokeWidth="2" strokeDasharray="5 6" />}</svg>
        {near.map(n => <SiteLink key={n.x.id} className="sp-n" href={href(n.x.id)} aria-label={n.x.at!.name} title={n.x.at!.name} style={{ left: n.p[0], top: n.p[1] }}><i style={{ background: dayColor(n.x.day.n) }} />{named.has(n.x.id) && <span className={named.get(n.x.id)}>{n.x.at!.name}</span>}</SiteLink>)}
        {pin && !r.at!.rough && <span className="sp-p" style={{ left: pin[0], top: pin[1] }}><i style={{ background: color }}>{r.day.n}</i></span>}
        {ft > 0 && <span className="sp-s" style={{ width: ft / wide * S }}>{far(ft)}</span>}
        {inset && <span className={`sp-w ${inset.corner.sx} ${inset.corner.sy}`} style={{ width: inset.iw, height: inset.ih }} aria-hidden="true"><img src={whole!.src} alt="" /><i style={{ left: inset.dot[0] * 100 + "%", top: inset.dot[1] * 100 + "%", background: color }} /></span>}</>}</>}
  </div>{g && <div className="sp-g"><Ways r={r} /><button type="button" aria-pressed={live} onClick={() => setLive(!live)}>{live ? "Our map" : "Look around"}</button></div>}</div>
}
