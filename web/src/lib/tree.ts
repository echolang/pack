import type { RootRef, Summary } from './types'

/**
 * A workspace member's name as it reads under its main module: the part after the main module's
 * name, without the conventional `modules/` folder. `echopack/nexus/modules/cache/redis` under
 * `echopack/nexus` reads `cache/redis`. A name that does not start with the main module's stays whole.
 */
export function subLabel(name: string, root: string): string {
  if (!name.startsWith(`${root}/`)) return name
  return name.slice(root.length + 1).replace(/^modules\//, '')
}

/** One row of a tree, in the order rows are drawn. */
export interface TreeRow<T> {
  item: T
  /** What the row shows: the part of the label below its parent row. */
  label: string
  /** 1 for a row right under the main module. */
  depth: number
  /** Whether it is the last row among its siblings. */
  last: boolean
  /** For each level above it, whether that level's rail runs on past this row. */
  rails: boolean[]
  /** Whether rows hang under it. */
  parent: boolean
}

interface Node<T> {
  item: T
  full: string
  up: Node<T> | null
  children: Node<T>[]
}

/**
 * The members of one workspace as a tree under `root`, nested by label: `cache/redis` hangs under
 * `cache` when `cache` is among them, else directly under the main module. Siblings keep the order
 * they came in.
 */
export function nest<T>(items: T[], nameOf: (item: T) => string, root: string): TreeRow<T>[] {
  const nodes: Node<T>[] = items.map((item) => ({ item, full: subLabel(nameOf(item), root), up: null, children: [] }))
  for (const n of nodes) {
    for (const m of nodes) {
      if (m !== n && n.full.startsWith(`${m.full}/`) && (!n.up || m.full.length > n.up.full.length)) n.up = m
    }
  }
  for (const n of nodes) n.up?.children.push(n)

  const rows: TreeRow<T>[] = []
  const walk = (list: Node<T>[], depth: number, rails: boolean[]) =>
    list.forEach((n, i) => {
      const last = i === list.length - 1
      rows.push({ item: n.item, label: n.up ? n.full.slice(n.up.full.length + 1) : n.full, depth, last, rails, parent: n.children.length > 0 })
      walk(n.children, depth + 1, [...rails, !last])
    })
  walk(
    nodes.filter((n) => !n.up),
    1,
    [],
  )
  return rows
}

/** Packages of one repository: its main module and the members found with it. */
export interface Group {
  key: string
  /** The main module when it is among the packages itself. */
  root: Summary | null
  /** The main module's name and version, found or not. */
  ref: RootRef
  members: TreeRow<Summary>[]
}

/**
 * A list of packages grouped by repository, the groups in the order their first package came, each
 * main module with its members nested under it.
 */
export function groupByRoot(packages: Summary[]): Group[] {
  const groups = new Map<string, { root: Summary | null; ref: RootRef; members: Summary[] }>()
  for (const p of packages) {
    const key = p.root?.name ?? p.name
    let g = groups.get(key)
    if (!g) {
      g = { root: null, ref: p.root ?? { name: p.name, version: p.version }, members: [] }
      groups.set(key, g)
    }
    if (p.root) g.members.push(p)
    else {
      g.root = p
      g.ref = { name: p.name, version: p.version }
    }
  }
  return [...groups].map(([key, g]) => ({ key, root: g.root, ref: g.ref, members: nest(g.members, (p) => p.name, key) }))
}
