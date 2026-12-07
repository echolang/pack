import { Link } from 'react-router'
import { EchoMark } from './Logo'

export function Footer() {
  return (
    <footer className="mt-16 border-t border-border">
      <div className="lbl flex flex-wrap items-center gap-x-[18px] gap-y-2 px-4 py-2.5 text-faint sm:px-6">
        <Link to="/" aria-label="pack home" className="rounded-sm">
          <EchoMark className="size-4" />
        </Link>
        <span>pack.echoc.dev</span>
        <span className="max-sm:hidden">// an index, not a store</span>
        <span className="flex-1" />
        <Link to="/docs/publishing" className="hover:text-foreground">Publishing</Link>
        <Link to="/docs/repositories" className="hover:text-foreground">Repositories</Link>
        <a href="/epm.json" className="hover:text-foreground">epm.json</a>
        <span className="max-sm:hidden">built with echo</span>
      </div>
    </footer>
  )
}
