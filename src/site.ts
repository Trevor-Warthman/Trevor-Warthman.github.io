export type GraphGroup = 'home' | 'career' | 'coding' | 'personal'
export type NodeKind = 'home' | 'category' | 'page' | 'project' | 'external'
export type EdgeKind = 'hierarchy' | 'mention' | 'affinity'

export type SiteNode = {
  id: string
  label: string
  shortLabel?: string
  href?: string
  group: GraphGroup
  kind: NodeKind
  featured?: boolean
  external?: boolean
}

export type SiteEdge = {
  id: string
  source: string
  target: string
  kind: EdgeKind
}

export const siteNodes: SiteNode[] = [
  { id: 'home', label: 'Trevor Warthman', shortLabel: 'Trevor', href: '/', group: 'home', kind: 'home' },

  { id: 'career', label: 'Career', group: 'career', kind: 'category' },
  { id: 'resume', label: 'Résumé', href: '/resume', group: 'career', kind: 'page', featured: true },
  { id: 'experience', label: 'Experience', href: '/experience', group: 'career', kind: 'page', featured: true },
  { id: 'professional-work', label: 'Professional work', shortLabel: 'Work', href: '/work', group: 'career', kind: 'page', featured: true },

  { id: 'coding', label: 'Coding', group: 'coding', kind: 'category' },
  { id: 'projects', label: 'Projects', href: '/projects', group: 'coding', kind: 'page', featured: true },
  { id: 'pensieve', label: 'Pensieve', href: '/projects/pensieve', group: 'coding', kind: 'project', featured: true },
  { id: 'chef', label: 'Chef', href: '/projects/chef', group: 'coding', kind: 'project', featured: true },
  { id: 'jarvis', label: 'Jarvis', href: '/projects/jarvis', group: 'coding', kind: 'project', featured: true },
  { id: 'chrome', label: 'Chrome Group Default Page', shortLabel: 'Chrome groups', href: '/projects/chrome-group-default-page', group: 'coding', kind: 'project', featured: true },
  { id: 'earlier-work', label: 'Earlier work', href: '/projects#earlier-work', group: 'coding', kind: 'page', featured: true },

  { id: 'personal', label: 'Personal', group: 'personal', kind: 'category' },
  { id: 'about', label: 'About', href: '/about', group: 'personal', kind: 'page', featured: true },
  { id: 'music', label: 'Music', href: '/music', group: 'personal', kind: 'page', featured: true },
  { id: 'recipes', label: 'Recipes', href: '/recipes', group: 'personal', kind: 'page', featured: true },
  { id: 'fitness', label: 'Fitness', href: '/fitness', group: 'personal', kind: 'page', featured: true },
  { id: 'fitness-calories', label: 'Calories', href: '/fitness/calories', group: 'personal', kind: 'page', featured: true },
  { id: 'fitness-freereps', label: 'FreeReps Dashboard', shortLabel: 'FreeReps', href: '/fitness/freereps', group: 'personal', kind: 'page', featured: true },
  // The travel section has its own menu, so its pages stay out of the graph.
  { id: 'travel', label: 'Travel Blog', href: '/travel', group: 'personal', kind: 'page', featured: true },
  { id: 'castle', label: 'Infinity Castle Saga', shortLabel: 'Infinity Castle', href: 'https://pensieve.click/winking-skeever', group: 'personal', kind: 'external', featured: true, external: true },
  { id: 'dylan', label: 'Dylan Ecker', href: 'https://dylanecker.space', group: 'personal', kind: 'external', featured: true, external: true },
]

