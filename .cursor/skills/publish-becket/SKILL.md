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
   - On GitHub: create a GitHub App for the Version Packages PR (this repo's is `becket-version-packages`). Webhook off; repository permissions Contents **Read and write** and Pull requests **Read and write**, nothing else; installable only on this account; installed on this repository only. Then Settings → Environments → New environment `version`, deployment branches: selected branches, `main` only, and add the App's ID as the secret `VERSION_APP_ID` and its private key as `VERSION_APP_PRIVATE_KEY`. Nowhere else holds them. Without the App, the `version` job would open the PR with `GITHUB_TOKEN`, and GitHub starts no workflow for that, so the required checks never report and the PR can't merge.
   - To rotate the key: on the App's settings page, generate a new private key, replace `VERSION_APP_PRIVATE_KEY` in the `version` environment, then delete the old key on the App's page. Tokens the job mints expire within the hour, so nothing else needs to change.
   - Settings → Actions → General → **Allow GitHub Actions to create and approve pull requests** stays off: no workflow needs it once the App opens the PR.
   - Merge the workflow. Its `publish` job names `environment: npm-publish`. A trusted publisher with a blank environment accepts any job, so the workflow goes in before npm names the environment.
   - Just before you merge the next Version Packages PR: on npm, for **each** of `@becket-ui/react`, `@becket-ui/tokens` and `@becket-ui/mcp`: Settings → Trusted Publisher → GitHub Actions. Owner `kolmenadev`, repository `becket-ui`, workflow filename `publish.yml`, environment `npm-publish`. Turn on **Allow npm publish**. npm warns that this is not recommended because it skips staged publishing. Changesets still runs `npm publish` and does not support `npm stage publish` yet, so leaving it unchecked makes the release workflow fail. Leave **npm dist-tag** off. The timing matters: a new trusted publisher expires if it hasn't published within 2 days. If it expired, delete it, create it again and re-run the failed Publish run.
3. Do not merge a Version Packages PR until all of them are done. If the environment on npm and in the workflow differ, the OIDC claim doesn't match and the release fails.

## Add a new published package

npm can only set up a trusted publisher on a package that already exists, so a new package (as `@becket-ui/mcp` was at 0.4.0) needs one manual publish. This is the only time to `npm publish` from a laptop.

1. In the PR that makes it public: remove `"private": true`, add it to `PUBLISHABLE` in `scripts/check-publishable.mjs` and to the `fixed` group in `.changeset/config.json`, and set its `version` to the group's current version (the one exception to "do not edit `version` fields").
2. Before merging, the npm owner publishes it once from that branch, and only if every commit on it is a maintainer's: read `git log origin/main..HEAD` and know each commit as yours or another maintainer's, not just by its author line, which anyone can set. This step runs the branch's code with your npm login, SSH key and `gh` session present, and publishes the branch's build. Then: `pnpm install --frozen-lockfile && pnpm build && pnpm pack:check`, then `cd packages/<name> && pnpm publish --access public --no-git-checks`.
3. Merge. The Publish workflow finds that version already on npm and publishes nothing.
4. Just before you merge the next Version Packages PR, add its trusted publisher on npm exactly as in "One-time setup".

Merging before the manual publish in step 2 makes the Publish workflow try to publish the new package without a trusted publisher, and it fails.

A new package from an outside contribution never goes through step 2 on its branch. Merge it with `"private": true` kept, so the Publish workflow skips it. Then do steps 1 to 4 in your own PR from `main`: it makes the package public, and step 2 runs on that branch.

```yaml
name: Publish

on:
  push:
    branches: [main]
  # A canary of main: snapshot versions under the `canary` dist-tag, after the same approval.
  workflow_dispatch:

permissions: {}

# The event is in the group, so a canary waiting for approval never holds up a push run.
concurrency:
  group: ${{ github.workflow }}-${{ github.event_name }}-${{ github.ref }}
  cancel-in-progress: false

jobs:
  select-mode:
    if: github.event_name == 'push'
    runs-on: ubuntu-latest
    timeout-minutes: 15
    outputs:
      mode: ${{ steps.select-mode.outputs.mode }}
      publish-plan-artifact-id: ${{ steps.select-mode.outputs.publish-plan-artifact-id }}
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: pnpm/action-setup@73e46992e05b19abd31f2f3c20e0e7370d762115 # v6.1.1
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with:
          node-version-file: .nvmrc
          # No cache, as in `publish`: a poisoned store could change the publish plan `pack` follows (MAV-415).
          package-manager-cache: false
      - run: pnpm install --frozen-lockfile --ignore-pnpmfile
      - id: select-mode
        uses: changesets/action/select-mode@ae32849d5ba541f9ae29e40e22a623bc13562f51 # v2.1.2

  version:
    if: needs.select-mode.outputs.mode == 'version'
    needs: select-mode
    runs-on: ubuntu-latest
    timeout-minutes: 15
    # The App's ID and key are secrets of this environment only, and it deploys from main only (MAV-442).
    environment: version
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: pnpm/action-setup@73e46992e05b19abd31f2f3c20e0e7370d762115 # v6.1.1
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with:
          node-version-file: .nvmrc
          # No cache, as in `publish`: this job holds a token that pushes the Version Packages PR (MAV-415).
          package-manager-cache: false
      - run: pnpm install --frozen-lockfile --ignore-scripts --ignore-pnpmfile
      # GitHub starts no workflow for what GITHUB_TOKEN pushes or opens, so main's required checks would never report
      # on the Version Packages PR and it could never merge. The App's token starts them. It reaches only the next
      # step, and it is revoked when the job ends.
      - id: app-token
        uses: actions/create-github-app-token@acaece7d8da19e4b5d04e168913c70a76932682e # v3.5.0
        with:
          app-id: ${{ secrets.VERSION_APP_ID }}
          private-key: ${{ secrets.VERSION_APP_PRIVATE_KEY }}
          permission-contents: write
          permission-pull-requests: write
      - uses: changesets/action/version@ae32849d5ba541f9ae29e40e22a623bc13562f51 # v2.1.2
        with:
          github-token: ${{ steps.app-token.outputs.token }}
          script: pnpm exec changeset version

  pack:
    if: needs.select-mode.outputs.mode == 'publish'
    needs: select-mode
    runs-on: ubuntu-latest
    timeout-minutes: 15
    outputs:
      pack-dir-artifact-id: ${{ steps.pack.outputs.pack-dir-artifact-id }}
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: pnpm/action-setup@73e46992e05b19abd31f2f3c20e0e7370d762115 # v6.1.1
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with:
          node-version-file: .nvmrc
          # No cache, as in `publish`: this job builds the tarballs `publish` ships (MAV-415).
          package-manager-cache: false
      - run: pnpm install --frozen-lockfile --ignore-pnpmfile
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
    timeout-minutes: 15
    # A required reviewer approves the run before the npm identity below is minted. The name must
    # match the Environment field of each package's npm trusted publisher.
    environment: npm-publish
    permissions:
      contents: write # tags and GitHub Releases only
      id-token: write
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: pnpm/action-setup@73e46992e05b19abd31f2f3c20e0e7370d762115 # v6.1.1
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with:
          # The current LTS, not the .nvmrc floor: this job holds the identity, so it runs a patched Node (MAV-17).
          node-version: lts/*
          # No pnpm cache: nothing restored from a cache runs in the job that holds the identity.
          # setup-node v6+ caches by itself only for npm, v5 for any `packageManager`: kept off in case that returns.
          package-manager-cache: false
      # Trusted publishing needs npm >= 11.5.1. Node 22 does not ship that.
      - run: npm install -g npm@11.21.0 --ignore-scripts
      # This job only ships the tarballs `pack` built, so no lifecycle script needs to run here.
      - run: pnpm install --frozen-lockfile --ignore-scripts --ignore-pnpmfile
      # The publish plan `pack` wrote, beside the tarballs: the tags below are the ones the publish step creates.
      - uses: actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333 # v8.0.2
        with:
          artifact-ids: ${{ needs.pack.outputs.pack-dir-artifact-id }}
          path: ${{ runner.temp }}/pack
          merge-multiple: true
      # The tag ruleset blocks moving and deleting a tag, not creating one, and the action only warns when a tag
      # exists before attaching the GitHub Release to it (MAV-549). So no planned tag may exist before the publish
      # (a re-run may find its first attempt's, on this commit), and each must point at this commit after it.
      - run: node scripts/release-tags.mjs --plan "$RUNNER_TEMP/pack/publish-plan.json" --absent
        env:
          GITHUB_TOKEN: ${{ github.token }}
      - uses: changesets/action/publish@ae32849d5ba541f9ae29e40e22a623bc13562f51 # v2.1.2
        with:
          pack-dir-artifact-id: ${{ needs.pack.outputs.pack-dir-artifact-id }}
      - run: node scripts/release-tags.mjs --plan "$RUNNER_TEMP/pack/publish-plan.json" --at "$GITHUB_SHA"
        env:
          GITHUB_TOKEN: ${{ github.token }}

  canary-pack:
    if: github.event_name == 'workflow_dispatch'
    runs-on: ubuntu-latest
    timeout-minutes: 15
    permissions:
      contents: read
      checks: read
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      # A canary ships only a commit that CI passed: a dispatch can name any ref. `types-compat` is its own job,
      # so `check` says nothing about the older TypeScript versions the README promises (MAV-575).
      - run: |
          for name in check types-compat; do
            gh api "repos/$GITHUB_REPOSITORY/commits/$GITHUB_SHA/check-runs?check_name=$name&filter=latest" \
              --jq '.check_runs[0].conclusion' | grep -x success ||
              { echo "::error::$name has not passed on $GITHUB_SHA, so there is no canary."; exit 1; }
          done
        env:
          GH_TOKEN: ${{ github.token }}
      - uses: pnpm/action-setup@73e46992e05b19abd31f2f3c20e0e7370d762115 # v6.1.1
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with:
          node-version-file: .nvmrc
          # No cache, as in `publish`: this job builds the tarballs `canary-publish` ships (MAV-415).
          package-manager-cache: false
      - run: pnpm install --frozen-lockfile --ignore-pnpmfile
      # Versions like 0.12.0-canary-abc1234, in the working tree only: nothing is committed or tagged.
      - run: pnpm exec changeset version --snapshot canary
      - run: pnpm build
      - run: pnpm pack:check
      - run: >-
          pnpm --filter @becket-ui/tokens --filter @becket-ui/react --filter @becket-ui/mcp
          pack --pack-destination "$GITHUB_WORKSPACE/packs"
      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        with:
          name: canary-packs
          path: packs/
          if-no-files-found: error

  canary-publish:
    needs: canary-pack
    runs-on: ubuntu-latest
    timeout-minutes: 15
    # The same approval and npm trusted publisher as `publish`.
    environment: npm-publish
    permissions:
      contents: read
      id-token: write
    steps:
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with:
          # The current LTS and no cache, as in `publish`: this job holds the identity (MAV-17).
          node-version: lts/*
          package-manager-cache: false
      - run: npm install -g npm@11.21.0 --ignore-scripts
      - uses: actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333 # v8.0.2
        with:
          name: canary-packs
          path: packs
      # Tokens first: react's peer names the exact tokens snapshot, and mcp comes last as in a release.
      # A re-run skips what an earlier attempt published. Those packages come first in this order, so
      # they're all checked before anything new goes out.
      - run: |
          for package in tokens react mcp; do
            tarball=$(echo packs/becket-ui-"$package"-*.tgz)
            [ -f "$tarball" ] || { echo "no packed tarball for $package"; exit 1; }
            version=${tarball#packs/becket-ui-"$package"-}
            version=${version%.tgz}
            if [ -n "$(npm view "@becket-ui/$package@$version" version 2>/dev/null)" ]; then
              # If a newer canary took the tag since, finishing this one would split `canary` across commits.
              if [ "$(npm view "@becket-ui/$package" dist-tags.canary)" != "$version" ]; then
                echo "a newer canary replaced @becket-ui/$package@$version; dispatch a new one instead"
                exit 1
              fi
              echo "@becket-ui/$package@$version is already on npm"
              continue
            fi
            # npm reads a bare `packs/…` as GitHub shorthand (owner/repo); `./` makes it a file (MAV-429).
            npm publish "./$tarball" --tag canary
          done
```

Leave `create-github-releases` at its default (`true`). That is what fills the Releases sidebar.

Use npm trusted publishing. Do not add `NPM_TOKEN` or `NODE_AUTH_TOKEN`. Do not set `registry-url` on the publish job.

## Cut a release

After the workflow file is on `main` and the human steps above are done (whenever a trusted publisher has to be created outside the auth-failure recoveries below, create it just before the merge in step 2 below, as in One-time setup step 2's npm item):

1. The changeset file is on `main`, and the npm CLI that publishes is current. Nothing updates its pin on its own (no lockfile or Dependabot entry covers it), so compare `grep -n 'npm@' .github/workflows/publish.yml` with `npm view npm version`. If the pin is behind, open a PR before releasing that moves both `npm install -g npm@<version> --ignore-scripts` lines in `publish.yml`, the one in the `publish` job and the one in `canary-publish`, keeping `--ignore-scripts`, and the same two lines in the workflow copy in this file.
2. The workflow opens or updates a **Version Packages** pull request. It bumps both versions, writes the changelogs, and deletes the changeset file. Before anyone merges it, ask the user to open Settings → Trusted Publisher on npm for each published package: you can't see npm from the repo. If one has a blank environment, or a package has none that matches One-time setup step 2's npm item exactly (workflow `publish.yml`, environment `npm-publish`, **Allow npm publish** on, not expired), don't merge yet: do the upgrade path under "One-time setup" first (for a new package, its step 4 instead). Then a person merges that PR.
3. That merge runs `pack`, and then the `publish` job waits for review. Open the Publish run, click **Review deployments**, tick `npm-publish` and click **Approve and deploy**. Nothing is published before that. If a trusted publisher was just created, approve promptly: its 2-day clock keeps running while the job waits. Expect `@becket-ui/tokens@<version>`, `@becket-ui/react@<version>` and `@becket-ui/mcp@<version>` on npm and as GitHub Releases.
4. Confirm with `npm view @becket-ui/react version`, `npm view @becket-ui/tokens version`, `npm view @becket-ui/mcp version`, and `gh release list --repo kolmenadev/becket-ui`.
5. The MCP Registry listing is the user's step, with their own login: run `node packages/mcp/scripts/server-json.mjs <a folder outside the repo>/server.json`, then `mcp-publisher publish` in that folder. The repo's `packages/mcp/server.json` has no version; the script adds the one in `packages/mcp/package.json`, so the Version Packages PR never needs a `server.json` edit.
6. Once npm has the release, open a normal PR that moves the `@becket-ui/mcp@<version>` pins in `packages/mcp/README.md` to it. The Version Packages PR can't carry them: its gate accepts no README line.

If publish fails on auth, the trusted publisher is missing, the workflow filename on npm or in the repo is not `publish.yml`, the `publish` job in the repo doesn't name `environment: npm-publish`, the trusted publisher's environment does not read `npm-publish`, or it expired before its first publish. If the workflow file in the repo was renamed, or the job's `environment:` was changed or removed, rename it back to `publish.yml` or restore `environment: npm-publish` and merge that, which starts a new Publish run. If the package isn't on npm at all (a new package merged before its manual publish), npm can't take a trusted publisher for it: publish that version once from `main` as in "Add a new published package" step 2, then re-run the failed Publish run. For every other cause, create the missing trusted publisher, or delete the wrong or expired one and create it again, as in One-time setup step 2's npm item (npm can't edit one), then re-run the failed Publish run. If none of those is the cause and it fails on OIDC on the first release after the environment was set, delete each package's trusted publisher, create it again with no environment, and re-run the failed Publish run right away, so they publish before they expire. Then investigate. As soon as the cause is fixed, delete those three trusted publishers: while the environment is blank, npm accepts a publish from any job of the workflow. Create them again with `npm-publish` just before the next release, as in One-time setup step 2. Never republish a version number. Do not `npm publish` from a laptop, except for a new package's first version (above).

If publish fails because a planned tag already exists on the last release's commit, or with `409 Conflict ... Cannot publish over previously staged version`, a push landed within minutes of a release and npm hadn't shown the new version yet. Check `npm view <package> versions`. If the version is there, choose **Re-run all jobs** on the failed Publish run: it plans again, publishes nothing and passes. **Re-run failed jobs** keeps the old plan, so it stops at the same tag. If the tag is on any other commit, nobody should publish until you know who created it.

## Publish a canary

A canary lets a first-party app try what's on `main` before it ships, a breaking minor included. It publishes `<next>-canary-<sha7>` (for example `0.12.0-canary-c661de1`) under the `canary` dist-tag: `latest` doesn't move, and a prerelease never satisfies a range like `^0.11.0`, so only `@canary` or the exact version installs it. React's `@becket-ui/tokens` peer names the exact tokens canary.

It uses the release's trusted publishers and approval, so the checks under "Cut a release" step 2 apply. Dispatch it only when `.changeset/` holds a pending changeset: with none, `canary-pack` stops at `changeset version --snapshot` ("No unreleased changesets found") and nothing is published.

1. Actions → Publish → **Run workflow**, on `main`. The `npm-publish` Environment deploys only from `main`, so a run from another branch packs and then can't publish.
2. `canary-pack` fails unless CI's `check` and `types-compat` runs on that commit passed. It writes the snapshot versions in the runner's working tree only, then builds, runs `pnpm pack:check` and packs the three packages. Nothing is committed or tagged, and no GitHub Release is made.
3. `canary-publish` waits for review: approve `npm-publish` as in "Cut a release" step 3. It publishes tokens, then react, then mcp with `npm publish --tag canary`, skipping any of the three npm already has.
4. Confirm with `npm view @becket-ui/react dist-tags` (and the same for tokens and mcp), then tell the app to install `@becket-ui/react@canary` and `@becket-ui/tokens@canary` together.

Each commit gets its own version, and npm never takes a version twice. If `canary-publish` fails partway, after tokens is on npm but before mcp, re-run the failed job: it skips what's already published and publishes the rest. If another canary went out in between, the re-run stops before publishing anything, because finishing the old one would point `canary` at two commits: dispatch a new canary instead. Auth failures have the same causes and fixes as a release's, above.

## Release candidates

The 1.0 release candidates go out on the normal release path under the `rc` dist-tag.

1. When the rc starts, open a PR that runs `pnpm exec changeset pre enter rc` and commits the `.changeset/pre.json` it writes. Merge it.
2. From then on, each Version Packages PR versions `x.y.z-rc.N`, and its release publishes under `rc`, with `latest` left alone. Cut each one as in "Cut a release".
3. While pre mode is on, merge only what belongs in the rc: every changeset that reaches `main` ships in the next rc.
4. To ship the stable version, open a PR that runs `pnpm exec changeset pre exit` and merge it. The next Version Packages PR versions `x.y.z` and publishes it under `latest`.
