import { useCallback, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowRightIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useTitle } from '@/components/Layout'
import { PageHeader } from '@/components/PageHeader'
import { RequireAuth } from '@/components/RequireAuth'
import { RunPanel } from '@/components/RunPanel'
import { ErrorNote } from '@/components/States'
import { api, ApiError } from '@/lib/api'
import { githubRepo } from '@/lib/format'
import type { Run, Summary } from '@/lib/types'

export function NewPackage() {
  useTitle('Add a package')
  return <RequireAuth what="add a package">{() => <AddForm />}</RequireAuth>
}

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: ReactNode; error?: string; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? <p className="text-[13px] text-negative">{error}</p> : hint ? <p className="text-[13px] text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

function AddForm() {
  const client = useQueryClient()
  const [repository, setRepository] = useState('')
  const [path, setPath] = useState('')
  const [name, setName] = useState('')
  const [members, setMembers] = useState(true)
  const [touched, setTouched] = useState(false)
  const [done, setDone] = useState<Run | null>(null)

  const gh = githubRepo(repository)
  const cleanPath = path.trim().replace(/^\/+|\/+$/g, '')
  const fallback = gh ? `${gh.owner}/${gh.repo}${cleanPath ? `/${cleanPath}` : ''}`.toLowerCase() : 'owner/repo[/path]'
  const repoError = touched && repository.trim() && !gh ? 'Use a GitHub URL like https://github.com/owner/repo.' : undefined

  const add = useMutation({
    mutationFn: () =>
      api<{ package: Summary; run: Run }>('packages', {
        method: 'POST',
        body: { repository: repository.trim(), path: cleanPath, name: name.trim(), members },
      }),
    onSuccess: () => void client.invalidateQueries({ queryKey: ['mine'] }),
  })

  const fieldError = (f: string) =>
    add.error instanceof ApiError ? add.error.problem.errors?.find((e) => e.field === f)?.message : undefined

  const onFinish = useCallback(
    (run: Run) => {
      setDone(run)
      if (add.data) void client.invalidateQueries({ queryKey: ['package', add.data.package.name] })
    },
    [client, add.data],
  )

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!gh) return
    add.mutate()
  }

  if (add.data) {
    const pkg = add.data.package
    return (
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
        <PageHeader eyebrow="added" title={<span className="break-all">{pkg.name}</span>}>
          pack is reading the repository's tags now.
        </PageHeader>
        <RunPanel id={add.data.run.id} onFinish={onFinish} className="mt-6" />
        <div className="mt-5 flex flex-wrap gap-2">
          <Button asChild variant={done ? 'default' : 'outline'}>
            <Link to={`/packages/${pkg.name}`}>
              Go to the package <ArrowRightIcon />
            </Link>
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              add.reset()
              setDone(null)
              setRepository('')
              setPath('')
              setName('')
              setTouched(false)
            }}
          >
            Add another
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader eyebrow="new package" title="Add a package">
        pack reads the semver tags of a public GitHub repository and lists each as a version. You need push access to it.
      </PageHeader>
      <form onSubmit={submit} className="frame mt-7 grid gap-5 p-4 sm:p-5" noValidate>
        <Field id="repository" label="Repository" error={fieldError('repository') ?? repoError} hint="The GitHub URL of the repository.">
          <Input
            id="repository"
            className="font-mono"
            value={repository}
            onChange={(e) => setRepository(e.target.value)}
            onBlur={() => setTouched(true)}
            placeholder="https://github.com/owner/repo"
            aria-invalid={!!(fieldError('repository') ?? repoError)}
            autoFocus
            required
            spellCheck={false}
            autoCapitalize="off"
            inputMode="url"
          />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="path" label="Directory (optional)" error={fieldError('path')} hint="Where module.eco is, if not at the root.">
            <Input
              id="path"
              className="font-mono"
              value={path}
              onChange={(e) => setPath(e.target.value)}
              placeholder="modules/http"
              aria-invalid={!!fieldError('path')}
              spellCheck={false}
              autoCapitalize="off"
            />
          </Field>
          <Field id="name" label="Name (optional)" error={fieldError('name')} hint="Leave empty to use the default.">
            <Input
              id="name"
              className="font-mono"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={fallback}
              aria-invalid={!!fieldError('name')}
              spellCheck={false}
              autoCapitalize="off"
            />
          </Field>
        </div>
        <div className="flex items-start gap-2.5">
          <Checkbox id="members" checked={members} onCheckedChange={(c) => setMembers(c === true)} className="mt-0.5" />
          <div className="grid gap-1">
            <Label htmlFor="members">Also register workspace members</Label>
            <p className="text-[13px] text-muted-foreground">
              Every <span className="font-mono">#[workspace:]</span> member with a module becomes its own package. Examples and tests are skipped.
            </p>
          </div>
        </div>
        {add.isError && !fieldError('repository') && !fieldError('path') && !fieldError('name') && <ErrorNote error={add.error} />}
        <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
          <p className="hidden text-[13px] text-muted-foreground sm:block">Nothing is uploaded. pack keeps metadata and hashes.</p>
          <Button type="submit" disabled={add.isPending} className="max-sm:w-full">
            {add.isPending ? 'Adding…' : 'Add package'}
          </Button>
        </div>
      </form>
      <p className="mt-5 text-[13px] text-muted-foreground">
        Prefer the command line? Run <span className="font-mono text-foreground">epack publish</span> in the repository.{' '}
        <Link to="/docs/publishing" className="text-link hover:underline">How publishing works</Link>
      </p>
    </div>
  )
}
