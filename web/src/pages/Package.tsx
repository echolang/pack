import { useCallback, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  ArrowSquareOutIcon,
  ArrowsClockwiseIcon,
  BookOpenTextIcon,
  CaretDownIcon,
  CubeIcon,
  PackageIcon,
  StackIcon,
  WarningIcon,
} from '@phosphor-icons/react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Frame, PanelHead } from '@/components/Frame'
import { DownloadsChart, Markdown } from '@/components/Lazy'
import { useTitle } from '@/components/Layout'
import { PackageList, PackageName } from '@/components/PackageList'
import { Pagination } from '@/components/Pagination'
import { LEVEL, TreeDrop, TreeGutter } from '@/components/Tree'
import { RunLog, RunSummary } from '@/components/RunPanel'
import { Command, Hash } from '@/components/Snippet'
import { EmptyState, ErrorNote, ListSkeleton, toastProblem } from '@/components/States'
import { api, ApiError, namePath } from '@/lib/api'
import { ago, count, date, githubRepo, plural, shortUrl } from '@/lib/format'
import { useDependents, useMe, usePackage, useRun, useRunFinished, useRuns } from '@/lib/queries'
import { nest, subLabel } from '@/lib/tree'
import type { PackageDetail, Run, Summary, Version } from '@/lib/types'
import { cn } from '@/lib/utils'

const TABS = ['readme', 'versions', 'dependencies', 'dependents'] as const
type Tab = (typeof TABS)[number]

export function PackagePage() {
  const name = (useParams()['*'] ?? '').replace(/\/+$/, '')
  const pkg = usePackage(name)
  useTitle(name)

  if (pkg.isPending) return <PackageSkeleton name={name} />
  if (pkg.isError) {
    if (pkg.error instanceof ApiError && pkg.error.status === 404) {
      return (
        <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
          <EmptyState icon={<PackageIcon />} title="No such package">
            pack has no package named <span className="font-mono text-foreground">{name}</span>.{' '}
            <Link to={`/search?q=${encodeURIComponent(name.split('/').pop() ?? name)}`} className="text-link hover:underline">
              Search for it
            </Link>{' '}
            or <Link to="/new" className="text-link hover:underline">add it</Link>.
          </EmptyState>
        </div>
      )
    }
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <ErrorNote error={pkg.error} action={<Button size="sm" variant="outline" onClick={() => pkg.refetch()}>Try again</Button>} />
      </div>
    )
  }
  return <PackageView pkg={pkg.data} />
}

function PackageSkeleton({ name }: { name: string }) {
  return (
    <div className="px-4 py-8 sm:px-6">
      <h1 className="font-mono text-[24px] font-medium tracking-[-0.04em] sm:text-[28px]">
        <PackageName name={name} />
      </h1>
      <Skeleton className="mt-3 h-3.5 w-96 max-w-full" />
      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-2.5">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-3.5 w-3/4" />
          <Skeleton className="h-3.5 w-2/3" />
          <Skeleton className="h-40 w-full" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  )
}

function latestOf(pkg: PackageDetail): Version | undefined {
  return pkg.versions.find((v) => v.version === pkg.version) ?? pkg.versions.find((v) => !v.yanked) ?? pkg.versions[0]
}

function repoTreeUrl(pkg: PackageDetail): string {
  const gh = githubRepo(pkg.repository)
  if (gh && pkg.path) return `https://github.com/${gh.owner}/${gh.repo}/tree/HEAD/${pkg.path}`
  return pkg.repository
}

