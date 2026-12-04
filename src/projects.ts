export type Project = {
  slug: string
  name: string
  eyebrow: string
  summary: string
  status: string
  stack: string[]
  repository: string
  live?: string
  problem: string
  approach: string
  outcome: string
  media: { type: 'image' | 'video'; src: string; alt: string }[]
}

export type EarlierProject = {
  name: string
  summary: string
  repository: string
  stack: string[]
}

export const projects: Project[] = [
  {
    slug: 'jarvis',
    name: 'Jarvis',
    eyebrow: 'Personal infrastructure',
    summary: 'A tour of the personal tools I built and the everyday problems they solve.',
    status: 'Active',
    stack: [],
    repository: 'https://github.com/Trevor-Warthman',
    problem: 'Tools and data were scattered across apps and services with no way to connect them.',
    approach: 'Start with a specific routine and make it easier without giving up control over what I share.',
    outcome: 'A growing collection of tools for cooking, coding, and keeping records.',
    media: [],
  },
  {
    slug: 'pensieve',
    name: 'Pensieve',
    eyebrow: 'Publishing system',
    summary: 'A self-hosted publishing tool that turns an Obsidian vault into a public website.',
    status: 'Active',
    stack: ['JavaScript', 'Obsidian', 'Static publishing'],
    repository: 'https://github.com/Trevor-Warthman/pensieve',
    live: 'https://pensieve.click/winking-skeever',
    problem: 'Publishing selected Obsidian notes required either a paid service or a separate authoring workflow.',
    approach: 'Keep Obsidian as the writing tool. Publish a selected set of Markdown notes and related assets, then organize them as public collections readers can browse independently.',
    outcome: 'The public Recipes collection and Infinity Castle Saga campaign notes sit on the same publishing system without sharing a single navigation tree.',
    media: [{ type: 'image', src: '/projects/pensieve-recipes.jpg', alt: 'The public Pensieve Recipes collection, with note navigation on the left and a recipe index on the right.' }],
  },
  {
    slug: 'chef',
    name: 'Chef',
    eyebrow: 'Recipe service',
    summary: 'A recipe importer that turns links, text, and screenshots into consistent Obsidian notes.',
    status: 'Evolving',
    stack: ['Python', 'FastAPI', 'Obsidian'],
    repository: 'https://github.com/Trevor-Warthman/Chef',
    problem: 'Recipe bookmarks and notes were stored in different places and formats.',
    approach: 'Extract recipes from different sources into a common format, keep the source link, and let the user review the result before saving it to the vault.',
    outcome: 'Recipes can be edited in Obsidian and shared through the public Pensieve Recipes collection.',
    media: [],
  },
  {
    slug: 'chrome-group-default-page',
    name: 'Chrome Group Default Page',
    eyebrow: 'Browser extension',
    summary: 'A small TypeScript extension that gives restored Chrome tab groups a useful starting page.',
    status: 'Utility',
    stack: ['TypeScript', 'Chrome extensions', 'Workflow'],
    repository: 'https://github.com/Trevor-Warthman/ChromeGroupDefaultPage',
    problem: 'Restored tab groups opened to a blank page instead of the page used to start that work.',
    approach: 'Assign a default destination to each tab group, such as a code review or project page.',
    outcome: 'The extension provides a reusable default-page workflow for restored tab groups.',
    media: [],
  },
]

export const earlierProjects: EarlierProject[] = [
  {
    name: 'Recipe App',
    summary: 'A TypeScript recipe application built before the Chef service.',
    repository: 'https://github.com/Trevor-Warthman/recipe-app',
    stack: ['TypeScript'],
  },
  {
    name: 'Turtle Reviews',
    summary: 'A TypeScript food review site.',
    repository: 'https://github.com/Trevor-Warthman/turtle-reviews',
    stack: ['TypeScript'],
  },
  {
    name: 'Blog Posts',
    summary: 'A Vue site for personal learning entries.',
    repository: 'https://github.com/Trevor-Warthman/blog-posts',
    stack: ['Vue'],
  },
  {
    name: 'Roman Numeral Calculator',
    summary: 'A small web calculator for Roman numerals.',
    repository: 'https://github.com/Trevor-Warthman/RomanNumeralCalculator',
    stack: ['HTML', 'JavaScript'],
  },
  {
    name: 'DiagnOSU',
    summary: 'A COVID-19 medical chatbot project.',
    repository: 'https://github.com/Trevor-Warthman/DiagnOSU',
    stack: ['JavaScript'],
  },
  {
    name: 'DiagnOSU Twitter Bot',
    summary: 'A bot experiment that generated posts from the DiagnOSU project.',
    repository: 'https://github.com/Trevor-Warthman/DiagnOSUTwitterBot',
    stack: ['Python', 'Jupyter'],
  },
]
