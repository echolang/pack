import { lazy, Suspense, type ComponentProps } from 'react'
import { Skeleton } from '@/components/ui/skeleton'

// the markdown renderer and the chart library are the two heavy parts: loaded with the pages that need them
const MarkdownImpl = lazy(() => import('./Markdown').then((m) => ({ default: m.Markdown })))
const ChartImpl = lazy(() => import('./DownloadsChart').then((m) => ({ default: m.DownloadsChart })))

export function Markdown(props: ComponentProps<typeof MarkdownImpl>) {
  return (
    <Suspense
      fallback={
        <div className="space-y-3" aria-busy>
          <Skeleton className="h-7 w-1/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-28 w-full" />
        </div>
      }
    >
      <MarkdownImpl {...props} />
    </Suspense>
  )
}

export function DownloadsChart(props: ComponentProps<typeof ChartImpl>) {
  return (
    <Suspense fallback={<Skeleton className="h-[112px] w-full" />}>
      <ChartImpl {...props} />
    </Suspense>
  )
}
