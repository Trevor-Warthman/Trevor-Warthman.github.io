import { useEffect, useRef, useState } from 'react'
import { SiteLink } from '../../../router'
import large from './globe-4096.webp'
import small from './globe-2048.webp'
import poster from './globe-poster.webp'

type Pin = { id: string; name: string; href: string; at: [number, number] }
const rad = Math.PI / 180, still: [number, number] = [-150, 16]
/** where a place sits on a globe turned to `c`: x and y from -1 to 1, z above 0 is the near side */
export function onGlobe([lon, lat]: [number, number], c: [number, number]): [number, number, number] {
  const d = (lon - c[0]) * rad, p = lat * rad, q = c[1] * rad
  return [Math.cos(p) * Math.sin(d), Math.cos(q) * Math.sin(p) - Math.sin(q) * Math.cos(p) * Math.cos(d), Math.sin(q) * Math.sin(p) + Math.cos(q) * Math.cos(p) * Math.cos(d)]
}
const vert = 'attribute vec2 a;varying vec2 p;void main(){p=a;gl_Position=vec4(a,0.,1.);}'
const frag = `precision highp float;varying vec2 p;uniform sampler2D t;uniform vec2 c;uniform float s;
void main(){float r=dot(p,p);if(r>1.){gl_FragColor=vec4(0.);return;}float z=sqrt(1.-r),y=p.y*cos(c.y)+z*sin(c.y),w=-p.y*sin(c.y)+z*cos(c.y);
vec2 u=vec2(fract((c.x+atan(p.x,w))/6.2831853+.5),.5-asin(clamp(y,-1.,1.))/3.14159265);
vec3 o=texture2D(t,u).rgb*(.42+.58*clamp(-.35*p.x+.45*p.y+.82*z,0.,1.))*1.25+vec3(.235,.33,.36)*pow(1.-z,3.)*.9;float k=clamp((1.-sqrt(r))*s,0.,1.);gl_FragColor=vec4(o*k,k);}`

/**
 * A globe with a pin for each trip, and the way into them. It turns to the pin you point at, and you can turn it yourself.
 * Pins on the far side can't be seen or pressed, but Tab still reaches them and brings them round.
 * Without 3D support it stays a picture.
 */
