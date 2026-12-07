import { cn } from '@/lib/utils'

/** Echo's mark: the emitter and its three arcs (echo/docs/public/echo-logo.svg). */
export function EchoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" aria-hidden className={cn('size-[22px] shrink-0', className)}>
      <circle cx="35" cy="50" r="7.5" fill="#008EFC" />
      <path d="M44 34.4a18 18 0 0 1 0 31.2" stroke="#008EFC" strokeWidth="7" strokeLinecap="round" />
      <path d="M50 24a30 30 0 0 1 0 52" stroke="#008EFC" strokeWidth="7" strokeLinecap="round" opacity=".62" />
      <path d="M56 13.6a42 42 0 0 1 0 72.8" stroke="#008EFC" strokeWidth="7" strokeLinecap="round" opacity=".3" />
    </svg>
  )
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5', className)}>
      <EchoMark />
      <span className="font-mono text-[17px] leading-none font-bold tracking-[-0.03em]">pack</span>
    </span>
  )
}
