import { Link } from 'react-router'
import { ArrowLeftIcon, ArrowRightIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'

/** Previous and next links; `href(page)` builds the link for a page. */
export function Pagination({ page, more, href }: { page: number; more: boolean; href: (page: number) => string }) {
  if (page <= 1 && !more) return null
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-4 border-t border-border px-3 py-2">
      {page > 1 ? (
        <Button asChild variant="outline" size="sm">
          <Link to={href(page - 1)}>
            <ArrowLeftIcon /> Previous
          </Link>
        </Button>
      ) : (
        <span />
      )}
      <span className="lbl text-faint">page {page}</span>
      {more ? (
        <Button asChild variant="outline" size="sm">
          <Link to={href(page + 1)}>
            Next <ArrowRightIcon />
          </Link>
        </Button>
      ) : (
        <span />
      )}
    </nav>
  )
}
