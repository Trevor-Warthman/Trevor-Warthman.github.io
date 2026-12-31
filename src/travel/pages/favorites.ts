import type { Kind } from './read'

/** Our favorites across every trip, best first, as '<trip id>/<thing id>': { food: ['maui/some-dish'] }. A kind that isn't here goes by the ranks inside the trips. */
export const favorites: Partial<Record<Kind, string[]>> = {}