export const siteEdges: SiteEdge[] = [
  { id: 'home-career', source: 'home', target: 'career', kind: 'hierarchy' },
  { id: 'home-coding', source: 'home', target: 'coding', kind: 'hierarchy' },
  { id: 'home-personal', source: 'home', target: 'personal', kind: 'hierarchy' },
  { id: 'home-projects', source: 'home', target: 'projects', kind: 'hierarchy' },
  { id: 'career-resume', source: 'career', target: 'resume', kind: 'hierarchy' },
  { id: 'career-experience', source: 'career', target: 'experience', kind: 'hierarchy' },
  { id: 'career-work', source: 'career', target: 'professional-work', kind: 'hierarchy' },
  { id: 'resume-experience', source: 'resume', target: 'experience', kind: 'mention' },
  { id: 'resume-work', source: 'resume', target: 'professional-work', kind: 'mention' },
  { id: 'coding-projects', source: 'coding', target: 'projects', kind: 'hierarchy' },
  { id: 'projects-pensieve', source: 'projects', target: 'pensieve', kind: 'hierarchy' },
  { id: 'projects-chef', source: 'projects', target: 'chef', kind: 'hierarchy' },
  { id: 'projects-chrome', source: 'projects', target: 'chrome', kind: 'hierarchy' },
  { id: 'projects-jarvis', source: 'projects', target: 'jarvis', kind: 'hierarchy' },
  { id: 'jarvis-pensieve', source: 'jarvis', target: 'pensieve', kind: 'mention' },
  { id: 'jarvis-chef', source: 'jarvis', target: 'chef', kind: 'mention' },
  { id: 'jarvis-recipes', source: 'jarvis', target: 'recipes', kind: 'mention' },
  { id: 'jarvis-fitness', source: 'jarvis', target: 'fitness', kind: 'mention' },
  { id: 'projects-earlier', source: 'projects', target: 'earlier-work', kind: 'hierarchy' },
  { id: 'personal-about', source: 'personal', target: 'about', kind: 'hierarchy' },
  { id: 'personal-music', source: 'personal', target: 'music', kind: 'hierarchy' },
  { id: 'personal-recipes', source: 'personal', target: 'recipes', kind: 'hierarchy' },
  { id: 'personal-fitness', source: 'personal', target: 'fitness', kind: 'hierarchy' },
  { id: 'fitness-calories-edge', source: 'fitness', target: 'fitness-calories', kind: 'hierarchy' },
  { id: 'fitness-freereps-edge', source: 'fitness', target: 'fitness-freereps', kind: 'hierarchy' },
  { id: 'personal-travel', source: 'personal', target: 'travel', kind: 'hierarchy' },
  { id: 'about-travel', source: 'about', target: 'travel', kind: 'mention' },
  { id: 'personal-castle', source: 'personal', target: 'castle', kind: 'hierarchy' },
  { id: 'personal-dylan', source: 'personal', target: 'dylan', kind: 'hierarchy' },
  { id: 'pensieve-castle', source: 'pensieve', target: 'castle', kind: 'mention' },
  { id: 'chef-recipes', source: 'chef', target: 'recipes', kind: 'mention' },
  { id: 'about-dylan', source: 'about', target: 'dylan', kind: 'mention' },
]

export function currentNodeId(pathname: string, hash: string) {
  if (pathname.startsWith('/music/')) return 'music'
  if (pathname === '/portfolio') return 'experience'
  if (pathname === '/projects' && hash === '#earlier-work') return 'earlier-work'
  const exact = siteNodes.find((node) => !node.external && node.href === `${pathname}${hash}`)
  if (exact) return exact.id
  const route = siteNodes.find((node) => !node.external && node.href === pathname)
  return route?.id ?? 'home'
}

export function neighborIds(id: string) {
  return siteEdges.flatMap((edge) => {
    if (edge.source === id) return [edge.target]
    if (edge.target === id) return [edge.source]
    return []
  })
}

export function graphDistances(startId: string) {
  const distances: Record<string, number> = { [startId]: 0 }
  const queue = [startId]
  while (queue.length) {
    const current = queue.shift()!
    for (const neighbor of neighborIds(current)) {
      if (distances[neighbor] !== undefined) continue
      distances[neighbor] = distances[current] + 1
      queue.push(neighbor)
    }
  }
  return distances
}
