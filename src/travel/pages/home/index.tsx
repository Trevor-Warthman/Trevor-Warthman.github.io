import { useMemo } from 'react'
import { GlobeTop } from './GlobeTop'
/* What stands under the globe: places, foods and the rest. Another way to show them takes the same list, so changing it is this one line. Big and Photos wait in ../not-used/home. */
import { Small as Kinds } from './Small'
import { groups, type HomeProps } from './shared'
import './home.css'
import './kinds.css'

/** The travel home: the globe opens the trips, everything under it runs across them. */
export function Home({ travel }: HomeProps) {
  const list = useMemo(() => groups(travel), [travel])
  return <div className="hx"><GlobeTop travel={travel} /><div id="under-globe"><Kinds list={list} /></div></div>
}
