import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { useTitle } from '@/components/Layout'
import { SignInButton } from '@/components/SignInButton'
import { ErrorNote } from '@/components/States'
import { api, freshSession, markSignedIn, takeNext } from '@/lib/api'
import type { User } from '@/lib/types'

/** Where GitHub sign-in lands: opens a fresh session, trades the one-time code to sign in on it, then goes back. */
export function SignedIn() {
  useTitle('Signing in')
  const navigate = useNavigate()
  const client = useQueryClient()
  const started = useRef(false)
  const [error, setError] = useState<unknown>(null)
  const [denied, setDenied] = useState<string | null>(null)

  useEffect(() => {
    if (started.current) return
    started.current = true
    const params = new URLSearchParams(window.location.search)
    const code = params.get('code')
    const err = params.get('error')
    // the code is single use: out of the address bar and the history right away
    window.history.replaceState(window.history.state, '', '/signed-in')

    if (err || !code) {
      setDenied(err ?? 'missing')
      return
    }
    freshSession()
      .then(() => api<{ user: User }>('auth/handoff', { method: 'POST', body: { code } }))
      .then(({ user }) => {
        markSignedIn()
        client.setQueryData(['me'], user)
        navigate(takeNext() ?? '/dashboard', { replace: true })
      })
      .catch(setError)
  }, [client, navigate])

  if (denied || error) {
    return (
      <div className="mx-auto max-w-md px-4 py-24">
        <h1 className="prompt font-mono text-[22px] font-medium tracking-[-0.04em]">Sign-in did not finish</h1>
        <p className="mt-2 text-[13.5px] text-muted-foreground">
          {denied === 'access_denied'
            ? 'GitHub sign-in was cancelled.'
            : denied
              ? 'GitHub sign-in failed. Try again.'
              : 'The sign-in link expired or was already used.'}
        </p>
        {!!error && <ErrorNote error={error} className="mt-5" />}
        <div className="mt-6 flex gap-2">
          <SignInButton size="default" variant="default" label="Try again" />
          <Button asChild variant="ghost">
            <Link to="/">Home</Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-32 text-center" aria-busy>
      <span className="led" data-kind="working" />
      <p className="mt-3 text-muted-foreground"><span className="working-text">Signing you in</span><span className="caret" /></p>
    </div>
  )
}
