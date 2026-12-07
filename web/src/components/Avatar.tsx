import { useState } from 'react'
import type { User } from '@/lib/types'
import { cn } from '@/lib/utils'

export function Avatar({ user, className }: { user: User; className?: string }) {
  const [broken, setBroken] = useState(false)
  const initial = (user.name || user.login).slice(0, 1).toUpperCase()
  if (user.avatar_url && !broken) {
    return (
      <img
        src={user.avatar_url}
        alt=""
        onError={() => setBroken(true)}
        className={cn('size-[22px] rounded-full border border-border bg-muted object-cover', className)}
      />
    )
  }
  return (
    <span
      aria-hidden
      className={cn('grid size-[22px] place-items-center rounded-full bg-signal-soft font-mono text-[12px] font-semibold text-signal-ink', className)}
    >
      {initial}
    </span>
  )
}
