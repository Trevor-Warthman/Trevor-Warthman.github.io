import type { ReactNode } from "react"
import { SiteLink } from "../../router"
import { bits, clock, type Paid, type Row } from "../trip-model"
import { DayNo, Icon, Miss, Rank, Sure, lineId, rowFor, some, span, useTrip, when } from "./ctx"
import { Shots, ofRow } from "./Photos"
import { Ways } from "./SpotMap"
import { hasPage, infoOf, lead, titleOf } from "./stops"
import "./stop.css"

const usd = (n: number) => "$" + n.toLocaleString("en-US", n % 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : {})
const cap = (s: string) => s[0].toUpperCase() + s.slice(1), end = (s: string) => /[.!?]$/.test(s) ? s : s + "."
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
const date = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return `${months[m - 1]} ${d}, ${y}` }
const cost = (p: Paid) => `${p.about ? "About " : ""}${usd(p.usd)}${p.for ? ` for ${p.for}` : ""}`
const long = (m: number) => m < 60 ? [m, "minutes"] : m % 60 ? [`${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`, "hours"] : [m / 60, m === 60 ? "hour" : "hours"]

/** Words with their links, each to that stop's own page */
function Say({ text, r }: { text: string; r: Row }) {
  const { trip, rows, href } = useTrip()
  return <>{bits(text).map((b, i) => {
    if (b.strong) return <b key={i}>{b.text}</b>
    if (b.href) return <a key={i} href={b.href} target="_blank" rel="noopener">{b.text}</a>
    if (!b.id || b.id === r.id) return b.text
    if (trip.pages.some(p => p.id === b.id)) return <SiteLink key={i} href={href(b.id)}>{b.text}</SiteLink>
    if (/^day-\d+$/.test(b.id) || [trip.closing?.id, trip.planning?.id].includes(b.id) || trip.bookings?.some(x => x.id === b.id) || trip.days.some(d => d.segments.some(s => s.id === b.id))) return <SiteLink key={i} href={href("", b.id)}>{b.text}</SiteLink>
    const to = rowFor(rows, b.id, r.day.n)
    return to && to.id !== r.id ? <SiteLink key={i} href={href(to.id)}>{b.text}</SiteLink> : b.text
  })}</>
}
type Fact = [string, ReactNode]
const Facts = ({ title, list, children }: { title: string; list: (Fact | false | undefined | "")[]; children?: ReactNode }) => {
  const l = list.filter((x): x is Fact => !!x && !!x[1])
  return l.length ? <section className="st-f"><h2>{title}</h2><dl>{l.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>{children}</section> : null
}

/** One stop's own page. Each part shows only when there's something in it. */
export function StopPage({ r, mapped }: { r: Row; /** its map stands beside this */ mapped: boolean }) {
  const { trip, rows, draft, href, told } = useTrip(), info = infoOf(trip, r), first = lead(trip, r)
  const all = rows.filter(x => hasPage(x) && (draft || x.known !== "lead")), i = all.findIndex(x => x.id === r.id), before = all[i - 1], after = all[i + 1]
  const t = info.trail, b = r.booking, stay = trip.stays?.find(x => x.id === r.id), nights = r.kind === "stay" ? trip.days.filter(d => d.sleep && d.sleep === r.stop && d.n >= r.day.n) : []
  const paid = info.paid ?? b?.paid, ate = info.ate ?? (r.dish ? [{ what: r.dish }] : []), here = r.stop ? all.filter(x => x.stop === r.stop && x.id !== r.id) : []
  const read = trip.detailsOn ? `As of ${date(trip.detailsOn)}.` : "", from = (stay?.from ?? []).flatMap(id => { const part = trip.days.flatMap(d => d.segments).find(x => x.id === id), x = rows.find(y => y.id === id); return part || x ? [{ name: part?.name ?? x!.name, to: x ? href(x.id) : href("", id) }] : [] })
  const Things = ({ title, l }: { title: string; l: { what: string; note?: string; usd?: number }[] }) => l.length ? <section className="st-e"><h2>{title}</h2><ul>{l.map(x => <li key={x.what}><span>{x.what}{x.note && <small>{x.note}</small>}</span>{x.usd !== undefined && <b>{usd(x.usd)}</b>}</li>)}</ul></section> : null
  return <article className="st">
    {(first || r.link) && <div className="st-w"><p><Say text={first} r={r} />{r.link && !info.links?.some(l => l.href === r.link!.href) && <> <a href={r.link.href} target="_blank" rel="noopener">{r.link.label}</a></>}</p></div>}
    <p className="st-go"><SiteLink href={href("", trip.opening && !told.things.has(r.id) ? "day-" + r.day.n : r.id)}>{trip.opening ? told.things.has(r.id) ? "Read it in the post" : `Read day ${r.day.n}` : `See it in day ${r.day.n}`}</SiteLink><SiteLink href={href("", lineId(r.id))}>On the timeline</SiteLink>{!mapped && <Ways r={r} />}</p>
    <Shots photos={ofRow(r)} />
    {t && (t.miles !== undefined || t.climbFeet !== undefined || t.minutes || t.timeText || t.level) && <section className="st-t"><h2>{t.name ?? "The walk"}</h2>
      <dl>{([t.miles !== undefined && [t.miles, `${t.miles === 1 ? "mile" : "miles"}${t.shape ? `, ${t.shape}` : ""}`], t.climbFeet !== undefined && [t.climbFeet.toLocaleString("en-US"), "feet of climbing"], t.minutes && !t.timeText && long(t.minutes)].filter(Boolean) as [string | number, string][]).map(([n, k]) => <div key={k}><dt>{k}</dt><dd>{n}</dd></div>)}</dl>
      <p>{[t.level && `${end(t.level)}`, t.timeText && `${end(t.timeText)}`, t.note ?? (t.part && `We walked part of it${t.lines ? ". The line on the map is the trail itself" : ""}.`)].filter(Boolean).join(" ")}{t.source && <> <a href={t.source.href} target="_blank" rel="noopener">{t.source.label}</a></>}</p></section>}
    <Things title="What we ate" l={ate} /><Things title="What we bought" l={info.bought ?? []} />
    {b ? <Facts title={r.kind === "stay" || b.items.length < 2 ? "How we booked it" : `Booked: ${b.name}`} list={[b.line ? ["What", b.line] : undefined, b.date && ["Booked", date(b.date)], b.how && ["Through", b.how], paid ? ["Paid", cost(paid)] : b.posted.length > 0 && ["Posted price", b.posted.map(p => end(`${usd(p.usd)} ${p.what}`)).join(" ")], b.cancel && ["Cancelling", b.cancel]]}>{trip.planning && <SiteLink className="st-all" href={href("", b.id)}>Everything we booked ahead</SiteLink>}{b.go && <br />}{b.go && <a className="st-all" href={b.go.href} target="_blank" rel="noopener">Book at {b.go.label}</a>}</Facts>
      : <Facts title="What it cost" list={[paid ? ["Paid", cost(paid)] : r.price ? ["Paid", r.price] : undefined, !paid && !r.price && info.posted && ["Posted price", info.posted.map(p => end(`${cap(p.what)} ${usd(p.usd)}${p.for ? " " + p.for : ""}`)).join(" ") + (read && " " + read)]]} />}
    {(stay || nights.length > 0) && <Facts title="The stay" list={[nights.length > 0 && ["Nights", some(nights.length, "night") + ", " + nights.map(d => when(d.date).md).join(" and ").replace(/ and (?=.* and )/g, ", ")], stay?.checkIn && ["Check in", [stay.checkIn, stay.checkOut && "out by " + stay.checkOut].filter(Boolean).join(", ")], stay && stay.has.length > 0 && ["What it has", stay.has.map(end).join(" ")], stay && stay.fees.length > 0 && ["Posted fees", stay.fees.map(f => { const [n, ...rest] = f.what.replace(/, posted$/, "").split(", "); return end(`${cap(n)} ${usd(f.usd)} ${rest.join(", ")}`.trim()) }).join(" ")], stay?.note && ["While we were there", stay.note], from.length > 0 && ["From here", from.map((x, n) => <span key={x.name}>{n > 0 && ", "}<SiteLink href={x.to}>{x.name}</SiteLink></span>)]]} />}
    <Facts title="About the place" list={[...(info.know ?? []).map((k): Fact => [k.label, k.text]), info.address && ["Address", info.address]]} />
    {(info.links?.length || stay?.link) && <ul className="st-l">{[...new Map([...(info.links ?? []), ...(stay?.link ? [stay.link] : [])].map(l => [l.href, l])).values()].map(l => <li key={l.href}><a href={l.href} target="_blank" rel="noopener">{l.label}<Icon n="out" /></a></li>)}</ul>}
    {here.length > 0 && <section className="st-h"><h2>Also at {r.at!.name}</h2><ul>{here.map(x => <li key={x.id}><SiteLink href={href(x.id)}><DayNo d={x.day} />{x.name}</SiteLink></li>)}</ul></section>}
    <Miss what={[r.ask]} />
    <nav className="st-n" aria-label="Along the trip">{([["Before", before, "back"], ["After", after, "right"]] as const).map(([k, x, n]) => x ? <SiteLink key={k} className={n} href={href(x.id)}><Icon n={n} /><span><small>{k}{x.day.n !== r.day.n && `, day ${x.day.n}`}</small><b>{x.name}</b></span></SiteLink> : <span key={k} />)}</nav>
  </article>
}
/** The title sits apart, because on a phone the map comes between it and the words */
export function StopTop({ r }: { r: Row }) {
  const { trip, href } = useTrip(), s = r.segment, w = when(r.day.date), time = r.start || r.end ? span(r.start, r.end) : s.start && s.end ? `between ${clock(s.start)} and ${clock(s.end)}` : r.part ?? s.part ? cap((r.part ?? s.part)!) : "", what = cap(r.meal ?? r.activity ?? r.kind)
  const place = [r.at && !titleOf(r).includes(r.at.name) ? r.at.name : "", r.area && r.area.name !== r.at?.name && !r.name.includes(r.area.name) ? r.area.name : ""].filter(Boolean).join(", ")
  return <header className="mt-top st-top"><p className="st-up"><SiteLink href={href("", "day-" + r.day.n)}><DayNo d={r.day} />{w.dow}, {w.md}</SiteLink>{time && <span>{time}</span>}</p>
    <h1>{titleOf(r)} <Rank r={r} big /></h1><p className="mt-meta">{[what, place, trip.favorites?.includes(r.id) && !trip.ranksFinal && "One of our favorites"].filter(Boolean).join(". ")} <Sure k={r.known} /></p></header>
}
