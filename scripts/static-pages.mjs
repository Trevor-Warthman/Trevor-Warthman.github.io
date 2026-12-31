import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { bare, rows } from '../src/travel/trip-model.ts'
import { travelDrawer } from './draw-travel.mjs'
import { cardFile, cardWords, madeFile, shareCards } from './share-cards.mjs'
import { loadTrips, travelPages } from './travel.mjs'

const origin = 'https://trevor-warthman.github.io'
const pages = {
  '/': ['Trevor Warthman', 'Software engineering, personal projects, and things I make.'],
  '/resume': ['Résumé', 'Experience, education, credentials, and my current résumé.'],
  '/experience': ['Experience', 'My professional history in software engineering.'],
  '/work': ['Professional work', 'Selected projects from my professional work.'],
  '/projects': ['Projects', 'Selected work and earlier public projects.'],
  '/projects/jarvis': ['Jarvis', 'A tour of the personal tools I built and the everyday problems they solve.'],
  '/projects/pensieve': ['Pensieve', 'A publishing tool for selected Obsidian notes and collections.', '/projects/pensieve-recipes.jpg'],
  '/projects/chef': ['Chef', 'A recipe importer that keeps recipes in a format I can edit.'],
  '/projects/chrome-group-default-page': ['Chrome Group Default Page', 'A browser extension that gives restored tab groups a useful starting page.'],
  '/about': ['About', 'Software engineer based in Columbus, Ohio.'],
  '/recipes': ['Recipes', 'Recipes I cook and publish through Pensieve.', '/projects/pensieve-recipes.jpg'],
  '/music': ['Music', 'Playing with a band, practicing trumpet, and writing at the piano.'],
  '/music/mighty-kites': ['The Mighty Kites', 'What we have released and where to listen.'],
  '/music/trumpet': ['Trumpet', 'Tone, phrasing, and playing alongside others.'],
  '/music/piano': ['Piano', 'Sketching melodies and writing my own compositions.'],
  '/fitness': ['Fitness', 'Projects for understanding fitness and training.'],
  '/fitness/calories': ['Calories', 'A view of nutrition and activity trends.'],
  '/fitness/freereps': ['FreeReps Dashboard', 'A private project for viewing health trends.'],
}
const trips = loadTrips()
// The picture a shared link shows. A trip: its cover photo, if it has one. Then the page's own card, public/share/card-<page>.jpg, as long as the words on it are still right. Then the trip's plain map, then the globe.
await mkdir('dist/share', { recursive: true })
const shareImage = new Map()
for (const { id, folder } of trips) {
  const own = join(folder, 'share.jpg')
  if (existsSync(own)) await copyFile(own, `dist/share/${id}.jpg`)
  shareImage.set(id, existsSync(own) || existsSync(`public/share/${id}.jpg`) ? `/share/${id}.jpg` : '/share/travel.jpg')
}
const list = travelPages(trips), made = existsSync(madeFile) ? JSON.parse(await readFile(madeFile, 'utf8')) : {}, cards = new Map(shareCards(trips, list).map((card) => [card.path, card]))
const ownCard = (path) => existsSync(`public${cardFile(path)}`) && made[path] === cardWords(cards.get(path)) ? cardFile(path) : undefined
const old = list.filter((page) => !ownCard(page.path))
if (old.length) console.warn(`Shared links: ${old.length} of ${list.length} pages have no picture of their own, or one with older words, so they show their trip's map. share/draw.mjs draws them: ${old.slice(0, 12).map((page) => page.path).join(', ')}${old.length > 12 ? ' and more' : ''}`)
const hasCover = (page) => page.path === `/travel/${page.trip}` && existsSync(join(trips.find((trip) => trip.id === page.trip).folder, 'share.jpg'))
for (const page of list) pages[page.path] = [page.title, page.description, (hasCover(page) ? undefined : ownCard(page.path)) ?? shareImage.get(page.trip) ?? '/share/travel.jpg', true]
// The trip in plain text, for search engines and anyone without scripts.
const tripText = (route) => {
  const trip = trips.find((entry) => route === `/travel/${entry.id}`)
  if (!trip) return ''
  const all = rows(trip)
  const words = (text) => bare(text).split(/\n\s*\n/).filter(Boolean).map((p) => `<p>${escapeHTML(p)}</p>`).join('')
  return words(trip.opening) + (trip.planning ? `<h2>${escapeHTML(trip.planning.title)}</h2>${words(trip.planning.story)}` : '') + trip.days.filter((day) => day.segments.length).map((day) => `<h2>Day ${day.n}: ${escapeHTML(day.title)}</h2>${words(day.story)}<ul>${all.filter((row) => row.day === day).map((row) => `<li>${escapeHTML([row.name, row.at?.name, row.known === 'planned' && 'Plan only', row.line].filter(Boolean).join('. '))}</li>`).join('')}</ul>`).join('') + (trip.closing ? `<h2>${escapeHTML(trip.closing.title)}</h2>${words(trip.closing.story)}` : '')
}
const aliases = { '/portfolio': '/experience', '/personal': '/about', '/kitchen': '/recipes' }
const escapeHTML = (value) => value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
// Travel pages go out whole, with their words, links and look, so they can be read before any script has run.
const drawer = await travelDrawer()
const template = await readFile('dist/index.html', 'utf8')
for (const [route, canonical] of [...Object.keys(pages).map((route) => [route, route]), ...Object.entries(aliases), ['/404', null]]) {
  const [name, description, image, wide] = pages[canonical] ?? ['Page not found', 'The requested page does not exist.']
  const travel = canonical === '/travel' || canonical?.startsWith('/travel/'), drawn = travel && drawer?.page(canonical)
  const title = canonical === '/' ? `${name} — Software Engineer` : `${name} — ${travel && canonical !== '/travel' ? 'Travel Blog' : 'Trevor Warthman'}`
  const url = canonical === '/' ? origin + '/' : origin + canonical + '/'
  const metadata = [
    canonical ? `<link rel="canonical" href="${url}"><meta property="og:url" content="${url}">` : '<meta name="robots" content="noindex">',
    `<meta property="og:site_name" content="${travel ? 'Travel Blog' : 'Trevor Warthman'}"><meta property="og:title" content="${escapeHTML(travel ? name : title)}"><meta property="og:description" content="${escapeHTML(description)}"><meta property="og:type" content="website">`,
    image ? `<meta property="og:image" content="${origin}${image}">` : '',
    wide ? `<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${escapeHTML(name)}"><meta name="twitter:card" content="summary_large_image">` : '',
  ].join('\n    ')
  const html = template.replace(/<title>[^<]*<\/title>/, () => `<title>${escapeHTML(title)}</title>\n    ${metadata}`)
    .replace(/(<meta name="description" content=")[^"]*(")/, (_match, start, end) => `${start}${escapeHTML(description)}${end}`)
    .replace('</head>', () => `${drawn ? `    ${drawer.head}\n  ` : ''}</head>`) // after the site's own styles, the order the script would add them in
    .replace('<div id="root"></div>', () => drawn ? `<div id="root">${drawn}</div>` : `<div id="root"><main id="main" class="page-header"><h1>${escapeHTML(name)}</h1><p>${escapeHTML(description)}</p><nav aria-label="Site navigation"><a href="/">Home</a> · <a href="/projects/">Projects</a> · <a href="/recipes/">Recipes</a> · <a href="/travel/">Travel Blog</a></nav>${tripText(canonical)}</main></div>`)
  if (route === '/404') await writeFile('dist/404.html', html)
  else {
    const dir = `dist${route}`
    await mkdir(dir, { recursive: true })
    await writeFile(`${dir}/index.html`, html)
  }
}
