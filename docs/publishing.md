# Publishing to pack

pack lists packages that live on GitHub. Publishing a version is pushing a tag and telling pack
about it; nothing is uploaded. pack reads the tag from GitHub, downloads the tarball of its commit
once, hashes it, reads module.eco and lists the version. epm then downloads straight from GitHub
and checks the hashes pack listed.

## The first time

Sign in at https://pack.echoc.dev with GitHub and choose **Add package**: the repository, the
directory of the package if it is not the root, and the name. The name defaults to
`owner/repo[/directory]` in lowercase. The first segment is the vendor, and it is a GitHub user or
organization: its own repositories register names under it, and so can somebody who administers it
from any repository. An admin of `echopack` publishes `mario-deluna/calendar` as
`echopack/calendar`; anybody else picking `echopack` is turned away. A vendor that is no GitHub
account is never handed out.

You need push rights to the repository. pack keeps no maintainer lists: whoever may push to the
repository manages its packages.

## Every version

Tag the commit with a semver version and push the tag:

```bash
git tag v1.2.0
git push origin v1.2.0
epack publish
```

`epack publish` finds the GitHub repository from `origin`, the tag from HEAD (or `--tag`), and the
packages from module.eco: the module itself and every `#[workspace:]` member with a module.eco,
except examples and tests. A package pack does not know yet is registered on the way.

`#[version:]` in module.eco does not decide anything: the tag does, as it does for epm.

### From CI

Make a token with the `publish` scope under **Tokens**, keep it as the secret `PACK_TOKEN`, and:

```yaml
on:
  push:
    tags: ['v*']
jobs:
  pack:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: echolang/pack/publish-action@master
        with:
          token: ${{ secrets.PACK_TOKEN }}
```

The action downloads a released epack binary (Linux x86_64 and arm64, macOS arm64), checks it
against the release's SHA256SUMS and runs it, so the job needs no Echo toolchain and finishes in
seconds. Anywhere else it builds epack from source. See
[publish-action/README.md](../publish-action/README.md) for its inputs.

### epack itself

Every change to `epack/` on master is released as `epack-v<version>` on
[GitHub](https://github.com/echolang/pack/releases), as a tarball per platform:

```bash
curl -fsSL https://github.com/echolang/pack/releases/latest/download/epack-macos-arm64.tar.gz | tar -xz
./epack --version
```

The binary links the system's libcurl (`libcurl4` on Debian and Ubuntu). To build it yourself:
`cd epack && epm install && echoc build --release`.

### Sync now

Anybody signed in may ask pack to read a package's tags again (**Sync now** on its page, or
`epack sync <name>`), once a minute per repository. Versions pack already lists never change.

## Yanking and abandoning

`epack yank <name> <version> --reason "..."` keeps new resolves away from a version. A lock file
that already names it still installs it, so nobody's build breaks. `epack unyank` takes it back.

A package can be marked abandoned on the web, optionally pointing at its replacement; epm warns
whoever requires it.

## What pack checks

- The tag is a version: `v1.2.3`, `1.2.3`, `v1.2.3-beta.1`.
- The package's directory has a module.eco that parses (`echoc -p manifest`, which runs nothing).
- The archive is at most 50 MB.

Each version carries two hashes: SHA-256 of the archive, and epm's tree hash of the package's
files. epm checks both, and the tree hash is the one that counts: it is what the lock file keeps
and what `epm verify` checks.
