// The page each stop has: /travel/maui/<thing id>. No React in here, because the static pages read it too.
import { bare, bits, rows, type Row, type StopInfo, type Trip } from "../trip-model.ts"

/** Gaps have nothing to open */
export const hasPage = (r: Row) => r.known !== "slot"
/** A hotel goes by its own name, not by the checking in */
export const titleOf = (r: Row) => r.kind === "stay" && r.at && !r.at.rough ? r.at.name : r.name
export const infoOf = (t: Trip, r: Row): StopInfo => t.details?.[r.id] ?? {}
/** What the post says about it: the sentences of its day that link to it, links and all */
export function told(t: Trip, r: Row): string {
  const paras = (r.day.story ?? "").split(/\n\s*\n/), own = (s: string) => bits(s).some(b => b.id === r.id)
  return paras.filter(own).flatMap(p => p.replace(/^- /gm, "").replace(/([.!?])\s+(?=[\p{Lu}[“ʻ\d])/gu, "$1\n").split("\n")).filter(own).join(" ")
}
/** A sentence lifted out of the post doesn't open with "After that we" here, where nothing comes before it */
const alone = (s: string) => s.replace(/^(After that|Then|From there|Later that afternoon|On the way back down),? we /, "We ")
/** The first words on the page. What we did there beats the plain line, and the plain line beats a sentence that's mostly about somewhere else */
export function lead(t: Trip, r: Row): string {
  const info = infoOf(t, r), stay = t.stays?.find(s => s.id === r.id)
  return info.did ?? stay?.line ?? (r.kind === "travel" ? r.line : undefined) ?? (alone(told(t, r)) || r.line || "")
}
export const stopPages = (t: Trip): { id: string; title: string; line: string }[] => rows(t).filter(hasPage).map(r => {
  const words = bare(lead(t, r)), i = infoOf(t, r), facts = i.trail?.miles ? `${i.trail.miles} miles${i.trail.shape ? ", " + i.trail.shape : ""}.` : ""
  return { id: r.id, title: titleOf(r), line: [`Day ${r.day.n} of ${t.title.replace(/^(Our|A) /, x => x.toLowerCase())}.`, facts, words].filter(Boolean).join(" ") }
})
