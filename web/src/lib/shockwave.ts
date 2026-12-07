// The shockwave field in 2D: a perspective floor of pins that a pulse from the emitter lifts as it
// passes, a port of echoc.dev's three.js hero. Colours come from the theme's --wave-* variables;
// the emitter's bloom is drawn only when --wave-glow is above zero (dark mode).

const V = 5.2 // how fast a front travels, floor units per second
const WID = 1.1 // how wide a front is
const LIFE = 6 // seconds a pulse lives
const FROZEN_AGE = 1.35 // the moment a reduced-motion frame shows
const KL = 8 // colour steps by height
const FL = 6 // fade steps by depth

type Rgb = [number, number, number]
const hexRgb = (h: string): Rgb => {
  const s = h.trim().replace('#', '')
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16)) as Rgb
}
const mix = (a: Rgb, b: Rgb, t: number): Rgb => a.map((v, i) => v + (b[i] - v) * t) as Rgb

interface Pulse {
  t: number
  x: number
  d: number
}

export interface FloorPoint {
  x: number
  d: number
}

export interface ShockwaveOptions {
  /** Seconds between pulses fired by themselves; 0 for none. */
  every?: number
  /** The far edge of the floor. */
  far?: number
  /** Roughly how many pins to draw. */
  pins?: number
  /** Where the emitter sits, in pixels of the host. */
  emitter: (s: Shockwave) => { x: number; y: number }
  /** Drawn on the floor before the fronts, every frame. */
  overlay?: (s: Shockwave, t: number) => void
  /** Called on every pulse. */
  onFire?: (s: Shockwave) => void
}

export class Shockwave {
  readonly ctx: CanvasRenderingContext2D
  readonly reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  W = 0
  H = 0
  dark = false
  brand: Rgb = [0, 142, 252]
  emit: FloorPoint = { x: 0, d: 6 }
  camY = 5
  dn = 2.2
  df = 18
  F = 1
  h0 = 0
  S = 0.5

  private o: Required<Omit<ShockwaveOptions, 'overlay' | 'onFire'>> & Pick<ShockwaveOptions, 'overlay' | 'onFire'>
  private cv: HTMLCanvasElement
  private glow = 0
  private table: string[] = []
  private xs = new Float32Array()
  private ds = new Float32Array()
  private ph = new Float32Array()
  private pulses: Pulse[] = []
  private flashAt = -99
  private lastFire = -99
  private raf = 0
  private visible = true
  private ro: ResizeObserver
  private io: IntersectionObserver
  private mo: MutationObserver
  private media = matchMedia('(prefers-color-scheme: dark)')
  private onScheme = () => this.recolour()

