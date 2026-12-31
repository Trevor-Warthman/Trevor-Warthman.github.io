# Trevor Warthman — Personal Website

React and TypeScript portfolio built with Vite for free static hosting on GitHub Pages.

The homepage is an interactive site graph. Every route renders the same connected graph with the current page centered, related nodes emphasized, and parent, child, and mention relationships styled separately. The graph is the primary internal navigation, except in the travel section, which has its own menu. The graph links to its front page.

## Routes

- `/` — graph-first homepage
- `/portfolio` — experience, selected professional work, and résumé
- `/projects` — personal software projects
- `/projects/:slug` — reusable project detail pages
- `/personal` — personal directory
- `/about` — personal introduction
- `/travel` — a globe that opens the trips, foods, beaches and the rest from every trip, search
- `/travel/:trip` — one trip: timeline, map, write-up, lists and its own sub-pages
- `/recipes` — Recipes page linking to the Pensieve "Recipes" lexicon (`/kitchen` redirects here)

## Travel

Each trip is one Markdown note in `content/travel/<trip>/`, written in Obsidian and brought in with `npm run trip -- "path/to/the note.md"`. Routes, titles, link previews, map and lists all come from it. The format is in [content/travel/README.md](content/travel/README.md). This repo is public, so never copy a note in by hand: `npm run trip` leaves private parts out, and the build stops if it finds any.

## Local development

```sh
npm install
npm run dev
```

## Verification

```sh
npm test
npm run typecheck
npm run build
```

The publication-safe July 2026 résumé is served from `public/resume/` and linked from the accessible HTML career section.

## Deployment

Pushes to `master` run `.github/workflows/deploy-pages.yml`. GitHub Actions installs dependencies, builds `dist/`, uploads it as a Pages artifact, and deploys it to `https://trevor-warthman.github.io/`. Generated build output is not committed.

`public/404.html` preserves direct clean-route requests through GitHub Pages and restores the requested path before React renders.
