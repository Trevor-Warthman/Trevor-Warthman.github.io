import type { Day, Row } from "../trip-model"
import { useTrip } from "./ctx"
import { dayRoads, say, type Roads } from "./legs"
import "./road.css"

const files = import.meta.glob<Roads>("./roads/*.json", { eager: true, import: "default" })
const useDay = (d: Day) => { const { trip, rows } = useTrip(); return dayRoads(trip, rows, d, files[`./roads/${trip.id}.json`]) }
const Car = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true"><path d="M3.5 16.5v-4l2-.8L7.6 7h8.8l2.1 4.7 2 .8v4zM5.5 11.7h13" /><circle cx="7.6" cy="16.8" r="1.8" fill="currentColor" /><circle cx="16.4" cy="16.8" r="1.8" fill="currentColor" /></svg>

/** Whether we know any drive of that day */
export const useRoads = (d: Day) => { const r = useDay(d); return r.to.size > 0 || !!r.home }
/** In front of a stop: the drive that gets there */
export function Road({ r }: { r: Row }) {
  const l = useDay(r.day).to.get(r.id)
  return l ? <small className="mt-road"><Car /><span className="mt-sr">Drive </span>{say(l)}</small> : null
}
/** All of the day's driving, beside the name of the list */
export function DayRoad({ d }: { d: Day }) {
  const { all } = useDay(d)
  return all ? <small className="mt-road">{say(all, 15)} by car</small> : null
}
/** The last drive, back to the same bed */
export function RoadHome({ d }: { d: Day }) {
  const { trip } = useTrip(), { home } = useDay(d), bed = trip.stops.find(s => s.id === d.sleep)
  return home && bed ? <p className="mt-roads mt-road-home"><small className="mt-road"><Car /><span className="mt-sr">Drive </span>{say(home)}</small> Back to {bed.name}</p> : null
}
