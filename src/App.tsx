import { Component, lazy, ReactNode, Suspense, useEffect, useState } from 'react'
import { travelPages } from 'virtual:travel-pages'
import { earlierProjects, projects } from './projects'
import { SiteGraph } from './SiteGraph'
import { LocationState, SiteLink, useLocation } from './router'
import { HealthDashboard } from './health/HealthDashboard'

// Its own download, so the rest of the site doesn't carry the trips and maps.
const TravelSection = lazy(() => import('./travel/TravelSection').catch(() => new Promise((resolve) => setTimeout(resolve, 1500)).then(() => import('./travel/TravelSection'))))

/** Without this, a part that can't load (no signal, or a new version went up since) leaves a blank page. */
class Caught extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  again = () => window.location.reload()
  componentDidCatch() {
    window.addEventListener('online', this.again)
    // Once by itself: a new version of the site has new file names, and a fresh page knows them.
    try {
      const last = Number(window.sessionStorage.getItem('tw.reloaded') ?? 0)
      if (navigator.onLine === false || Date.now() - last < 60000) return
      window.sessionStorage.setItem('tw.reloaded', String(Date.now()))
      this.again()
    } catch { /* the button is still there */ }
  }
  componentWillUnmount() { window.removeEventListener('online', this.again) }
  render() {
    if (!this.state.failed) return this.props.children
    return <div className="travel-missing"><section className="not-found"><h1>This page didn’t load</h1><p>Check your connection, then try again.</p><div className="button-row"><button type="button" className="button button--solid" onClick={this.again}>Try again</button><a className="button" href="/">Return home</a></div></section></div>
  }
}

const Arrow = () => <span aria-hidden="true">↗</span>

const careerRoles = [
  {
    company: 'Mitratech AssureHire',
    role: 'Senior AI Full Stack Engineer',
    dates: 'March 2026 — Present',
    summary: 'AI initiatives, AWS infrastructure, CI/CD, observability, security, and software-development process improvements.',
  },
  {
    company: 'Ellucian RaiseMe',
    role: 'Senior Software Engineer · Software Engineer II',
    dates: 'August 2022 — March 2026',
    summary: 'Rails and React TypeScript application work alongside Go, Python, and Node services. AWS infrastructure, testing, mentoring, and technical planning.',
  },
  {
    company: 'MoreSteam',
    role: 'Software Engineer · Software Developer',
    dates: 'January 2021 — August 2022',
    summary: 'Software delivery across more than seven SaaS products, Azure infrastructure, project leadership, and developer mentoring.',
  },
  {
    company: 'Arcos LLC',
    role: 'QA / IT Intern',
    dates: 'June 2019 — October 2019',
    summary: 'Quality assurance and information technology.',
  },
]

const professionalProjects = [
  {
    title: 'Observability',
    employer: 'AssureHire',
    detail: 'Integrated New Relic to centralize application, infrastructure, request, and log monitoring.',
  },
  {
    title: 'CI/CD modernization',
    employer: 'AssureHire',
    detail: 'Planned lower environments, test automation, deployment changes, and AWS infrastructure managed with Terraform.',
  },
  {
    title: 'Golang Lambda services',
    employer: 'RaiseMe',
    detail: 'Consolidated four microservices into testable AWS Lambda services and added two services using the standardized pipeline and Docker setup.',
  },
  {
    title: 'iOS and Android rollout',
    employer: 'RaiseMe',
    detail: 'Integrated the existing React application with Ionic so web, iOS, and Android could ship from the same codebase.',
  },
  {
    title: 'Critical library upgrades',
    employer: 'RaiseMe',
    detail: 'Upgraded Webpack, Rails, Puma, ESLint, Bootstrap, React, and other core dependencies.',
  },
  {
    title: 'Internal REST API',
    employer: 'MoreSteam',
    detail: 'Designed routes and resource collections and implemented the first 20-plus endpoints of a C# API replacing part of a legacy monolith.',
  },
  {
    title: 'Core database admin',
    employer: 'MoreSteam',
    detail: 'Built the Vue frontend architecture for an internal tool managing users, client organizations, and course offerings.',
  },
  {
    title: 'Architecture modernization',
    employer: 'MoreSteam',
    detail: 'Introduced npm, linting, end-to-end testing, unit and integration testing, and standardized CI/CD and cloud practices.',
  },
]

