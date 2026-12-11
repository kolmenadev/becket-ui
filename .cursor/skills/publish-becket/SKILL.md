---
name: publish-becket
description: >-
  Publishes @becket-ui/react, @becket-ui/tokens and @becket-ui/mcp to the public npm registry
  and creates matching GitHub Releases. Use when the user asks to publish,
  cut a version, add a changeset, set up releases, or when the GitHub
  Releases list is empty.
---

# Publish Becket UI

Publish to `registry.npmjs.org` only. GitHub's Packages tab stays empty. The Releases sidebar is GitHub Releases from `.github/workflows/publish.yml`, tagged `@becket-ui/react@x.y.z`, `@becket-ui/tokens@x.y.z` and `@becket-ui/mcp@x.y.z`.

## Packages

- Publish only `@becket-ui/react`, `@becket-ui/tokens` and `@becket-ui/mcp` (the list in `scripts/check-publishable.mjs`). They are a Changesets `fixed` group: one bump, the same version, three releases. The MCP server's data is built from react and tokens, so it must never ship a different number.
- Publish tokens first, then react. `changeset publish` already does that from the dependency graph.
- Never publish `@becket-ui/a11y`, `docs`, or the private root package.
- Do not publish to GitHub Packages (`npm.pkg.github.com`).
- `0.1.0` and `0.1.1` are already on npm and have no git tags. Do not republish them. Do not backfill GitHub Releases unless the user explicitly asks.

## Record a version

On the feature branch, add `.changeset/<short-name>.md`. Do not run the interactive `pnpm changeset` prompt. Do not edit `version` fields.

```md
---
"@becket-ui/react": patch
"@becket-ui/tokens": patch
"@becket-ui/mcp": patch
---

What changed for consumers.
```

Use `patch`, `minor`, or `major` on all three packages (the fixed group bumps them together either way), following the table in CONTRIBUTING.md "Versions". If the user did not choose and the table doesn't settle it, ask. A docs, test, or CI-only change gets no changeset.

Commit the changeset only when the user asks to commit, or when it belongs to a PR they asked for. Merging that branch does not publish.

## One-time setup

