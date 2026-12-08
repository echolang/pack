import { useEffect, useRef } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api, ApiError, namePath, signedIn } from './api'
import type { Overview, Page, PackageDetail, Run, Stats, Token, User, Vendor } from './types'

/** Retry twice, but not a 404: what is missing stays missing. */
function retryUnlessMissing(failures: number, error: Error): boolean {
  return !(error instanceof ApiError && error.status === 404) && failures < 2
}

export function useMe() {
  return useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      // nobody signed in on this session: no need to ask
      if (!signedIn()) return null
      try {
        return await api<User>('me')
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null
        throw e
      }
    },
    staleTime: 60_000,
    retry: false,
  })
}

export function useOverview() {
  return useQuery({
    queryKey: ['overview'],
    queryFn: () => api<Overview>('overview'),
    staleTime: 60_000,
  })
}

export function usePackages(sort: 'popular' | 'recent', page = 1) {
  return useQuery({
    queryKey: ['packages', sort, page],
    queryFn: () => api<Page>(`packages?sort=${sort}&page=${page}`),
  })
}

export function useSearch(q: string, page: number) {
  return useQuery({
    queryKey: ['search', q, page],
    queryFn: () => api<Page>(`search?q=${encodeURIComponent(q)}&page=${page}`),
    enabled: q.trim() !== '',
    placeholderData: keepPreviousData,
  })
}

export function usePackage(name: string) {
  return useQuery({
    queryKey: ['package', name],
    queryFn: () => api<PackageDetail>(`package/${namePath(name)}`),
    retry: retryUnlessMissing,
  })
}

export function useStats(name: string, enabled = true) {
  return useQuery({
    queryKey: ['stats', name],
    queryFn: () => api<Stats>(`stats/${namePath(name)}?days=90`),
    enabled,
  })
}

/** A page of the packages whose latest version requires `name`. */
export function useDependents(name: string, page: number, enabled = true) {
  return useQuery({
    queryKey: ['dependents', name, page],
    queryFn: () => api<Page>(`dependents/${namePath(name)}?page=${page}`),
    enabled,
    placeholderData: keepPreviousData,
  })
}

export function useRuns(name: string, enabled = true) {
  return useQuery({
    queryKey: ['runs', name],
    queryFn: () => api<{ runs: Run[] }>(`runs/${namePath(name)}`),
    enabled,
  })
}

/** A run, polled every two seconds until it is done or failed. */
export function useRun(id: number | null) {
  return useQuery({
    queryKey: ['run', id],
    queryFn: () => api<Run>(`run/${id}`),
    enabled: id !== null,
    refetchInterval: (q) => {
      const s = q.state.data?.status
      return s === 'done' || s === 'failed' ? false : 2000
    },
  })
}

/** Calls `onFinish` once when `run` is done or failed; once more for each later run. */
export function useRunFinished(run: Run | undefined, onFinish?: (run: Run) => void) {
  const reported = useRef<number | null>(null)
  useEffect(() => {
    if (!run || reported.current === run.id) return
    if (run.status === 'done' || run.status === 'failed') {
      reported.current = run.id
      onFinish?.(run)
    }
  }, [run, onFinish])
}

export function useVendor(name: string, page = 1) {
  return useQuery({
    queryKey: ['vendor', name, page],
    queryFn: () => api<Vendor>(`vendors/${encodeURIComponent(name)}?page=${page}`),
    retry: retryUnlessMissing,
    placeholderData: keepPreviousData,
  })
}

export function useMine(page = 1) {
  return useQuery({
    queryKey: ['mine', page],
    queryFn: () => api<Page>(`mine?page=${page}`),
    placeholderData: keepPreviousData,
  })
}

export function useTokens() {
  return useQuery({
    queryKey: ['tokens'],
    queryFn: () => api<{ tokens: Token[] }>('tokens'),
    retry: false,
  })
}
