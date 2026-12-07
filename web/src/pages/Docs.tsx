import type { ReactNode } from 'react'
import { NavLink } from 'react-router'
import { useTitle } from '@/components/Layout'
import { Markdown } from '@/components/Lazy'
import { cn } from '@/lib/utils'
import protocol from '../../../docs/protocol.md?raw'

const pages = [
  { to: '/docs/publishing', label: 'Publishing' },
  { to: '/docs/repositories', label: 'Run your own repository' },
]

function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-12">
      <nav aria-label="Docs" className="lg:sticky lg:top-16 lg:self-start">
        <p className="lbl mb-2.5 text-cyan">[ docs ]</p>
        <ul className="flex gap-1 overflow-x-auto lg:flex-col [scrollbar-width:none]">
          {pages.map((p) => (
            <li key={p.to}>
              <NavLink
                to={p.to}
                className={({ isActive }) =>
                  cn(
                    'block rounded-sm px-2 py-1 text-[13px] whitespace-nowrap transition-colors duration-75',
                    isActive ? 'bg-signal-soft font-medium text-signal-ink' : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                  )
                }
              >
                {p.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <article className="min-w-0 max-w-3xl">{children}</article>
    </div>
  )
}

const publishing = `# Publishing

pack is an index, not a store. Your code stays on GitHub. pack reads each version tag, hashes the
archive and the extracted tree, and lists the result. Nothing is uploaded.

## Add a package

Do it once, either way:

- **On the web:** [Add a package](/new) with the repository URL, and a directory if the module is not at the root.
- **From the command line:** run \`epack publish\` in the repository. An unknown package is registered on the way.

You need push access to the repository on GitHub. The name defaults to \`owner/repo\`, plus the
directory for a module further down (\`echopack/nexus/modules/http\`).

## Versions are tags

A version is a semver tag: \`v1.2.3\`, or \`v2.0.0-beta.1\` for a pre-release. To publish one, tag it
and push the tag:

\`\`\`bash
git tag v1.2.3
git push origin v1.2.3
epack publish
\`\`\`

pack reads the tag from GitHub, downloads the archive of its commit, and stores the commit, the
archive's SHA-256 and the tree hash. If \`module.eco\` declares \`#[version:]\`, it must match the tag.
A version never changes once it is listed.

Pushed a tag without running \`epack publish\`? Press **Sync now** on the package page. Any signed-in
user can, once a minute per package.

## Publish from GitHub Actions

Make a [token](/tokens) with the \`publish\` scope, save it as the repository secret \`PACK_TOKEN\`,
and add this workflow. Every \`v*\` tag you push is published.

\`\`\`yaml
on: { push: { tags: ['v*'] } }
jobs:
  pack:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: echolang/pack/publish-action@master
        with: { token: \${{ secrets.PACK_TOKEN }} }
\`\`\`

## Workspaces

A repository with \`#[workspace:]\` members publishes them together: the root and every member
that has a \`#[module:]\` become packages of their own, at the same tag. Examples and tests are
skipped. \`epack publish --only <path>\` publishes one member.

## Yank and abandon

- **Yank** a version that is broken. New resolves skip it; projects that already lock it still
  install it. Yanking can be undone. \`epack yank <name> <version> --reason "…"\` or the Versions tab.
- **Abandon** a package you no longer maintain, and name a replacement if there is one. It stays
  installable, and epm warns about it.

Both need push access to the repository.
`

export function DocsPublishing() {
  useTitle('Publishing')
  return (
    <DocsLayout>
      <Markdown>{publishing}</Markdown>
    </DocsLayout>
  )
}

export function DocsRepositories() {
  useTitle('Run your own repository')
  return (
    <DocsLayout>
      <div className="frame mb-6 px-3 py-2.5 text-[13px] text-muted-foreground">
        <span className="font-semibold text-foreground">Run your own repository.</span> epm can read packages from any server that
        speaks this protocol, even a folder of static JSON files.
      </div>
      <Markdown>{protocol}</Markdown>
    </DocsLayout>
  )
}
