import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { SiteLink } from '../../router'
import type { Trip as TripFile } from '../trip-model'
import { tripTabs } from '../trip'
import { readAsked, writeAsked } from './address'
import { favorites } from './favorites'
import { base, dayCount, find, gather, kinds, monthYear, subWord, type Kind, type Photo, type Thing, type Travel, type Trip } from './read'
import { Home } from './home'
import { hasPhotos } from './routes'
import { colors, own } from './home/shared'
import './travel.css'
import './access.css'
import './look.css'
import './phone.css'

const Pic = ({ photo, sizes }: { photo: Photo; sizes?: string }) => <img src={photo.small ?? photo.src} alt={photo.alt} width={photo.w} height={photo.h} loading="lazy" sizes={sizes} />
const span = (trip: Trip) => `${monthYear(trip.start)}, ${dayCount(trip)} days`

/* ---- the travel menu ---- */

type Item = { href: string; word: string; kind?: Kind }
/** With one trip, its own name stands where "Trips" will be. */
function menu(travel: Travel): Item[] {
  const [only] = travel.trips
  const first = travel.trips.length === 1 ? { href: only.href, word: only.short } : { href: `${base}/trips`, word: 'Trips' }
  return [...(travel.trips.length ? [first] : []), ...travel.shown.map((kind) => {
    const { things } = travel.list(kind.id)
    /* a list of one is no list: go straight to where it's written up */
    return { href: things.length === 1 ? things[0].href : `${base}/${kind.path}`, word: kind.word, kind: kind.id }
  }), ...(hasPhotos(travel) ? [{ href: `${base}/photos`, word: 'Photos' }] : [])]
}

/**
 * The one travel menu, on every travel page. Inside a trip it holds that trip's own pages instead:
 * `<TravelMenu trips={trips} here="/maui/food" drafts={drafts} />` right before `<TripPages />`.
 */
export function TravelMenu({ trips, here, drafts }: { trips: TripFile[]; here: string; drafts?: boolean }) {
  return <div className="tv tv--over"><Menu travel={useTravel(trips)} trip={trips.find((trip) => here === `/${trip.id}` || here.startsWith(`/${trip.id}/`))} here={here} drafts={drafts} /></div>
}

function Menu({ travel, trip, here, drafts }: { travel: Travel; trip?: TripFile; here: string; drafts?: boolean }) {
  const row = useRef<HTMLDivElement>(null)
  const at = base + here, home = trip ? `${base}/${trip.id}` : ''
  const tabs = trip ? tripTabs(trip, drafts).map((tab) => ({ href: `${home}/${tab.id}`, word: tab.word })) : []
  const items = trip ? [{ href: home, word: trip.place.split(',')[0] }, ...tabs] : menu(travel)
  /* a sub-page sits under the trip's own name */
  const on = trip ? (tabs.find((tab) => tab.href === at)?.href ?? home) : at
  useEffect(() => {
    const box = row.current, now = box?.querySelector<HTMLElement>('[aria-current]')
    if (box && now) box.scrollLeft = now.offsetLeft - (box.clientWidth - now.offsetWidth) / 2
  }, [at])
  return (
    <nav className="tv-menu" aria-label="Travel Blog">
      <div className="tv-nav" ref={row}>
        <SiteLink className="tv-mark" href={base}>Travel Blog</SiteLink>
        {items.map((item) => <SiteLink key={item.word} href={item.href} className={!trip && !('kind' in item) && (item.word === 'Trips' || item.href === travel.trips[0]?.href) ? 'tv-lead' : undefined} aria-current={on === item.href ? 'page' : undefined}>{item.word}</SiteLink>)}
      </div>
      <SiteLink className="tv-search" href={`${base}/search`} aria-label="Search" aria-current={here === '/search' ? 'page' : undefined}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></svg><span>Search</span></SiteLink>
    </nav>
  )
}

