import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** A panel with blue L corners. */
export function Frame({ className, children, as: Tag = 'section', ...rest }: { className?: string; children: ReactNode; as?: 'section' | 'div' | 'figure' | 'aside' } & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={cn('frame min-w-0', className)} {...rest}>
      {children}
    </Tag>
  )
}

/** A panel's head: a cyan index, the title, a dashed rule and a note on the right. */
export function PanelHead({ index, title, note, className, children }: { index?: string; title: ReactNode; note?: ReactNode; className?: string; children?: ReactNode }) {
  return (
    <div className={cn('lbl flex h-[30px] items-center gap-2 border-b border-border px-3 text-muted-foreground', className)}>
      {index && <span className="text-cyan">[{index}]</span>}
      <h2 className="shrink-0">{title}</h2>
      <span aria-hidden className="dash-rule" />
      {note !== undefined && <span className="shrink-0">{note}</span>}
      {children}
    </div>
  )
}
