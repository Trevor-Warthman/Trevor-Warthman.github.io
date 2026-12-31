import { SiteLink } from "../../router"
import { best, bits, clock, type Booking, type Day, type Photo, type Row, type Segment } from "../trip-model"
import { DayNo, Days, Icon, Miss, Rank, Sure, ToBooking, ToLine, ToThing, dayColor, dayKnown, lineId, paragraphs, reveal, rowFor, span, useTrip, when } from "./ctx"

/** Words from article.md, with their links. A place opens on the map, anything else goes to its line on the timeline. */
function Words({ text, day, money }: { text: string; day?: Day; /** prices stand out */ money?: boolean }) {
  const { trip, rows, told, href, pick, setPick, onLine } = useTrip(), seen = new Set<string>()
  // each thing is anchored where its own day first tells it
  const before = day?.story?.slice(0, day.story.indexOf(text)) ?? ""
  for (const b of bits(before)) { const r = b.id ? rowFor(rows, b.id, day?.n, seen) : undefined; if (r) seen.add(r.id) }
  return <>{bits(text).map((b, i) => {
    if (b.strong) return <b key={i}>{b.text}</b>
    if (b.href) return <a key={i} href={b.href} target="_blank" rel="noopener">{money ? b.text.split(/(\$\d[\d,]*(?:\.\d+)?)/).map((x, j) => j % 2 ? <b key={j}>{x}</b> : x) : b.text}</a>
    if (!b.id) return money ? b.text.split(/(\$\d[\d,]*(?:\.\d+)?)/).map((x, j) => j % 2 ? <b key={j}>{x}</b> : x) : b.text
    const page = trip.pages.find(p => p.id === b.id), to = trip.days.find(d => "day-" + d.n === b.id) ?? trip.bookings?.find(x => x.id === b.id)
    if (page) return <SiteLink key={i} href={href(page.id)}>{b.text}</SiteLink>
    if (to || trip.closing?.id === b.id || trip.planning?.id === b.id) return <SiteLink key={i} href={href("", b.id)} onClick={() => reveal(b.id!)}>{b.text}</SiteLink>
    const s = trip.days.flatMap(d => d.segments).find(s => s.id === b.id), own = s ? rows.filter(r => r.segment.id === s.id) : [], r = s ? own[0] : rowFor(rows, b.id, day?.n, seen)
    if (!s && !r) return b.text
    // a stop has its own page. A part of a day shows on the map
    if (r && !s) { const here = day && r.day.n === day.n && told.things.has(r.id) && !seen.has(r.id); seen.add(r.id); return <SiteLink key={i} id={here ? r.id : undefined} className="mt-w" style={{ ["--c" as string]: dayColor(r.day.n) }} href={href(r.id)}>{money ? <b>{b.text}</b> : b.text}</SiteLink> }
    const id = s?.id ?? r!.id, at = s ? own.some(x => x.at) : !!r!.at, on = s ? pick.kind === "group" && pick.id === s.id : at && pick.kind === "stop" && pick.id === r!.stop
    const here = r && !s && day && r.day.n === day.n && told.things.has(r.id) && !seen.has(r.id)
    if (r && !s) seen.add(r.id)
    return <SiteLink key={i} id={here ? r!.id : undefined} className={"mt-w" + (on ? " on" : "")} style={{ ["--c" as string]: dayColor((r ?? own[0])?.day.n ?? day?.n ?? 1) }} href={href("", lineId(id))} title={at ? "Show on the map" : "Show on the timeline"}
      onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey || !at) { if (!at) onLine(id); return } e.preventDefault(); setPick(on ? { kind: "all" } : s ? { kind: "group", id: s.id } : { kind: "stop", id: r!.stop! }) }}>{b.text}</SiteLink>
  })}</>
}
const Para = ({ text, day, anchor, at }: { text: string; day?: Day; anchor?: string; at?: string }) => text.startsWith("- ")
  ? <ul className="mt-p" id={anchor} data-at={at}>{text.split("\n").map(l => <li key={l}><Words text={l.replace(/^- /, "")} day={day} /></li>)}</ul>
  : text.startsWith("### ") ? <h3 id={anchor}>{text.slice(4)}</h3> : <p className="mt-p" id={anchor} data-at={at}><Words text={text} day={day} /></p>

