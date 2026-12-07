import { Link, useSearchParams } from 'react-router'
import { MagnifyingGlassIcon } from '@phosphor-icons/react'
import { Frame, PanelHead } from '@/components/Frame'
import { useTitle } from '@/components/Layout'
import { PackageList } from '@/components/PackageList'
import { Pagination } from '@/components/Pagination'
import { SearchBox } from '@/components/SearchBox'
import { EmptyState, ErrorNote, ListSkeleton } from '@/components/States'
import { useSearch } from '@/lib/queries'
import { cn } from '@/lib/utils'

export function Search() {
  const [params] = useSearchParams()
  const q = (params.get('q') ?? '').trim()
  const page = Math.max(1, Number(params.get('page')) || 1)
  const search = useSearch(q, page)
  useTitle(q ? `Search: ${q}` : 'Search')

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <SearchBox initial={q} size="lg" autoFocus={!q} />
      {!q && (
        <EmptyState icon={<MagnifyingGlassIcon />} title="Search for a package" className="mt-8">
          Search by name, description or keyword.
        </EmptyState>
      )}
      {q && (
        <>
          <h1 className="prompt mt-1 mb-5 font-mono text-[22px] font-medium tracking-[-0.04em] md:mt-8">
            <span className="text-faint">search </span>
            {q}
          </h1>
          {search.isPending && <ListSkeleton rows={6} />}
          {search.isError && <ErrorNote error={search.error} />}
          {search.data && search.data.results.length === 0 && (
            <EmptyState icon={<MagnifyingGlassIcon />} title={page > 1 ? 'No more results' : 'No packages match'}>
              {page > 1 ? (
                <Link to={`/search?q=${encodeURIComponent(q)}`} className="text-link hover:underline">Back to the first page</Link>
              ) : (
                <>Try a shorter word, or a part of the name like <span className="font-mono">http</span>.</>
              )}
            </EmptyState>
          )}
          {search.data && search.data.results.length > 0 && (
            <Frame className={cn(search.isPlaceholderData && 'opacity-60 transition-opacity')}>
              <PanelHead index="01" title="Results" note={search.isFetching && !search.isPending ? 'updating…' : `page ${search.data.page}`} />
              <PackageList packages={search.data.results} numbered start={(search.data.page - 1) * 20 + 1} />
              <Pagination
                page={search.data.page}
                more={search.data.more}
                href={(p) => `/search?q=${encodeURIComponent(q)}${p > 1 ? `&page=${p}` : ''}`}
              />
            </Frame>
          )}
        </>
      )}
    </div>
  )
}
