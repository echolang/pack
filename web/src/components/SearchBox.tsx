import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { MagnifyingGlassIcon } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'

/**
 * The package search. `lg` is the hero's query line with its Search key; `sm` the header field,
 * which `/` focuses when `hotkey` is set.
 */
export function SearchBox({ initial = '', size = 'sm', autoFocus, hotkey, className }: { initial?: string; size?: 'sm' | 'lg'; autoFocus?: boolean; hotkey?: boolean; className?: string }) {
  const [q, setQ] = useState(initial)
  const navigate = useNavigate()
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => setQ(initial), [initial])

  useEffect(() => {
    if (!hotkey) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target as HTMLElement | null
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
      if (!input.current?.offsetParent) return
      e.preventDefault()
      input.current.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [hotkey])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const term = q.trim()
    if (term) navigate(`/search?q=${encodeURIComponent(term)}`)
  }

  const field = (
    <input
      ref={input}
      type="search"
      name="q"
      value={q}
      onChange={(e) => setQ(e.target.value)}
      autoFocus={autoFocus}
      placeholder={size === 'lg' ? 'calendar, http, mysql…' : 'Search packages'}
      aria-label="Search packages"
      autoComplete="off"
      spellCheck={false}
      className="h-full min-w-0 flex-1 border-0 bg-transparent text-foreground outline-none placeholder:text-faint focus-visible:shadow-none [&::-webkit-search-cancel-button]:hidden"
    />
  )

  if (size === 'lg') {
    return (
      <form
        role="search"
        onSubmit={submit}
        className={cn(
          'ticks relative flex h-8 items-stretch border border-input bg-field font-mono text-[14px] transition-[border-color] duration-75 [--tick-len:4px] hover:border-faint focus-within:border-brand focus-within:[--tick-now:7px] before:-inset-1!',
          className,
        )}
      >
        <span aria-hidden className="flex items-center pr-2 pl-2.5 whitespace-nowrap text-link select-none">query ›</span>
        {field}
        <button
          type="submit"
          className="group -my-px -mr-px flex items-center gap-2.5 bg-primary pr-3 pl-3.5 font-sans text-[13px] font-medium text-primary-foreground transition-colors duration-75 outline-none hover:bg-primary-hover focus-visible:shadow-[var(--focus)] active:brightness-88"
        >
          Search
          <kbd className="font-mono text-[12px] opacity-60 transition-[opacity,transform] duration-75 group-hover:translate-x-0.5 group-hover:opacity-100">↵</kbd>
        </button>
      </form>
    )
  }

  return (
    <form
      role="search"
      onSubmit={submit}
      className={cn(
        'flex h-[26px] w-full items-center gap-1.5 rounded-sm border border-input bg-field pr-1 pl-2 text-[12px] text-faint transition-[border-color] duration-75 hover:border-faint focus-within:border-brand focus-within:shadow-[var(--focus)]',
        className,
      )}
    >
      <MagnifyingGlassIcon aria-hidden className="size-3.5 shrink-0" />
      {field}
      {hotkey && <kbd className="rounded-xs border border-input px-1 py-0.5 font-mono text-[11px] leading-none text-muted-foreground">/</kbd>}
    </form>
  )
}
