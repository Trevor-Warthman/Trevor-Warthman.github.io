import { AnchorHTMLAttributes, MouseEvent, ReactNode, useEffect, useState } from 'react'

export type LocationState = {
  pathname: string
  hash: string
  /** how we got here. Back also means Forward */
  how: 'load' | 'link' | 'back'
  /** only the part after the # changed */
  samePage: boolean
}

export function useLocation(): LocationState {
  const [location, setLocation] = useState<LocationState>(() => ({
    pathname: normalizePath(window.location.pathname),
    hash: window.location.hash,
    how: 'load',
    samePage: false,
  }))

  useEffect(() => {
    const update = () => {
      const pathname = normalizePath(window.location.pathname)
      const how = followed ? 'link' : 'back'
      followed = false
      setLocation((last) => ({ pathname, hash: window.location.hash, how, samePage: last.pathname === pathname }))
    }
    window.addEventListener('popstate', update)
    window.addEventListener('hashchange', update)
    return () => {
      window.removeEventListener('popstate', update)
      window.removeEventListener('hashchange', update)
    }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.route = location.pathname
    const { hash, how, samePage } = location
    const behavior = samePage ? 'auto' : 'instant'
    const frame = window.requestAnimationFrame(() => {
      const target = spotFor(hash)
      if (how === 'back') {
        // Return to where the page was left.
        const kept: unknown = window.history.state?.scroll
        if (typeof kept === 'number') window.scrollTo({ top: kept, behavior: 'instant' })
      } else if (target) {
        target.scrollIntoView({ behavior })
        if (how === 'link') focusHeading(target.matches('a, button') ? target : target.querySelector<HTMLElement>('h2, h3') ?? target)
      }
      else if (how !== 'load' && (!hash || !samePage)) window.scrollTo({ top: 0, behavior })
      if (how !== 'load' && !hash) focusHeading()
    })
    return () => window.cancelAnimationFrame(frame)
  }, [location])

  return location
}

/** What a # points at. A broken one, like #%, points at nothing instead of stopping the page. */
export function spotFor(hash: string) {
  try { return hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null }
  catch { return null }
}

/** Safari refuses more than 100 history changes in half a minute. Losing one is fine, losing the page isn't. */
export function rewriteHistory(state: unknown, href = '') {
  try { window.history.replaceState(state, '', href || undefined) } catch { /* not kept */ }
}

function normalizePath(pathname: string) {
  if (pathname.length > 1 && pathname.endsWith('/')) return pathname.slice(0, -1)
  return pathname
}

/** A link was followed, as opposed to Back or Forward. */
let followed = false

/** Tells a screen reader which page this is, without moving the page. */
function focusHeading(heading = document.querySelector<HTMLElement>('#main h1'), tries = 60) {
  if (!heading) {
    // The travel part is its own download, so its heading can come a moment later.
    if (tries && document.activeElement === document.body) setTimeout(() => focusHeading(undefined, tries - 1), 50)
    return
  }
  if (!heading.matches('a, button') && !heading.hasAttribute('tabindex')) heading.tabIndex = -1
  heading.focus({ preventScroll: true })
}

export function navigate(href: string) {
  const to = new URL(href, window.location.href), here = window.location
  // The page we're already on takes no second place in the history, so one Back is enough after a double click.
  if (normalizePath(to.pathname) === normalizePath(here.pathname) && to.search === here.search && to.hash === here.hash) {
    rewriteHistory({ ...window.history.state, scroll: undefined })
  } else {
    rewriteHistory({ ...window.history.state, scroll: window.scrollY })
    try { window.history.pushState({}, '', href) }
    catch { window.location.assign(href); return }
  }
  followed = true
  window.dispatchEvent(new PopStateEvent('popstate'))
}

type SiteLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string
  children: ReactNode
}

export function SiteLink({ href, children, onClick, ...props }: SiteLinkProps) {
  const external = /^https?:\/\//.test(href)

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event)
    if (
      event.defaultPrevented || external || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
    ) return

    event.preventDefault()
    navigate(href)
  }

  return <a href={href} onClick={handleClick} {...props}>{children}</a>
}
