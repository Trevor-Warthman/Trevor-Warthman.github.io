import type { Trip as TripFile } from '../trip-model.ts'
import { favorites } from './favorites.ts'
import { base, gather, type Travel } from './read.ts'

export const hasPhotos = (travel: Travel) => travel.all.filter((thing) => thing.photo).length >= 12

/** Every page above with its title and description, for the static pages and link previews. */
export function travelRoutes(trips: TripFile[]): { path: string; title: string; description: string }[] {
  const travel = gather(trips, favorites)
  const names = travel.trips.slice(0, 4).map((trip) => trip.short).join(', ') + (travel.trips.length > 4 ? ' and more' : '')
  return [
    { path: base, title: 'Travel', description: `Our trips, with maps, food and hikes: ${names}.` },
    ...(travel.trips.length > 1 ? [{ path: `${base}/trips`, title: 'Trips', description: `All our trips: ${names}.` }] : []),
    ...travel.shown.map((kind) => {
      const { things } = travel.list(kind.id)
      return { path: `${base}/${kind.path}`, title: `${kind.word} from our travels`, description: `${things.slice(0, 3).map((thing) => thing.name).join(', ')}${things.length > 3 ? ' and more' : ''}. From ${[...new Set(things.map((thing) => thing.tripName))].slice(0, 4).join(', ')}.` }
    }),
    ...(hasPhotos(travel) ? [{ path: `${base}/photos`, title: 'Photos from our travels', description: `Photos from ${names}.` }] : []),
    { path: `${base}/search`, title: 'Search travel', description: 'Find a place, a dish or a day from any trip.' },
  ]
}
