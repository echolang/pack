import type { ReactNode } from 'react'
import { WarningCircleIcon } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { ApiError } from '@/lib/api'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export function EmptyState({ icon, title, children, className }: { icon?: ReactNode; title: string; children?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center rounded-sm border border-dashed border-input px-6 py-10 text-center', className)}>
      {icon && <div className="mb-2.5 text-faint [&_svg]:size-6">{icon}</div>}
      <p className="font-medium">{title}</p>
      {children && <div className="mt-1 text-[13px] text-muted-foreground">{children}</div>}
    </div>
  )
}

export function problemText(error: unknown): { title: string; detail: string; fields: { field: string; message: string }[] } {
  if (error instanceof ApiError) {
    const p = error.problem
    let detail = p.detail ?? ''
    if (!detail && p.status === 403) detail = 'You need push access to this repository on GitHub.'
    if (!detail && p.status === 429) detail = 'Too many requests. Wait a minute and try again.'
    if (!detail && p.status >= 500) detail = 'Something went wrong on the server. Try again in a moment.'
    return { title: p.title, detail, fields: p.errors ?? [] }
  }
  return { title: 'Something went wrong', detail: error instanceof Error ? error.message : '', fields: [] }
}

/** An API error as an error toast: the problem's title and its detail. */
export function toastProblem(error: unknown) {
  const p = problemText(error)
  toast.error(p.title, { description: p.detail })
}

/** An API error in a tinted box: the problem's title, its detail and its field errors. */
export function ErrorNote({ error, className, action }: { error: unknown; className?: string; action?: ReactNode }) {
  const { title, detail, fields } = problemText(error)
  return (
    <div role="alert" className={cn('flex gap-2.5 rounded-sm border border-negative/25 bg-negative-soft px-3 py-2.5 text-[13px] text-negative-ink', className)}>
      <WarningCircleIcon weight="fill" className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{title}</p>
        {detail && <p className="mt-0.5 break-words opacity-90">{detail}</p>}
        {fields.length > 0 && (
          <ul className="mt-1.5 list-disc pl-4 opacity-90">
            {fields.map((f) => (
              <li key={f.field + f.message}>
                <span className="font-mono text-[12.5px]">{f.field}</span>: {f.message}
              </li>
            ))}
          </ul>
        )}
        {action && <div className="mt-2.5">{action}</div>}
      </div>
    </div>
  )
}

export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="px-3 py-1" aria-busy aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="py-2">
          <Skeleton className="h-3.5 w-48" />
          <Skeleton className="mt-1.5 h-3 w-full max-w-md" />
        </div>
      ))}
    </div>
  )
}
