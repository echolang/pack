import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** A page title in mono behind a blue prompt, sentence case, with a cyan eyebrow above it. */
export function PageHeader({ eyebrow, title, children, actions, className }: { eyebrow?: ReactNode; title: ReactNode; children?: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className="min-w-0">
        {eyebrow && <div className="lbl mb-2.5 text-cyan">[ {eyebrow} ]</div>}
        <h1 className="prompt font-mono text-[26px] leading-[1.1] font-medium tracking-[-0.04em] sm:text-[30px]">{title}</h1>
        {children && <div className="mt-2 text-[14px] text-muted-foreground">{children}</div>}
      </div>
      {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
    </div>
  )
}
