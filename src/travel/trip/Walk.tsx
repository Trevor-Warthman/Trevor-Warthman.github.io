import type { Row } from "../trip-model"
import { useTrip } from "./ctx"
import "./walk.css"

/** `whole`: the number is for the whole trail and we did part of it */
export type Walked = { miles: number; climb?: number; shape?: string; to?: string; whole?: boolean }
const files = import.meta.glob<Record<string, Walked>>("./walks/*.json", { eager: true, import: "default" })
const way: Record<string, string> = { loop: "loop", "out and back": "there and back", "one way": "one way" }
export function words({ miles, climb, shape, to, whole }: Walked) {
  const n = Math.round(miles * 10) / 10, far = shape === "loop" ? `${n} mile loop` : [`${n} ${n === 1 ? "mile" : "miles"}`, to ?? way[shape ?? ""]].filter(Boolean).join(" ")
  return `${whole ? "Whole trail: " : ""}${far}${climb ? `, ${climb} feet up` : ""}${whole ? ". We walked part" : ""}`
}
/** How far and how high a walk goes, under its name in a list */
export function Walk({ r }: { r: Row }) {
  const { trip } = useTrip(), w = files[`./walks/${trip.id}.json`]?.[r.id]
  return w ? <span className="mt-walk">{words(w)}</span> : null
}
