// Draws a page to plain HTML while the site is being built, so its words are there before any script has run. Used by scripts/draw-travel.mjs, never sent to a reader.
import { renderToString } from 'react-dom/server'
import App from '../App'
import { setTravel } from './load'
import TravelSection from './TravelSection'

setTravel(TravelSection)
export const draw = () => renderToString(<App />)