/** Photos side by side at one height, two or three to a row. Words someone wrote for one sit under it; a stop's own name was just read above. */
export function Shots({ photos, plain }: { photos: Photo[]; plain?: string[] }) {
  if (!photos.length) return null
  const per = photos.length === 1 ? 1 : photos.length === 2 || photos.length === 4 ? 2 : 3, rows = Array.from({ length: Math.ceil(photos.length / per) }, (_, i) => photos.slice(i * per, i * per + per))
  return <div className="mt-shots">{rows.map(l => <div key={l[0].src}>{l.map(p => { const r = p.w / p.h || 1.5; return <figure key={p.src} style={{ flex: `${r} 1 0`, ...(l.length === 1 && r < 1 ? { maxWidth: `min(100%, ${Math.round(74 * r)}vh)` } : {}) }}>
    <img src={p.small ?? p.src} srcSet={p.small ? `${p.small} 900w, ${p.src} ${p.w}w` : undefined} sizes={`(max-width: 899px) ${Math.round(100 / l.length)}vw, ${Math.round(50 / l.length)}vw`} alt={p.alt} width={p.w} height={p.h} loading="lazy" />{p.alt && !plain?.includes(p.alt) && <figcaption>{p.alt}</figcaption>}</figure> })}</div>)}</div>
}

