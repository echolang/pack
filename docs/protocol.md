# The epm repository protocol, version 1

A repository tells epm which versions of a package exist, what each one requires, where its
archive is, and which hashes that archive must have. pack (pack.echoc.dev) is one implementation,
and anybody can run another. Every request epm makes is a plain `GET` that returns JSON from a
stable path, so a folder of static files on any web host is a complete repository.

> Status: draft. It is fixed once epm ships repository support.

## Declaring repositories

A project lists the repositories it uses in its `module.eco`, in priority order. pack comes last on
its own unless it is turned off:

```echo
#[epm::repository: { name: "acme", url: "https://packages.acme.dev" }]
#[epm::repository: { name: "pack", disabled: true }]   // only to opt out of pack

#[requires: "echopack/calendar" { version: "^0.1.2" }]                      // first repository that knows it
#[requires: "acme/billing" { version: "^2.0", source: repository "acme" }]  // only this repository
#[requires: "echolang/libcurl" { version: "^1", source: git "https://github.com/echolang/libcurl" }]
```

A name is looked up in one place only: the first repository that knows the name answers for it,
and later repositories are never asked. A public repository therefore can't shadow a private
package. Only the root module's repositories count; a dependency's `#[epm::repository:]` is ignored.
For local work, `EPM_PACK_URL` replaces pack's address.

## Discovery: `GET {base}/epm.json`

```json
{
  "protocol": 1,
  "name": "pack",
  "packages": "https://pack.echoc.dev/p/{name}.json",
  "search": "https://pack.echoc.dev/search.json?q={query}"
}
```

| Field | |
|---|---|
| `protocol` | Always `1` for this document. epm refuses a repository with a version it does not know. |
| `name` | A short name, for messages. |
| `packages` | URL template for package metadata. `{name}` is the package name with its slashes kept. |
| `search` | Optional. URL template for search; `{query}` is URL-encoded. |

### Search: `GET {search}`

`epm search` asks every repository that has a `search` template and prints what each answers:

```json
{
  "results": [
    { "name": "echopack/calendar", "description": "Calendar, Date handling and formatting for Echo", "version": "0.1.2", "downloads": 1234 }
  ]
}
```

| Field | |
|---|---|
| `results[].name` | The package name, as `epm add` takes it. An entry without one is skipped. |
| `results[].description` | Optional. One line. |
| `results[].version` | Optional. The newest version that is not yanked. |
| `results[].downloads` | Optional. An integer; epm does not print it today. |

The order is the repository's. A failing search is reported and the other repositories are still asked.

## Package metadata: `GET {packages}`

`echopack/nexus/modules/http` maps to `…/p/echopack/nexus/modules/http.json`. A `404` means this
repository doesn't have the package. Any other failure stops the resolve; it is never read as "not
here".

```json
{
  "name": "echopack/calendar",
  "description": "Calendar, Date handling and formatting for Echo",
  "abandoned": null,
  "source": { "kind": "git", "url": "https://github.com/echopack/calendar" },
  "versions": [
    {
      "version": "0.1.2",
      "tag": "v0.1.2",
      "rev": "2f6c…40 hex",
      "echoc": ">=0.14.0",
      "yanked": false,
      "requires": [
        { "name": "echopack/container", "version": "^0.1.0", "source": null }
      ],
      "tools": [
        { "name": "cal", "requires": [{ "name": "echolang/libcommand", "version": "^0.1", "source": null }] }
      ],
      "dist": {
        "kind": "tar.gz",
        "url": "https://pack.echoc.dev/dl/echopack/calendar/0.1.2",
        "sha256": "…archive hash…",
        "path": "",
        "tree": "…epm tree hash…"
      }
    }
  ]
}
```

| Field | |
|---|---|
| `abandoned` | `null`, or `{ "replacement": "vendor/name" }` (the replacement may be `null`). epm warns about it. |
| `source` | The repository the code lives in. Packages of one repository at the same `rev` share one checkout, the way nested packages do today. |
| `versions[].version` | A semver version, unique within the package. |
| `versions[].rev` | The 40-hex commit the archive was made from. |
| `versions[].echoc` | Optional. The compiler range from `#[epm::echoc:]`. |
| `versions[].yanked` | A yanked version is never picked by a new resolve. A lock file that already names it still installs it. |
| `versions[].requires` | What a dependent compiles: the version's file-scope `#[requires:]` and those of its `#[target: lib]` scopes, so epm never fetches a manifest while resolving. `"source": null` means "resolve through the consumer's repositories"; otherwise it is `{ "kind": "git", "url": … }`. |
| `versions[].tools` | Optional. Each `public: true` target that requires something, with what it requires, in the shape of `requires`. epm installs them for a project that requires the package itself, so `epm run <tool>` builds; a package required only through another never brings them. |
| `dist.kind` | `tar.gz`. The archive has exactly one top-level directory, which epm strips. |
| `dist.url` | Where the archive is. It may redirect. |
| `dist.sha256` | SHA-256 of the archive bytes. |
| `dist.path` | The package's directory inside the archive, after stripping; empty for the root. |
| `dist.tree` | epm's tree hash (v2) of the package's directory once extracted, as `epm verify` computes it. |

### Rules

- **Versions don't change.** Once served, a version's `rev`, `dist.sha256` and `dist.tree` stay the
  same forever. Only `yanked` may change, and `requires` and `tools` when the same commit is read
  again (pack read no `tools` before they were part of the protocol).
- **The tree hash is what counts.** epm checks the archive hash first. If the archive differs but the
  extracted tree matches `dist.tree` (a host recompressed its archives, for example), epm warns and
  goes on. If the tree differs, the install fails. The lock file keeps the tree hash, as it does
  for git dependencies.
- **Yanked versions stay listed**, so locked installs keep working.

## The client's User-Agent

epm sends one User-Agent on every request: the compiler it ships with, the system and the processor,
and `ci` when the `CI` environment variable is set.

```txt
epm/0.18.0 echoc/0.18.0 (linux; x86_64; ci)
```

The system is `darwin`, `linux` or `windows`, and the processor `arm64` or `x86_64`, `other` for
anything else. A repository may count downloads by it. pack counts each download by echoc version
and by system and processor, and nothing else about who downloaded: no address, no country. Any other
client counts the same, under `unknown`.