function PackageView({ pkg }: { pkg: PackageDetail }) {
  const client = useQueryClient()
  const me = useMe()
  const signedIn = !!me.data
  const [params, setParams] = useSearchParams()
  const tab = ((TABS as readonly string[]).includes(params.get('tab') ?? '') ? params.get('tab') : 'readme') as Tab
  // the versions known when a sync started: those that turn up after it are new
  const [known, setKnown] = useState<Set<string> | null>(null)
  const latest = latestOf(pkg)
  const fresh = known ? new Set(pkg.versions.map((v) => v.version).filter((v) => !known.has(v))) : new Set<string>()

  const refresh = useCallback(() => {
    void client.invalidateQueries({ queryKey: ['package', pkg.name] })
    void client.invalidateQueries({ queryKey: ['runs', pkg.name] })
  }, [client, pkg.name])

  const setTab = (t: string) => {
    const next = new URLSearchParams(params)
    // a page of one tab's list is no page of another's
    next.delete('page')
    if (t === 'readme') next.delete('tab')
    else next.set('tab', t)
    setParams(next, { replace: true, preventScrollReset: true })
  }

  const vendor = pkg.vendor || pkg.name.split('/')[0]
  return (
    <div className="px-4 py-7 sm:px-6">
      <nav aria-label="Breadcrumb" className="lbl mb-3 flex items-center gap-1.5 text-faint">
        <Link to={`/vendors/${encodeURIComponent(vendor)}`} className="text-cyan hover:text-foreground">
          {vendor}
        </Link>
        <span>/</span>
        <span>package</span>
      </nav>

      <header>
        {pkg.root && (
          <div className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px]">
            <Link to={`/packages/${pkg.root.name}`} className="rounded-xs hover:[&_span:last-child]:text-link">
              <PackageName name={pkg.root.name} strong wrap={false} />
            </Link>
            {pkg.root.version && <Badge variant="version">{pkg.root.version}</Badge>}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
          <h1 className="min-w-0 font-mono text-[24px] leading-tight font-medium tracking-[-0.04em] sm:text-[28px]">
            {pkg.root ? (
              <>
                <span className="sr-only">{pkg.name}</span>
                <span aria-hidden title={pkg.name}>
                  <span className="font-normal text-faint">└─ </span>
                  {subLabel(pkg.name, pkg.root.name)}
                </span>
              </>
            ) : (
              <PackageName name={pkg.name} />
            )}
          </h1>
          {pkg.version && (
            <Badge variant="signal" className="text-[12.5px]">
              {pkg.version}
            </Badge>
          )}
          {pkg.abandoned && <Badge variant="warning">abandoned</Badge>}
        </div>
        {pkg.description ? <p className="mt-1.5 text-[14px] text-muted-foreground">{pkg.description}</p> : <p className="mt-1.5 text-faint italic">No description</p>}
      </header>

      {pkg.abandoned && <AbandonedBanner pkg={pkg} />}

      {/* install first on small screens; beside the tabs, above the rest, on large ones */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:grid-rows-[auto_1fr] lg:gap-x-8 lg:gap-y-4">
        <Frame className="lg:col-start-2 lg:row-start-1">
          <PanelHead index="01" title="Install" note={vendor} />
          <div className="px-3 pt-3 pb-3">
            <Command command={`epm add ${pkg.name}`} wrap />
            <SyncRow
              pkg={pkg}
              canSync={signedIn}
              onStart={() => setKnown(new Set(pkg.versions.map((v) => v.version)))}
              onFinish={refresh}
            />
            {signedIn && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-dashed border-input pt-3">
                <AbandonButton pkg={pkg} onChange={refresh} />
                <p className="text-[12px] text-muted-foreground">Sync, abandon and yank need push access to the repository.</p>
              </div>
            )}
          </div>
        </Frame>

        <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              <TabsTrigger value="readme">
                Readme
              </TabsTrigger>
              <TabsTrigger value="versions">
                Versions <Count n={pkg.versions.length} />
              </TabsTrigger>
              <TabsTrigger value="dependencies">
                Dependencies <Count n={latest?.requires.length ?? 0} />
              </TabsTrigger>
              <TabsTrigger value="dependents">
                Dependents <Count n={pkg.dependents} />
              </TabsTrigger>
            </TabsList>
            <TabsContent value="readme">
              {pkg.readme.trim() ? (
                <Markdown repository={pkg.repository} path={pkg.path}>
                  {pkg.readme}
                </Markdown>
              ) : (
                <EmptyState icon={<BookOpenTextIcon />} title="No README">
                  This package has no README.md{pkg.path ? <> in <span className="font-mono">{pkg.path}</span></> : null}.
                </EmptyState>
              )}
            </TabsContent>
            <TabsContent value="versions">
              <Versions pkg={pkg} canManage={signedIn} fresh={fresh} onChange={refresh} />
            </TabsContent>
            <TabsContent value="dependencies">
              <Dependencies version={latest} />
            </TabsContent>
            <TabsContent value="dependents">
              <Dependents name={pkg.name} open={tab === 'dependents'} />
            </TabsContent>
          </Tabs>

          <ImportLog name={pkg.name} />
        </div>

        <aside className="min-w-0 space-y-4 lg:col-start-2 lg:row-start-2 lg:self-start">
          <Frame>
            <PanelHead index="02" title="Downloads" />
            <div className="px-3 py-3">
              <DownloadsChart name={pkg.name} />
            </div>
          </Frame>
          <Frame>
            <PanelHead index="03" title="About" />
            <About pkg={pkg} onDependents={() => setTab('dependents')} />
          </Frame>
        </aside>
      </div>
    </div>
  )
}

function Count({ n }: { n: number }) {
  return <span className="rounded-xs bg-muted px-1 text-[11px] leading-4 tracking-normal text-muted-foreground">{n}</span>
}

/**
 * What the last sync did, as in the Opera mock: an LED, what it is doing, and the Sync now key.
 * A sync reads new tags from GitHub; the versions it finds rise into the timeline.
 */
function SyncRow({ pkg, canSync, onStart, onFinish }: { pkg: PackageDetail; canSync: boolean; onStart: () => void; onFinish: () => void }) {
  const [runId, setRunId] = useState<number | null>(null)
  const [log, setLog] = useState(false)
  const run = useRun(runId)
  const status = run.data?.status
  useRunFinished(run.data, onFinish)

  const sync = useMutation({
    mutationFn: () => api<{ run: Run }>(`sync/${namePath(pkg.name)}`, { method: 'POST' }),
    onMutate: () => {
      setLog(false)
      onStart()
    },
    onSuccess: (r) => setRunId(r.run.id),
    onError: toastProblem,
  })

  const working = sync.isPending || (runId !== null && (run.isPending || status === 'queued' || status === 'running'))
  const failed = !working && (status === 'failed' || run.isError)

  let label: ReactNode
  if (working) {
    label = (
      <>
        <span className="working-text">Reading tags from GitHub</span>
        <span className="caret text-muted-foreground" />
      </>
    )
  } else if (failed) {
    label = (
      <>
        Sync failed ·{' '}
        <button type="button" onClick={() => setLog(!log)} className="text-link hover:underline" aria-expanded={log}>
          {log ? 'hide the log' : 'see the log'}
        </button>
      </>
    )
  } else if (status === 'done' && run.data) {
    label = `Synced just now · ${run.data.added ? plural(run.data.added, 'new version') : 'nothing new'}`
  } else {
    label = pkg.updated_at ? <span title={date(pkg.updated_at)}>Synced {ago(pkg.updated_at)}</span> : 'Not synced yet'
  }

  return (
    <div aria-live="polite">
      <div className="mt-3 flex items-center gap-2 text-[12px] text-muted-foreground">
        <span className="led" data-kind={working ? 'working' : failed ? 'failed' : 'ready'} key={working ? 'w' : status ?? 'idle'} />
        <span className="min-w-0 flex-1">{label}</span>
        {canSync && (
          <Button variant="outline" onClick={() => sync.mutate()} disabled={working}>
            <ArrowsClockwiseIcon /> Sync now
          </Button>
        )}
      </div>
      {failed && log && (run.data ? <RunLog log={run.data.log} className="enter mt-2.5" /> : run.isError && <ErrorNote error={run.error} className="mt-2.5" />)}
    </div>
  )
}

function About({ pkg, onDependents }: { pkg: PackageDetail; onDependents: () => void }) {
  return (
    <div className="px-3 py-1.5">
      <dl className="text-[13px]">
        <Meta label="Repository">
          <a href={repoTreeUrl(pkg)} target="_blank" rel="noopener noreferrer" title={repoTreeUrl(pkg)} className="block text-link hover:underline">
            <span className="block truncate">{shortUrl(pkg.repository).replace(/^github\.com\//, '')}</span>
            {pkg.path && <span className="block truncate font-mono text-[12px] text-muted-foreground">{pkg.path}</span>}
          </a>
        </Meta>
        {pkg.homepage && (
          <Meta label="Homepage">
            <a href={pkg.homepage} target="_blank" rel="noopener noreferrer" title={pkg.homepage} className="block truncate text-link hover:underline">
              {shortUrl(pkg.homepage)}
            </a>
          </Meta>
        )}
        <Meta label="License">{pkg.license ? <span className="font-mono">{pkg.license}</span> : <span className="text-faint">not given</span>}</Meta>
        <Meta label="Downloads">
          <span className="font-mono tabular-nums">{count(pkg.downloads)}</span>
          {pkg.downloads_30d > 0 && <span className="text-faint"> · {count(pkg.downloads_30d)} in 30 days</span>}
        </Meta>
        <Meta label="Used by">
          {pkg.dependents > 0 ? (
            <button type="button" onClick={onDependents} className="rounded-xs text-link hover:underline">
              {plural(pkg.dependents, 'package')}
            </button>
          ) : (
            <span className="text-faint">no packages yet</span>
          )}
        </Meta>
        {pkg.updated_at && (
          <Meta label="Updated">
            <span title={date(pkg.updated_at)}>{ago(pkg.updated_at)}</span>
          </Meta>
        )}
      </dl>
      {pkg.keywords.trim() && (
        <div className="flex flex-wrap gap-1 border-t border-dashed border-input py-2.5">
          {pkg.keywords
            .split(/[\s,]+/)
            .filter(Boolean)
            .map((k) => (
              <Link key={k} to={`/search?q=${encodeURIComponent(k)}`} className="rounded-xs">
                <Badge variant="outline" className="hover:text-link">
                  {k}
                </Badge>
              </Link>
            ))}
        </div>
      )}
      {pkg.siblings.length > 0 && <Workspace pkg={pkg} />}
    </div>
  )
}

function Meta({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-1.5">
      <dt className="lbl w-[86px] shrink-0 pt-[3px] text-faint">{label}</dt>
      <dd className="min-w-0 flex-1">{children}</dd>
    </div>
  )
}

function AbandonedBanner({ pkg }: { pkg: PackageDetail }) {
  return (
    <div role="status" className="mt-5 flex gap-2.5 rounded-sm border border-warning/30 bg-warning-soft px-3 py-2.5 text-[13px] text-warning-ink">
      <WarningIcon weight="fill" className="mt-0.5 size-3.5 shrink-0" />
      <p>
        <span className="font-semibold">This package is abandoned.</span>{' '}
        {pkg.replacement ? (
          <>
            Use{' '}
            <Link to={`/packages/${pkg.replacement}`} className="font-mono font-medium underline underline-offset-2">
              {pkg.replacement}
            </Link>{' '}
            instead.
          </>
        ) : (
          <>Its maintainers no longer work on it. epm warns when you install it.</>
        )}
      </p>
    </div>
  )
}

/**
 * The packages of this repository as a tree: the main module on top, its members nested under it,
 * this package in brackets. Falls back to a plain list when the repository has no main module.
 */
function Workspace({ pkg }: { pkg: PackageDetail }) {
  const [all, setAll] = useState(false)
  const root = pkg.root?.name ?? (pkg.path === '' ? pkg.name : null)
  const members = [...pkg.siblings.filter((n) => n !== root), ...(pkg.name === root ? [] : [pkg.name])].sort()
  const shown = all ? members : members.slice(0, 12)
  const more = members.length - shown.length

  const label = (name: string, text: ReactNode) =>
    name === pkg.name ? (
      <span aria-current="page" className="bracketed font-semibold">
        {text}
      </span>
    ) : (
      <Link to={`/packages/${name}`} title={name} className="rounded-xs hover:text-link">
        {text}
      </Link>
    )

  return (
    <div className="border-t border-dashed border-input py-2.5">
      <h3 className="lbl mb-1.5 text-faint">Workspace</h3>
      {root ? (
        <ul className="font-mono text-[13px]">
          <li className="relative flex h-6 items-center">
            {shown.length > 0 && <TreeDrop left={LEVEL / 2} from={20} />}
            {label(root, <PackageName name={root} wrap={false} />)}
          </li>
          {nest(shown, (n) => n, root).map((r) => (
            <li key={r.item} className="relative flex min-h-6 items-stretch">
              <TreeGutter rails={r.rails} last={r.last} center={12} />
              {r.parent && <TreeDrop left={r.depth * LEVEL + LEVEL / 2} from={20} />}
              <span className="flex min-w-0 items-center truncate">{label(r.item, r.label)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="space-y-0.5">
          {shown.map((n) => (
            <li key={n} className="truncate text-[13px]">
              {label(n, <PackageName name={n} />)}
            </li>
          ))}
        </ul>
      )}
      {more > 0 && (
        <Button variant="link" size="xs" className="mt-1" onClick={() => setAll(true)}>
          Show {more} more
        </Button>
      )}
    </div>
  )
}

/* ---- versions ------------------------------------------------------------------------------ */

function Versions({ pkg, canManage, fresh, onChange }: { pkg: PackageDetail; canManage: boolean; fresh: Set<string>; onChange: () => void }) {
  const [yanking, setYanking] = useState<Version | null>(null)
  const unyank = useMutation({
    mutationFn: (v: Version) => api<Version>(`unyank/${namePath(pkg.name)}`, { method: 'POST', body: { version: v.version } }),
    onSuccess: (v) => {
      toast.success(`${v.version} is back`)
      onChange()
    },
    onError: toastProblem,
  })

  if (pkg.versions.length === 0) {
    return (
      <EmptyState icon={<StackIcon />} title="No versions yet">
        pack has not found a semver tag (like <span className="font-mono">v1.0.0</span>) in this repository.
        {canManage && ' Push a tag, then press Sync now.'}
      </EmptyState>
    )
  }

  return (
    <>
      <ol className="timeline">
        {pkg.versions.map((v) => {
          const isLatest = v.version === pkg.version
          const isNew = fresh.has(v.version)
          return (
            <li
              key={v.version}
              data-kind={v.yanked ? 'yanked' : isLatest ? 'latest' : undefined}
              className={cn('grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 py-2', isNew && 'enter')}
            >
              <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <span className={cn('font-mono text-[14.5px] font-medium', v.yanked && 'text-faint line-through decoration-1')}>{v.version}</span>
                <span className="flex flex-wrap items-center gap-1.5 text-[12px] text-muted-foreground">
                  {isNew && <Badge variant="new">new</Badge>}
                  {isLatest && <Badge variant="positive">latest</Badge>}
                  {!v.stable && <Badge>pre-release</Badge>}
                  {v.yanked && <Badge variant="negative">yanked</Badge>}
                  {v.published_at && <span title={date(v.published_at)}>{isNew ? 'just now' : ago(v.published_at)}</span>}
                </span>
              </div>
              {canManage ? (
                v.yanked ? (
                  <Button variant="ghost" size="xs" onClick={() => unyank.mutate(v)} disabled={unyank.isPending}>
                    Unyank
                  </Button>
                ) : (
                  <Button variant="ghost" size="xs" onClick={() => setYanking(v)}>
                    Yank
                  </Button>
                )
              ) : (
                <span />
              )}
              <div className="col-span-2 mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[12px] text-faint">
                <Fact label="tree">
                  <Hash value={v.tree_sha256} label="tree sha256" />
                </Fact>
                <Fact label="rev">
                  <a href={v.commit_url} target="_blank" rel="noopener noreferrer" title={v.rev} className="inline-flex items-center gap-0.5 text-link hover:underline">
                    {v.rev.slice(0, 7)}
                    <ArrowSquareOutIcon className="size-2.5" />
                  </a>
                </Fact>
                <Fact label="archive">
                  <Hash value={v.archive_sha256} label="archive sha256" />
                </Fact>
                <Fact label="tag">
                  <span className="text-muted-foreground">{v.tag}</span>
                </Fact>
                {v.echoc && (
                  <Fact label="echoc">
                    <span className="text-muted-foreground">{v.echoc}</span>
                  </Fact>
                )}
                {v.license && (
                  <Fact label="license">
                    <span className="text-muted-foreground">{v.license}</span>
                  </Fact>
                )}
              </div>
              {v.yanked && v.yanked_reason && <p className="col-span-2 mt-1 text-[12.5px] text-negative-ink">Yanked: {v.yanked_reason}</p>}
            </li>
          )
        })}
      </ol>
      <p className="mt-3 text-[12px] text-muted-foreground">
        Hashes are SHA-256: <span className="font-mono">archive</span> of the tarball, <span className="font-mono">tree</span> of the extracted files, as{' '}
        <span className="font-mono">epm verify</span> computes it.
      </p>
      {yanking && <YankDialog pkg={pkg} version={yanking} onClose={() => setYanking(null)} onDone={onChange} />}
    </>
  )
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <span>{label}</span>
      {children}
    </span>
  )
}

function YankDialog({ pkg, version, onClose, onDone }: { pkg: PackageDetail; version: Version; onClose: () => void; onDone: () => void }) {
  const [reason, setReason] = useState('')
  const yank = useMutation({
    mutationFn: () => api<Version>(`yank/${namePath(pkg.name)}`, { method: 'POST', body: { version: version.version, reason: reason.trim() } }),
    onSuccess: () => {
      toast.success(`Yanked ${version.version}`)
      onDone()
      onClose()
    },
  })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    yank.mutate()
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Yank {version.version}?</DialogTitle>
            <DialogDescription>New installs skip a yanked version. Projects that already lock it keep working. You can undo this.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-1.5">
            <Label htmlFor="yank-reason">Reason (optional)</Label>
            <Input id="yank-reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. breaks on echoc 0.15" autoFocus />
          </div>
          {yank.isError && <ErrorNote error={yank.error} />}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={yank.isPending}>
              {yank.isPending ? 'Yanking…' : 'Yank version'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function AbandonButton({ pkg, onChange }: { pkg: PackageDetail; onChange: () => void }) {
  const [open, setOpen] = useState(false)
  const [replacement, setReplacement] = useState('')

  const abandon = useMutation({
    mutationFn: () => api<Summary>(`abandon/${namePath(pkg.name)}`, { method: 'POST', body: { replacement: replacement.trim() } }),
    onSuccess: () => {
      toast.success('Marked as abandoned')
      setOpen(false)
      onChange()
    },
  })
  const unabandon = useMutation({
    mutationFn: () => api<Summary>(`unabandon/${namePath(pkg.name)}`, { method: 'POST' }),
    onSuccess: () => {
      toast.success('No longer abandoned')
      onChange()
    },
    onError: toastProblem,
  })

  if (pkg.abandoned) {
    return (
      <Button variant="outline" size="sm" onClick={() => unabandon.mutate()} disabled={unabandon.isPending}>
        Unabandon
      </Button>
    )
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          abandon.reset()
          setOpen(true)
        }}
      >
        Mark abandoned
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              abandon.mutate()
            }}
            className="grid gap-4"
          >
            <DialogHeader>
              <DialogTitle>Mark as abandoned</DialogTitle>
              <DialogDescription>The package stays installable. Its page and epm show a warning, and point to the replacement if you name one.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-1.5">
              <Label htmlFor="replacement">Replacement (optional)</Label>
              <Input
                id="replacement"
                className="font-mono"
                value={replacement}
                onChange={(e) => setReplacement(e.target.value)}
                placeholder="vendor/name"
                spellCheck={false}
                autoCapitalize="off"
              />
            </div>
            {abandon.isError && <ErrorNote error={abandon.error} />}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={abandon.isPending}>
                {abandon.isPending ? 'Saving…' : 'Mark abandoned'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}

/* ---- dependencies -------------------------------------------------------------------------- */

function Dependencies({ version }: { version: Version | undefined }) {
  if (!version) {
    return <EmptyState icon={<CubeIcon />} title="No versions yet" />
  }
  if (version.requires.length === 0) {
    return (
      <EmptyState icon={<CubeIcon />} title="No dependencies">
        <span className="font-mono">{version.version}</span> requires nothing.
      </EmptyState>
    )
  }
  return (
    <Frame>
      <PanelHead title={`What ${version.version} requires`} note={plural(version.requires.length, 'package')} />
      <ul className="py-1">
        {version.requires.map((r) => (
          <li key={r.name} className="group flex flex-col gap-0.5 px-3 py-1.5 transition-colors duration-75 hover:bg-accent sm:flex-row sm:items-center sm:gap-4">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              {r.source === null ? (
                <Link to={`/packages/${r.name}`} className="min-w-0 text-[13.5px] hover:[&_span:last-child]:text-link">
                  <PackageName name={r.name} strong />
                </Link>
              ) : (
                <span className="min-w-0 text-[13.5px] break-all">
                  <PackageName name={r.name} strong />
                </span>
              )}
              <Badge variant="version">{r.version || '*'}</Badge>
            </div>
            {r.source && (
              <a
                href={r.source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-w-0 items-center gap-1.5 text-[12px] text-muted-foreground hover:text-foreground"
                title={r.source.url}
              >
                <Badge variant="outline">{r.source.kind}</Badge>
                <span className="truncate font-mono">{shortUrl(r.source.url)}</span>
              </a>
            )}
          </li>
        ))}
      </ul>
      <p className="border-t border-border px-3 py-2 text-[12px] text-muted-foreground">Linked names resolve through your repositories. The others come straight from their git URL.</p>
    </Frame>
  )
}

/* ---- dependents ---------------------------------------------------------------------------- */

function Dependents({ name, open }: { name: string; open: boolean }) {
  const [params] = useSearchParams()
  const page = Math.max(1, Number(params.get('page')) || 1)
  const dependents = useDependents(name, page, open)
  if (dependents.isPending) return <ListSkeleton rows={4} />
  if (dependents.isError) return <ErrorNote error={dependents.error} />
  const { results, more } = dependents.data
  if (results.length === 0 && page === 1) {
    return (
      <EmptyState icon={<CubeIcon />} title="No dependents">
        No package's latest version requires <span className="font-mono">{name}</span> yet.
      </EmptyState>
    )
  }
  const first = (page - 1) * 20 + 1
  return (
    <Frame>
      <PanelHead title={`What requires ${name}`} note={more ? `${first}–${first + results.length - 1}` : plural(first + results.length - 1, 'package')} />
      <PackageList packages={results} numbered start={first} />
      <Pagination page={page} more={more} href={(p) => `?tab=dependents${p > 1 ? `&page=${p}` : ''}`} />
      <p className="border-t border-border px-3 py-2 text-[12px] text-muted-foreground">Packages whose latest version requires this one, the most downloaded first.</p>
    </Frame>
  )
}

/* ---- import log ---------------------------------------------------------------------------- */

function ImportLog({ name }: { name: string }) {
  const [open, setOpen] = useState(false)
  const runs = useRuns(name, open)
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="frame mt-8">
      <CollapsibleTrigger className="group lbl flex h-[30px] w-full items-center gap-2 px-3 text-left text-muted-foreground hover:text-foreground">
        <span className="shrink-0">Import log</span>
        <span aria-hidden className="dash-rule" />
        <span className="shrink-0 tracking-normal normal-case max-sm:hidden">How pack read this repository's tags</span>
        <CaretDownIcon className="size-3.5 shrink-0 transition-transform group-data-[state=open]:rotate-180" />
      </CollapsibleTrigger>
      <CollapsibleContent className="border-t border-border p-3">
        {runs.isPending && <Skeleton className="h-16 w-full" />}
        {runs.isError && <ErrorNote error={runs.error} />}
        {runs.data && runs.data.runs.length === 0 && <p className="text-[13px] text-muted-foreground">No imports yet.</p>}
        {runs.data && runs.data.runs.length > 0 && (
          <ul className="space-y-1.5">
            {runs.data.runs.map((r) => (
              <RunItem key={r.id} run={r} />
            ))}
          </ul>
        )}
      </CollapsibleContent>
    </Collapsible>
  )
}

function RunItem({ run }: { run: Run }) {
  const [open, setOpen] = useState(false)
  return (
    <li className="rounded-sm border border-border bg-card">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 rounded-sm px-2.5 py-1.5 text-left" aria-expanded={open}>
        <div className="min-w-0 flex-1">
          <RunSummary run={run} />
        </div>
        <CaretDownIcon className={cn('size-3.5 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} />
      </button>
      {open && <RunLog log={run.log} className="mx-2.5 mb-2.5" />}
    </li>
  )
}
