import { Link } from 'react-router'
import { ArrowRightIcon, PackageIcon } from '@phosphor-icons/react'
import { Frame, PanelHead } from '@/components/Frame'
import { useTitle } from '@/components/Layout'
import { PackageList } from '@/components/PackageList'
import { SearchBox } from '@/components/SearchBox'
import { Command } from '@/components/Snippet'
import { SonarHero } from '@/components/SonarHero'
import { EmptyState, ErrorNote, ListSkeleton } from '@/components/States'
import { Skeleton } from '@/components/ui/skeleton'
import { count } from '@/lib/format'
import { useOverview, usePackages } from '@/lib/queries'

function Shelf({ index, title, sort, note }: { index: string; title: string; sort: 'popular' | 'recent'; note?: string }) {
  const q = usePackages(sort)
  return (
    <Frame>
      <PanelHead index={index} title={title} note={note} />
      {q.isPending && <ListSkeleton rows={6} />}
      {q.isError && <ErrorNote error={q.error} className="m-3" />}
      {q.data && q.data.results.length === 0 && (
        <EmptyState icon={<PackageIcon />} title="No packages yet" className="m-3">
          <Link to="/new" className="text-link hover:underline">Add the first one</Link>.
        </EmptyState>
      )}
      {q.data && q.data.results.length > 0 && <PackageList packages={q.data.results.slice(0, 8)} compact numbered />}
    </Frame>
  )
}

/** The registry in numbers. pack keeps no archives, so it stores no bytes. */
function Stats() {
  const o = useOverview()
  const cells: [string, number | undefined][] = [
    ['Packages', o.data?.packages],
    ['Versions', o.data?.versions],
    ['Downloads / 30d', o.data?.downloads_30d],
    ['Bytes stored', 0],
  ]
  return (
    <dl className="grid grid-cols-2 gap-px border-b border-border bg-border sm:grid-cols-4">
      {cells.map(([label, n]) => (
        <div key={label} className="bg-background px-4 py-3 sm:px-6">
          <dt className="lbl text-faint">{label}</dt>
          <dd className="mt-2 font-mono text-[20px] leading-none font-medium tracking-[-0.03em] tabular-nums">
            {n === undefined ? o.isError ? <span className="text-faint">–</span> : <Skeleton className="h-[18px] w-16" /> : count(n)}
          </dd>
        </div>
      ))}
    </dl>
  )
}

const steps = [
  {
    title: 'Code stays on GitHub',
    text: 'A package is a directory in a GitHub repository. Each semver tag (v1.2.3) is a version.',
  },
  {
    title: 'pack lists versions and hashes',
    text: 'pack reads each tag, hashes the archive and the tree, and keeps the numbers. Nothing is uploaded.',
  },
  {
    title: 'epm checks them',
    text: 'epm resolves through pack, downloads from GitHub and refuses anything that does not match.',
  },
]

export function Home() {
  useTitle(undefined)
  const overview = useOverview()
  return (
    <>
      <SonarHero>
        <p className="lbl mb-3.5 text-cyan">[ pack.echoc.dev ]</p>
        <h1 className="prompt font-mono text-[32px] leading-[1.08] font-medium tracking-[-0.045em] sm:text-[44px]">Find a package.</h1>
        <p className="mt-3.5 text-[14px] text-muted-foreground">pack lists every version of every Echo package, with the hashes epm checks on install.</p>
        <SearchBox size="lg" className="mt-[22px] max-w-[560px]" />
      </SonarHero>

      <Stats />

      <div className="grid gap-4 px-4 pt-5 sm:px-6 lg:grid-cols-2">
        <Shelf index="01" title="Popular" sort="popular" note={overview.data ? `${count(overview.data.packages)} total` : undefined} />
        <Shelf index="02" title="Recently updated" sort="recent" />
      </div>

      <section className="px-4 pt-4 sm:px-6">
        <Frame>
          <PanelHead index="03" title="How it works">
            <Link to="/docs/publishing" className="inline-flex shrink-0 items-center gap-1 text-link hover:underline">
              Publishing guide <ArrowRightIcon className="size-3" />
            </Link>
          </PanelHead>
          <ol className="grid md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} className="border-border px-3 py-3 max-md:not-first:border-t md:not-first:border-l">
                <span className="font-mono text-[12px] text-cyan">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-1.5 text-[13.5px] font-semibold">{s.title}</h3>
                <p className="mt-1 text-[13px] text-muted-foreground">{s.text}</p>
              </li>
            ))}
          </ol>
          <div className="grid gap-px border-t border-border bg-border md:grid-cols-2">
            <div className="bg-card px-3 py-3">
              <p className="font-medium">Use a package</p>
              <p className="mt-0.5 mb-2.5 text-[13px] text-muted-foreground">Adds the requirement to module.eco and locks the hashes.</p>
              <Command command="epm add echopack/calendar" />
            </div>
            <div className="bg-card px-3 py-3">
              <p className="font-medium">Publish yours</p>
              <p className="mt-0.5 mb-2.5 text-[13px] text-muted-foreground">
                Tag a release, then run this in the repository, or{' '}
                <Link to="/new" className="text-link hover:underline">add it on the web</Link>.
              </p>
              <Command command="epack publish" />
            </div>
          </div>
        </Frame>
      </section>
    </>
  )
}
