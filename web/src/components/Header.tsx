import { Link, useLocation, useSearchParams } from 'react-router'
import { GaugeIcon, KeyIcon, PlusIcon, SignOutIcon } from '@phosphor-icons/react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar } from './Avatar'
import { Wordmark } from './Logo'
import { SearchBox } from './SearchBox'
import { SignInButton } from './SignInButton'
import { ThemeToggle } from './ThemeToggle'
import { getToken } from '@/lib/api'
import { useSignOut } from '@/lib/auth'
import { useMe } from '@/lib/queries'
import { cn } from '@/lib/utils'

function UserMenu() {
  const me = useMe()
  const signOut = useSignOut()

  if (me.isPending) return <span className="skeleton size-[22px] rounded-full!" />
  // a stored token that the server could not check (it is down) is not a reason to offer sign-in
  if (!me.data) return me.isError && getToken() ? null : <SignInButton />

  const user = me.data
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="grid size-[26px] place-items-center rounded-full outline-none focus-visible:shadow-[var(--focus)]" aria-label="Account menu">
        <Avatar user={user} />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuLabel>
          <div className="font-medium">{user.name || user.login}</div>
          <div className="font-mono text-[12px] text-muted-foreground">@{user.login}</div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/dashboard">
            <GaugeIcon /> Dashboard
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/new">
            <PlusIcon /> Add package
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/tokens">
            <KeyIcon /> Tokens
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void signOut()}>
          <SignOutIcon /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const nav = [
  { to: '/', label: 'Packages', on: (p: string) => p === '/' || p === '/search' || p.startsWith('/packages/') || p.startsWith('/vendors/') },
  { to: '/docs/publishing', label: 'Docs', on: (p: string) => p.startsWith('/docs') },
  { to: '/new', label: 'Publish', on: (p: string) => p === '/new' },
]

export function Header() {
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  // these pages have their own large search box
  const ownSearch = pathname === '/' || pathname === '/search'
  const q = pathname === '/search' ? (params.get('q') ?? '') : ''

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/75">
      <div className="flex h-10 items-center gap-1.5 pr-3 pl-3.5 sm:pr-4 sm:pl-5">
        <Link to="/" aria-label="pack home" className="mr-2 shrink-0 rounded-sm sm:mr-3.5">
          <Wordmark />
        </Link>
        <nav aria-label="Main" className="flex gap-0.5 font-mono text-[12px] font-medium tracking-[0.08em] uppercase">
          {nav.map((n) => {
            const on = n.on(pathname)
            return (
              <Link
                key={n.to}
                to={n.to}
                aria-current={on ? 'page' : undefined}
                className={cn(
                  'flex h-6 items-center rounded-sm px-2 transition-colors duration-75 hover:bg-accent hover:text-foreground',
                  on ? 'bracketed text-foreground' : 'text-muted-foreground',
                  n.to === '/new' && 'max-sm:hidden',
                )}
              >
                {n.label}
              </Link>
            )
          })}
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          {!ownSearch && <SearchBox initial={q} key={pathname} className="hidden w-[220px] md:flex" hotkey />}
          <ThemeToggle />
          <UserMenu />
        </div>
      </div>
      {!ownSearch && (
        <div className="border-t border-rule px-4 py-2 md:hidden">
          <SearchBox initial={q} key={pathname} />
        </div>
      )}
    </header>
  )
}
