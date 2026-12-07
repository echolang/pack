import { Link } from 'react-router'
import { KeyIcon, PackageIcon, PlusIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Frame, PanelHead } from '@/components/Frame'
import { useTitle } from '@/components/Layout'
import { PackageList } from '@/components/PackageList'
import { PageHeader } from '@/components/PageHeader'
import { RequireAuth } from '@/components/RequireAuth'
import { EmptyState, ErrorNote, ListSkeleton } from '@/components/States'
import { useMine } from '@/lib/queries'
import type { User } from '@/lib/types'

export function Dashboard() {
  useTitle('Dashboard')
  return <RequireAuth what="see your packages">{(user) => <Mine user={user} />}</RequireAuth>
}

function Mine({ user }: { user: User }) {
  const mine = useMine()

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        eyebrow={<span className="normal-case tracking-normal">@{user.login}</span>}
        title="Your packages"
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/tokens">
                <KeyIcon /> Tokens
              </Link>
            </Button>
            <Button asChild>
              <Link to="/new">
                <PlusIcon weight="bold" /> Add package
              </Link>
            </Button>
          </>
        }
      >
        Packages in GitHub repositories you can push to.
      </PageHeader>
      <div className="mt-7">
        {mine.isPending && <ListSkeleton rows={4} />}
        {mine.isError && <ErrorNote error={mine.error} />}
        {mine.data && mine.data.results.length === 0 && (
          <EmptyState icon={<PackageIcon />} title="No packages yet">
            Add a GitHub repository with an Echo module and a semver tag.
            <div className="mt-3">
              <Button asChild size="sm">
                <Link to="/new">
                  <PlusIcon weight="bold" /> Add package
                </Link>
              </Button>
            </div>
          </EmptyState>
        )}
        {mine.data && mine.data.results.length > 0 && (
          <Frame>
            <PanelHead index="01" title="Packages" note={`@${user.login}`} />
            <PackageList packages={mine.data.results} numbered />
          </Frame>
        )}
      </div>
    </div>
  )
}
