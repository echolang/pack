import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { api, dropSession, rememberNext } from './api'

/**
 * Starts GitHub sign-in: remembers where to come back to, then leaves for /auth/github. A server
 * without GitHub credentials answers 503, which is shown instead of a page of JSON.
 */
export async function signIn() {
  const here = window.location.pathname + window.location.search
  if (!here.startsWith('/signed-in')) rememberNext(here)
  try {
    const res = await fetch('/auth/github', { redirect: 'manual', headers: { Accept: 'application/json' } })
    if (res.status === 503) {
      toast.error('Sign-in is not set up on this server', {
        description: 'The server has no GitHub app configured. Browsing and the API still work.',
      })
      return
    }
  } catch {
    // let the navigation itself show what is wrong
  }
  window.location.assign('/auth/github')
}

export function useSignOut() {
  const client = useQueryClient()
  const navigate = useNavigate()
  return async () => {
    try {
      await api<void>('auth/logout', { method: 'POST' })
    } catch {
      // the session is forgotten here either way
    }
    dropSession()
    client.setQueryData(['me'], null)
    client.removeQueries({ queryKey: ['mine'] })
    client.removeQueries({ queryKey: ['tokens'] })
    navigate('/')
    toast('Signed out')
  }
}
