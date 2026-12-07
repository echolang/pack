import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { useTitle } from '@/components/Layout'
import { SearchBox } from '@/components/SearchBox'

export function NotFound() {
  useTitle('Not found')
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-24 text-center">
      <p className="lbl text-cyan">[ 404 ]</p>
      <h1 className="prompt mt-3 font-mono text-[28px] font-medium tracking-[-0.04em]">Nothing here</h1>
      <p className="mt-2 text-[13.5px] text-muted-foreground">This page does not exist. Maybe the package you want does.</p>
      <SearchBox className="mt-6" hotkey />
      <Button asChild variant="link" className="mt-4">
        <Link to="/">Back home</Link>
      </Button>
    </div>
  )
}
