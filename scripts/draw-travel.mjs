// Draws every travel page to plain HTML after the site is built, so a phone shows the words as soon as the page itself is in.
// If anything goes wrong here the build carries on, and those pages go out with their plain text instead.
import { existsSync, readFileSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const say = (what, error) => console.warn(`Travel pages: ${what}${error ? ` (${error.message ?? error})` : ''}`)

/** Enough of a phone for a page to be drawn without a browser. */
function standIn() {
  const never = { matches: false, addEventListener() {}, removeEventListener() {} }, location = { pathname: '/', hash: '', search: '', origin: 'https://trevor-warthman.github.io' }
  const window = { innerWidth: 390, innerHeight: 844, devicePixelRatio: 2, location, history: { state: null }, matchMedia: () => never, localStorage: { getItem: () => null }, sessionStorage: { getItem: () => null } }
  globalThis.window = window; globalThis.location = location
  globalThis.document = { createElement: () => ({ getContext: () => null }), querySelector: () => null, body: {} }
  return location
}

export async function travelDrawer() {
  try {
    const manifest = JSON.parse(readFileSync('dist/.vite/manifest.json', 'utf8')), part = manifest['src/travel/TravelSection.tsx']
    rmSync('dist/.vite', { recursive: true })
    if (!part?.css?.length) { say('their styles were not found, so they go out as plain text'); return undefined }
    let file = process.env.TRAVEL_DRAWN
    if (!file) {
      const { build } = await import('vite')
      file = resolve('node_modules/.travel/static.js')
      await build({ logLevel: 'error', build: { ssr: 'src/travel/static.tsx', outDir: 'node_modules/.travel', emptyOutDir: true, manifest: false, copyPublicDir: false, rollupOptions: { output: { entryFileNames: 'static.js' } } } })
    }
    const location = standIn(), { draw } = await import(pathToFileURL(file).href)
    // what the page's script would only ask for later is asked for right away
    const main = new Set(['index.html', ...(manifest['index.html']?.imports ?? [])]), scripts = [part.file, ...(part.imports ?? []).filter((key) => !main.has(key)).map((key) => manifest[key].file)]
    const head = [...part.css.map((css) => `<link rel="stylesheet" crossorigin href="/${css}">`), ...scripts.map((script) => `<link rel="modulepreload" crossorigin href="/${script}">`)].join('\n    ')
    return {
      head,
      page(path) {
        try {
          location.pathname = path
          const html = draw(), lost = [...html.matchAll(/\/assets\/[\w.-]+/g)].find(([name]) => !existsSync(`dist${name}`))
          if (lost) throw new Error(`${lost[0]} is not in the built site`)
          if (!html.includes('<h1')) throw new Error('it came out empty')
          return html
        } catch (error) { say(`${path} goes out as plain text`, error); return undefined }
      },
    }
  } catch (error) { say('they go out as plain text', error); return undefined }
}
