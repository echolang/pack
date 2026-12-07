# pack

The Echo package repository, served at [pack.echoc.dev](https://pack.echoc.dev).

pack is an index, not a store. It keeps each version's metadata and two hashes, and routes every
download to GitHub's tarball of the version's commit through a counting redirect. epm talks to it,
and to any other repository, through the protocol in [docs/protocol.md](docs/protocol.md):

```bash
epm add echopack/calendar
```

| | |
|---|---|
| `src/` | the server: nexus on Postgres (carbon), GitHub sign-in, imports as background tasks |
| `c/treehash.c` | epm's tree hash, byte for byte |
| `web/` | the web UI: React, Vite, Tailwind, shadcn; embedded into the binary by `scripts/web.sh` |
| `epack/` | `epack publish` and friends, the CLI that tells pack about new tags; every change on master is released as a binary |
| `publish-action/` | the GitHub Action around `epack publish`; it downloads epack's release binary |
| `docs/` | the protocol, publishing, running pack |

```bash
scripts/dev.sh                         # Postgres 17 in Docker, migrations, serve on :8080
./ecobuild/pack import --repository https://github.com/echopack/calendar
echoc test --target unit               # no database needed
scripts/smoke.sh                       # end to end against GitHub, with a database of its own
(cd epack && epm install && echoc test)
```

The endpoints:

| | |
|---|---|
| `GET /epm.json`, `GET /p/{name}.json`, `GET /search.json?q=` | the repository protocol |
| `GET /dl/{name}/{version}` | counts the download, redirects to GitHub |
| `GET /auth/github` | sign in with GitHub |
| `/api/v1/...` | search, package pages, stats and overview, tokens, register, publish, sync, yank, abandon; every request signed with a session ([docs/protocol.md](docs/protocol.md#calling-the-api)) |

Running it: [docs/deploy.md](docs/deploy.md). Publishing: [docs/publishing.md](docs/publishing.md).
