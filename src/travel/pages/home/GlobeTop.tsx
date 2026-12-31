import { useMemo, useState } from 'react'
import { SiteLink } from '../../../router'
import { Globe } from './Globe'
import { Find, useKept, type HomeProps } from './shared'

/** The top of the page. The globe is the way into a trip, and the only thing on the page that is about trips. */
export function GlobeTop({ travel }: HomeProps) {
  const [on, setOn] = useKept('globeTrip', travel.trips[0]?.id ?? '')
  const pins = useMemo(() => travel.trips.map((trip) => ({ id: trip.id, name: trip.short, href: trip.href, at: trip.at })), [travel])
  /* a browser with no 3D can't turn the globe, so there the trips are words too */
  const [flat, setFlat] = useState(false), [said, setSaid] = useState('')
  const next = () => { const i = travel.trips.findIndex((trip) => trip.id === on); const to = travel.trips[(i + 1) % travel.trips.length]; setOn(to.id); setSaid(`${to.short} is in front`) }
  return (
    <section className="hx-top">
      <div className="hx-say"><h1 tabIndex={-1}>Our travels</h1><p>Every gold square is a trip. {window.matchMedia('(hover: hover)').matches ? 'Click one to open it.' : 'Tap one, then its name, to open it.'}</p><span className="hx-sr" role="status">{said}</span>{flat ? <ul className="hx-flat">{pins.map((pin) => <li key={pin.id}><SiteLink href={pin.href}>{pin.name}</SiteLink></li>)}</ul> : pins.length > 1 ? /* half the trips sit on the far side, where nobody would find them */ <button type="button" onClick={next}>Turn to the next trip<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.5-5.8M20 3v4.5h-4.5" /></svg></button> : null}</div>
      <Globe pins={pins} on={on} onHover={setOn} onFlat={() => setFlat(true)} />
      <Find />
    </section>
  )
}
