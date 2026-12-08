# Running pack

pack is one binary and a Postgres database. It keeps no archives, so the database is everything
there is to back up.

## What it needs

| Variable | |
|---|---|
| `NEXUS_DATABASE_URL` | `postgres://pack:secret@db:5432/pack`. libpgsql has no TLS yet, so keep Postgres on a private network or a socket. |
| `NEXUS_AUTH_KEY` | at least 32 characters; every API session's secret is derived from it. Changing it ends every session (the web UI and epack open new ones). |
| `NEXUS_APP_URL`, `PACK_URL` | the public address, `https://pack.echoc.dev`, without a trailing slash. Download URLs and `/epm.json` are built from it; a stored `/p/` document written under another address is written again on its next read. |
| `PACK_KEY` | at least 32 characters; seals the GitHub tokens pack keeps. Changing it signs everybody out of GitHub (they sign in again). |
| `PACK_GITHUB_CLIENT_ID`, `PACK_GITHUB_CLIENT_SECRET` | the GitHub OAuth app people sign in with. Without them the site works read-only. |
| `PACK_GITHUB_TOKEN` | optional, and rarely worth it. Tags are read over git's own protocol, which needs no token, and an import run reads the repository's details with the sign-in of whoever started it. Only runs nobody started (`pack import`) fall back to this token, or to GitHub's 60 anonymous calls an hour. |
| `PACK_ECHOC` | the echoc that reads module.eco files (`/opt/echo/echoc` in the image). It has to understand sourceless `#[requires:]`. |
| `PACK_ARCHIVE_MB` | the largest tarball pack downloads, 50 by default. |
| `PACK_IMPORT_TAGS` | how many of a repository's newest tags a first import reads, 30 by default. |
| `NEXUS_WORK_THREADS` | worker threads for imports, 2 by default. |

## The GitHub OAuth app

At https://github.com/settings/developers (or under the organization), make an OAuth app:

- Homepage URL: `https://pack.echoc.dev`
- Authorization callback URL: `https://pack.echoc.dev/auth/github/callback`

pack asks for `read:user read:org`: who you are, and whether you administer an organization when
you claim a vendor name that is not the organization's login. Push rights to a repository are read
from the repository itself, with your token.

## With Docker

```bash
scripts/web.sh                  # the UI, embedded into the binary
epm install && echoc build      # writes .nexus/ and .carbon/, which the image takes as they are
cp .env.example .env            # fill in the secrets
docker compose up -d --build
```

The container migrates on every start (an advisory lock keeps two copies from doing it twice), then
serves on port 8080. Put a TLS proxy in front; nexus-http speaks plain HTTP.

## Seeding

`pack import` registers a repository without asking anybody, for whoever runs pack:

```bash
docker compose exec pack pack import --repository https://github.com/echopack/calendar
docker compose exec pack pack import --repository https://github.com/echopack/nexus --members
```

`pack token:issue --login <github-login>` makes an API token for somebody who signed in once.

`pack reread [--package <name>]` reads the module.eco of versions pack already lists again and keeps
their `requires` and `tools`; the hashes never change. A sync or a publish does the same for the tags
it reads, so it is only needed to catch up every version at once.

## Downloads and numbers

A download costs no database write. Each process counts downloads in memory, writes them every
minute, and once more when it stops cleanly, so a crash loses at most a minute of counts. Per-day
numbers and totals are up to a minute behind. The 30-day counts, the sparklines in the lists and
"used by" are worked out every hour, on one server.

The numbers live beside the packages:

| Table | |
|---|---|
| `downloads` | per version and day. Rows older than 400 days are folded into `version_downloads_monthly` every night. |
| `package_downloads` | per package and day, kept for good: the charts and sparklines. |
| `package_download_facets` | per package and month, by echoc `major.minor` and by `os-arch`. |
| `registry_downloads` | per day for the whole registry: in total, by full echoc version and by `os-arch`. |
| `package_stats` | each package's total, last 30 days, sparkline and dependents. All of it can be worked out again from the tables above. |
| `dependencies` | what each version requires, one row per requirement, for "used by". |
| `package_events` | what happened to each package and who did it, how (`web`, `token`, `ci`, `import`): registered, published, yanked, abandoned, vendor claimed. Only ever added to. |
| `package_documents` | each `/p/{name}.json` as it is served, written whenever what it says changes. |

The search index wants Postgres's `pg_trgm` extension, which a migration creates when the database
role may (it is a trusted extension from Postgres 13). Without it, search still works but reads
every package name.

## Backups

`pg_dump` of the database. Nothing else holds state.
