import { useEffect, useRef, type RefObject } from "react"

/** Puts the keyboard and a screen reader where a link just led, without moving the page again. Skipped when the page has only just opened. */
export function focusOn(e: HTMLElement) {
  if ((navigator as { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive === false) return
  const to = e.matches("a, button") ? e : e.querySelector<HTMLElement>(e.id.startsWith("timeline-") ? "a, button" : "h2, h3, h4") ?? e
  if (!to.matches("a, button") && !to.hasAttribute("tabindex")) to.tabIndex = -1
  to.focus({ preventScroll: true })
}

/**
 * Pins join and split as the map moves, and cards close, so the thing that had the keyboard can vanish.
 * This puts it on the card that opened, or back on the pin it came from. It never pulls the keyboard in from outside the map.
 */
export function useKeepPlace(root: RefObject<HTMLElement | null>, card: string) {
  const last = useRef<{ el: HTMLElement; stops: string[] } | null>(null)
  useEffect(() => {
    const e = root.current!
    const into = (x: FocusEvent) => { const el = x.target as HTMLElement; last.current = { el, stops: el.dataset.stops?.split(" ") ?? last.current?.stops ?? [] } }
    const out = (x: FocusEvent) => { const el = x.target as HTMLElement; setTimeout(() => { if (el.isConnected && !e.contains(document.activeElement)) last.current = null }, 0) }
    e.addEventListener("focusin", into); e.addEventListener("focusout", out)
    return () => { e.removeEventListener("focusin", into); e.removeEventListener("focusout", out) }
  }, [root])
  useEffect(() => { const e = root.current!; if (card && last.current && (e.contains(document.activeElement) || !last.current.el.isConnected)) e.querySelector<HTMLElement>(".mt-card h3")?.focus({ preventScroll: true }) }, [card]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const l = last.current, now = document.activeElement
    if (!l || l.el.isConnected || (now && now !== document.body)) return
    const e = root.current!, pin = [...e.querySelectorAll<HTMLElement>("[data-stops]")].find(p => p.dataset.stops!.split(" ").some(s => l.stops.includes(s)))
    ;(e.querySelector<HTMLElement>(".mt-card h3") ?? pin ?? e).focus({ preventScroll: true })
  })
}

/** While the big map is open, nothing behind it can be reached */
export function useAlone(root: RefObject<HTMLElement | null>, on: boolean) {
  useEffect(() => {
    if (!on) return
    const off: Element[] = []
    for (let e: Element | null = root.current; e?.parentElement && e !== document.body; e = e.parentElement) for (const x of e.parentElement.children) if (x !== e && !x.hasAttribute("inert") && !x.matches("script, style, dialog")) { x.setAttribute("inert", ""); off.push(x) }
    return () => off.forEach(x => x.removeAttribute("inert"))
  }, [root, on])
}