function SiteHeader() {
  return (
    <header className="site-header">
      <SiteLink className="site-wordmark" href="/" aria-label="Trevor Warthman, home">TW</SiteLink>
      <a className="header-github" href="https://github.com/Trevor-Warthman" target="_blank" rel="noreferrer">GitHub <Arrow /></a>
    </header>
  )
}

function HomePage({ pathname, hash }: { pathname: string; hash: string }) {
  return (
    <div className="home-page">
      <SiteHeader />
      <main id="main" className="home-main">
        <div className="home-intro">
          <h1>Trevor<br />Warthman</h1>
          <p>Career, code, and personal projects.</p>
          <SiteLink className="home-work-link" href="/projects">Selected work <Arrow /></SiteLink>
        </div>
        <SiteGraph pathname={pathname} hash={hash} full />
      </main>
      <SiteFooter />
    </div>
  )
}

function InternalLayout({ pathname, hash, children }: { pathname: string; hash: string; children: ReactNode }) {
  return (
    <div className="internal-layout">
      <SiteHeader />
      <section className="context-graph" aria-label="Site navigation">
        <SiteGraph pathname={pathname} hash={hash} />
      </section>
      <main id="main" className="page-content">{children}</main>
      <SiteFooter />
    </div>
  )
}

// Travel pages have their own menu in place of the site graph.
function TravelLayout({ pathname, hash, how }: LocationState) {
  return (
    <div className="internal-layout">
      <SiteHeader />
      <main id="main" className="page-content travel">
        <Caught><Suspense fallback={<div className="travel-loading" role="status">Loading…</div>}>
          <TravelSection pathname={pathname} hash={how === 'back' ? '' : hash} notFound={<div className="travel-missing"><NotFoundPage travel /></div>} />
        </Suspense></Caught>
      </main>
      <section className="map-credit" aria-label="Map credits">Maps drawn from <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noreferrer">Terrain Tiles</a> by Mapzen, with data from the U.S. Geological Survey and NOAA. Places and roads © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a> and <a href="https://overturemaps.org" target="_blank" rel="noreferrer">Overture Maps Foundation</a>.</section>
      <SiteFooter homeLink />
    </div>
  )
}

function SiteFooter({ homeLink = false }: { homeLink?: boolean }) {
  return (
    <footer className="site-footer">
      {homeLink ? <SiteLink href="/">Trevor Warthman, home</SiteLink> : <span>Trevor Warthman</span>}
      <div>
        <a href="https://www.linkedin.com/in/trevor-warthman" target="_blank" rel="noreferrer">LinkedIn <Arrow /></a>
        <a href="https://github.com/Trevor-Warthman" target="_blank" rel="noreferrer">GitHub <Arrow /></a>
      </div>
    </footer>
  )
}

function PageHeader({ label, title, intro, children }: { label: string; title: string; intro: string; children?: ReactNode }) {
  return (
    <header className="page-header">
      <p className="eyebrow">{label}</p>
      <h1 tabIndex={-1}>{title}</h1>
      <p className="page-intro">{intro}</p>
      {children}
    </header>
  )
}

function ResumePage() {
  return (
    <>
      <PageHeader label="Career" title="Résumé" intro="Experience, education, credentials, and the current PDF.">
        <div className="button-row">
          <a className="button button--solid" href="/resume/Trevor-Warthman-Resume-July-2026.pdf" target="_blank" rel="noreferrer">View PDF <Arrow /></a>
          <a className="button" href="/resume/Trevor-Warthman-Resume-July-2026.pdf" download>Download PDF ↓</a>
        </div>
      </PageHeader>
      <section className="content-section resume-summary">
        <div>
          <p className="section-label">Current role</p>
          <h2>Senior AI Full Stack Engineer</h2>
          <p>Mitratech AssureHire · March 2026 — Present</p>
        </div>
        <div className="tag-list" aria-label="Technologies">
          {['React & TypeScript', 'Ruby on Rails', 'Go & Python', 'AWS & Azure', 'CI/CD & Terraform', 'Security & observability'].map((item) => <span key={item}>{item}</span>)}
        </div>
      </section>
      <section className="content-section detail-grid">
        <div><p className="section-label">Education</p><h3>The Ohio State University</h3><p>B.S. Computer and Information Science<br />Artificial Intelligence specialization<br />Chinese Language and Culture minor</p><small>August 2016 — December 2020</small></div>
        <div><p className="section-label">Credentials</p><ul className="plain-list"><li>AWS Certified Cloud Practitioner</li><li>Lean Six Sigma Yellow Belt</li><li>Eagle Scout</li></ul></div>
        <div><p className="section-label">More detail</p><div className="stacked-links"><SiteLink href="/experience">Experience →</SiteLink><SiteLink href="/work">Professional work →</SiteLink></div></div>
      </section>
    </>
  )
}