  constructor(
    private host: HTMLElement,
    o: ShockwaveOptions,
  ) {
    this.o = { every: 3.2, far: 18, pins: 3400, ...o }
    this.df = this.o.far
    this.cv = document.createElement('canvas')
    this.cv.setAttribute('aria-hidden', 'true')
    this.cv.className = 'pointer-events-none absolute inset-0 size-full'
    host.prepend(this.cv)
    this.ctx = this.cv.getContext('2d')!
    this.ro = new ResizeObserver(() => this.resize())
    this.ro.observe(host)
    this.io = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting
      this.kick()
    })
    this.io.observe(host)
    // the theme lives on <html data-theme>; the system scheme matters until it is written
    this.mo = new MutationObserver(() => this.recolour())
    this.mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    this.media.addEventListener('change', this.onScheme)
  }

  private now() {
    return performance.now() / 1000
  }

  destroy() {
    cancelAnimationFrame(this.raf)
    this.raf = 0
    this.ro.disconnect()
    this.io.disconnect()
    this.mo.disconnect()
    this.media.removeEventListener('change', this.onScheme)
    this.cv.remove()
  }

  private colours() {
    const cs = getComputedStyle(document.documentElement)
    this.dark = cs.colorScheme.includes('dark')
    const base = hexRgb(cs.getPropertyValue('--wave-base'))
    const mid = hexRgb(cs.getPropertyValue('--wave-mid'))
    const hot = hexRgb(cs.getPropertyValue('--wave-hot'))
    this.brand = mid
    this.glow = parseFloat(cs.getPropertyValue('--wave-glow')) || 0
    this.table = []
    for (let k = 0; k < KL; k++)
      for (let f = 0; f < FL; f++) {
        const kk = k / (KL - 1)
        let c = mix(base, mid, Math.min(1, kk * 1.6))
        c = mix(c, hot, Math.max(0, kk - 0.6) * 1.6)
        this.table.push(`rgba(${c.map(Math.round).join(',')},${(1 - (f / FL) * 0.92).toFixed(3)})`)
      }
  }

  private recolour() {
    this.colours()
    if (!this.raf) this.draw(this.reduce ? FROZEN_AGE : this.now())
  }

  resize() {
    const r = this.host.getBoundingClientRect()
    if (!r.width || !r.height) return
    this.W = r.width
    this.H = r.height
    const dpr = Math.min(devicePixelRatio || 1, 2)
    this.cv.width = Math.round(this.W * dpr)
    this.cv.height = Math.round(this.H * dpr)
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    this.build()
    this.colours()
    const e = this.o.emitter(this)
    this.emit = this.floorAt(e.x, e.y)
    if (!this.raf) this.draw(this.reduce ? FROZEN_AGE : this.now())
  }

  private build() {
    const { W, H, camY, dn, df } = this
    const top = H * 0.04
    const F = (H * 1.04 - top) / (camY * (1 / dn - 1 / df))
    const h0 = top - (camY * F) / df
    const S = Math.max(0.42, Math.sqrt((((W + 60) / F) * (df * df - dn * dn)) / (2 * this.o.pins)))
    Object.assign(this, { F, h0, S })
    const xs: number[] = []
    const ds: number[] = []
    const ph: number[] = []
    for (let d = df; d >= dn; d -= S) {
      const half = ((W / 2 + 30) * d) / F
      for (let k = Math.ceil(-half / S); k <= Math.floor(half / S); k++) {
        xs.push(k * S)
        ds.push(d)
        ph.push(Math.random() * 6.283)
      }
    }
    this.xs = Float32Array.from(xs)
    this.ds = Float32Array.from(ds)
    this.ph = Float32Array.from(ph)
  }

  /** Screen x of a floor point. */
  sx(x: number, d: number) {
    return this.W / 2 + (x * this.F) / d
  }

  /** Screen y of a point `y` above the floor at depth `d`. */
  sy(y: number, d: number) {
    return this.h0 + ((this.camY - y) * this.F) / d
  }

  /** The floor point under a pixel of the host. */
  floorAt(px: number, py: number): FloorPoint {
    const d = Math.min(this.df, Math.max(this.dn, (this.camY * this.F) / Math.max(1, py - this.h0)))
    return { x: ((px - this.W / 2) * d) / this.F, d }
  }

  /** Adds a ring of radius `R` around the emitter to the current path, between two angles. */
  ring(R: number, a0 = 0, a1 = 6.2832, y = 0.02) {
    const c = this.ctx
    let on = false
    for (let s = 0; s <= 96; s++) {
      const a = a0 + ((a1 - a0) * s) / 96
      const wx = this.emit.x + R * Math.cos(a)
      const wd = this.emit.d + R * Math.sin(a)
      if (wd < 0.6 || wd > this.df) {
        on = false
        continue
      }
      const X = this.sx(wx, wd)
      const Y = this.sy(y, wd)
      if (on) c.lineTo(X, Y)
      else c.moveTo(X, Y)
      on = true
    }
  }

  fire() {
    const t = this.now()
    this.pulses.push({ t, x: this.emit.x, d: this.emit.d })
    this.flashAt = t
    this.lastFire = t
    if (this.pulses.length > 8) this.pulses.shift()
    this.o.onFire?.(this)
    if (this.reduce) {
      this.draw(t + FROZEN_AGE)
      return
    }
    this.kick()
  }

  private kick() {
    if (this.reduce || !this.visible || this.raf) return
    const loop = () => {
      const t = this.now()
      if (this.o.every && t - this.lastFire > this.o.every) this.fire()
      this.draw(t)
      this.raf = this.visible ? requestAnimationFrame(loop) : 0
    }
    this.raf = requestAnimationFrame(loop)
  }

  start() {
    if (this.reduce) {
      this.pulses = [{ t: 0, x: this.emit.x, d: this.emit.d }]
      this.o.onFire?.(this)
      this.draw(FROZEN_AGE)
      return
    }
    this.fire()
  }

  private draw(t: number) {
    const { ctx, W, H, xs, ds, ph, dn, df, table } = this
    if (!W || !table.length) return
    ctx.clearRect(0, 0, W, H)
    this.pulses = this.pulses.filter((p) => t - p.t < LIFE)
    const fronts = this.pulses.map((p) => ({ R: V * (t - p.t), x: p.x, d: p.d, fade: Math.max(0, 1 - (t - p.t) / LIFE) }))
    const paths = Array.from({ length: KL * FL }, () => new Path2D())
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i]
      const d = ds[i]
      let h = 0
      for (const f of fronts) {
        const r = Math.hypot(x - f.x, d - f.d)
        const dd = r - f.R
        if (dd > -3 && dd < 3) h += Math.exp(-(dd * dd) / WID) * Math.exp(-r * 0.1) * f.fade
      }
      const y = 0.04 + h * 1.5 + (this.reduce ? 0 : 0.025 * Math.sin(t * 0.8 + ph[i]))
      const px = this.sx(x, d)
      const y0 = this.sy(0, d)
      const y1 = this.sy(y, d)
      const w = Math.max(1, (0.09 * this.F) / d)
      const k = Math.min(KL - 1, Math.round(Math.min(1, h * 1.35) * (KL - 1)))
      const f = Math.min(FL - 1, Math.floor(((d - dn) / (df - dn)) * FL))
      paths[k * FL + f].rect(px - w / 2, y1, w, Math.max(w, y0 - y1))
    }
    paths.forEach((p, i) => {
      ctx.fillStyle = table[i]
      ctx.fill(p)
    })
    ctx.save()
    if (this.dark) ctx.globalCompositeOperation = 'lighter'
    const [br, bg, bb] = this.brand
    this.o.overlay?.(this, t)
    for (const f of fronts) {
      const a = Math.max(0, 0.9 - (f.R / V) * 0.32)
      if (a <= 0 || f.R < 0.05) continue
      ctx.beginPath()
      this.ring(f.R, Math.PI / 6, (Math.PI * 5) / 6, 0.06)
      ctx.strokeStyle = `rgba(${br},${bg},${bb},${a})`
      ctx.lineWidth = 1.5
      ctx.stroke()
    }
    const fl = Math.exp(-(t - this.flashAt) * 3.2)
    const ex = this.sx(this.emit.x, this.emit.d)
    const ey = this.sy(0.02, this.emit.d)
    if (this.glow > 0) {
      const R = 56 * (1 + 0.5 * fl)
      const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, R)
      g.addColorStop(0, `rgba(${br},${bg},${bb},${this.glow})`)
      g.addColorStop(0.25, `rgba(${br},${bg},${bb},${this.glow * 0.35})`)
      g.addColorStop(1, `rgba(${br},${bg},${bb},0)`)
      ctx.fillStyle = g
      ctx.fillRect(ex - R, ey - R, 2 * R, 2 * R)
    }
    ctx.beginPath()
    ctx.arc(ex, ey, 4 * (1 + 0.9 * fl), 0, 6.283)
    ctx.fillStyle = this.dark ? '#dff2ff' : `rgb(${br},${bg},${bb})`
    ctx.fill()
    ctx.restore()
  }
}

