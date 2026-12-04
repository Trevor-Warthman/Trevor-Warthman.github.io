import { mkdir, readFile, writeFile } from 'node:fs/promises'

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
const aliases = { '/portfolio': '/experience', '/personal': '/about', '/kitchen': '/recipes' }
const escapeHTML = (value) => value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const template = await readFile('dist/index.html', 'utf8')
for (const [route, canonical] of [...Object.keys(pages).map((route) => [route, route]), ...Object.entries(aliases), ['/404', null]]) {
  const [name, description, image] = pages[canonical] ?? ['Page not found', 'The requested page does not exist.']
  const title = canonical === '/' ? `${name} — Software Engineer` : `${name} — Trevor Warthman`
  const url = canonical === '/' ? origin + '/' : origin + canonical + '/'
  const metadata = [
    canonical ? `<link rel="canonical" href="${url}"><meta property="og:url" content="${url}">` : '<meta name="robots" content="noindex">',
    `<meta property="og:title" content="${escapeHTML(title)}"><meta property="og:description" content="${escapeHTML(description)}"><meta property="og:type" content="website">`,
    image ? `<meta property="og:image" content="${origin}${image}">` : '',
  ].join('\n    ')
  const html = template.replace(/<title>[^<]*<\/title>/, `<title>${escapeHTML(title)}</title>\n    ${metadata}`)
    .replace(/(<meta name="description" content=")[^"]*(")/, (_match, start, end) => `${start}${escapeHTML(description)}${end}`)
    .replace('<div id="root"></div>', `<div id="root"><main id="main" class="page-header"><h1>${escapeHTML(name)}</h1><p>${escapeHTML(description)}</p><nav aria-label="Site navigation"><a href="/">Home</a> · <a href="/projects/">Projects</a> · <a href="/recipes/">Recipes</a></nav></main></div>`)
  if (route === '/404') await writeFile('dist/404.html', html)
  else {
    const dir = `dist${route}`
    await mkdir(dir, { recursive: true })
    await writeFile(`${dir}/index.html`, html)
  }
}
