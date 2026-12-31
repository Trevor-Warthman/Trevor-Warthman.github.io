// article.md beside a trip's note is the post itself: plain paragraphs, one file, easy to edit. Runs at build time only.
//   the words before the first day are the opening
//   ## What we booked ahead {#booked}     a heading before the first day: what was booked, with ### parts and "- [what it was for](#id): words" lines
//   ## Day 2: Out on the boat          its paragraphs
//   ## Until next time {#next}     the last heading that isn't a day closes the post
// Links: [the black sand beach](#waianapanapa-beach) is a thing, a stop, a part or a page of the trip. **bold**, "- " lists and web links work too.
// %% anything between these %% is private and never leaves the notes.
import type { Trip } from './trip-model.ts'

export const withoutPrivate = (text: string) => text.replace(/\r/g, '').replace(/%%[\s\S]*?%%/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/\n{3,}/g, '\n\n').trim() + '\n'

/** Adds the article to its trip. Says what's wrong in plain words. */
export function addArticle(trip: Trip, source: string): string[] {
  const problems: string[] = []
  const parts: { head: string; id?: string; lines: string[] }[] = [{ head: '', lines: [] }]
  for (const line of withoutPrivate(source).replace(/^---\n[\s\S]*?\n---\n/, '').replace(/(?<=[\p{L}\p{N}.])'/gu, '’').split('\n')) {
    const head = /^##\s+(.*?)\s*(?:\{#([\w-]+)\})?\s*$/.exec(line)
    if (head) parts.push({ head: head[1], id: head[2], lines: [] })
    else if (!/^#\s/.test(line)) parts[parts.length - 1].lines.push(line)
  }
  // Lines that follow each other are one paragraph, but every "- " starts its own line.
  const words = (lines: string[]) => lines.join('\n').trim().split(/\n\s*\n/).map((p) => p.trim().replace(/\n(?!\s*[-*]\s)\s*/g, ' ').replace(/^\s*[-*]\s+/gm, '- ')).filter(Boolean).join('\n\n')
  let begun = false
  for (const part of parts) {
    const story = words(part.lines), day = /^Day\s+(\d+)\s*(?::\s*(.*))?$/i.exec(part.head)
    if (!story) continue
    if (day) {
      begun = true
      const to = trip.days.find((d) => d.n === Number(day[1]))
      if (!to) problems.push(`The article has a day ${day[1]}, and the trip doesn't`)
      else { to.story = story; if (day[2]) to.title = day[2] }
    } else if (!part.head) trip.opening = story
    else if (!begun) {
      if (trip.planning) problems.push(`The article has two headings before its first day: "${trip.planning.title}" and "${part.head}"`)
      else trip.planning = { id: part.id ?? 'planning', title: part.head, story }
    } else if (trip.closing) problems.push(`The article has two headings that aren't a day: "${trip.closing.title}" and "${part.head}"`)
    else trip.closing = { id: part.id ?? 'closing', title: part.head, story }
  }
  if (!trip.opening) problems.push('The article needs a few words before its first day')
  return problems
}
