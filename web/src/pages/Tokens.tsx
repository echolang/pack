import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { KeyIcon, TrashIcon, WarningIcon } from '@phosphor-icons/react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { useTitle } from '@/components/Layout'
import { PageHeader } from '@/components/PageHeader'
import { RequireAuth } from '@/components/RequireAuth'
import { CodeBlock, Command } from '@/components/Snippet'
import { CopyButton } from '@/components/CopyButton'
import { EmptyState, ErrorNote, problemText } from '@/components/States'
import { api } from '@/lib/api'
import { ago, date } from '@/lib/format'
import { useTokens } from '@/lib/queries'
import type { Scope, Token } from '@/lib/types'
import { cn } from '@/lib/utils'

const scopes: { id: Scope; label: string; text: string }[] = [
  { id: 'publish', label: 'publish', text: 'Publish new versions (epack publish, the GitHub Action)' },
  { id: 'sync', label: 'sync', text: 'Ask pack to read new tags' },
  { id: 'yank', label: 'yank', text: 'Yank and unyank versions' },
]

const lifetimes = [
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' },
  { days: 365, label: '1 year' },
  { days: 0, label: 'Never' },
]

export const actionYaml = `on: { push: { tags: ['v*'] } }
jobs:
  pack:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: echopack/pack/publish-action@v1
        with: { token: \${{ secrets.PACK_TOKEN }} }`

export function Tokens() {
  useTitle('Tokens')
  return <RequireAuth what="manage tokens">{() => <TokensView />}</RequireAuth>
}

