import type { Trip } from "../trip-model.ts"
import type { PageId } from "./ctx"

/** Every page a trip has, with its title and one line, for the router and the static page list */
const at = (t: Trip) => { const p = t.place.split(",")[0]; return p === t.title ? `, ${p}` : ` ${/^(Maui|Oʻ?ahu|Kauaʻ?i|Molokaʻ?i|Lānaʻ?i)$/.test(p) ? "on" : "in"} ${p}` }
export const tripPages = (t: Trip): { id: PageId; title: string; line: string }[] => [
  { id: "", title: t.title, line: t.line }, { id: "food", title: `Where we ate${at(t)}`, line: "" },
  { id: "activities", title: `What we did${at(t)}`, line: "" }, { id: "ranked", title: `${t.place.split(",")[0]}, ranked`, line: "" }, { id: "stays", title: `Where we stayed${at(t)}`, line: "" }, ...(t.bookings?.length && t.days.length > 1 ? [{ id: "copy", title: "Copy our trip", line: "" }] : []), ...t.pages.map(p => ({ id: p.id, title: p.title, line: "" }))]
