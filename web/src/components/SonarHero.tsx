import { useEffect, useRef, type ReactNode } from 'react'
import { Shockwave, sonarOverlay } from '@/lib/shockwave'

// what pack pins for echopack/calendar 0.1.2: the hashes epm locked for it
const PINS: [string, string][] = [
  ['rev', 'b2ef806e2572…'],
  ['archive', '8e4946be691c…'],
  ['tree', 'f4cceef46e39…'],
]
const HEX = '0123456789abcdef'

/**
 * The home page's instrument: the shockwave field with range rings and a sweep around the
 * emitter, a crosshair that reads floor coordinates, and a manifest whose pinned hashes decode
 * each time a wave verifies them. Click the empty floor to fire a wave.
 */
export function SonarHero({ children }: { children: ReactNode }) {
  const hero = useRef<HTMLElement>(null)
  const figure = useRef<HTMLElement>(null)
  const pinsBox = useRef<HTMLDivElement>(null)
  const scan = useRef<HTMLElement>(null)
  const verified = useRef<HTMLElement>(null)
  const xv = useRef<HTMLElement>(null)
  const xh = useRef<HTMLElement>(null)
  const readout = useRef<HTMLDivElement>(null)
  const wave = useRef<Shockwave | null>(null)

  useEffect(() => {
    const host = hero.current!
    const fig = figure.current!
    const box = pinsBox.current!
    const pins = [...box.querySelectorAll<HTMLElement>('[data-v]')]
    const timers: number[] = []
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches

    // each wave verifies the pins: a scan passes, the hashes decode one by one
    const decode = () => {
      timers.forEach(clearInterval)
      timers.length = 0
      box.dataset.verified = 'false'
      verified.current!.textContent = '0/3'
      if (reduce) {
        pins.forEach((el) => (el.textContent = el.dataset.v!))
        verified.current!.textContent = '3/3'
        box.dataset.verified = 'true'
        return
      }
      const s = scan.current!
      s.classList.remove('go')
      void s.offsetWidth
      s.classList.add('go')
      pins.forEach((el, n) => {
        const v = el.dataset.v!
        let f = 0
        el.dataset.scrambling = 'true'
        const id = window.setInterval(() => {
          f++
          const lock = Math.floor(f / 1.6) - n * 3
          el.textContent = [...v].map((c, i) => (i < lock || c === '…' ? c : HEX[(Math.random() * 16) | 0])).join('')
          if (lock >= v.length) {
            clearInterval(id)
            el.textContent = v
            el.dataset.scrambling = 'false'
            verified.current!.textContent = `${n + 1}/3`
            if (n === pins.length - 1) box.dataset.verified = 'true'
          }
        }, 28)
        timers.push(id)
      })
    }

    const w = new Shockwave(host, {
      emitter: (s) => {
        const hr = host.getBoundingClientRect()
        const fr = fig.getBoundingClientRect()
        // the figure is hidden on narrow screens: the emitter sits right of centre then
        if (!fr.width) return { x: hr.width * 0.72, y: s.H - 40 }
        return { x: fr.left - hr.left + fr.width / 2, y: Math.min(s.H - 22, fr.bottom - hr.top + 36) }
      },
      overlay: sonarOverlay(),
      onFire: decode,
    })
    wave.current = w
    w.resize()
    w.start()

    return () => {
      timers.forEach(clearInterval)
      w.destroy()
      wave.current = null
    }
  }, [])

  // the crosshair reads the floor relative to the emitter
  const onMove = (e: React.MouseEvent) => {
    const w = wave.current
    if (!w || !hero.current) return
    const hr = hero.current.getBoundingClientRect()
    const x = e.clientX - hr.left
    const y = e.clientY - hr.top
    xv.current!.style.left = `${x}px`
    xh.current!.style.top = `${y}px`
    const p = w.floorAt(x, y)
    const dx = p.x - w.emit.x
    const dz = p.d - w.emit.d
    const [bx, bz, br] = readout.current!.querySelectorAll('b')
    bx.textContent = (dx >= 0 ? '+' : '') + dx.toFixed(2)
    bz.textContent = dz.toFixed(2).padStart(5, '0')
    br.textContent = Math.hypot(dx, dz).toFixed(2).padStart(5, '0')
  }

  const onClick = (e: React.MouseEvent) => {
    if (!(e.target as HTMLElement).closest('a,button,input,label,form,figure')) wave.current?.fire()
  }

  return (
    <section
      ref={hero}
      onMouseMove={onMove}
      onClick={onClick}
      className="group/hero relative isolate grid cursor-crosshair items-center gap-11 overflow-hidden border-b border-border px-4 pt-12 pb-20 sm:px-6 sm:pt-[52px] sm:pb-24 lg:grid-cols-[minmax(0,1fr)_340px]"
    >
      <div aria-hidden className="hero-grid pointer-events-none absolute inset-0 -z-[1]" />
      <div aria-hidden className="hero-veil pointer-events-none absolute inset-0 z-[1]" />
      <i ref={xv} aria-hidden className="pointer-events-none absolute inset-y-0 z-[1] w-px bg-hud opacity-0 transition-opacity duration-150 group-hover/hero:opacity-100 pointer-coarse:hidden" />
      <i ref={xh} aria-hidden className="pointer-events-none absolute inset-x-0 z-[1] h-px bg-hud opacity-0 transition-opacity duration-150 group-hover/hero:opacity-100 pointer-coarse:hidden" />
      <div ref={readout} aria-hidden className="lbl absolute top-3.5 right-4 z-[2] flex gap-3.5 text-faint max-md:hidden sm:right-6 pointer-coarse:hidden">
        <span>
          X <b className="font-medium text-cyan tabular-nums">+0.00</b>
        </span>
        <span>
          Z <b className="font-medium text-cyan tabular-nums">00.00</b>
        </span>
        <span>
          R <b className="font-medium text-cyan tabular-nums">00.00</b>
        </span>
      </div>

      <div className="relative z-[2] min-w-0 cursor-auto">{children}</div>

      <figure
        ref={figure}
        aria-hidden
        className="frame relative z-[2] m-0 hidden cursor-auto overflow-hidden bg-[color-mix(in_srgb,var(--card)_90%,transparent)] backdrop-blur-[3px] lg:block"
      >
        <i ref={scan} className="scan" />
        <div className="lbl flex h-7 items-center gap-2 border-b border-border px-2.5 text-muted-foreground">
          Manifest ▸ module.eco
        </div>
        <pre className="m-0 px-3 py-3 font-mono text-[13px] leading-[1.7]">
          <span className="text-faint">{'// what your project asks for'}</span>
          {'\n'}
          <span className="text-muted-foreground">#[requires: </span>
          <span className="text-link">"echopack/calendar"</span>
          <span className="text-muted-foreground">{' {'}</span>
          {'\n    '}
          <span className="text-muted-foreground">version: </span>
          <span className="text-positive-ink dark:text-positive">"^0.1.2"</span>
          {'\n'}
          <span className="text-muted-foreground">{'}]'}</span>
        </pre>
        <div ref={pinsBox} data-verified="false" className="group/pins border-t border-dashed border-input px-3 py-2.5 font-mono text-[12.5px] leading-[1.9]">
          {PINS.map(([k, h]) => (
            <div key={k} className="flex gap-2.5">
              <span className="w-[54px] text-muted-foreground">{k}</span>
              <span data-v={h} className="text-faint data-[scrambling=true]:text-cyan">
                {h}
              </span>
              <span className="ml-auto text-link opacity-0 transition-opacity duration-300 group-data-[verified=true]/pins:opacity-100">✓</span>
            </div>
          ))}
        </div>
        <div className="lbl flex h-[26px] items-center justify-between border-t border-border px-2.5 text-faint">
          <span>pinned 0.1.2</span>
          <span>
            verified{' '}
            <b ref={verified} className="font-medium text-cyan">
              0/3
            </b>
          </span>
        </div>
      </figure>
    </section>
  )
}