/** Range rings, spokes and a turning sweep on the floor around the emitter. */
export function sonarOverlay(): (s: Shockwave, t: number) => void {
  const sweep0 = performance.now() / 1000
  return (s, t) => {
    const c = s.ctx
    const [r, g, b] = s.brand
    const a = s.dark ? 1 : 0.8
    const O: [number, number] = [s.sx(s.emit.x, s.emit.d), s.sy(0.02, s.emit.d)]
    const to = (an: number): [number, number] => {
      const wx = s.emit.x + 12 * Math.cos(an)
      const wd = Math.min(s.df, s.emit.d + 12 * Math.sin(an))
      return [s.sx(wx, wd), s.sy(0.02, wd)]
    }
    c.lineWidth = 1
    c.setLineDash([3, 5])
    for (let R = 2; R <= 12; R += 2) {
      c.beginPath()
      s.ring(R)
      c.strokeStyle = `rgba(${r},${g},${b},${0.22 * a})`
      c.stroke()
    }
    c.setLineDash([])
    for (let k = 0; k < 12; k++) {
      const an = (k * Math.PI) / 6
      if (Math.sin(an) < -0.15) continue
      c.beginPath()
      c.moveTo(...O)
      c.lineTo(...to(an))
      c.strokeStyle = `rgba(${r},${g},${b},${0.08 * a})`
      c.stroke()
    }
    const sw = (s.reduce ? 0.9 : (t - sweep0) * 0.7) % 6.2832
    for (let j = 0; j < 18; j++) {
      const an = sw - j * 0.022
      if (Math.sin(an) < -0.15) continue
      c.beginPath()
      c.moveTo(...O)
      c.lineTo(...to(an))
      c.strokeStyle = `rgba(${r},${g},${b},${(0.5 - j * 0.027) * a})`
      c.lineWidth = j ? 1 : 1.5
      c.stroke()
    }
  }
}
