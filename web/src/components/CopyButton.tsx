import { useEffect, useRef, useState } from 'react'
import { CheckIcon, CopyIcon } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // older browsers and insecure origins
    const area = document.createElement('textarea')
    area.value = text
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  }
}

export function CopyButton({ text, label = 'Copy', className }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  return (
    <button
      type="button"
      aria-label={done ? 'Copied' : label}
      title={done ? 'Copied' : label}
      onClick={async () => {
        if (await copyText(text)) {
          setDone(true)
          window.clearTimeout(timer.current)
          timer.current = window.setTimeout(() => setDone(false), 1500)
        } else {
          toast.error('Could not copy. Select the text and copy it by hand.')
        }
      }}
      className={cn(
        'inline-grid size-6 shrink-0 place-items-center rounded-xs text-muted-foreground transition-colors duration-75 hover:bg-accent hover:text-foreground',
        done && 'text-positive hover:text-positive',
        className,
      )}
    >
      {done ? <CheckIcon weight="bold" className="size-3" /> : <CopyIcon className="size-3" />}
    </button>
  )
}
