import type { ReactNode } from 'react'
import { LockKeyIcon } from '@phosphor-icons/react'
import { Skeleton } from '@/components/ui/skeleton'
import { SignInButton } from './SignInButton'
import { ErrorNote } from './States'
import { useMe } from '@/lib/queries'
import type { User } from '@/lib/types'

/** Renders `children(user)` for a signed-in user, a sign-in prompt otherwise. */
export function RequireAuth({ children, what }: { children: (user: User) => ReactNode; what: string }) {
  const me = useMe()
  if (me.isPending) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="mt-4 h-4 w-80" />
      </div>
    )
  }
  if (me.isError) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <ErrorNote error={me.error} />
      </div>
    )
  }
  if (!me.data) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
        <div className="frame grid size-10 place-items-center text-brand">
          <LockKeyIcon className="size-5" />
        </div>
        <h1 className="mt-5 font-mono text-[22px] font-medium tracking-[-0.04em]">Sign in to {what}</h1>
        <p className="mt-2 text-[13.5px] text-muted-foreground">pack uses your GitHub account. It checks your push access to a repository before you change its packages.</p>
        <div className="mt-5">
          <SignInButton size="lg" variant="default" label="Sign in with GitHub" />
        </div>
      </div>
    )
  }
  return <>{children(me.data)}</>
}
