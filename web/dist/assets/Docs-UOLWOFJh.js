import{u as n,j as e,M as t,N as i,h}from"./index-DbfMPLcK.js";const c='# The epm repository protocol, version 1\n\nA repository tells epm which versions of a package exist, what each one requires, where its\narchive is, and which hashes that archive must have. pack (pack.echoc.dev) is one implementation,\nand anybody can run another. Every request epm makes is a plain `GET` that returns JSON from a\nstable path, so a folder of static files on any web host is a complete repository.\n\n> Status: draft. It is fixed once epm ships repository support.\n\n## Declaring repositories\n\nA project lists the repositories it uses in its `module.eco`, in priority order. pack comes last on\nits own unless it is turned off:\n\n```echo\n#[epm::repository: { name: "acme", url: "https://packages.acme.dev" }]\n#[epm::repository: { name: "pack", disabled: true }]   // only to opt out of pack\n\n#[requires: "echopack/calendar" { version: "^0.1.2" }]                      // first repository that knows it\n#[requires: "acme/billing" { version: "^2.0", source: repository "acme" }]  // only this repository\n#[requires: "echolang/libcurl" { version: "^1", source: git "https://github.com/echolang/libcurl" }]\n```\n\nA name is looked up in one place only: the first repository that knows the name answers for it,\nand later repositories are never asked. A public repository therefore can\'t shadow a private\npackage. Only the root module\'s repositories count; a dependency\'s `#[epm::repository:]` is ignored.\nFor local work, `EPM_PACK_URL` replaces pack\'s address.\n\n## Discovery: `GET {base}/epm.json`\n\n```json\n{\n  "protocol": 1,\n  "name": "pack",\n  "packages": "https://pack.echoc.dev/p/{name}.json",\n  "search": "https://pack.echoc.dev/search.json?q={query}"\n}\n```\n\n| Field | |\n|---|---|\n| `protocol` | Always `1` for this document. epm refuses a repository with a version it does not know. |\n| `name` | A short name, for messages. |\n| `packages` | URL template for package metadata. `{name}` is the package name with its slashes kept. |\n| `search` | Optional. URL template for search; `{query}` is URL-encoded. |\n\n### Search: `GET {search}`\n\n`epm search` asks every repository that has a `search` template and prints what each answers:\n\n```json\n{\n  "results": [\n    { "name": "echopack/calendar", "description": "Calendar, Date handling and formatting for Echo", "version": "0.1.2", "downloads": 1234 }\n  ]\n}\n```\n\n| Field | |\n|---|---|\n| `results[].name` | The package name, as `epm add` takes it. An entry without one is skipped. |\n| `results[].description` | Optional. One line. |\n| `results[].version` | Optional. The newest version that is not yanked. |\n| `results[].downloads` | Optional. An integer; epm does not print it today. |\n\nThe order is the repository\'s. A failing search is reported and the other repositories are still asked.\n\n## Package metadata: `GET {packages}`\n\n`echopack/nexus/modules/http` maps to `…/p/echopack/nexus/modules/http.json`. A `404` means this\nrepository doesn\'t have the package. Any other failure stops the resolve; it is never read as "not\nhere".\n\n```json\n{\n  "name": "echopack/calendar",\n  "description": "Calendar, Date handling and formatting for Echo",\n  "abandoned": null,\n  "source": { "kind": "git", "url": "https://github.com/echopack/calendar" },\n  "versions": [\n    {\n      "version": "0.1.2",\n      "tag": "v0.1.2",\n      "rev": "2f6c…40 hex",\n      "echoc": ">=0.14.0",\n      "yanked": false,\n      "requires": [\n        { "name": "echopack/container", "version": "^0.1.0", "source": null }\n      ],\n      "dist": {\n        "kind": "tar.gz",\n        "url": "https://pack.echoc.dev/dl/echopack/calendar/0.1.2",\n        "sha256": "…archive hash…",\n        "path": "",\n        "tree": "…epm tree hash…"\n      }\n    }\n  ]\n}\n```\n\n| Field | |\n|---|---|\n| `abandoned` | `null`, or `{ "replacement": "vendor/name" }` (the replacement may be `null`). epm warns about it. |\n| `source` | The repository the code lives in. Packages of one repository at the same `rev` share one checkout, the way nested packages do today. |\n| `versions[].version` | A semver version, unique within the package. |\n| `versions[].rev` | The 40-hex commit the archive was made from. |\n| `versions[].echoc` | Optional. The compiler range from `#[epm::echoc:]`. |\n| `versions[].yanked` | A yanked version is never picked by a new resolve. A lock file that already names it still installs it. |\n| `versions[].requires` | The version\'s `#[requires:]`, so epm never fetches a manifest while resolving. `"source": null` means "resolve through the consumer\'s repositories"; otherwise it is `{ "kind": "git", "url": … }`. |\n| `dist.kind` | `tar.gz`. The archive has exactly one top-level directory, which epm strips. |\n| `dist.url` | Where the archive is. It may redirect. |\n| `dist.sha256` | SHA-256 of the archive bytes. |\n| `dist.path` | The package\'s directory inside the archive, after stripping; empty for the root. |\n| `dist.tree` | epm\'s tree hash (v2) of the package\'s directory once extracted, as `epm verify` computes it. |\n\n### Rules\n\n- **Versions don\'t change.** Once served, a version\'s `rev`, `dist.sha256` and `dist.tree` stay the\n  same forever. Only `yanked` may change.\n- **The tree hash is what counts.** epm checks the archive hash first. If the archive differs but the\n  extracted tree matches `dist.tree` (a host recompressed its archives, for example), epm warns and\n  goes on. If the tree differs, the install fails. The lock file keeps the tree hash, as it does\n  for git dependencies.\n- **Yanked versions stay listed**, so locked installs keep working.\n\n## What pack adds\n\nThese endpoints are pack\'s own, not part of the protocol:\n\n- `GET /dl/{name}/{version}` counts a download and redirects to GitHub\'s tarball of the commit.\n- `/api/v1/…` covers search, package pages, download numbers (`overview` for the registry, a\n  weekly `spark` on every listed package), the main module of a workspace member (`root`, with\n  its folder in `path`), sign-in, tokens, sync, publish, yank and abandon.\n  `epack` and the web UI use it, and every request to it is signed (below).\n\n### Calling the API\n\nNothing under `/api/v1` answers without a signed session, except the request that opens one. The\nprotocol above (`/epm.json`, `/p/`, `/dl/`, `/search.json`) needs none.\n\n1. `POST /api/v1/auth/session` with `{}` opens a session for nobody, enough to search and read.\n   With `{"token": "pack_…"}` it opens one for the token\'s owner, which does what the token\'s\n   scopes say and stops working the moment the token is revoked or expires. The answer,\n   `{"id": "…", "secret": "…", "expires_at": "…"}`, is the only time the secret is sent.\n2. Every request after carries\n\n   ```txt\n   Authorization: Nexus-Sig id=<session id>,ts=<unix seconds>,sig=<hex>\n   ```\n\n   where `sig` is the hex HMAC-SHA256, under the secret, of four lines: the method, the target as\n   sent (path and query), the same unix time, and the hex SHA-256 of the body (of the empty string\n   when there is none).\n\n```txt\nPOST\n/api/v1/publish\n1730540000\n9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08\n```\n\nThe time may be five minutes off the server\'s either way. A `401` carries a `reason`:\n`session_required` (no signature), `signature_invalid`, `signature_stale`, `session_ended` (open a\nnew one), `signed_in_required` (a session for nobody, where a person is needed), `token_unknown`\nor `token_revoked`. The web UI signs in with GitHub onto the session it already holds. Sessions\nfor nobody last an hour from their last use, those of a person 30 days. `scripts/sign.sh` does all\nof it with curl and openssl.\n',p=[{to:"/docs/publishing",label:"Publishing"},{to:"/docs/repositories",label:"Run your own repository"}];function a({children:o}){return e.jsxs("div",{className:"mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-12",children:[e.jsxs("nav",{"aria-label":"Docs",className:"lg:sticky lg:top-16 lg:self-start",children:[e.jsx("p",{className:"lbl mb-2.5 text-cyan",children:"[ docs ]"}),e.jsx("ul",{className:"flex gap-1 overflow-x-auto lg:flex-col [scrollbar-width:none]",children:p.map(s=>e.jsx("li",{children:e.jsx(i,{to:s.to,className:({isActive:r})=>h("block rounded-sm px-2 py-1 text-[13px] whitespace-nowrap transition-colors duration-75",r?"bg-signal-soft font-medium text-signal-ink":"text-muted-foreground hover:bg-accent hover:text-foreground"),children:s.label})},s.to))})]}),e.jsx("article",{className:"min-w-0 max-w-3xl",children:o})]})}const d=`# Publishing

pack is an index, not a store. Your code stays on GitHub. pack reads each version tag, hashes the
archive and the extracted tree, and lists the result. Nothing is uploaded.

## Add a package

Do it once, either way:

- **On the web:** [Add a package](/new) with the repository URL, and a directory if the module is not at the root.
- **From the command line:** run \`epack publish\` in the repository. An unknown package is registered on the way.

You need push access to the repository on GitHub. The name defaults to \`owner/repo\`, plus the
directory for a module further down (\`echopack/nexus/modules/http\`).

## Versions are tags

A version is a semver tag: \`v1.2.3\`, or \`v2.0.0-beta.1\` for a pre-release. To publish one, tag it
and push the tag:

\`\`\`bash
git tag v1.2.3
git push origin v1.2.3
epack publish
\`\`\`

pack reads the tag from GitHub, downloads the archive of its commit, and stores the commit, the
archive's SHA-256 and the tree hash. If \`module.eco\` declares \`#[version:]\`, it must match the tag.
A version never changes once it is listed.

Pushed a tag without running \`epack publish\`? Press **Sync now** on the package page. Any signed-in
user can, once a minute per package.

## Publish from GitHub Actions

Make a [token](/tokens) with the \`publish\` scope, save it as the repository secret \`PACK_TOKEN\`,
and add this workflow. Every \`v*\` tag you push is published.

\`\`\`yaml
on: { push: { tags: ['v*'] } }
jobs:
  pack:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: echolang/pack/publish-action@master
        with: { token: \${{ secrets.PACK_TOKEN }} }
\`\`\`

## Workspaces

A repository with \`#[workspace:]\` members publishes them together: the root and every member
that has a \`#[module:]\` become packages of their own, at the same tag. Examples and tests are
skipped. \`epack publish --only <path>\` publishes one member.

## Yank and abandon

- **Yank** a version that is broken. New resolves skip it; projects that already lock it still
  install it. Yanking can be undone. \`epack yank <name> <version> --reason "…"\` or the Versions tab.
- **Abandon** a package you no longer maintain, and name a replacement if there is one. It stays
  installable, and epm warns about it.

Both need push access to the repository.
`;function u(){return n("Publishing"),e.jsx(a,{children:e.jsx(t,{children:d})})}function m(){return n("Run your own repository"),e.jsxs(a,{children:[e.jsxs("div",{className:"frame mb-6 px-3 py-2.5 text-[13px] text-muted-foreground",children:[e.jsx("span",{className:"font-semibold text-foreground",children:"Run your own repository."})," epm can read packages from any server that speaks this protocol, even a folder of static JSON files."]}),e.jsx(t,{children:c})]})}export{u as DocsPublishing,m as DocsRepositories};
