# Publish to pack

A GitHub Action that tells [pack](https://pack.echoc.dev) about a new version tag. pack reads the tag
from GitHub itself, hashes the tarball and lists the version. Nothing is uploaded, so the action
only needs a pack API token.

1. Make a token with the `publish` scope at https://pack.echoc.dev/tokens.
2. Keep it as a repository secret called `PACK_TOKEN`.
3. Add the workflow:

```yaml
name: publish
on:
  push:
    tags: ['v*']

jobs:
  pack:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
        with:
          fetch-depth: 0
      - uses: echolang/pack/publish-action@master
        with:
          token: ${{ secrets.PACK_TOKEN }}
```

With release-please, run the same step after the release was created, with
`tag: ${{ steps.release.outputs.tag_name }}`.

A workspace (like nexus and its `modules/*`) publishes every member that has a module.eco, except
examples and tests. `only: modules/http` publishes one of them. A repository whose packages are no
workspace names them all: `only: . drivers/mysql drivers/pgsql`.

| Input | Default | |
|---|---|---|
| `token` | | a pack API token with the `publish` scope |
| `tag` | the tag the workflow runs on | the tag to publish |
| `only` | every package | package directories, relative to the module and separated by spaces; `.` is the module itself |
| `directory` | `.` | where module.eco is |
| `repository` | `https://pack.echoc.dev` | the pack to publish to |
| `epack-version` | `latest` | the epack release to download, like `0.1.3` |
| `from-source` | `false` | build epack from this action's source instead of downloading it |
| `echo-version` | `latest` | the Echo release that builds epack, when it is built from source |

## How epack gets onto the runner

The action downloads the epack release for the runner (Linux x86_64 and arm64, macOS arm64) from
[echolang/pack's releases](https://github.com/echolang/pack/releases), checks it against the
release's SHA256SUMS and runs it: no Echo toolchain, no compiler, a few seconds. A checksum that
does not match fails the job.

Anywhere else, or when the download fails, or with `from-source: true`, it sets up Echo and builds
epack from the action's own source instead, which takes a few minutes. The binary links the system's
libcurl, which GitHub's Ubuntu and macOS images ship; a self-hosted Linux runner needs `libcurl4`.
