declare module 'virtual:trips' {
  export const trips: import('./trip-model').Trip[]
  /** gaps, maybes and questions are showing */
  export const drafts: boolean
}
declare module 'virtual:travel-pages' {
  /** paths have no slash at the end */
  export const travelPages: { path: string; title: string; description: string; trip?: string }[]
}