/* ---- trips ---- */

/* the colors of the map's days, one trip after the other */
const paint = ['#e8703a', '#2fa9cc', '#86aa28', '#a878ea', '#d9a441', '#1fae8c', '#e8628f', '#4f8ff0']
const c = (color: string) => ({ '--c': color }) as CSSProperties
const TripList = ({ trips, from = 0 }: { trips: Trip[]; from?: number }) => <ul className="tv-triplist">{trips.map((trip, i) => <li key={trip.id} style={c(paint[(from + i) % paint.length])}><SiteLink href={trip.href}>{trip.cover ? <Pic photo={trip.cover} /> : null}<b>{trip.name}</b><span>{span(trip)}</span></SiteLink></li>)}</ul>

/* ---- one kind of thing, best first ---- */

const spot = (thing: Thing) => [...new Set([...thing.place.split(', '), thing.region])].filter(Boolean).join(', ')

function Entry({ thing, n }: { thing: Thing; n?: number }) {
  return (
    <li className={thing.photo ? 'has-photo' : ''}>
      <SiteLink href={thing.href}>
        {n ? <span className={n < 4 ? "tv-n top" : "tv-n"}>{n}</span> : null}
        <span className="tv-what"><b>{thing.name}</b><span className="tv-where">{[spot(thing), thing.price].filter(Boolean).join(' · ')}{thing.sure ? <>{' '}<em className="tv-sure">{thing.sure}</em></> : null}</span>{thing.line ? <span className="tv-line">{thing.line}</span> : null}</span>
        {thing.photo ? <Pic photo={thing.photo} /> : null}
      </SiteLink>
    </li>
  )
}

/** One big kind on one page: the best of all of it first once there are ranks, then a part for each smaller kind, so /travel/outdoors#beaches opens on the beaches. */
function List({ travel, kind }: { travel: Travel; kind: Kind }) {
  const { word, many, subs } = kinds.find((k) => k.id === kind)!
  const [trip, setTrip] = useState('')
  const { things, ranked } = travel.list(kind)
  const with_ = travel.trips.filter((t) => things.some((thing) => thing.trip === t.id))
  const show = (list: Thing[]) => (trip ? list.filter((thing) => thing.trip === trip) : list)
  const best = ranked >= 3 ? things.slice(0, Math.min(ranked, 10)) : []
  const parts = subs.map((sub) => ({ ...sub, things: show(travel.list(kind, sub.id).things) })).filter((sub) => sub.things.length)
  return (
    <div className="tv-page tv-kind" style={c(colors[kind])}>
      <header><h1 tabIndex={-1}>{word}</h1>
      {with_.length > 1 ? <Choices label="Trip" all="Every trip" value={trip} set={setTrip} options={with_.map((t) => [t.id, t.short])} /> : null}</header>
      {show(best).length ? <section className="tv-part"><h2>Top {best.length} {many}</h2><ol className="tv-list tv-list--ranked">{show(best).map((thing) => <Entry key={thing.id} thing={thing} n={best.indexOf(thing) + 1} />)}</ol></section> : null}
      {parts.map((sub) => <section key={sub.id} className="tv-part" id={sub.path} style={c(own[sub.id] ?? colors[kind])}>{parts.length > 1 || best.length ? <h2>{sub.word}<small>{sub.things.length}</small></h2> : null}{sub.id === 'area' ? <Areas travel={travel} trip={trip} more={sub.things} /> : <ul className="tv-list">{sub.things.map((thing) => <Entry key={thing.id} thing={thing} />)}</ul>}</section>)}
    </div>
  )
}