function TokensView() {
  const tokens = useTokens(true)
  const [created, setCreated] = useState<string | null>(null)

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader eyebrow="API tokens" title="Tokens">
        Tokens let <span className="font-mono text-foreground">epack</span> and CI publish, sync and yank for you.
      </PageHeader>

      {created && <NewToken token={created} onDismiss={() => setCreated(null)} />}

      <section className="mt-8">
        <h2 className="mb-3 font-mono text-[16px] font-medium tracking-[-0.03em]">Your tokens</h2>
        {tokens.isPending && (
          <div className="space-y-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        )}
        {tokens.isError && <ErrorNote error={tokens.error} />}
        {tokens.data && tokens.data.tokens.length === 0 && (
          <EmptyState icon={<KeyIcon />} title="No tokens yet">
            Create one below to use with epack or a GitHub Action.
          </EmptyState>
        )}
        {tokens.data && tokens.data.tokens.length > 0 && (
          <ul className="frame divide-y divide-rule">
            {tokens.data.tokens.map((t) => (
              <TokenRow key={t.id} token={t} />
            ))}
          </ul>
        )}
      </section>

      <CreateToken onCreated={setCreated} />

      <section className="mt-10">
        <h2 className="font-mono text-[16px] font-medium tracking-[-0.03em]">Use it with epack</h2>
        <p className="mt-1 mb-3 text-[13px] text-muted-foreground">
          <span className="font-mono">epack login</span> asks for the token and keeps it in{' '}
          <span className="font-mono">~/.config/echo/epack.json</span>.
        </p>
        <Command command="epack login" />
        <p className="mt-5 mb-3 text-[13px] text-muted-foreground">
          In CI, set <span className="font-mono text-foreground">PACK_TOKEN</span> instead. To publish every tag you push, save the token as the
          repository secret <span className="font-mono text-foreground">PACK_TOKEN</span> and add this workflow:
        </p>
        <CodeBlock title=".github/workflows/pack.yml" code={actionYaml} />
      </section>
    </div>
  )
}

function TokenRow({ token }: { token: Token }) {
  const client = useQueryClient()
  const [confirm, setConfirm] = useState(false)
  const expired = !!token.expires_at && new Date(token.expires_at).getTime() < Date.now()
  const revoke = useMutation({
    mutationFn: () => api<void>(`tokens/${token.id}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast.success(`Revoked ${token.name}`)
      setConfirm(false)
      void client.invalidateQueries({ queryKey: ['tokens'] })
    },
    onError: (e) => {
      const p = problemText(e)
      toast.error(p.title, { description: p.detail })
    },
  })

  return (
    <li className="flex flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{token.name}</span>
          <code className="font-mono text-[12.5px] text-muted-foreground">{token.hint}</code>
          {expired && <Badge variant="negative">expired</Badge>}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-1">
          {token.scopes.map((s) => (
            <Badge key={s} variant="outline">
              {s}
            </Badge>
          ))}
        </div>
        <p className="mt-1.5 text-[12px] text-muted-foreground">
          Created {date(token.created_at)} · {token.last_used_at ? `last used ${ago(token.last_used_at)}` : 'never used'} ·{' '}
          {token.expires_at ? `${expired ? 'expired' : 'expires'} ${date(token.expires_at)}` : 'does not expire'}
        </p>
      </div>
      <Button variant="ghost" size="sm" className="self-start text-muted-foreground hover:text-negative sm:self-center" onClick={() => setConfirm(true)}>
        <TrashIcon /> Revoke
      </Button>
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Revoke {token.name}?</DialogTitle>
            <DialogDescription>Anything that uses this token stops working right away. This cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={() => revoke.mutate()} disabled={revoke.isPending}>
              {revoke.isPending ? 'Revoking…' : 'Revoke token'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </li>
  )
}

function NewToken({ token, onDismiss }: { token: string; onDismiss: () => void }) {
  return (
    <div className="enter mt-6 rounded-sm border border-positive/30 bg-positive-soft p-3.5" role="status">
      <p className="font-semibold text-positive-ink">Your new token</p>
      <div className="mt-2.5 flex items-center gap-2 rounded-sm border border-border bg-card py-0.5 pr-0.5 pl-2.5">
        <code className="min-w-0 flex-1 overflow-x-auto font-mono text-[13px] whitespace-nowrap [scrollbar-width:none]">{token}</code>
        <CopyButton text={token} label="Copy token" />
      </div>
      <p className="mt-2.5 flex gap-2 text-[13px] text-warning-ink">
        <WarningIcon weight="fill" className="mt-0.5 size-3.5 shrink-0" />
        Copy it now. pack keeps only a hash, so it can't show this token again.
      </p>
      <Button variant="outline" size="sm" className="mt-3" onClick={onDismiss}>
        I've saved it
      </Button>
    </div>
  )
}

function CreateToken({ onCreated }: { onCreated: (token: string) => void }) {
  const client = useQueryClient()
  const [name, setName] = useState('')
  const [chosen, setChosen] = useState<Scope[]>(['publish'])
  const [days, setDays] = useState(90)

  const create = useMutation({
    mutationFn: () => api<Token & { token: string }>('tokens', { method: 'POST', body: { name: name.trim(), scopes: chosen, days } }),
    onSuccess: (t) => {
      onCreated(t.token)
      setName('')
      void client.invalidateQueries({ queryKey: ['tokens'] })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim() || chosen.length === 0) return
    create.mutate()
  }

  return (
    <section className="mt-10">
      <h2 className="font-mono text-[16px] font-medium tracking-[-0.03em]">Create a token</h2>
      <form onSubmit={submit} className="frame mt-3 grid gap-5 p-4 sm:p-5">
        <div className="grid gap-1.5">
          <Label htmlFor="token-name">Name</Label>
          <Input id="token-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. laptop, calendar CI" maxLength={80} required />
        </div>
        <fieldset className="grid gap-2.5">
          <legend className="lbl mb-2.5 text-muted-foreground">Scopes</legend>
          {scopes.map((s) => (
            <div key={s.id} className="flex items-start gap-2.5">
              <Checkbox
                id={`scope-${s.id}`}
                checked={chosen.includes(s.id)}
                onCheckedChange={(c) => setChosen((cur) => (c === true ? [...cur, s.id] : cur.filter((x) => x !== s.id)))}
                className="mt-0.5"
              />
              <Label htmlFor={`scope-${s.id}`} className="block leading-snug font-normal">
                <span className="font-mono text-[13.5px] font-medium">{s.label}</span>
                <span className="ml-2 text-muted-foreground">{s.text}</span>
              </Label>
            </div>
          ))}
        </fieldset>
        <fieldset>
          <legend className="lbl mb-2.5 text-muted-foreground">Expires</legend>
          <div role="radiogroup" className="inline-flex flex-wrap gap-0.5 rounded-sm bg-muted p-0.5 shadow-[inset_0_0_0_1px_var(--border)]">
            {lifetimes.map((l) => (
              <button
                key={l.days}
                type="button"
                role="radio"
                aria-checked={days === l.days}
                onClick={() => setDays(l.days)}
                className={cn(
                  'h-[22px] rounded-xs px-2.5 text-[12px] transition-colors duration-75',
                  days === l.days ? 'bg-card font-medium text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.1)]' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {l.label}
              </button>
            ))}
          </div>
        </fieldset>
        {create.isError && <ErrorNote error={create.error} />}
        <div className="flex justify-end border-t border-border pt-4">
          <Button type="submit" disabled={create.isPending || !name.trim() || chosen.length === 0} className="max-sm:w-full">
            {create.isPending ? 'Creating…' : 'Create token'}
          </Button>
        </div>
      </form>
    </section>
  )
}
