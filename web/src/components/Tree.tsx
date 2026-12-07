import { cn } from '@/lib/utils'

/** How wide one tree level is, in px. */
export const LEVEL = 20

/**
 * The lines in front of a tree row: a rail for each level above that runs on, then this row's own
 * branch into its label, which sits `center` px below the row's top. The lines run the row's full
 * height, so they join the rows above and below.
 */
export function TreeGutter({ rails, last, center }: { rails: boolean[]; last: boolean; center: number }) {
  return (
    <span aria-hidden className="flex shrink-0 self-stretch">
      {rails.map((on, i) => (
        <span key={i} className="relative shrink-0" style={{ width: LEVEL }}>
          {on && <i className="tree-line absolute inset-y-0 w-px" style={{ left: LEVEL / 2 }} />}
        </span>
      ))}
      <span className="relative shrink-0" style={{ width: LEVEL }}>
        <i className="tree-line absolute top-0 w-px" style={{ left: LEVEL / 2, ...(last ? { height: center } : { bottom: 0 }) }} />
        <i className="tree-line absolute h-px" style={{ left: LEVEL / 2, top: center, width: LEVEL / 2 - 2 }} />
      </span>
    </span>
  )
}

/**
 * The rail from a row's label down to the rows that hang under it, `left` px into the row: the
 * column where those rows draw their branches.
 */
export function TreeDrop({ left, from, className }: { left: number; from: number; className?: string }) {
  return <i aria-hidden className={cn('tree-line absolute bottom-0 w-px', className)} style={{ left, top: from }} />
}
