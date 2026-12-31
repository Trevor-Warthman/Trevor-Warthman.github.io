import type { LngLat, Row, Trip } from "../trip-model"
/** A square close-up of one stop, drawn by test-only/make-spots.py. `box` is what must stay in view: west, north, east, south */
export type Spot = { src: string; size: number; west: number; east: number; north: number; south: number; box: [number, number, number, number] }
/** The whole place, small, to show where on it a stop is */
export type Whole = { src: string; w: number; h: number; west: number; east: number; north: number; south: number }
type Drawn = Omit<Spot, "src"> & { file: string }
const files = import.meta.glob<string>("./maps/spots/*.webp", { eager: true, import: "default", query: "?url" }), drawn = import.meta.glob<{ whole?: Omit<Whole, "src"> & { file: string }; spots: Record<string, Drawn> }>("./maps/spots/*.json", { eager: true, import: "default" })
const src = <T extends { file: string }>({ file, ...x }: T) => ({ ...x, src: files[`./maps/spots/${file}`] })
/** A walk has its own picture, fitted to its trail. Everything else at a stop shares the stop's */
export function spotFor(t: Trip, r: Row): Spot | undefined {
  const all = drawn[`./maps/spots/${t.id}.json`]?.spots, d = all?.[r.id] ?? (r.stop ? all?.[r.stop] : undefined)
  return d && files[`./maps/spots/${d.file}`] ? src(d) : undefined
}
export const wholeFor = (t: Trip): Whole | undefined => { const w = drawn[`./maps/spots/${t.id}.json`]?.whole; return w && src(w) }
const my = (la: number) => Math.asinh(Math.tan(la * Math.PI / 180))
/** From a point on the ground to one on the picture, 0 to 1 both ways */
export const onto = (e: { west: number; east: number; north: number; south: number }) => { const n = my(e.north), s = my(e.south); return (c: LngLat): [number, number] => [(c[0] - e.west) / (e.east - e.west), (n - my(c[1])) / (n - s)] }
