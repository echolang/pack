export interface User {
  id: number
  login: string
  name: string
  avatar_url: string
}

export interface Summary {
  name: string
  description: string
  version: string
  downloads: number
  repository: string
  abandoned: boolean
  updated_at: string | null
  /** The package's folder in its repository; empty at the repository's root. */
  path: string
  /** The main module of the package's repository; null for that module itself, or when there is none. */
  root: RootRef | null
  /** Downloads per week over the last twelve weeks, oldest first. */
  spark?: number[]
}

export interface RootRef {
  name: string
  version: string
}

export interface Overview {
  packages: number
  versions: number
  downloads_30d: number
}

export interface Page<T = Summary> {
  results: T[]
  page: number
  more: boolean
}

export interface Requirement {
  name: string
  version: string
  source: null | { kind: string; url: string }
}

export interface Version {
  version: string
  tag: string
  rev: string
  commit_url: string
  echoc: string
  license: string
  stable: boolean
  yanked: boolean
  yanked_reason: string
  requires: Requirement[]
  archive_sha256: string
  tree_sha256: string
  published_at: string | null
}

export interface PackageDetail extends Summary {
  keywords: string
  license: string
  homepage: string
  readme: string
  replacement: string
  vendor: string
  siblings: string[]
  versions: Version[]
  downloads_30d: number
  /** Packages whose latest stable version requires this one. */
  dependents: number
}

export interface Stats {
  name: string
  total: number
  days: { day: string; downloads: number }[]
}

export type RunStatus = 'queued' | 'running' | 'done' | 'failed'

export interface Run {
  id: number
  repository: string
  trigger: string
  tag: string
  status: RunStatus
  log: string
  added: number
  created_at: string
  finished_at: string | null
}

export interface Vendor extends Page {
  name: string
  github_owner: string
}

export type Scope = 'publish' | 'sync' | 'yank'

export interface Token {
  id: number
  name: string
  hint: string
  scopes: Scope[]
  last_used_at: string | null
  expires_at: string | null
  created_at: string
}

export interface Problem {
  title: string
  status: number
  detail?: string
  /** Why a 401 happened: `session_ended`, `signed_in_required`, … */
  reason?: string
  errors?: { field: string; message: string }[]
}
