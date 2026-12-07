import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { Sparkline } from './Sparkline'
import { LEVEL, TreeDrop, TreeGutter } from './Tree'
import { ago, count, plural } from '@/lib/format'
import { groupByRoot } from '@/lib/tree'
import type { RootRef, Summary } from '@/lib/types'
import { cn } from '@/lib/utils'

/** A package name in mono: the vendor path faint, the last segment in full ink. */
export function PackageName({ name, className, strong = false, wrap = true }: { name: string; className?: string; strong?: boolean; wrap?: boolean }) {
  const at = name.lastIndexOf('/')
  return (
    <span className={cn('font-mono break-words', className)}>
      <span className="text-faint">
        {name
          .slice(0, at + 1)
          .split('/')
          .map((part, i, all) => (
            <Fragment key={i}>
              {part}
              {i < all.length - 1 &&
                (wrap ? (
                  <>
                    /<wbr />
                  </>
                ) : (
                  '/'
                ))}
            </Fragment>
          ))}
      </span>
      <span className={cn(strong && 'font-semibold', 'transition-colors duration-75')}>{name.slice(at + 1)}</span>
    </span>
  )
}

// a row's label line is 20px tall below 6px of padding: tree branches meet it at its middle
const CENTER = 16
const BELOW_LABEL = 26
const INDEX = 30 // the number column and its gap

function Row({
  to,
  title,
  index,
  numbered,
  depth,
  drop,
  gutter,
  label,
  badges,
  description,
  stats,
}: {
  to: string
  title?: string
  index?: number
  numbered: boolean
  depth: number
  drop: boolean
  gutter?: ReactNode
  label: ReactNode
  badges?: ReactNode
  description?: ReactNode
  stats?: ReactNode
}) {
  return (
    <li className="group relative flex items-stretch px-3 transition-colors duration-75 hover:bg-accent">
      {numbered && <span className="mr-2 w-[22px] shrink-0 pt-1.5 font-mono text-[12px] leading-5 text-cyan">{index !== undefined && String(index).padStart(2, '0')}</span>}
      {gutter}
      {drop && <TreeDrop left={12 + (numbered ? INDEX : 0) + depth * LEVEL + LEVEL / 2} from={BELOW_LABEL} />}
      <div className="min-w-0 flex-1 py-1.5">
        <div className="flex h-5 min-w-0 items-center gap-1.5 text-[13.5px] whitespace-nowrap">
          <Link to={to} title={title} className="min-w-0 truncate rounded-xs after:absolute after:inset-0 group-hover:[&_span:last-child]:text-link">
            {label}
          </Link>
          {badges}
        </div>
        {description && <p className="truncate text-[12px]" style={drop ? { paddingLeft: LEVEL } : undefined}>{description}</p>}
      </div>
      {stats && <div className="ml-2 flex shrink-0 items-center gap-2 py-1.5 font-mono text-[12px] text-muted-foreground">{stats}</div>}
    </li>
  )
}

function Stats({ pkg }: { pkg: Summary }) {
  return (
    <>
      {pkg.spark && <Sparkline points={pkg.spark} label={`${plural(pkg.downloads, 'download')}, weekly over twelve weeks`} />}
      <span className="min-w-[3ch] text-right tabular-nums">{count(pkg.downloads)}</span>
    </>
  )
}

function Description({ pkg, compact }: { pkg: Summary; compact: boolean }) {
  return (
    <span className={pkg.description ? 'text-muted-foreground' : 'text-faint italic'}>
      {pkg.description || 'No description'}
      {!compact && pkg.updated_at && <span className="text-faint not-italic"> · updated {ago(pkg.updated_at)}</span>}
    </span>
  )
}

function Badges({ version, abandoned }: { version: string; abandoned?: boolean }) {
  return (
    <>
      {version && <Badge variant="version">{version}</Badge>}
      {abandoned && <Badge variant="warning">abandoned</Badge>}
    </>
  )
}

/**
 * Packages grouped by repository: each main module, then its workspace members nested under it
 * as a tree, labelled by their path below it (`cache/redis`). A group sits where its first package
 * ranks; a main module that is not in the list itself still heads its group, as a plain link.
 */
export function PackageList({ packages, compact = false, numbered = false, start = 1 }: { packages: Summary[]; compact?: boolean; numbered?: boolean; start?: number }) {
  const groups = groupByRoot(packages)
  return (
    <ol className="py-1">
      {groups.map((g, gi) => (
        <Fragment key={g.key}>
          <RootRow root={g.root} ref_={g.ref} index={start + gi} numbered={numbered} compact={compact} drop={g.members.length > 0} />
          {g.members.map((m) => (
            <Row
              key={m.item.name}
              to={`/packages/${m.item.name}`}
              title={m.item.name}
              numbered={numbered}
              depth={m.depth}
              drop={m.parent}
              gutter={<TreeGutter rails={m.rails} last={m.last} center={CENTER} />}
              label={<span className="font-mono font-semibold transition-colors duration-75">{m.label}</span>}
              badges={<Badges version={m.item.version} abandoned={m.item.abandoned} />}
              description={<Description pkg={m.item} compact={compact} />}
              stats={<Stats pkg={m.item} />}
            />
          ))}
        </Fragment>
      ))}
    </ol>
  )
}

function RootRow({ root, ref_, index, numbered, compact, drop }: { root: Summary | null; ref_: RootRef; index: number; numbered: boolean; compact: boolean; drop: boolean }) {
  return (
    <Row
      to={`/packages/${ref_.name}`}
      index={index}
      numbered={numbered}
      depth={0}
      drop={drop}
      label={<PackageName name={ref_.name} strong wrap={false} />}
      badges={<Badges version={ref_.version} abandoned={root?.abandoned} />}
      description={root ? <Description pkg={root} compact={compact} /> : undefined}
      stats={root ? <Stats pkg={root} /> : undefined}
    />
  )
}
