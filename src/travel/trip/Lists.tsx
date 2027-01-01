import type { ReactNode } from "react"
import { SiteLink } from "../../router"
import { subWord } from "../pages/read"
import { Walk } from "./Walk"
import { activities, mealWords, meals, newDish, ranked, unranked, type Activity, type Meal, type Row } from "../trip-model"
import { DayNo, Days, Miss, OnMap, Rank, Sure, ToBooking, ToThing, actName, cost, longDay, some, usd, useTrip, when } from "./ctx"
import { Thumb } from "./Photos"

const first = (a: Row, b: Row) => (a.rank ?? 1e6 + a.n) - (b.rank ?? 1e6 + b.n)
function Line({ r, sub, big }: { r: Row; sub?: ReactNode; big?: boolean }) {
  return <li className={"mt-ln" + (big ? " big" : "") + (r.photos?.length ? " ph" : "")}><ToThing r={r}>{r.rank ? <Rank r={r} big={big} /> : <DayNo d={r.day} />}<span><b>{r.name}</b><small>{[sub ?? [r.at && r.at.name !== r.name && r.at.name, r.rank && `day ${r.day.n}`].filter(Boolean).join(", "), r.booking && "booked ahead"].filter(Boolean).map((t, i) => <span key={i}>{i > 0 && ", "}{t}</span>)} <Sure k={r.known} /><Walk r={r} /></small>{big && r.line && <em>{r.line}</em>}</span></ToThing><Thumb r={r} /></li>
}
const M = mealWords.map((id): [Meal, string] => [id, subWord(id)])
export function Food() {
  const { trip, rows, draft, href } = useTrip(), L = meals(rows).filter(r => r.known !== "slot"), top = ranked(L).slice(0, 5)
  if (!L.length) return <Miss what={["every place you ate"]} />
  return <>{top.length > 0 && <section className="mt-bl"><h2>Best of them</h2><ol>{top.map((r, i) => <Line key={r.id} r={r} big={!i} sub={[r.dish, r.at?.name].filter(Boolean).join(", ")} />)}</ol></section>}
    <section className="mt-bl"><h2 className={top.length > 0 ? undefined : "mt-sr"}>Day by day</h2><ol className="mt-ml">{trip.days.map(d => { const T = L.filter(r => r.day.n === d.n); return T.length || draft ? <li key={d.n}><h3><SiteLink href={href("", "day-" + d.n)}><DayNo d={d} />{when(d.date).dow}</SiteLink></h3><dl>{M.map(([m, n]) => { const X = T.filter(r => r.meal === m); return X.length || (draft && m !== "snack" && m !== "drinks") ? <div key={m} className={X.length ? "" : "no"}><dt>{n}</dt><dd>{X.length ? X.map(r => <div key={r.id} className={r.photos?.length ? "ph" : undefined}><ToThing r={r}><span><b>{r.at?.name ?? r.name}</b>{((r.at ? r.dish : newDish(r)) || (r.at && !r.name.includes(r.at.name))) && <small>{r.dish ?? r.name}</small>}{r.area && !(r.at?.name ?? r.name).includes(r.area.name) && <small>{r.area.name}</small>}{r.booking && <small>Booked ahead</small>}<Sure k={r.known} /></span><Rank r={r} /></ToThing><Thumb r={r} /></div>) : <i className="mt-hole" title="Missing" />}</dd></div> : null })}</dl></li> : null })}</ol></section></>
}
export function Activities() {
  const { rows, href } = useTrip(), L = activities(rows).filter(r => r.known !== "slot"), G = (Object.keys(actName) as Activity[]).map(k => [k, L.filter(r => r.activity === k).sort(first)] as const).filter(g => g[1].length)
  return <>{G.length > 2 && <nav className="mt-jump" aria-label="Kinds">{G.map(([k]) => <SiteLink key={k} href={href("activities", k)}>{actName[k]}</SiteLink>)}</nav>}{G.map(([k, l]) => <section key={k} className="mt-bl" id={k}><h2>{actName[k]}</h2><ul>{l.map(r => <Line key={r.id} r={r} />)}</ul></section>)}</>
}
export function Ranked() {
  const { rows, draft } = useTrip(), R = ranked(rows), U = unranked(rows)
  return <>{draft && R.length > 0 && <p className="mt-miss"><i aria-hidden="true" />Not final: this order comes from the example numbers you wrote</p>}{R.length > 0 && <section className="mt-bl mt-rk"><ol>{R.map(r => <Line key={r.id} r={r} big={r.rank! <= 3} />)}</ol></section>}
    {draft && U.length > 0 && <section className="mt-bl"><Miss what={["the rank for these"]} /><ul>{U.map(r => <Line key={r.id} r={r} />)}</ul></section>}</>
}