/** Every town and area, with what we did in each. */
function Areas({ travel, trip, more }: { travel: Travel; trip: string; more: Thing[] }) {
  const areas = travel.places.filter((place) => !trip || place.trip === trip), walks = more.filter((thing) => !areas.some((place) => place.id === thing.id))
  return (
    <ul className="tv-places">
      {areas.map((place) => <li key={place.id}><h3>{place.name}</h3>{place.name === place.region ? null : <p>{place.region}</p>}<ul>{place.things.map((thing) => <li key={thing.id}><SiteLink href={thing.href}>{thing.name}</SiteLink></li>)}</ul></li>)}
      {walks.filter((thing) => !areas.some((place) => place.things.some((x) => thing.href === `${base}/${place.trip}/${x.id}`))).map((thing) => <li key={thing.id}><h3>{thing.name}</h3><p>{thing.region}</p></li>)}
    </ul>
  )
}

function Trips({ travel }: { travel: Travel }) {
  const years = [...new Set(travel.trips.map((trip) => trip.start.slice(0, 4)))]
  return (
    <div className="tv-page">
      <h1 tabIndex={-1}>Trips</h1>
      {years.map((year) => <section key={year} className="tv-year"><h2>{year}</h2><TripList from={travel.trips.findIndex((trip) => trip.start.startsWith(year))} trips={travel.trips.filter((trip) => trip.start.startsWith(year))} /></section>)}
    </div>
  )
}

function Photos({ travel }: { travel: Travel }) {
  const shown = travel.trips.map((trip) => ({ trip, things: trip.things.filter((thing) => thing.photo) })).filter((group) => group.things.length)
  return (
    <div className="tv-page">
      <h1 tabIndex={-1}>Photos</h1>
      {shown.map(({ trip, things }) => <section key={trip.id} className="tv-year">{shown.length > 1 ? <h2>{trip.name}</h2> : null}<div className="tv-wall">{things.map((thing) => <SiteLink key={thing.id} href={thing.href} aria-label={thing.name}><Pic photo={thing.photo!} /></SiteLink>)}</div></section>)}
    </div>
  )
}

/* ---- search ---- */

