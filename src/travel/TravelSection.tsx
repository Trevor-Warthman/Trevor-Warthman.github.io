import type { ReactNode } from 'react'
import { travelPages } from 'virtual:travel-pages'
import { drafts, trips } from 'virtual:trips'
import { TravelMenu, TravelPages } from './pages/TravelPages'
import { TripPages } from './trip'

/** Sends each address under /travel to the trip it belongs to, or to the pages above the trips. */
export default function TravelSection({ pathname, hash, notFound }: { pathname: string; hash: string; notFound: ReactNode }) {
  if (!travelPages.some((page) => page.path === pathname)) return notFound
  const path = pathname.slice('/travel'.length)
  const trip = trips.find((entry) => path === `/${entry.id}` || path.startsWith(`/${entry.id}/`))
  if (!trip) return <TravelPages trips={trips} drafts={drafts} path={path} hash={hash} />
  return (
    <>
      <TravelMenu trips={trips} here={path} drafts={drafts} />
      <TripPages key={trip.id} trip={trip} drafts={drafts} base={`/travel/${trip.id}`} path={path.slice(trip.id.length + 1)} hash={hash} />
    </>
  )
}
