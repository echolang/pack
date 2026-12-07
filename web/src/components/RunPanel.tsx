import { useEffect, useRef } from 'react'
import { Badge } from '@/components/ui/badge'
import { ErrorNote } from './States'
import { ago, plural } from '@/lib/format'
import { useRun } from '@/lib/queries'
import type { Run, RunStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

const tone: Record<RunStatus, 'default' | 'signal' | 'positive' | 'negative'> = {
  queued: 'default',
  running: 'signal',
  done: 'positive',
  failed: 'negative',
}

export function RunStatusBadge({ status }: { status: RunStatus }) {
  return (
    <Badge variant={tone[status]}>
      <span
        className={cn('size-1.5 rounded-full bg-current', (status === 'queued' || status === 'running') && 'pulse-dot')}
      />
      {status}
    </Badge>
  )
}

export function RunLog({ log, className }: { log: string; className?: string }) {
  return (
    <pre
      className={cn(
        'max-h-72 overflow-auto rounded-sm bg-terminal px-3 py-2.5 font-mono text-[12.5px] leading-relaxed text-terminal-foreground/90',
        className,
      )}
    >
      {log.trim() || 'No output.'}
    </pre>
  )
}

export function RunSummary({ run }: { run: Run }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px]">
      <RunStatusBadge status={run.status} />
      <span className="font-mono text-[13px] text-muted-foreground">#{run.id}</span>
      <span className="text-muted-foreground">{run.trigger}</span>
      {run.tag && <span className="font-mono text-[13px]">{run.tag}</span>}
      {run.status === 'done' && <span className="text-muted-foreground">{plural(run.added, 'new version')}</span>}
      <span className="text-faint">{ago(run.finished_at ?? run.created_at)}</span>
    </div>
  )
}

/** Follows one import run until it is done or failed, then calls `onFinish` once. */
export function RunPanel({ id, onFinish, className }: { id: number; onFinish?: (run: Run) => void; className?: string }) {
  const run = useRun(id)
  const reported = useRef(false)
  const status = run.data?.status

  useEffect(() => {
    if (!run.data || reported.current) return
    if (status === 'done' || status === 'failed') {
      reported.current = true
      onFinish?.(run.data)
    }
  }, [status, run.data, onFinish])

  return (
    <div className={cn('frame p-3', className)} aria-live="polite">
      {run.isPending && <p className="text-[13px] text-muted-foreground">Starting import…</p>}
      {run.isError && <ErrorNote error={run.error} />}
      {run.data && (
        <>
          <RunSummary run={run.data} />
          {status === 'queued' || status === 'running' ? (
            <p className="mt-2 text-[13px] text-muted-foreground">
              Reading tags from GitHub and hashing archives. This page updates by itself.
            </p>
          ) : (
            <RunLog log={run.data.log} className="mt-3" />
          )}
        </>
      )}
    </div>
  )
}
