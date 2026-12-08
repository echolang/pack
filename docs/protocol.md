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

## What pack adds

These endpoints are pack's own, not part of the protocol:

- `GET /dl/{name}/{version}` counts a download and redirects to GitHub's tarball of the commit.
- `/api/v1/…` covers search, package pages, download numbers (`overview` for the registry, a
  weekly `spark` on every listed package), the main module of a workspace member (`root`, with
  its folder in `path`), sign-in, tokens, sync, publish, yank and abandon.
  `epack` and the web UI use it, and every request to it is signed (below).

### Calling the API

Nothing under `/api/v1` answers without a signed session, except the request that opens one. The
protocol above (`/epm.json`, `/p/`, `/dl/`, `/search.json`) needs none.

1. `POST /api/v1/auth/session` with `{}` opens a session for nobody, enough to search and read.
   With `{"token": "pack_…"}` it opens one for the token's owner, which does what the token's
   scopes say and stops working the moment the token is revoked or expires. The answer,
   `{"id": "…", "secret": "…", "expires_at": "…"}`, is the only time the secret is sent.
2. Every request after carries

   ```txt
   Authorization: Nexus-Sig id=<session id>,ts=<unix seconds>,sig=<hex>
   ```

   where `sig` is the hex HMAC-SHA256, under the secret, of four lines: the method, the target as
   sent (path and query), the same unix time, and the hex SHA-256 of the body (of the empty string
   when there is none).

```txt
POST
/api/v1/publish
1730540000
9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08
```

The time may be five minutes off the server's either way. A `401` carries a `reason`:
`session_required` (no signature), `signature_invalid`, `signature_stale`, `session_ended` (open a
new one), `signed_in_required` (a session for nobody, where a person is needed), `token_unknown`
or `token_revoked`. The web UI signs in with GitHub onto the session it already holds. Sessions
for nobody last an hour from their last use, those of a person 30 days. `scripts/sign.sh` does all
of it with curl and openssl.
