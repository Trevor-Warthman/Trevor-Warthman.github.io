import type { Trip } from "../trip-model"
import maui from "./maps/maui.webp"
type Edges = { w: number; h: number; west: number; east: number; north: number; south: number }
/** A picture of the place in the usual web map projection, with the edges it covers */
export type Picture = Edges & { src?: string; /** smaller copies of it, for a first look and for phones: maps/small/<name>-<width>.webp */ small?: { w: number; src: string }[]; /** closer pictures of parts of it */ near?: (Edges & { src: string })[]; /** what the whole-map view should always hold, corner to corner */ view?: [[number, number], [number, number]] }
// One picture per trip, by trip id. Maui's is drawn by hand; the others come from maps/<trip id>.json, written by make-map.py.
// All of them use public elevation data (Terrain Tiles on AWS: Mapzen, U.S. Geological Survey, NOAA). Credit it where the site keeps credits.
type Drawn = Edges & { file: string; view?: Picture["view"] }
const files = import.meta.glob<string>("./maps/*.webp", { eager: true, import: "default" }), drawn = import.meta.glob<Drawn & { near: Drawn[] }>("./maps/*.json", { eager: true, import: "default" })
const less = import.meta.glob<string>("./maps/small/*.webp", { eager: true, import: "default" })
/** maps/small/maui-960.webp is maui.webp, 960 wide. A map without them still works, it only takes longer to show. */
const small = (name: string) => Object.entries(less).flatMap(([path, src]) => { const m = path.match(/([^/]+)-(\d+)\.webp$/); return m && m[1] === name ? [{ w: +m[2], src }] : [] })
const src = ({ file, ...edges }: Drawn) => ({ ...edges, src: files[`./maps/${file}`], small: small(file.replace(/\.webp$/, "")) })
const pictures: Record<string, Picture> = {
  maui: { src: maui, small: small("maui"), w: 3840, h: 2560, west: 261 / 4096 * 360 - 180, east: 276 / 4096 * 360 - 180, north: 21.207458730482642, south: 20.385825381874266, view: [[-156.7, 20.98], [-155.99, 20.6]] },
  ...Object.fromEntries(Object.entries(drawn).map(([path, { near, ...whole }]) => [path.slice(7, -5), { ...src(whole), near: near.map(src) }])),
}
/** A trip with no picture yet still gets its stops and routes, on a plain dark ground */
export function pictureFor(t: Trip): Picture {
  if (pictures[t.id]) return pictures[t.id]
  const p = [...t.stops.map(s => s.at), ...t.areas.map(a => a.at), ...Object.values(t.routes).flat()], x = p.map(a => a[0]), y = p.map(a => a[1])
  const pad = Math.max(.05, Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y)) * .4, west = Math.min(...x) - pad, east = Math.max(...x) + pad, south = Math.min(...y) - pad, north = Math.max(...y) + pad, m = (l: number) => Math.asinh(Math.tan(l * Math.PI / 180))
  return { w: 3000, h: Math.round(3000 * (m(north) - m(south)) / ((east - west) * Math.PI / 180)), west, east, north, south }
}