/** The beginning of the post, right under its title */
export function Opening() {
  const { trip } = useTrip()
  return <div className="mt-art" id="opening">{trip.cover && <Shots photos={[trip.cover]} plain={[trip.title]} />}{paragraphs(trip.opening).map(p => <Para key={p} text={p} />)}</div>
}
const lines = (t = "") => paragraphs(t).filter(p => p.startsWith("- ")).flatMap(p => p.split("\n")).map(x => x.slice(2))
/** At the top, straight to what was booked */
export function ToPlanning() {
  const { trip, href } = useTrip(), c = trip.planning ?? trip.closing
  if (!c) return null
  const l = lines(c.story).map(x => bits(x)[0]).filter(b => b.id || b.strong).map(b => b.text.replace(/:$/, ""))
  return <SiteLink className="mt-more mt-jump-end" href={href("", c.id)} onClick={() => reveal(c.id)}><b>{c.title}</b>{l.length > 0 && <span>{l.length > 3 ? `${l.length} things: when, how and for how much` : l.join(", ")}</span>}<Icon n="down" /></SiteLink>
}
/** One line of the list of bookings. It starts with a link to what was booked, and that says which booking it is. A last sentence that only names its days becomes squares. */
function Booked({ text }: { text: string }) {
  const { trip, rows, href } = useTrip(), [first] = bits(text), own = first?.id ? trip.bookings?.find(b => b.items.includes(first.id!)) : undefined
  if (!own || !first.id) return <li><p><Words text={text} money /></p></li>
  const r = rows.find(x => x.id === first.id), stay = r?.kind === "stay", at = text.slice(text.indexOf(")") + 1).replace(/^:\s*/, "").replace(/(\.)\s+\[day \d+\]\(#day-\d+\)(?:(?:, | and | to )\[day \d+\]\(#day-\d+\))*\.\s*$/i, "$1") /* no (?<=): iPhones before iOS 16.4 refuse the whole page over it */
  return <li id={own.id}><h4><SiteLink href={href(stay ? "stays" : "", first.id)} onClick={() => { if (!stay) reveal(first.id!) }}>{first.text}</SiteLink><Days days={own.days} /></h4><p><Words text={at} money /></p></li>
}
/** The best things, and which of them were booked. Real ranks show their numbers here by themselves. */
function Best() {
  const { trip, rows, draft } = useTrip(), L = best(trip, rows)
  if (!L.length) return null
  const say = (b: Booking) => <SiteLink href={"#" + b.id} onClick={() => reveal(b.id)}>{b.name}</SiteLink>
  return <section className="mt-best"><h3>{trip.ranksFinal ? "Our top " + L.length : "Our favorites"}, and what was booked for them</h3><ul>{L.map(r => <li key={r.id}><ToThing r={r}>{trip.ranksFinal || draft ? <Rank r={r} /> : <DayNo d={r.day} />}<b>{r.name}</b></ToThing><span>{r.booking ? say(r.booking) : "No booking"}</span></li>)}</ul></section>
}
/** What was booked ahead, before the first day. The words are in article.md. */
export function Planning() {
  const { trip } = useTrip(), c = trip.planning, P = paragraphs(c?.story), head = P.findIndex(p => p.startsWith("### ")), intro = head < 0 ? P : P.slice(0, head)
  return c ? <section className="mt-day mt-plan" id={c.id}><header><h2>{c.title}</h2></header><div className="mt-art">{intro.map(p => <Para key={p} text={p} />)}</div><Best />{P.slice(intro.length).map(p => p.startsWith("### ") ? <h3 key={p}>{p.slice(4)}</h3> : p.startsWith("- ") ? <ul key={p} className="mt-bks">{lines(p).map(l => <Booked key={l} text={l} />)}</ul> : <p key={p} className="mt-bks-p"><Words text={p} money /></p>)}</section> : null
}
export function Closing() {
  const { trip } = useTrip(), c = trip.closing
  return c ? <section className="mt-day mt-end" id={c.id} data-at=""><header><h2>{c.title}</h2></header><div className="mt-art">{paragraphs(c.story).map(p => <Para key={p} text={p} />)}</div></section> : null
}
/** Each day: its paragraphs, a photo right after the words about it, then its stops in a light list. */
export function Article() {
  const { trip, rows, told, draft, href } = useTrip()
  return <div className="mt-st" id="story">{trip.days.map(d => {
    if (!d.story && !d.segments.length) return null
    const w = when(d.date), slept = trip.stops.find(s => s.id === d.sleep), up = [d.wake && "up at " + clock(d.wake), d.bed && "bed at " + clock(d.bed)].filter(Boolean).join(", "), stay = rows.find(r => r.kind === "stay" && r.stop === d.sleep)
    const paras = paragraphs(d.story), T = rows.filter(r => r.day.n === d.n && r.known !== "slot"), seen = new Set<string>()
    const told_ = paras.map(p => { const l = bits(p).map(b => b.id ? rowFor(rows, b.id, d.n, seen) : undefined).filter((r): r is Row => !!r && r.day.n === d.n && !seen.has(r.id)); l.forEach(r => seen.add(r.id)); return l })
    const late = T.filter(r => !seen.has(r.id)).flatMap(r => r.photos ?? [])
    return <section key={d.n} className="mt-day" id={"day-" + d.n}><header><ToLine id={"day-" + d.n} name={"Day " + d.n} className="mt-no-a"><DayNo d={d} big /></ToLine><div><h2>{d.title}</h2><p className="mt-meta">{w.dow}, {w.md}{up && ". U" + up.slice(1)}{slept && <>. Slept at {stay ? <SiteLink href={href("stays", stay.id)}>{slept.name}</SiteLink> : slept.name}</>} <Sure k={dayKnown(d)} /></p></div></header>
      <div className="mt-art">{paras.map((p, i) => {
        const parts = d.segments.map(s => s.id).filter(id => told.parts.get(id) === i), near = told_[i].filter(r => r.at), at = (near.length || i ? near : T.filter(r => r.at)).map(r => r.id).join(",") /* a day that opens with no place shows all of the day */
        return <div key={p}>{parts.slice(1).map(id => <span key={id} id={id} />)}<Para text={p} day={d} anchor={parts[0]} at={at || undefined} />{i === 0 && <Shots photos={d.photos ?? []} plain={[d.title]} />}<Shots photos={told_[i].flatMap(r => r.photos ?? [])} plain={told_[i].map(r => r.name)} /></div> })}<Shots photos={late} plain={[]} /></div>
      <Light d={d} />{draft && <Miss what={d.segments.flatMap(s => [...s.things.map(t => t.ask), s.ask])} />}</section> })}
    {draft && trip.asks?.length ? <section className="mt-asks" id="only-you"><h2>Only you know these</h2><ol>{trip.asks.map(a => <li key={a}>{a}</li>)}</ol></section> : null}
  </div>
}
function Light({ d }: { d: Day }) {
  const { trip, href } = useTrip(), S = d.segments.filter(s => s.known !== "slot"), pages = trip.pages.filter(p => { const n = trip.days.map(x => x.segments.filter(s => p.segments.includes(s.id)).length); return n.indexOf(Math.max(...n)) === trip.days.indexOf(d) })
  return S.length ? <section className="mt-lt" aria-label={"Stops on day " + d.n}>{S.map(s => <Part key={s.id} s={s} d={d} />)}{pages.map(p => <SiteLink key={p.id} className="mt-more" href={href(p.id)}><b>{p.title}</b><span>{p.line}</span><Icon n="right" /></SiteLink>)}</section> : null
}
/** One part of the day: names, times and the two ways out. The article has the words. */
function Part({ s, d }: { s: Segment; d: Day }) {
  const { rows, told, pick, setPick } = useTrip(), L = rows.filter(r => r.segment.id === s.id && r.known !== "slot"), on = pick.kind === "group" && pick.id === s.id
  return <div id={told.parts.has(s.id) ? undefined : s.id} data-seg={s.id}><h3><i style={{ background: dayColor(d.n) }} /><span>{s.name}</span><small>{span(s.start, s.end)}</small><Sure k={s.known} than={dayKnown(d)} />{L.filter(r => r.at).length > 1 && <button type="button" className="mt-find" aria-pressed={on} aria-label={s.name + ", show on the map"} title="All of it on the map" onClick={() => setPick(on ? { kind: "all" } : { kind: "group", id: s.id })}><Icon n="pin" /></button>}</h3>
    <ul>{L.map(r => { const t = [r.start && r.start !== s.start && clock(r.start), r.dish && !r.name.toLowerCase().includes(r.dish.toLowerCase()) && r.dish, r.price].filter(Boolean).join(", ")
      return <li key={r.id} id={told.things.has(r.id) ? undefined : r.id}><ToThing r={r}>{r.name}</ToThing><Rank r={r} />{t && <small>{t}</small>}<ToBooking r={r} /><Sure k={r.known} than={s.known} /></li> })}</ul></div>
}