Do this only when `.github/workflows/publish.yml` is missing and the user asked to set up releases or to publish. If the workflow exists, but its `publish` job doesn't name `environment: npm-publish` yet or any package's trusted publisher on npm has a blank environment, or a package has no trusted publisher that matches step 2's npm item exactly and hasn't expired (outside the OIDC recovery under "Cut a release" and a new package waiting for step 4 of "Add a new published package"), the repo predates the Environment gate. Do step 2 in its order, with two differences (and if the `npm-publish` Environment already exists, don't create a second one: check it has the settings in the GitHub Environment item and fix any that differ): instead of the item "Merge the workflow", set the existing `publish` job's `environment:` to `npm-publish` (as in the workflow below; replace any other value rather than adding a second key) and merge that change, if the job doesn't name it yet; and as soon as the `publish` job on `main` names the environment, delete each package's trusted publisher that has a blank environment, well before the npm item creates the new ones. In the npm item, keep a trusted publisher only if it matches that item exactly (owner `kolmenadev`, repository `becket-ui`, workflow `publish.yml`, environment `npm-publish`, **Allow npm publish** on) and hasn't expired; npm rejects a duplicate, so create only the missing ones, and delete and recreate any that differ, since npm can't edit one. npm can't edit a trusted publisher, and while an old one exists, npm accepts a publish from any job that runs `publish.yml`, so the gate protects nothing. Deleting starts no clock: with no trusted publisher, a publish just fails.

1. Add the workflow below. Do not add a second registry.
2. Stop and tell the user to do these things, in this order. They cannot be done from the repo:
   - On GitHub: Settings → Environments → New environment `npm-publish`. Required reviewers: the maintainer. Turn **Prevent self-review** off: with a single maintainer it would block every release. Deployment branches: selected branches, `main` only. No secrets.
   - On GitHub: Settings → Actions → General → enable **Allow GitHub Actions to create and approve pull requests**. Every run that opens or updates the Version Packages PR needs it, so leave it on.
   - Merge the workflow. Its `publish` job names `environment: npm-publish`. A trusted publisher with a blank environment accepts any job, so the workflow goes in before npm names the environment.
   - Just before you merge the next Version Packages PR: on npm, for **each** of `@becket-ui/react`, `@becket-ui/tokens` and `@becket-ui/mcp`: Settings → Trusted Publisher → GitHub Actions. Owner `kolmenadev`, repository `becket-ui`, workflow filename `publish.yml`, environment `npm-publish`. Turn on **Allow npm publish**. npm warns that this is not recommended because it skips staged publishing. Changesets still runs `npm publish` and does not support `npm stage publish` yet, so leaving it unchecked makes the release workflow fail. Leave **npm dist-tag** off. The timing matters: a new trusted publisher expires if it hasn't published within 2 days. If it expired, delete it, create it again and re-run the failed Publish run.
3. Do not merge a Version Packages PR until all of them are done. If the environment on npm and in the workflow differ, the OIDC claim doesn't match and the release fails.

## Add a new published package

npm can only set up a trusted publisher on a package that already exists, so a new package (as `@becket-ui/mcp` was at 0.4.0) needs one manual publish. This is the only time to `npm publish` from a laptop.

1. In the PR that makes it public: remove `"private": true`, add it to `PUBLISHABLE` in `scripts/check-publishable.mjs` and to the `fixed` group in `.changeset/config.json`, and set its `version` to the group's current version (the one exception to "do not edit `version` fields").
2. Before merging, the npm owner publishes it once from that branch: `pnpm install --frozen-lockfile && pnpm build && pnpm pack:check`, then `cd packages/<name> && pnpm publish --access public --no-git-checks`.
3. Merge. The Publish workflow finds that version already on npm and publishes nothing.
4. Just before you merge the next Version Packages PR, add its trusted publisher on npm exactly as in "One-time setup".

Merging before the manual publish in step 2 makes the Publish workflow try to publish the new package without a trusted publisher, and it fails.

```yaml
name: Publish

on:
  push:
    branches: [main]

permissions: {}

concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: false

jobs:
  select-mode:
    runs-on: ubuntu-latest
    outputs:
      mode: ${{ steps.select-mode.outputs.mode }}
      publish-plan-artifact-id: ${{ steps.select-mode.outputs.publish-plan-artifact-id }}
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262 # v4.4.0
        with:
          persist-credentials: false
      - uses: pnpm/action-setup@b906affcce14559ad1aafd4ab0e942779e9f58b1 # v4.3.0
      - uses: actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020 # v4.4.0
        with:
          node-version: 22
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - id: select-mode
        uses: changesets/action/select-mode@ae32849d5ba541f9ae29e40e22a623bc13562f51 # v2.1.2

  version:
    if: needs.select-mode.outputs.mode == 'version'
    needs: select-mode
    runs-on: ubuntu-latest
    permissions:
      contents: write
      pull-requests: write
    steps:
      - uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262 # v4.4.0
        with:
          persist-credentials: false
      - uses: pnpm/action-setup@b906affcce14559ad1aafd4ab0e942779e9f58b1 # v4.3.0
      - uses: actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020 # v4.4.0
        with:
          node-version: 22
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - uses: changesets/action/version@ae32849d5ba541f9ae29e40e22a623bc13562f51 # v2.1.2
        with:
          script: pnpm exec changeset version

  pack:
    if: needs.select-mode.outputs.mode == 'publish'
    needs: select-mode
    runs-on: ubuntu-latest
    outputs:
      pack-dir-artifact-id: ${{ steps.pack.outputs.pack-dir-artifact-id }}
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262 # v4.4.0
        with:
          persist-credentials: false
      - uses: pnpm/action-setup@b906affcce14559ad1aafd4ab0e942779e9f58b1 # v4.3.0
      - uses: actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020 # v4.4.0
        with:
          node-version: 22
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm build
      # This job doesn't wait for ci.yml on the same push, so it checks the tarballs itself.
      - run: pnpm pack:check
      - id: pack
        uses: changesets/action/pack@ae32849d5ba541f9ae29e40e22a623bc13562f51 # v2.1.2
        with:
          publish-plan-artifact-id: ${{ needs.select-mode.outputs.publish-plan-artifact-id }}

  publish:
    needs: pack
    runs-on: ubuntu-latest
    # A required reviewer approves the run before the npm identity below is minted. The name must
    # match the Environment field of each package's npm trusted publisher.
    environment: npm-publish
    permissions:
      contents: write # tags and GitHub Releases only
      id-token: write
    steps:
      - uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262 # v4.4.0
        with:
          persist-credentials: false
      - uses: pnpm/action-setup@b906affcce14559ad1aafd4ab0e942779e9f58b1 # v4.3.0
      - uses: actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020 # v4.4.0
        with:
          node-version: 22
          # No pnpm cache: nothing restored from a cache runs in the job that holds the identity.
      # Trusted publishing needs npm >= 11.5.1. Node 22 does not ship that.
      - run: npm install -g npm@11.21.0 --ignore-scripts
      # This job only ships the tarballs `pack` built, so no lifecycle script needs to run here.
      - run: pnpm install --frozen-lockfile --ignore-scripts
      - uses: changesets/action/publish@ae32849d5ba541f9ae29e40e22a623bc13562f51 # v2.1.2
        with:
          pack-dir-artifact-id: ${{ needs.pack.outputs.pack-dir-artifact-id }}
```

Leave `create-github-releases` at its default (`true`). That is what fills the Releases sidebar.

Use npm trusted publishing. Do not add `NPM_TOKEN` or `NODE_AUTH_TOKEN`. Do not set `registry-url` on the publish job.

## Cut a release

After the workflow file is on `main` and the human steps above are done (whenever a trusted publisher has to be created outside the auth-failure recoveries below, create it just before the merge in step 2 below, as in One-time setup step 2's npm item):

1. The changeset file is on `main`.
2. The workflow opens or updates a **Version Packages** pull request. It bumps both versions, writes the changelogs, and deletes the changeset file. Before anyone merges it, ask the user to open Settings → Trusted Publisher on npm for each published package: you can't see npm from the repo. If one has a blank environment, or a package has none that matches One-time setup step 2's npm item exactly (workflow `publish.yml`, environment `npm-publish`, **Allow npm publish** on, not expired), don't merge yet: do the upgrade path under "One-time setup" first (for a new package, its step 4 instead). Then a person merges that PR.
3. That merge runs `pack`, and then the `publish` job waits for review. Open the Publish run, click **Review deployments**, tick `npm-publish` and click **Approve and deploy**. Nothing is published before that. If a trusted publisher was just created, approve promptly: its 2-day clock keeps running while the job waits. Expect `@becket-ui/tokens@<version>`, `@becket-ui/react@<version>` and `@becket-ui/mcp@<version>` on npm and as GitHub Releases.
4. Confirm with `npm view @becket-ui/react version`, `npm view @becket-ui/tokens version`, `npm view @becket-ui/mcp version`, and `gh release list --repo kolmenadev/becket-ui`.

If publish fails on auth, the trusted publisher is missing, the workflow filename on npm or in the repo is not `publish.yml`, the `publish` job in the repo doesn't name `environment: npm-publish`, the trusted publisher's environment does not read `npm-publish`, or it expired before its first publish. If the workflow file in the repo was renamed, or the job's `environment:` was changed or removed, rename it back to `publish.yml` or restore `environment: npm-publish` and merge that, which starts a new Publish run. If the package isn't on npm at all (a new package merged before its manual publish), npm can't take a trusted publisher for it: publish that version once from `main` as in "Add a new published package" step 2, then re-run the failed Publish run. For every other cause, create the missing trusted publisher, or delete the wrong or expired one and create it again, as in One-time setup step 2's npm item (npm can't edit one), then re-run the failed Publish run. If none of those is the cause and it fails on OIDC on the first release after the environment was set, delete each package's trusted publisher, create it again with no environment, and re-run the failed Publish run right away, so they publish before they expire. Then investigate. As soon as the cause is fixed, delete those three trusted publishers: while the environment is blank, npm accepts a publish from any job of the workflow. Create them again with `npm-publish` just before the next release, as in One-time setup step 2. Never republish a version number. Do not `npm publish` from a laptop, except for a new package's first version (above).

If publish fails with `409 Conflict ... Cannot publish over previously staged version`, a push landed within minutes of a release and npm hadn't shown the new version yet. Check `npm view <package> versions`. If the version is there, re-run the failed Publish run; it publishes nothing and passes.
