import { useEffect, useRef, useState } from "react"
import type { Picture } from "./maps"

/**
 * The map's picture, smallest copy first, so there is a map to look at soon on a weak signal.
 * A sharper copy comes in once the map is on the screen and zoomed in far enough to need it. If it can't be fetched, the one on show stays.
 */
export function MapPicture({ pic, k }: { pic: Picture; /** how big the map is drawn, where 1 is its full size */ k: number }) {
  const img = useRef<HTMLImageElement>(null), [seen, setSeen] = useState(false)
  const steps = [...(pic.small ?? []), { w: pic.w, src: pic.src! }].sort((a, b) => a.w - b.w), [at, setAt] = useState(0)
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") { setSeen(true); return }
    const o = new IntersectionObserver(l => { if (l.some(e => e.isIntersecting)) { setSeen(true); o.disconnect() } }); o.observe(img.current!); return () => o.disconnect()
  }, [])
  // the relief is soft, so it still looks right when each of its dots covers a little more than one of the screen's
  const need = pic.w * k * Math.min(2, typeof devicePixelRatio === "number" ? devicePixelRatio : 1) * .6, fit = steps.findIndex(s => s.w >= need), want = fit < 0 ? steps.length - 1 : fit
  useEffect(() => {
    if (!seen || want <= at) return
    let on = true; const next = new Image(); next.onload = () => { if (on) setAt(want) }; next.src = steps[want].src
    return () => { on = false }
  }, [seen, want, at]) // eslint-disable-line react-hooks/exhaustive-deps
  return <img ref={img} src={steps[at].src} alt="" width={pic.w} height={pic.h} draggable={false} />
}