/** Every place we slept, in order, each with its nights, its days and what we did from there */
export function Stays() {
  const { trip, rows, href } = useTrip(), L = rows.filter(r => r.kind === "stay" && r.known !== "slot")
  return <ul className="mt-stays">{L.map(r => {
    const more = trip.stays?.find(s => s.id === r.id), nights = trip.days.filter(d => d.sleep && d.sleep === r.stop && d.n >= r.day.n), out = nights.length ? trip.days.find(d => d.n === nights[nights.length - 1].n + 1) : undefined, a = when(r.day.date), days = [...nights, ...(out ? [out] : [])].map(d => d.n)
    const from = (more?.from ?? []).flatMap(id => { const s = trip.days.flatMap(d => d.segments).find(s => s.id === id), x = rows.find(x => x.id === id); return s || x ? [{ id, name: s?.name ?? x!.name }] : [] })
    const facts = ([["Check in", more?.checkIn && [more.checkIn, more.checkOut && "out by " + more.checkOut].filter(Boolean).join(", ")], ["Room", more?.room && more.room + "."], ["Paid", r.booking?.paid && `${cost(r.booking).replace(/ for .*/, "")} for ${some(nights.length, "night")}${r.booking.paid.for ? ", " + r.booking.paid.for : ""}.`], ["Booked", r.booking && [r.booking.date && longDay(r.booking.date), r.booking.how].filter(Boolean).join(". ") + (r.booking.date || r.booking.how ? "." : "")], ["Cancelling", r.booking?.cancel && r.booking.cancel + "."], ["What it has", more?.has.length ? more.has.join(". ") + "." : ""], ["Posted fees", more?.fees.length ? more.fees.map(f => { const [name, ...rest] = f.what.split(", "); return `${name[0].toUpperCase() + name.slice(1)} ${usd(f.usd)} ${rest.join(", ")}`.trim().replace(/, posted$/, "") }).join(". ") + ". On top of the room" + (trip.pricesOn ? `, read ${when(trip.pricesOn).md}, ${when(trip.pricesOn).y}.` : ".") : ""], ["Also", more?.note]] as [string, string | undefined][]).filter(x => x[1])
    return <li key={r.id} id={r.id}><header><h2>{r.at?.name ?? r.name}</h2>{r.at && <OnMap r={r} />}</header>
      <p className="mt-meta">{nights.length > 0 && some(nights.length, "night") + ", "}{a.md}{out && " to " + (when(out.date).md.split(" ")[0] === a.md.split(" ")[0] ? when(out.date).md.split(" ")[1] : when(out.date).md)}{r.area && r.area.name !== r.at?.name && ", " + r.area.name} <Sure k={r.known} /><Days days={days.length ? days : [r.day.n]} /></p>
      {(more?.line ?? r.line) && <p>{more?.line ?? r.line}</p>}
      {facts.length > 0 && <dl>{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
      {from.length > 0 && <p className="mt-from">From here: {from.map((x, i) => <span key={x.id}>{i > 0 && ", "}<SiteLink href={href("", x.id)}>{x.name}</SiteLink></span>)}</p>}
      <p className="mt-stay-go"><ToThing r={r}>Map and details</ToThing><ToBooking r={r}>How we booked it</ToBooking>{more?.link && <a href={more.link.href} target="_blank" rel="noopener">The hotel’s page</a>}</p></li> })}</ul>
}
