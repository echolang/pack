import type { Problem } from './types'

const TOKEN_KEY = 'pack.token'
const NEXT_KEY = 'pack.next'

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

const listeners = new Set<() => void>()

/** Called whenever the stored token changes, so the app can drop what it knew about the user. */
export function onTokenChange(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // storage blocked: the session lasts as long as the page
  }
  listeners.forEach((fn) => fn())
}

export function rememberNext(path: string) {
  try {
    sessionStorage.setItem(NEXT_KEY, path)
  } catch {
    /* ignore */
  }
}

export function takeNext(): string | null {
  try {
    const next = sessionStorage.getItem(NEXT_KEY)
    sessionStorage.removeItem(NEXT_KEY)
    // only paths on this site
    return next && next.startsWith('/') && !next.startsWith('//') ? next : null
  } catch {
    return null
  }
}

export class ApiError extends Error {
  readonly status: number
  readonly problem: Problem

  constructor(problem: Problem) {
    super(problem.detail || problem.title)
    this.status = problem.status
    this.problem = problem
  }
}

/** A package name as a path: each segment encoded, the slashes kept. */
export function namePath(name: string): string {
  return name.split('/').map(encodeURIComponent).join('/')
}

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (init.body !== undefined) headers['Content-Type'] = 'application/json'

  let res: Response
  try {
    res = await fetch(`/api/v1/${path}`, {
      method: init.method ?? 'GET',
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    })
  } catch {
    throw new ApiError({ title: 'Network error', status: 0, detail: 'pack could not be reached. Check your connection and try again.' })
  }

  if (res.status === 401 && token) setToken(null)
  if (res.status === 204) return undefined as T

  const text = await res.text()
  let data: unknown = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }
  if (!res.ok) {
    const p = (data ?? {}) as Partial<Problem>
    throw new ApiError({
      title: p.title || res.statusText || 'Request failed',
      status: res.status,
      detail: p.detail,
      errors: p.errors,
    })
  }
  return data as T
}