export function Globe({ pins, on, onHover, onFlat }: { pins: Pin[]; on: string; onHover: (id: string) => void; /** this browser has no 3D, so the globe can't turn */ onFlat?: () => void }) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null)
  /* a phone can take the drawing away while another app is open. It starts over when it's given back */
  const [again, setAgain] = useState(0)
  const state = useRef({ c: [...still] as [number, number], goal: [...still] as [number, number], frame: 0, ready: false, draw: () => {}, load: () => {} })
  /* trips close together, like Ohio and Virginia, are nudged apart just enough that each square can be seen and pressed */
  const place = () => {
    const size = box.current?.clientWidth || 600, half = size / 2, gap = 34 / half
    const spots = pins.map((pin) => { const [x, y, z] = onGlobe(pin.at, state.current.c); return { pin, x, y, near: z > .06 } }), near = spots.filter((spot) => spot.near)
    for (let turn = 0; turn < 24; turn++) near.forEach((a, i) => near.slice(i + 1).forEach((b) => {
      const dx = b.x - a.x, dy = b.y - a.y, far = Math.hypot(dx, dy)
      if (far >= gap) return
      const push = (gap - far) / 2, ux = far > .001 ? dx / far : 1, uy = far > .001 ? dy / far : 0
      a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push
    }))
    for (const { pin, x, y, near: is } of spots) {
      const el = box.current?.querySelector<HTMLElement>(`[data-pin="${pin.id}"]`)
      if (!el) continue
      el.style.left = `${50 + x * 50}%`; el.style.top = `${50 - y * 50}%`; el.classList.toggle('is-far', !is)
      /* a square never reaches over its neighbor's, and its name goes where it covers no other square */
      const others = near.filter((spot) => spot.pin !== pin).map((spot) => [(spot.x - x) * half, (y - spot.y) * half])
      el.style.setProperty('--hit', `${Math.round(Math.max(26, Math.min(48, ...others.map(([dx, dy]) => Math.hypot(dx, dy)))))}px`)
      const wide = (el.lastElementChild as HTMLElement).offsetWidth || 110, left = half + x * half + Math.min(0, (window.innerWidth - size) / 2), room = Math.min(size, window.innerWidth)
      const sides: [string, number, number, number, number][] = [['', 18, 18 + wide, -24, 24], ['at-left', -18 - wide, -18, -24, 24], ['at-top', -wide / 2, wide / 2, -78, -32], ['at-under', -wide / 2, wide / 2, 32, 78]]
      for (const far of [30, 60, 90]) sides.push(['at-top', -wide / 2, wide / 2, -78 - far, -32 - far], ['at-under', -wide / 2, wide / 2, 32 + far, 78 + far], ['', 18 + far, 18 + far + wide, -24, 24], ['at-left', -18 - far - wide, -18 - far, -24, 24])
      const free = sides.find(([, a, b, c, d]) => left + a > 4 && left + b < room - 4 && !others.some(([dx, dy]) => dx > a - 10 && dx < b + 10 && dy > c - 6 && dy < d + 6)) ?? sides.find(([, a, b]) => left + a > 4 && left + b < room - 4) ?? sides[left > room * .6 ? 1 : 0]
      for (const [side] of sides) if (side) el.classList.toggle(side, side === free[0])
      el.style.setProperty('--off', `${free[0] === 'at-top' ? -32 - free[4] : free[0] === 'at-under' ? free[3] - 32 : free[0] ? -18 - free[2] : free[1] - 18}px`)
    }
  }
  /* until the globe itself is drawn, the picture and its pins stay as they are */
  const run = () => {
    const s = state.current
    if (!s.ready) return
    cancelAnimationFrame(s.frame)
    const step = () => {
      const dx = ((s.goal[0] - s.c[0] + 540) % 360) - 180, dy = s.goal[1] - s.c[1]
      const done = Math.abs(dx) + Math.abs(dy) < .05
      s.c = done ? [...s.goal] : [s.c[0] + dx * .09, s.c[1] + dy * .09]
      s.draw(); place()
      if (!done) s.frame = requestAnimationFrame(step)
    }
    step()
  }
  useEffect(() => {
    const el = canvas.current!, gl = el.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false })
    if (!gl) { place(); onFlat?.(); return }
    const make = (type: number, source: string) => { const shader = gl.createShader(type)!; gl.shaderSource(shader, source); gl.compileShader(shader); return shader }
    const program = gl.createProgram()!
    gl.attachShader(program, make(gl.VERTEX_SHADER, vert)); gl.attachShader(program, make(gl.FRAGMENT_SHADER, frag)); gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { place(); onFlat?.(); return }
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const a = gl.getAttribLocation(program, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0)
    const at = gl.getUniformLocation(program, 'c'), edge = gl.getUniformLocation(program, 's')
    const s = state.current
    s.draw = () => { if (!s.ready) return; gl.viewport(0, 0, el.width, el.height); gl.uniform2f(at, s.c[0] * rad, s.c[1] * rad); gl.uniform1f(edge, el.width / 2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
    const picture = new Image()
    picture.onload = () => {
      try { gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture) } catch { return }
      for (const [key, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, key, value)
      s.ready = true; s.draw(); el.dataset.ready = 'true'; run()
    }
    /* the picture is already a globe, so the one that turns waits until the rest of the page is in. With data saving on, or hardly any signal, it waits until someone wants to turn it */
    s.load = () => { if (!picture.src) picture.src = gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 4096 && window.innerWidth > 700 ? large : small }
    const net = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection, soon = () => s.load(), ball = box.current!
    if (net?.saveData || /2g/.test(net?.effectiveType ?? '')) ball.addEventListener('pointerdown', soon, { once: true })
    else if (document.readyState === 'complete') soon()
    else window.addEventListener('load', soon, { once: true })
    const size = () => { const n = Math.min(2000, Math.round(el.clientWidth * Math.min(2, window.devicePixelRatio || 1))); if (n && n !== el.width) { el.width = el.height = n; s.draw() } }
    const watch = new ResizeObserver(size); watch.observe(el); size()
    const lost = (event: Event) => { event.preventDefault(); s.ready = false; delete el.dataset.ready; s.c = [...still]; place() }
    const found = () => setAgain((n) => n + 1)
    el.addEventListener('webglcontextlost', lost); el.addEventListener('webglcontextrestored', found)
    return () => { window.removeEventListener('load', soon); ball.removeEventListener('pointerdown', soon); s.load = () => {}; s.ready = false; cancelAnimationFrame(s.frame); watch.disconnect(); el.removeEventListener('webglcontextlost', lost); el.removeEventListener('webglcontextrestored', found) }
  }, [again]) // eslint-disable-line react-hooks/exhaustive-deps
  /* turn to the trip that's lit, keeping it a little left of the middle so its name has room */
  const first = useRef(on)
  useEffect(() => {
    const pin = pins.find((x) => x.id === on)
    if (!pin) return
    if (on !== first.current) state.current.load()
    state.current.goal = pin.id === 'maui' ? [...still] : [pin.at[0] + 10, Math.max(-35, Math.min(45, pin.at[1] - 6))]
    if (state.current.ready && window.matchMedia('(prefers-reduced-motion: reduce)').matches) state.current.c = [...state.current.goal]
    run()
  }, [on, pins]) // eslint-disable-line react-hooks/exhaustive-deps
  /* a drag turns it by as much as the pointer moved across it */
  /* on a touch screen the first tap on another pin shows its name, the next one opens it */
  const touched = useRef(false)
  const drag = useRef<{ x: number; y: number; c: [number, number] } | null>(null)
  return (
    <div className="hx-ball" ref={box}
      onPointerDown={(event) => { if (event.button || !state.current.ready || (event.target as Element).closest('a')) return; drag.current = { x: event.clientX, y: event.clientY, c: [...state.current.c] }; event.currentTarget.setPointerCapture(event.pointerId) }}
      onPointerMove={(event) => { const d = drag.current; if (!d) return; const k = 114 / (box.current!.clientWidth / 2) / 2; state.current.goal = [d.c[0] - (event.clientX - d.x) * k, Math.max(-75, Math.min(75, d.c[1] + (event.pointerType === 'touch' ? 0 : (event.clientY - d.y) * k)))]; state.current.c = [...state.current.goal]; run() }}
      onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }}>
      <img src={poster} alt="" draggable={false} /><canvas ref={canvas} aria-hidden="true" />
      <nav aria-label="Trips"><ul>{pins.map((pin) => {
        const [x, y, z] = onGlobe(pin.at, still)
        return <li key={pin.id}><SiteLink href={pin.href} data-pin={pin.id} aria-label={`${pin.name}, open the trip`} draggable={false} className={`${pin.id === on ? 'is-on' : ''}${z > .06 ? '' : ' is-far'}`} style={{ left: `${50 + x * 50}%`, top: `${50 - y * 50}%` }}
          onPointerDown={(event) => { touched.current = event.pointerType !== 'mouse' && pin.id !== on }}
          onClick={(event) => { if (touched.current) { touched.current = false; event.preventDefault(); onHover(pin.id) } }}
          onPointerEnter={(event) => { if (event.pointerType === 'mouse') onHover(pin.id) }} onFocus={() => { if (!touched.current) onHover(pin.id) }}><i /><b>{pin.name}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></b></SiteLink></li>
      })}</ul></nav>
    </div>
  )
}
