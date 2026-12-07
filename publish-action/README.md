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
      - uses: echopack/pack/publish-action@v1
        with:
          token: ${{ secrets.PACK_TOKEN }}
```

With release-please, run the same step after the release was created, with
`tag: ${{ steps.release.outputs.tag_name }}`.

A workspace (like nexus and its `modules/*`) publishes every member that has a module.eco, except
examples and tests. `only: modules/http` publishes one of them.

| Input | Default | |
|---|---|---|
| `token` | | a pack API token with the `publish` scope |
| `tag` | the tag the workflow runs on | the tag to publish |
| `only` | every package | one package directory, relative to the module |
| `directory` | `.` | where module.eco is |
| `repository` | `https://pack.echoc.dev` | the pack to publish to |
| `echo-version` | `latest` | the Echo release that builds epack |
