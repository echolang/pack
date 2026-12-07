import { Fragment, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { CopyButton, copyText } from './CopyButton'
import { cn } from '@/lib/utils'

/** The text Copy key on a terminal strip; it says Copied for a moment. */
function CopyKey({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  return (
    <button
      type="button"
      aria-label={done ? 'Copied' : label}
      onClick={async () => {
        if (await copyText(text)) {
          setDone(true)
          window.clearTimeout(timer.current)
          timer.current = window.setTimeout(() => setDone(false), 1400)
        } else {
          toast.error('Could not copy. Select the text and copy it by hand.')
        }
      }}
      className="ticks relative h-5 shrink-0 self-start rounded-xs bg-white/10 px-[7px] font-sans text-[11px] font-medium text-terminal-foreground transition-colors duration-75 outline-none [--tick-len:3px] hover:bg-brand hover:text-white focus-visible:shadow-[var(--focus)] dark:bg-white/8"
    >
      {done ? 'Copied' : 'Copy'}
    </button>
  )
}

/** A one-line shell command on a terminal strip, with a Copy key. */
export function Command({ command, wrap = false, className }: { command: string; wrap?: boolean; className?: string }) {
  return (
    <div
      className={cn(
        'flex min-h-[26px] min-w-0 items-center gap-2 rounded-sm border border-border bg-terminal py-[2px] pr-[3px] pl-[9px] font-mono text-[13px] text-terminal-foreground',
        className,
      )}
    >
      <span aria-hidden className={cn('font-medium text-terminal-prompt select-none', wrap && 'self-start leading-5')}>$</span>
      <code className={cn('min-w-0 flex-1 leading-5', wrap ? 'break-words whitespace-normal' : 'overflow-x-auto whitespace-nowrap [scrollbar-width:none]')}>
        {wrap
          ? command.split('/').map((part, i) => (
              <Fragment key={i}>
                {i > 0 && (
                  <>
                    /<wbr />
                  </>
                )}
                {part}
              </Fragment>
            ))
          : command}
      </code>
      <CopyKey text={command} label="Copy command" />
    </div>
  )
}

/** A multi-line code block with a title bar and a copy button. */
export function CodeBlock({ code, title, className }: { code: string; title?: string; className?: string }) {
  return (
    <div className={cn('min-w-0 overflow-hidden rounded-sm border border-border bg-code', className)}>
      <div className="flex h-7 items-center justify-between border-b border-border pr-0.5 pl-2.5">
        <span className="lbl text-muted-foreground">{title}</span>
        <CopyButton text={code} />
      </div>
      <pre className="overflow-x-auto px-3 py-2.5 font-mono text-[13px] leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  )
}

/** A hash cut to its first characters, the full value on hover and in the copy. */
export function Hash({ value, label, length = 12 }: { value: string; label: string; length?: number }) {
  if (!value) return <span className="text-faint">none</span>
  return (
    <span className="inline-flex min-w-0 items-center gap-0.5">
      <code title={value} className="font-mono text-[12.5px] text-foreground/85">
        {value.slice(0, length)}
        <span className="text-faint">…</span>
      </code>
      <CopyButton text={value} label={`Copy ${label}`} className="size-5" />
    </span>
  )
}
