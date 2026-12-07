import type { Problem } from './types'

const SESSION_KEY = 'pack.session'
const NEXT_KEY = 'pack.next'

/**
 * The signed session every API request goes out with: opened once (`POST /api/v1/auth/session`),
 * its secret never sent again. `user` says whether somebody signed in on it.
 */
interface Session {
  id: string
  secret: string
  user: boolean
}

function load(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const s = JSON.parse(raw) as Partial<Session>
    return s.id && s.secret ? { id: s.id, secret: s.secret, user: !!s.user } : null
  } catch {
    return null
  }
}

let session: Session | null = load()
let opening: Promise<Session> | null = null
let key: { secret: string; key: Promise<CryptoKey> } | null = null

function keep(s: Session | null) {
  session = s
  try {
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s))
    else localStorage.removeItem(SESSION_KEY)
  } catch {
    // storage blocked: the session lasts as long as the page
  }
}

const listeners = new Set<() => void>()

/** Called whenever the session is forgotten (sign-out, or the server ended it), so the app can drop what it knew about the user. */
export function onSessionEnd(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

/** Whether somebody signed in on this page's session; false before the first request. */
export function signedIn(): boolean {
  return !!session?.user
}

/** Forgets the session; the next request opens a new one, for nobody. */
export function dropSession() {
  keep(null)
  listeners.forEach((fn) => fn())
}

/** A session for nobody, to sign in on: the old one is forgotten. */
export async function freshSession(): Promise<void> {
  dropSession()
  await ensureSession()
}

/** Marks this page's session as the one somebody just signed in on. */
export function markSignedIn() {
  if (session) keep({ ...session, user: true })
}

function ensureSession(): Promise<Session> {
  if (session) return Promise.resolve(session)
  if (!opening) {
    opening = openSession().finally(() => {
      opening = null
    })
  }
  return opening
}

async function openSession(): Promise<Session> {
  const res = await fetch('/api/v1/auth/session', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: '{}',
  })
  const data = await read(res)
  if (!res.ok) throw problem(res, data)
  const { id, secret } = data as { id: string; secret: string }
  const s = { id, secret, user: false }
  keep(s)
  return s
}

const utf8 = (text: string) => new TextEncoder().encode(text)
const hex = (bytes: ArrayBuffer) => Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('')

/** `Authorization: Nexus-Sig`: the HMAC-SHA256, under the session's secret, of the method, the target as sent, the unix time and the body's sha256, one per line. */
async function sign(s: Session, method: string, target: string, body: string): Promise<string> {
  if (key?.secret !== s.secret) {
    key = { secret: s.secret, key: crypto.subtle.importKey('raw', utf8(s.secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']) }
  }
  const ts = Math.floor(Date.now() / 1000)
  const digest = hex(await crypto.subtle.digest('SHA-256', utf8(body)))
  const sig = hex(await crypto.subtle.sign('HMAC', await key.key, utf8(`${method}\n${target}\n${ts}\n${digest}`)))
  return `Nexus-Sig id=${s.id},ts=${ts},sig=${sig}`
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

/** The 401s after which the session is of no use: forget it, open a new one, try once more. */
const ENDED = new Set(['session_ended', 'signature_invalid'])

async function read(res: Response): Promise<unknown> {
  const text = await res.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

function problem(res: Response, data: unknown): ApiError {
  const p = (data ?? {}) as Partial<Problem>
  return new ApiError({
    title: p.title || res.statusText || 'Request failed',
    status: res.status,
    detail: p.detail,
    reason: p.reason,
    errors: p.errors,
  })
}

const offline = () => new ApiError({ title: 'Network error', status: 0, detail: 'pack could not be reached. Check your connection and try again.' })

/** A request to pack's API, signed with this page's session (opened first when there is none). */
export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}, again = true): Promise<T> {
  const method = init.method ?? 'GET'
  const body = init.body === undefined ? undefined : JSON.stringify(init.body)
  // signed as the browser sends it: path and query, encoded
  const url = new URL(`/api/v1/${path}`, window.location.origin)
  const target = url.pathname + url.search
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let res: Response
  try {
    const s = await ensureSession()
    headers.Authorization = await sign(s, method, target, body ?? '')
    res = await fetch(target, { method, headers, body })
  } catch (e) {
    throw e instanceof ApiError ? e : offline()
  }

  if (res.status === 204) return undefined as T
  const data = await read(res)
  if (!res.ok) {
    const err = problem(res, data)
    if (res.status === 401 && again && ENDED.has(err.problem.reason ?? '')) {
      dropSession()
      return api<T>(path, init, false)
    }
    throw err
  }
  return data as T
}
