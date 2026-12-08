import { Link, useParams, useSearchParams } from 'react-router'
import { GithubLogoIcon, PackageIcon, UsersIcon } from '@phosphor-icons/react'
import { Frame, PanelHead } from '@/components/Frame'
import { useTitle } from '@/components/Layout'
import { PackageList } from '@/components/PackageList'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorNote, ListSkeleton } from '@/components/States'
import { ApiError } from '@/lib/api'
import { useVendor } from '@/lib/queries'

export function VendorPage() {
  const name = useParams().name ?? ''
  const [params] = useSearchParams()
  const page = Math.max(1, Number(params.get('page')) || 1)
  const vendor = useVendor(name, page)
  useTitle(name)

  if (vendor.isError && vendor.error instanceof ApiError && vendor.error.status === 404) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <EmptyState icon={<UsersIcon />} title="No such vendor">
          No packages are published under <span className="font-mono text-foreground">{name}</span>.{' '}
          <Link to="/" className="text-link hover:underline">Back home</Link>
        </EmptyState>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader eyebrow="vendor" title={name}>
        {vendor.data?.github_owner && (
          <a
            href={`https://github.com/${vendor.data.github_owner}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[13px] hover:text-foreground"
          >
            <GithubLogoIcon weight="fill" className="size-3.5" />
            github.com/{vendor.data.github_owner}
          </a>
        )}
      </PageHeader>
      <div className="mt-7">
        {vendor.isPending && <ListSkeleton rows={6} />}
        {vendor.isError && <ErrorNote error={vendor.error} />}
        {vendor.data && vendor.data.results.length === 0 && (
          <EmptyState icon={<PackageIcon />} title="No packages yet" />
        )}
        {vendor.data && vendor.data.results.length > 0 && (
          <Frame>
            <PanelHead index="01" title="Packages" note={name} />
            <PackageList packages={vendor.data.results} numbered start={(vendor.data.page - 1) * 20 + 1} />
            <Pagination
              page={vendor.data.page}
              more={vendor.data.more}
              href={(p) => `/vendors/${encodeURIComponent(name)}${p > 1 ? `?page=${p}` : ''}`}
            />
          </Frame>
        )}
      </div>
    </div>
  )
}