/** A few choices sit side by side. More than seven fold into a menu. */
const Choices = ({ label, all, value, set, options }: { label: string; all: string; value: string; set: (value: string) => void; options: [string, string][] }) => options.length > 7 ? (
  <label className="tv-pick"><span className="tv-hidden">{label}</span><select value={value} onChange={(event) => set(event.target.value)}><option value="">{all}</option>{options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
) : (
  <div className="tv-choices" role="group" aria-label={label}>{([['', all], ...options] as [string, string][]).map(([id, name]) => <button type="button" key={id} aria-pressed={value === id} onClick={() => set(id)}>{name}</button>)}</div>
)

type Hit = { key: string; name: string; text: string; href: string; under: string; kind: Kind | ''; trip: string; n?: number }

function Search({ travel }: { travel: Travel }) {
  const [query, setQuery] = useState(() => readAsked().get('q') ?? '')
  const [kind, setKind] = useState(() => readAsked().get('kind') ?? '')
  const [trip, setTrip] = useState(() => readAsked().get('trip') ?? '')
  const box = useRef<HTMLInputElement>(null)
  /* kept in the address, so going back from a result returns to the same search */
  useEffect(() => {
    writeAsked(new URLSearchParams(Object.entries({ q: query, kind, trip }).filter(([, value]) => value)).toString())
  }, [query, kind, trip])
  useEffect(() => { if (window.matchMedia('(hover: hover)').matches) box.current?.focus() }, [])
  const hits = useMemo<Hit[]>(() => [
    ...travel.trips.map((t) => ({ key: t.id, name: t.name, text: `${t.short} ${monthYear(t.start)} ${t.line}`, href: t.href, under: span(t), kind: '' as const, trip: t.id })),
    ...travel.trips.flatMap((t) => t.days.filter((day) => day.title).map((day) => ({ key: `${t.id}/${day.n}`, name: day.title, text: `day ${day.n} ${t.short} ${day.words}`, href: day.href, under: `${t.short}, day ${day.n}`, kind: '' as const, trip: t.id }))),
    ...travel.trips.flatMap((t) => t.parts.map((part) => ({ key: `${t.id}/${part.id}/part`, name: part.name, text: part.words, href: part.href, under: part.under, kind: '' as const, trip: t.id }))),
    ...travel.places.map((place) => ({ key: `${place.id}/place`, name: place.name, text: `${place.things.map((thing) => thing.name).join(' ')} ${place.tripName} ${place.region}`, href: place.href, under: `${place.region}, ${place.things.length === 1 ? '1 thing' : `${place.things.length} things`}`, kind: 'places' as const, trip: place.trip })),
    ...travel.shown.flatMap((k) => travel.list(k.id).things.filter((thing) => thing.sub !== 'area' || thing.words).map((thing) => ({ key: thing.id, name: thing.name, text: `${thing.place} ${thing.words} ${thing.price ?? ''} ${k.word} ${subWord(thing.sub)}`, href: thing.href, under: [subWord(thing.sub), spot(thing), thing.price].filter(Boolean).join(' · '), kind: k.id, trip: thing.trip }))),
  ], [travel])
  const found = find(hits, query).filter((hit) => (!kind || hit.kind === kind) && (!trip || hit.trip === trip))
  const asking = query.trim() || kind || trip
  /* before any typing: the trips, their own pages and the days, not every last thing */
  const start = hits.filter((hit) => !hit.kind).slice(0, 14)
  return (
    <div className="tv-page">
      <h1 className="tv-hidden" tabIndex={-1}>Search</h1>
      <input ref={box} className="tv-box" type="search" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search every trip" placeholder="A place, a dish, a day" autoComplete="off" />
      <Choices label="Kind" all="Everything" value={kind} set={setKind} options={travel.shown.map((k) => [k.id, k.word])} />
      {travel.trips.length > 1 ? <Choices label="Trip" all="Every trip" value={trip} set={setTrip} options={travel.trips.map((t) => [t.id, t.short])} /> : null}
      <p className="tv-count" aria-live="polite">{!asking ? '' : found.length ? `${found.length} found` : 'Nothing found. Try another word, or pick Everything.'}</p>
      {<ul className="tv-hits">{(asking ? found : start).map((hit) => <li key={hit.key}><SiteLink href={hit.href}><i style={c(hit.kind ? colors[hit.kind] : 'var(--gold)')} aria-hidden="true" /><b>{hit.name}</b><span>{hit.under}</span></SiteLink></li>)}</ul>}
    </div>
  )
}

/* ---- which page is it ---- */

const useTravel = (trips: TripFile[]) => useMemo(() => gather(trips, favorites), [trips])

function page(travel: Travel, path: string): { title: string; node: ReactNode } | null {
  if (path === '/trips') return { title: 'Trips', node: <Trips travel={travel} /> }
  if (path === '/photos') return { title: 'Photos', node: <Photos travel={travel} /> }
  if (path === '/search') return { title: 'Search', node: <Search travel={travel} /> }
  const kind = travel.shown.find((k) => path === `/${k.path}`)
  return kind ? { title: kind.word, node: <List key={kind.id} travel={travel} kind={kind.id} /> } : null
}

/** Every travel page that isn't inside one trip. `path` is what follows /travel, with no slash at the end. */
export function TravelPages({ trips, path, hash = '' }: { trips: TripFile[]; drafts?: boolean; path: string; hash?: string }) {
  const travel = useTravel(trips)
  /* on a slow line this page arrives after the router looked for the spot, so /travel/outdoors#beaches looks again here */
  useEffect(() => { if (/^#[\w-]+$/.test(hash)) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'instant' }) }, [path, hash])
  if (!path) return <Home travel={travel} />
  const found = page(travel, path)
  return <div className="tv"><Menu travel={travel} here={path} />{found?.node ?? <div className="tv-page"><h1 tabIndex={-1}>Page not found</h1></div>}</div>
}