function ExperiencePage() {
  return (
    <>
      <PageHeader label="Career" title="Experience" intro="Professional history from 2019 to the present." />
      <section className="content-section">
        <ol className="career-list">
          {careerRoles.map((job) => (
            <li key={`${job.company}-${job.role}`}>
              <p className="career-date">{job.dates}</p>
              <div><h2>{job.company}</h2><p className="role-title">{job.role}</p><p>{job.summary}</p></div>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}

function WorkPage() {
  return (
    <>
      <PageHeader label="Career" title="Professional work" intro="Selected projects from the current résumé. Public details stay within what the résumé discloses." />
      <section className="content-section work-grid">
        {professionalProjects.map((project) => (
          <article key={project.title}>
            <p className="section-label">{project.employer}</p>
            <h2>{project.title}</h2>
            <p>{project.detail}</p>
          </article>
        ))}
      </section>
    </>
  )
}

function ProjectsPage() {
  return (
    <>
      <PageHeader label="Coding" title="Projects" intro="Current projects and earlier public repositories." />
      <section className="content-section project-index-list">
        <p className="section-label">Featured</p>
        {projects.map((project, index) => (
          <SiteLink className="project-index-card" href={`/projects/${project.slug}`} key={project.slug}>
            <span className="project-number">{String(index + 1).padStart(2, '0')}</span>
            <div><p className="section-label">{project.eyebrow} · {project.status}</p><h2>{project.name}</h2><p>{project.summary}</p></div>
            <span className="project-arrow" aria-hidden="true">→</span>
          </SiteLink>
        ))}
      </section>
      <section className="content-section earlier-work" id="earlier-work">
        <div className="section-heading-row"><div><p className="section-label">Public repositories</p><h2>Earlier work</h2></div><p>Smaller and older projects remain linked instead of being hidden.</p></div>
        <div className="earlier-work-grid">
          {earlierProjects.map((project) => (
            <a href={project.repository} target="_blank" rel="noreferrer" key={project.name}>
              <div><h3>{project.name}</h3><p>{project.summary}</p></div>
              <span>{project.stack.join(' · ')} ↗</span>
            </a>
          ))}
        </div>
      </section>
    </>
  )
}

function ProjectPage({ slug }: { slug: string }) {
  const project = projects.find((candidate) => candidate.slug === slug)
  if (!project) return <NotFoundPage />
  return (
    <>
      <PageHeader label={`Coding · ${project.status}`} title={project.name} intro={project.summary}>
        <div className="button-row">
          <a className="button button--solid" href={project.repository} target="_blank" rel="noreferrer">GitHub repository <Arrow /></a>
          {project.live && <a className="button" href={project.live} target="_blank" rel="noreferrer">Visit project <Arrow /></a>}
        </div>
      </PageHeader>
      <section className="content-section project-case-study">
        <dl><div><dt>Problem</dt><dd>{project.problem}</dd></div><div><dt>Approach</dt><dd>{project.approach}</dd></div><div><dt>Current state</dt><dd>{project.outcome}</dd></div></dl>
        <div><p className="section-label">Technology</p><div className="tag-list">{project.stack.map((item) => <span key={item}>{item}</span>)}</div></div>
      </section>
      {project.slug === 'pensieve' && (
        <section className="content-section" aria-labelledby="pensieve-flow-title">
          <p className="section-label">Publishing flow</p>
          <h2 id="pensieve-flow-title">From vault to public site</h2>
          <ol className="publishing-flow">
            <li><strong>Write in Obsidian</strong><span>Keep Markdown and links in the vault.</span></li>
            <li><strong>Choose what to share</strong><span>Review the notes and attachments for each collection.</span></li>
            <li><strong>Publish to Pensieve</strong><span>Readers browse a collection without needing Obsidian.</span></li>
          </ol>
          <p>Selective publishing avoids maintaining a second copy of the writing. The trade-off is that the publish set needs review: a note may link to material that should stay private, and its attachments need the same scrutiny as the note itself.</p>
        </section>
      )}
      {project.media.length > 0 && (
        <section className="content-section media-section" aria-label="Project preview">
          <p className="section-label">Live example</p>
          {project.media.map((media) => (
            <figure className="project-media" key={media.src}>
              {media.type === 'image' && <img src={media.src} alt={media.alt} loading="lazy" />}
              {media.type === 'video' && <video src={media.src} controls preload="metadata" aria-label={media.alt} />}
              <figcaption>{media.alt}</figcaption>
            </figure>
          ))}
        </section>
      )}
    </>
  )
}

function AboutPage() {
  return (
    <>
      <PageHeader label="Personal" title="About" intro="Software engineer based in Columbus, Ohio." />
      <section className="content-section earlier-work-grid" aria-label="Outside work">
        <SiteLink href="/projects/jarvis"><div><h3>Tools I use</h3><p>A tour of projects I build around my own routines.</p></div><span>Jarvis →</span></SiteLink>
        <SiteLink href="/recipes"><div><h3>In the kitchen</h3><p>Recipes I’ve kept and chosen to share.</p></div><span>Recipes →</span></SiteLink>
        <SiteLink href="/music"><div><h3>Music</h3><p>Playing with The Mighty Kites, trumpet, and writing at the piano.</p></div><span>Music →</span></SiteLink>
        <SiteLink href="/travel"><div><h3>Travel</h3><p>Trips worth copying, day by day and on a map.</p></div><span>Travel →</span></SiteLink>
      </section>
      <section className="content-section about-grid">
        <div className="portrait-frame"><img src="/portrait.jpg" alt="Trevor Warthman outdoors with a black Labrador" /></div>
        <div className="about-copy"><p className="large-copy">I work across application code, cloud infrastructure, delivery pipelines, security, and observability.</p><p>Outside work, I build personal software, cook, and maintain tabletop campaign notes.</p><div className="stacked-links"><a href="https://www.linkedin.com/in/trevor-warthman" target="_blank" rel="noreferrer">LinkedIn <Arrow /></a><a href="https://github.com/Trevor-Warthman" target="_blank" rel="noreferrer">GitHub <Arrow /></a><a href="https://dylanecker.space" target="_blank" rel="noreferrer">Dylan Ecker <Arrow /></a></div></div>
      </section>
    </>
  )
}

const musicPages = [
  { slug: 'mighty-kites', title: 'The Mighty Kites', intro: 'The band started in college. Here’s where to hear what we’ve released.' },
  { slug: 'trumpet', title: 'Trumpet', intro: 'Trumpet is where I work on the details: tone, phrasing, and how a line sits alongside other players.' },
  { slug: 'piano', title: 'Piano', intro: 'Piano is where I sketch melodies and work through ideas for my own compositions.' },
]

function MusicPage({ slug }: { slug?: string }) {
  const page = musicPages.find((entry) => entry.slug === slug)
  if (page) return <>
    <PageHeader label="Music" title={page.title} intro={page.intro}>
      {page.slug === 'mighty-kites' && <div className="button-row">
        <a className="button button--solid" href="https://www.iheart.com/artist/mighty-kites-35271240/">Hear Watercolors on iHeart <Arrow /></a>
      </div>}
      <div className="button-row"><SiteLink href="/music">All music</SiteLink></div>
    </PageHeader>
  </>
  return <>
    <PageHeader label="Personal" title="Music" intro="Playing with a band, practicing trumpet, and writing at the piano." />
    <section className="content-section earlier-work-grid" aria-label="Music pages">
      {musicPages.map((entry) => <SiteLink href={`/music/${entry.slug}`} key={entry.slug}>
        <div><h3>{entry.title}</h3><p>{entry.intro}</p></div><span>Open →</span>
      </SiteLink>)}
    </section>
  </>
}

const fitnessLinks = [
  { title: 'Calories & Weight', detail: 'Daily/weekly/monthly/yearly calorie, activity, and weight tracking against goals.', href: '/fitness/calories' },
  { title: 'Full FreeReps Dashboard', detail: 'All 70+ synced metrics, Grafana-style charts. Private — only loads on Trevor\'s Tailscale network.', href: '/fitness/freereps' },
]

function FitnessPage() {
  return (
    <>
      <PageHeader label="Personal" title="Fitness" intro="Health data synced from Apple Health, self-hosted on Jarvis." />
      <section className="content-section earlier-work-grid">
        {fitnessLinks.map((link) => (
          <SiteLink href={link.href} key={link.title}>
            <div><h3>{link.title}</h3><p>{link.detail}</p></div>
            <span>Open →</span>
          </SiteLink>
        ))}
      </section>
    </>
  )
}

function FitnessCaloriesPage() {
  return (
    <>
      <PageHeader label="Fitness" title="Calories" intro="Calories, activity, and weight, synced from Apple Health." />
      <section className="content-section">
        <HealthDashboard />
      </section>
    </>
  )
}

function FitnessFreeRepsPage() {
  return (
    <>
      <PageHeader label="Fitness" title="FreeReps Dashboard" intro="All 70+ synced Apple Health metrics with Grafana-style charts, embedded live from Jarvis.">
        <div className="button-row">
          <a className="button" href="https://jarvis.tail690ef5.ts.net:8443/" target="_blank" rel="noreferrer">Open in a new tab <Arrow /></a>
        </div>
      </PageHeader>
      <section className="content-section freereps-embed-section">
        <p className="hd-sync-status">Private — only loads on Trevor's Tailscale network. A blank frame below means you're off-network, not that anything's broken.</p>
        <iframe
          className="freereps-embed"
          src="https://jarvis.tail690ef5.ts.net:8443/"
          title="FreeReps dashboard"
          loading="lazy"
        />
      </section>
    </>
  )
}

const jarvisServices = [
  {
    name: 'Pi Deck',
    summary: 'Mobile-first interface for AI coding sessions. Voice dictation, touch-friendly controls, and persistent context across conversations.',
    role: 'A phone session gets interrupted constantly. I prioritized finding the last useful message, continuing by voice, and picking the session back up over cramming desktop controls into a smaller screen.',
    image: '/projects/jarvis/pi-deck.png',
  },
  {
    name: 'Chef',
    summary: 'Recipe capture from links, videos, and photos. Imports into portable Markdown notes.',
    role: 'Importing a recipe shouldn’t be the same as accepting it. I wanted to keep the source, review what came through, and edit it after cooking.',
    href: '/projects/chef',
  },
  {
    name: 'Pensieve',
    summary: 'Publish Markdown collections to the web. Selective sharing from private notes.',
    role: 'I can write for myself first and share a collection when it’s ready, without maintaining two copies.',
    href: '/projects/pensieve',
  },
  {
    name: 'Health Pipeline',
    summary: 'Automatic Apple Health sync via FreeReps. Calories, weight, and activity dashboards.',
    role: 'I wanted to see the whole week at a glance without treating a missing day as a zero. The illustration uses sample data, not personal measurements.',
    image: '/projects/jarvis/health.png',
  },
  {
    name: 'Kalshi Paper Trading',
    summary: 'An experiment in judging decisions separately from outcomes, using simulated trades only.',
    role: 'A lucky result can hide a bad decision. The experiment makes room for a written rationale and a review afterward, without putting money at stake.',
    image: '/projects/jarvis/paper.png',
  },
  {
    name: 'Launcher & Instant Buttons',
    summary: 'Quick-access dashboard for all services. One-tap actions for common tasks.',
    role: 'Frequently used tools go first; recovery actions stay out of the way until I need them.',
    image: '/projects/jarvis/launcher.png',
  },
  {
    name: 'Workout Tracker',
    summary: 'A small project for recording short sets throughout the day.',
    role: 'The design starts with one fast action: log what I actually did. An attempt and a goal met should look different without erasing either.',
  },
  {
    name: 'Backups & Recovery',
    summary: 'A less visible part of making personal tools worth relying on.',
    role: 'My goal is to know what went wrong and what I can do next without having to check every tool every day.',
  },
]

function JarvisPage() {
  return (
    <>
      <PageHeader label="Coding" title="Jarvis" intro="A collection of tools I made for everyday routines: cooking, making software, and keeping useful records.">
        <div className="button-row">
          <SiteLink href="/projects/pensieve">See Pensieve</SiteLink>
          <SiteLink href="/projects/chef">See Chef</SiteLink>
        </div>
      </PageHeader>
      <section className="content-section">
        <p className="section-label">The idea</p>
        <p className="large-copy">I wanted to stop copying things between apps and start building the connections myself.</p>
        <p>Rather than design one app for everything, I start with a routine that frustrates me and build a tool that makes it easier. This is a tour of those tools and the choices behind them.</p>
      </section>
      <section className="content-section">
        <p className="section-label">A walk through the kitchen</p>
        <h2>From recipe link to something worth sharing</h2>
        <p>I save a recipe with Chef, make changes after cooking it, and decide which version belongs in my public collection. Capturing an idea and sharing a finished note are deliberately different decisions.</p>
        <figure className="project-media"><img src="/projects/pensieve-recipes.jpg" alt="Screenshot of the publicly visible Pensieve recipe library" loading="lazy" /><figcaption>The public library: the recipes I choose to share.</figcaption></figure>
      </section>
      <section className="content-section jarvis-services-section">
        <p className="section-label">The projects</p>
        <div className="jarvis-services-grid">
          {jarvisServices.map((service) => (
            <article key={service.name} className="jarvis-service-card">
              <h3>{service.name}</h3>
              <p>{service.summary}</p>
              {service.image && <figure className="project-media"><img src={service.image} alt={`Illustrative ${service.name} interface with sample data`} loading="lazy" width="760" height="460" /><figcaption>Illustrative UI · sample data</figcaption></figure>}
              <p className="service-role">{service.role}</p>
              {service.href && <SiteLink href={service.href}>{service.name} case study →</SiteLink>}
            </article>
          ))}
        </div>
      </section>
      <section className="content-section">
        <p className="section-label">What I learned</p>
        <dl className="jarvis-lessons">
          <div><dt>Keep the work portable</dt><dd>A recipe or a note should still be useful if I stop using the app that created it.</dd></div>
          <div><dt>Design for interruption</dt><dd>On a phone, resuming where I left off matters more than fitting every control on screen.</dd></div>
          <div><dt>Keep the choice to share</dt><dd>Saving something for myself should never be the same action as publishing it.</dd></div>
          <div><dt>Make problems visible</dt><dd>A tool should tell me what needs my attention without making me watch it all day.</dd></div>
        </dl>
      </section>
    </>
  )
}

type FavoriteRecipe = { slug: string; title: string; tags: string[]; href: string }

function RecipesPage() {
  const [favorites, setFavorites] = useState<FavoriteRecipe[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    fetch('https://pensieve.click/api/public/recipes/favorites', { signal: controller.signal })
      .then(res => res.ok ? res.json() : Promise.reject())
      .then(data => {
        if (!Array.isArray(data?.favorites)) return
        setFavorites(data.favorites.filter((item: FavoriteRecipe | null) => item &&
          typeof item.title === 'string' && typeof item.slug === 'string' &&
          typeof item.href === 'string' && item.href.startsWith('https://pensieve.click/recipes/') &&
          Array.isArray(item.tags) && item.tags.every(tag => typeof tag === 'string')))
      })
      .catch(() => {})
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [])

  return (
    <>
      <PageHeader label="Personal" title="Recipes" intro="Recipes I cook, collected from around the web and my own kitchen, published as a Pensieve lexicon.">
        <div className="button-row">
          <a className="button button--solid" href="https://pensieve.click/recipes" target="_blank" rel="noreferrer">Open the Recipes lexicon <Arrow /></a>
        </div>
      </PageHeader>
      <section className="content-section">
        <p className="section-label">About</p>
        <p>Every recipe is a Markdown note with ingredients, steps, and source link. Chef imports them from links, videos, and screenshots; Pensieve publishes them. Favorites are bookmarked inside the lexicon.</p>
      </section>
      {(!loading && favorites.length > 0) ? (
        <section className="content-section favorites-section">
          <p className="section-label">Favorites</p>
          <div className="favorites-grid">
            {favorites.map((recipe) => (
              <a href={recipe.href} target="_blank" rel="noreferrer" key={recipe.slug} className="favorite-card">
                <h3>{recipe.title}</h3>
                {recipe.tags.length > 0 && (
                  <div className="favorite-tags">
                    {recipe.tags.slice(0, 3).map((tag) => <span key={tag}>{tag}</span>)}
                  </div>
                )}
                <span className="favorite-arrow">View on Pensieve →</span>
              </a>
            ))}
          </div>
          <p className="favorites-footer"><a href="https://pensieve.click/recipes">Trevor’s Recipe Library — powered by Pensieve</a></p>
        </section>
      ) : <section className="content-section"><a href="https://pensieve.click/recipes">Trevor’s Recipe Library — powered by Pensieve</a></section>}
    </>
  )
}

function NotFoundPage({ travel = false }: { travel?: boolean }) {
  return <section className="not-found"><p className="eyebrow">404</p><h1>Page not found</h1><p>The requested page does not exist.</p><div className="button-row"><SiteLink className="button button--solid" href="/">Return home</SiteLink>{travel && <SiteLink className="button" href="/travel">All our travels</SiteLink>}</div></section>
}

function routeTitle(pathname: string) {
  if (pathname === '/') return 'Trevor Warthman — Software Engineer'
  if (pathname === '/resume') return 'Résumé — Trevor Warthman'
  if (pathname === '/experience') return 'Experience — Trevor Warthman'
  if (pathname === '/work') return 'Professional Work — Trevor Warthman'
  if (pathname === '/projects') return 'Projects — Trevor Warthman'
  if (pathname === '/projects/jarvis') return 'Jarvis — Trevor Warthman'
  const project = projects.find((entry) => pathname === `/projects/${entry.slug}`)
  if (project) return `${project.name} — Trevor Warthman`
  if (pathname === '/about') return 'About — Trevor Warthman'
  if (pathname === '/recipes') return 'Recipes — Trevor Warthman'
  if (pathname === '/music') return 'Music — Trevor Warthman'
  const music = musicPages.find((page) => pathname === `/music/${page.slug}`)
  if (music) return `${music.title} — Trevor Warthman`
  const travel = travelPages.find((page) => page.path === pathname)
  if (travel) return `${travel.title} — Trevor Warthman`
  if (pathname === '/fitness') return 'Fitness — Trevor Warthman'
  if (pathname === '/fitness/calories') return 'Calories — Trevor Warthman'
  if (pathname === '/fitness/freereps') return 'FreeReps Dashboard — Trevor Warthman'
  return 'Page not found — Trevor Warthman'
}

function App() {
  const location = useLocation()
  const legacyTarget = location.pathname === '/portfolio' ? '/experience' : location.pathname === '/personal' ? '/about' : location.pathname === '/kitchen' ? '/recipes' : undefined
  const pathname = legacyTarget ?? location.pathname
  const effectiveLocation = { ...location, pathname }
  useEffect(() => {
    document.title = routeTitle(pathname)
    if (legacyTarget) window.history.replaceState({}, '', legacyTarget)
  }, [legacyTarget, pathname])
  if (pathname === '/') return <HomePage {...effectiveLocation} />

  if (pathname === '/travel' || pathname.startsWith('/travel/')) return <TravelLayout {...effectiveLocation} />

  let page: ReactNode
  if (pathname === '/resume') page = <ResumePage />
  else if (pathname === '/experience') page = <ExperiencePage />
  else if (pathname === '/work') page = <WorkPage />
  else if (pathname === '/projects') page = <ProjectsPage />
  else if (pathname === '/projects/jarvis') page = <JarvisPage />
  else if (projects.some((entry) => pathname === `/projects/${entry.slug}`)) page = <ProjectPage slug={pathname.split('/').pop()!} />
  else if (pathname === '/about') page = <AboutPage />
  else if (pathname === '/recipes') page = <RecipesPage />
  else if (pathname === '/music') page = <MusicPage />
  else if (musicPages.some((entry) => pathname === `/music/${entry.slug}`)) page = <MusicPage slug={pathname.split('/').pop()} />
  else if (pathname === '/fitness') page = <FitnessPage />
  else if (pathname === '/fitness/calories') page = <FitnessCaloriesPage />
  else if (pathname === '/fitness/freereps') page = <FitnessFreeRepsPage />
  else page = <NotFoundPage />
  return <InternalLayout {...effectiveLocation}>{page}</InternalLayout>
}

export default App
