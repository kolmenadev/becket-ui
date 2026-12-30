# Contributing to Becket UI

This file is for people who **clone this repository** to change the library. If you only want to use
Button in an app, start at [README.md](./README.md) — you do not need Turbo, Storybook, or this
monorepo.

This GitHub repo is the **only** code remote:
[kolmenadev/becket-ui](https://github.com/kolmenadev/becket-ui). Kolmena maintainers keep publish
gates, roadmap, and first-party dogfood in the Confluence
[Becket UI](https://kolmena.atlassian.net/wiki/spaces/BU) space (not in this tree).

## Prerequisites

- Node.js 22.12+ (`engines` sets the floor). `.nvmrc` pins the newer version we develop and test on;
  CI also builds and packs on the floor and on the current LTS.
- pnpm 12+ (repo `packageManager`: `pnpm@12.26.0`)

```bash
pnpm install
```

## Code style

Follow [docs/CODING-STYLE.md](./docs/CODING-STYLE.md) for all code, and
[Writing app code with Becket](./packages/react/guides/building-with-becket.md) for code that uses
Becket components. Library rules are in `.cursor-config/becket.mdc`. Read its "Sizing and spacing"
table before writing a recipe: every length comes from a Becket scale, and
`pnpm -F @becket-ui/tokens test` fails on raw `rem`/`px` or off-scale tokens.

To check a change against all of these guides, run `pnpm lint:style` (your branch against `main`;
add `--paths <folder>` or `--all` for more). The script covers the rules a parser can check. The
[becket-guides skill](./.cursor/skills/becket-guides/SKILL.md) walks through the rest.

CI runs the same check on pull requests. It checks the lines the PR adds against its base branch and
puts each finding on the PR as an annotation. It blocks the PR: fix the finding, or keep a name with
a `style-check keep: <reason>` line above it.

There is no git hook for it. A hook that ships in the repo runs from whatever branch is checked out,
so checking out someone else's pull request would run their code on your machine. `pnpm install`
removes the `core.hooksPath` that earlier versions set. Run `pnpm lint:style` before you push.

To add a component, follow [docs/ADDING-COMPONENTS.md](./docs/ADDING-COMPONENTS.md): it lists every
step from the recipe to the Claude Design re-sync, in order.

## Reviews

- **Bere** ([becket-reviewer](./.cursor/skills/becket-reviewer/SKILL.md)) reviews every pull request
  from a branch of this repo: the guides above, accessibility (WCAG 2.2 AA, keyboard and ARIA
  behaviour), the public API, changesets, and the PR size. A pull request from a fork gets no
  automatic review: a maintainer reads its diff and starts one by hand (Actions → Bere → Run
  workflow, with the PR number and the head commit they read), which also gives it the `bere` status
  `main` requires ([ci.md](./.cursor/skills/becket-reviewer/references/ci.md), section 3).
- **Outside pull requests.** Start with the diff on GitHub and a manual Bere run; use a local clone
  only if that isn't enough. For a pull request whose author is not an OWNER, MEMBER or COLLABORATOR
  of the repo: read it with `gh pr diff`, or in a separate clone (never the main checkout or one of
  its worktrees) with `git -c core.hooksPath=/dev/null` on every command; fetch it, compare its head
  SHA with the pull request's, then check it out. Run no `pnpm` command and no repo script there,
  and no commit, push or agent session with project hooks. If its dependencies are really needed,
  use a disposable machine with no credentials.
- **CodeRabbit** reviews only when asked (`.coderabbit.yaml`). Bere asks for a second opinion when
  the merge risk is High, when it can't settle a finding, or when the PR changes CI, scripts or
  Python tooling, by adding the `coderabbit-review` label; it takes the label off once CodeRabbit
  has reviewed. When CodeRabbit's free plan answers "Review limit reached", Bere asks again once the
  stated wait has passed, at most once an hour across all PRs. Anyone with triage access or higher
  can add the label too; a fork's author can't.
- Answer each review thread with the verdict and the reason: `Valid` or `Invalid`, then the commit
  or the evidence. Don't resolve it yourself. The reviewer resolves a thread once it has confirmed
  your reply (Bere and CodeRabbit both do, and only after you replied), so a reply that arrives
  after a resolve isn't lost. A person's thread you resolve once they confirm. If a thread stays
  open with every reply answered, say so on the PR.
- Bere says a follow-up on a thread only when it is certain. A doubt, or a note that something is
  "not in its input", is not a finding: it is kept as a potential lesson, and `bere.py lessons`
  lists them for the team to approve into `learnings.md` (a `likely` point on a fix is always
  recorded; a `likely` "still applies" is recorded only when the author replied, and otherwise posts
  nothing and isn't recorded). Don't hold a PR for such a note, and don't chase it with another
  commit.
- Before you merge, read every thread and comment on the PR again, replies posted after yours
  included. Merge only when none is open or unanswered. Green checks don't cover this: Bere and
  CodeRabbit can report a pass or skip while a thread is still waiting on you.
- Before you merge a pull request from a fork, open the details of each required check: `bere` must
  come from a run of the Bere workflow, and `check` from `ci.yml` as it is on `main`. A fork's pull
  request can add a workflow, or change `ci.yml`, so that a job of its own reports either name.
  `bere` fails on such a change until a maintainer has read it, added the label `bere-workflow-ok`
  and run Bere again; each new push needs the label again
  ([ci.md](./.cursor/skills/becket-reviewer/references/ci.md), "The workflow gate").

## Develop

```bash
pnpm dev
```

Public catalog: [kolmenadev.github.io/becket-ui](https://kolmenadev.github.io/becket-ui/) (GitHub
Pages, `main`).

Storybook (Storybook 10, `http://localhost:6006`):

```bash
pnpm --filter docs storybook
```

```bash
pnpm --filter @becket-ui/react storybook
```

Storybook resolves `@becket-ui/react` from workspace **`src/`**, not `dist/`. Published tarballs
ship compiled `dist/` only.

**Status and runtime tags.** Each component's story meta carries one `status:` tag (`beta`, `stable`
or `deprecated`) and one `runtime:` tag (`none`, `optional`, `enhanced` or `required`; the tiers in
`.cursor-config/becket.mdc`). The docs Storybook turns them into badges: the runtime tier next to
the component in the sidebar (No JS, No-JS mode, JS-enhanced, Needs JS), and both on the component's
Docs page, with the import line. A meta's `parameters.docs.withoutJS` (Markdown) shows directly
under the tier badge: what works before JS loads, and the non-JS alternative.
`scripts/check-story-tags.mjs` fails CI when a meta lacks either tag, names an unknown one, or says
`runtime:none` for a component with client code (or a client tier for one without). It can't tell
`optional`, `enhanced` and `required` apart, so choose between them from the tiers in `becket.mdc`,
and change the tag in the same PR as the component. The Foundations pages are generated from
`packages/tokens/figma/manifest.json` by `apps/docs/scripts/build-foundations.mjs`, and aren't
committed. Only the docs package's `storybook` and `build-storybook` run it first, so on a fresh
checkout use `pnpm --filter docs storybook` to see them; the `@becket-ui/react` scripts skip it.

MCP server (`packages/mcp`): build it with its dependencies, then run its tests.

```bash
pnpm -F "@becket-ui/mcp..." build
pnpm -F @becket-ui/mcp test
```

The build writes `packages/mcp/dist/server.js` and its data in `dist/data`. Rebuild after changing
components, tokens or the guide. To try unreleased changes in an agent, point it at your clone
instead of npm:

```bash
claude mcp add becket-ui -- node /absolute/path/to/becket-ui/packages/mcp/dist/server.js
```

## Build, test, pack

```bash
pnpm build
pnpm typecheck
pnpm --filter @becket-ui/a11y test
pnpm --filter @becket-ui/react test
pnpm --filter @becket-ui/react test:browser
pnpm --filter @becket-ui/tokens test
pnpm pack:check
pnpm size:check
```

A token or recipe change also changes the snapshots in `packages/tokens/theme/__snapshots__` (one
file per theme block and per recipe, read from the built `index.css`). Build the tokens first
(`pnpm --filter @becket-ui/tokens build`): the snapshots read the built file, so an unbuilt change
passes unnoticed. `pnpm test:token-snapshots` then fails with a diff naming the file; if the change
is intended, run `UPDATE_SNAPSHOTS=1 pnpm test:token-snapshots` and commit the diff together with
the rebuilt `packages/tokens/index.css`: CI rebuilds it and fails when the committed file differs.

The token values in `DESIGN.md`'s frontmatter and in `.impeccable/design.json` are generated from
the built preset. After a token change, run `node scripts/design-md.mjs` (after `pnpm build`) and
commit both files. `node scripts/design-md.mjs --check` fails in CI with a diff naming the stale
file. The prose, the `components` block and each `tonalRamp` stay hand-written.

`pnpm size:check` (after a build) measures `packages/tokens/index.css` (raw and gzip) and the react,
tokens and mcp tarballs against `scripts/size-budget.json`, prints the table (also in the PR job
summary) and fails when a measure is over its budget. Each budget is the measurement on the day
times 1.10, rounded up to 100 B. To change one, edit the JSON in a PR and give the reason in the
commit message; there is no override flag. One exception: the maintainer set the react tarball to
200,000 B on 2026-12-18, because pnpm 12.26 orders tarball files by extension, so identical contents
pack about 9.5% larger.

`pnpm --filter @becket-ui/react test` also server-renders every story under Node
(`stories.ssr.test.tsx`, no `window` or `document`), so a component that reads the browser while
rendering fails there even though jsdom would let it pass.

Keyboard and focus behavior that jsdom can't run (a modal `<dialog>`, real key events) is tested in
a real browser, in `*.browser.test.tsx` files next to each component's test.

`vitest.browser.config.ts` runs every file in two instances, `chrome` and `firefox`, through
WebdriverIO. A new browser test file runs in both with no config change. There are two exceptions,
in instances of their own that `--project chrome` or `--project firefox` skips.
`reduced-motion.browser.test.tsx` runs in Firefox only in `firefox-reduced-motion`, which launches
with the preference set. `Menu.browser.test.tsx` runs in `chrome-menu` and `firefox-menu`, because
the pages of one browser share a pointer, and its presses hovered the controls of other files' tests
running beside it. Locally the config installs a pinned full Chrome for Testing, its ChromeDriver
and Firefox into `packages/react/.visual-browsers`, and WebdriverIO downloads geckodriver, so the
first run needs network. CI uses the runner's own Google Chrome, Firefox and drivers. Both are full
Chrome on purpose: chrome-headless-shell, which the visual tier below screenshots with, handles page
focus differently, so a focus bug could pass locally on it and fail in CI (MAV-434). On macOS the
config adds a `safari` instance through the system `safaridriver` (run `sudo safaridriver --enable`
once). Linux and Windows don't register it. The `safari` CI job runs it on `macos-15-intel`,
non-blocking for now, through `scripts/safari-tests.mjs`: when safaridriver doesn't connect or stops
answering, the script stops the run and starts it once more. It never repeats a run that reported a
failed test. Safari's automation session skips buttons on Tab (its "Press Tab to highlight each
item" setting is not honored there), so a test that Tabs to a button is skipped in Safari with a
comment (`it.skipIf(server.browser === 'safari')`); Safari's Tab behavior stays a manual pass.

`test:browser` also runs browser axe over every story, dark and light: critical and serious
violations fail, and each story's `violations` and `incomplete` results go to
`packages/react/axe-results/<browser>/axe-results-<theme>.json`.

Run the pixel tier's steps below on your own branches only: they check out and install each commit,
so an outside pull request follows [Reviews](#reviews) instead.

`pnpm --filter @becket-ui/react test:visual:update` and `pnpm --filter @becket-ui/react test:visual`
are the pixel tier: every story, dark and light, screenshotted by the chrome-headless-shell build
that `buildId` pins in `vitest.visual.config.ts`, and compared with `pixelmatch` at `threshold: 0`.
Stories tagged `no-screenshot` (the reduced-motion ones, whose motion the test freezes) are skipped.
References live outside git: `test:visual:update` writes them to the ignored
`packages/react/.visual-references`, and `test:visual` compares the working tree against them. Run
the update on the commit you compare against, then the compare on your change, with
`pnpm install --frozen-lockfile` and `pnpm --filter @becket-ui/tokens build` after each checkout:
the lockfile can change a dependency the stories render (a font), and the stories import the tokens'
ignored output. Delete `.visual-references` before the update: it only rewrites the stories the base
renders, so an old reference for a story new in your change would survive and pass. That story then
fails with "No existing reference screenshot found"; review its screenshot on its own. Each story
that differs fails and leaves a `-diff-` PNG under `packages/react/.vitest/attachments/`. A story
whose size changed leaves no diff PNG: the failure gives both sizes, and you compare its new
screenshot with the reference. The `Visual` workflow runs both on one commit when a PR changes the
visual config or test, so a story that renders differently twice fails it: fix the cause (font load,
caret, animation, `Date`, random ids, scrollbars), never skip the story or loosen the threshold.

To bump Chrome, change only `buildId`, in its own PR. The `Visual` job's self-compare proves the new
build renders the same twice; once the base-vs-head comparison lands (MAV-147), the pixel change
against `main` is reviewed like any visual change.

Packed Next.js consumer (`apps/next-example`, not in the pnpm workspace):

```bash
pnpm example:dev
```

```bash
pnpm example:build
node scripts/assert-next-example.mjs
```

The page renders per request (`?page=` picks the current page), so the assertion starts the built
app on a free port and checks the HTML it serves, before any client JS.

The example installs with `npm ci --ignore-scripts` from the committed
`apps/next-example/package-lock.json`, so the `next` tree only moves when someone edits it. The two
packed tarballs go in afterwards with `npm install --no-save`, outside the lockfile, because their
integrity changes on every build. To bump `next` or another dependency, edit
`apps/next-example/package.json`, run `npm install --package-lock-only --ignore-scripts` in
`apps/next-example`, and commit both files; a `package.json` edit without the lockfile makes
`npm ci` fail, and so the `check` job.

Example app: `http://localhost:3002`.

Website (`apps/site`, not in the pnpm workspace): static HTML from React's `react-dom/server` and
esbuild, on the published `@becket-ui/*` packages at one exact version.

```bash
pnpm site:dev
```

```bash
pnpm site:build
pnpm site:check
```

`site:dev` serves `http://localhost:3003` and rebuilds when `content`, `src` or `site.config.json`
changes. `site:build` writes `apps/site/dist`, a folder any static host can serve, with its URLs on
`SITE_URL` (default `https://becket-ui.com`). `site:check` reads that folder and fails on a missing
page, language pair or Markdown twin, a footer figure that isn't the built JavaScript, or a count
typed into the copy. Then it copies the prompt with the keyboard and runs axe on every page in both
themes, in the Chrome that `test:browser` uses. Each page's "Last updated" date comes from git, so a
build to deploy needs the full history, not a shallow clone.

- **Copy** lives in `apps/site/content`, never in `src`. A `<!-- block key -->` line starts a block
  the layout places by its key, and `<!-- block key rc1 -->` holds the text that replaces it when
  `site.config.json` says `"release": "rc1"`. With no `rc1` text, the `pre-rc` one stays.
- **Counts** come from the installed packages. Write `{{componentCount}}`, or any other name in
  `dist/facts.json`. The tool list, the MCP setup, the accessibility statement and the
  `review_usage` output are generated too: `scripts/facts.mjs` has their names.
- **Claims** each have a row in `content/status.json`, with a link to their evidence at the
  release's tag and the day somebody last checked it.
- **A new page** is an entry in `content/pages.json`, its Markdown file in `content/en` and
  `content/es`, and its label in both `strings.json`. The entry holds the title and description that
  search engines and link previews show; the build stops when one is missing. The page's twin is
  `<path>.md`; for `/` and `/es/` it is `/index.md` and `/es/index.md`. An entry with no `es` is a
  page in English only.
- **A page outside the header** gets its label in `footerNav` instead of `nav`, in both
  `strings.json`.
- **Facts about other libraries** go in the tables of the `/compare` pages, each with a link to its
  source and the day somebody checked it. Until then the row says `TODO(miguel): verify` and what to
  check. Those pages and the guides may show a `TODO(miguel)` while the release is `pre-rc`;
  `site:check` fails on any that is left once it is `rc1`.
- **The theming guide** is the pinned release's `docs/THEMING.md`, read from its git tag. If the
  build can't find it, run `git fetch origin tag @becket-ui/tokens@<version>`.
- **Search verification** tags come from `PUBLIC_GSC_VERIFICATION` (Google) and
  `PUBLIC_BING_VERIFICATION`, read by `site:build` and `site:check`. A page has no tag for one that
  isn't set.
- **A new version of Becket** is a new pin for the three `@becket-ui/*` packages in
  `apps/site/package.json`, then `npm install --package-lock-only --ignore-scripts` there.

Root scripts: `pnpm dev` / `pnpm build` / `pnpm lint` run Turbo. `pnpm lint` runs ESLint on
`packages/react/src` (React hooks and `jsx-a11y-x` rules); findings that predate it are listed in
`packages/react/eslint-suppressions.json`, and CI fails only on new ones.

Format: Prettier is a root devDependency (`pnpm prettier --write .`).

## Layout

```
apps/docs           Storybook
apps/next-example   Packed-tarball consumer (distribution dogfood)
apps/site           Website, on the published packages
packages/mcp        @becket-ui/mcp
packages/react      @becket-ui/react
packages/tokens     @becket-ui/tokens
packages/a11y       Private Vitest + axe helper (not published)
```

Component authoring: [`.cursor-config/becket.mdc`](./.cursor-config/becket.mdc). Branch names:
[`.cursor-config/git-branch-naming.mdc`](./.cursor-config/git-branch-naming.mdc).

## Versions

Record a consumer-facing bump on the feature branch with a file in `.changeset/`. Do not hand-edit
package `version` fields. `@becket-ui/react`, `@becket-ui/tokens` and `@becket-ui/mcp` always ship
the same version, so the MCP server always describes the library release with its number.

Becket follows semver, `major.minor.patch`:

| Bump    | When                                                  | Examples                                                                                    |
| ------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `patch` | Fixes that keep the API and intended look             | contrast fix, wrong prop type, packaging fix                                                |
| `minor` | New features, or changes an existing app would notice | new component or token, new prop, a size or spacing change, a renamed token while below 1.0 |
| `major` | Breaking API changes once at 1.0 or later             | removed component or prop, renamed export                                                   |

A changeset names the one package it describes. The `fixed` group still bumps all three. Its text
starts with `Components: X, Y`, so the per-component changelog stays complete. A breaking change is
the one exception: it starts with a `Breaking:` paragraph that says what to migrate, and the
`Components:` line comes right after it.

```md
---
"@becket-ui/tokens": minor
---

Breaking: the off-scale gaps 4 and 6 are gone. Replace `gap="4"` or `gap="6"` with `"3"` or `"5"`.

Components: Stack, Flex, Grid, SimpleGrid.
```

`.changeset/README.md` has the full format.

Becket supports consumers on TypeScript 5.0 and later, with `moduleResolution` `"bundler"` or
`"node16"`. `pnpm test:types-compat` builds `@becket-ui/react` and `@becket-ui/tokens` through Turbo
(a cache hit when nothing changed), packs them, installs the tarballs into a scratch app, and
type-checks `scripts/types-compat.fixture.tsx`, which imports every public entry point, with
`strict` and `skipLibCheck: false`. It runs each compiler pinned as a root devDependency, in both
modes: `typescript-5.0` (the floor), `typescript-5.9` (the last 5.x), `@typescript/typescript6` and
`typescript` (7). A declaration that needs a newer compiler than the floor (`NoInfer` needs 5.4)
fails it, naming the compiler and the file. Type errors inside Panda's and React's own declarations
don't count; a syntax error there does, because it stops tsc before it checks Becket's types. The
JavaScript compilers take most of a minute each, so it isn't part of `pnpm test`: CI runs it in its
own `types-compat` job. Dependabot skips aliases, so `typescript-5.0` and `typescript-5.9` move by
hand.

Dependencies, devDependencies and the `pnpm-workspace.yaml` overrides are pinned to exact versions;
only `peerDependencies` take ranges. An update is a reviewed PR that moves the pin, and
`pnpm test:pins` fails on any range.

Dependabot (`.github/dependabot.yml`) opens those PRs every Monday, for the workspace,
`apps/next-example`, `apps/site`, the GitHub Actions and CI's ruff. Storybook, Vitest, Panda,
Changesets, React and the actions each come as one grouped PR. It waits until a release is 7 days
old, because a hijacked release is usually found and pulled within days; a security update comes
right away. Bere doesn't review a Dependabot PR with a model: its `dependabot` check passes `bere`
only while the PR is Dependabot's own and changes nothing but `package.json` versions, lockfile
entries from registry.npmjs.org, the `uses:` pins of workflows and CI's ruff pin (with hashes PyPI
lists), and fails it naming the first file that does more
([ci.md](./.cursor/skills/becket-reviewer/references/ci.md), "Dependabot PRs"). A major bump also
asks CodeRabbit and gets a note: whoever merges it reads the release notes first. CI still has to
pass, and a person still merges it; nothing merges it automatically. If someone pushes to the branch
or presses "Update branch", the check fails: comment `@dependabot rebase` instead. pnpm holds you to
the same week: `minimumReleaseAge` in `pnpm-workspace.yaml` makes `pnpm add` and `pnpm update`
refuse a younger version. `trustPolicy: no-downgrade` fails any install, frozen ones included, on a
version with less trust evidence (trusted publisher, provenance) than the package's earlier
releases, the usual mark of a stolen token; the only way past it is an exact `name@version` in
`trustPolicyExclude`, with a `TODO (MAV-…)` above it. A dependency's install script runs only when
`allowBuilds` in `pnpm-workspace.yaml` sets it to `true`, and `strictDepBuilds` fails the install on
any script not listed there, so a new one needs a reviewed line.

The `check` job runs `pnpm audit --prod --audit-level=high`: a high or critical advisory in any
package's `dependencies` fails it (devDependencies aren't audited). Fix it by moving the pin, or
with an exact override in `pnpm-workspace.yaml` while the parent catches up. If no fixed version
exists yet, add `--ignore GHSA-…` to that step, with a comment above it naming the MAV ticket that
tracks the fix and a date to look again. No ignore without a ticket.

Below 1.0, breaking changes ship as `minor` (`^0.3.0` never installs 0.4.0) and the changeset says
what to migrate. Releases group every pending changeset, and the largest bump wins. Docs, test and
CI-only changes get no changeset. If the bump isn't obvious, ask the owner before committing it.

To try unreleased work, a maintainer publishes a canary (`x.y.z-canary-<sha>`, dist-tag `canary`);
the 1.0 release candidates ship under `rc`. Both are in the
[publish runbook](./.cursor/skills/publish-becket/SKILL.md).

A pull request that changes a report commits the regenerated report (`pnpm api:update`).
`pnpm api:check` fails when that file does not match the build and prints a unified diff. A removed
or changed line needs a changeset (in `tokens-recipes.api.json`, a removed recipe, variant or value,
or a changed default) of type `minor` below 1.0 and `major` from 1.0. An addition needs no
changeset.

### Deprecations

Two periods, two rules:

- **Before 1.0.** Anything deprecated in a 0.x release is deleted in a later 0.x minor, shipped as a
  breaking `minor` whose changeset says what to migrate: the 0.10 and 0.11 aliases go in 0.12.0. Its
  note says `Removed in 1.0.` until that release is set. 0.x carries no stability promise, so the
  alias doesn't have to outlive it.
- **From 1.0 on.** Anything deprecated in a 1.x release lives until the next major and says
  `Removed in 2.0.` Nothing is removed without one major of warnings.

The examples below are 0.x deprecations. A 1.x deprecation writes 2.0 instead.

`warnDeprecated` in `packages/react/src/helpers/deprecate.ts` warns once per key per session and is
omitted from production builds. Do not export it from `packages/react/src/index.ts`. Constants and
types warn through JSDoc only. A misuse warning stays a plain `console.warn`.

**Prop.** Keep the old prop optional. Resolve `new ?? old ?? default`. Call `warnDeprecated` when
`old !== undefined`. Key: `<Component>.<old>`.

```ts
/** @deprecated Use `new`. Removed in 1.0. */
```

```text
`<Component>` prop `<old>` is deprecated; use `<new>`. Removed in 1.0.
```

**Component.** Warns at runtime. The message names the replacement and the version that removes it.

```tsx
export const Old = forwardRef<…>((props, ref) => {
  warnDeprecated('Old', '…');
  return <New ref={ref} {...props} />;
});
Old.displayName = 'Old';
```

**Constant.** JSDoc only. Add a one-line reason comment so the guides check accepts the alias.

```ts
/** @deprecated Use `newName`. Removed in 1.0. */
// style-check keep: public alias of newName until 1.0.
export const OLD = newName;
```

**Type.** JSDoc only.

```ts
/** @deprecated Use `NewType`. Removed in 1.0. */
export type OldType = NewType;
```

**CSS variable.** No runtime warning. The recipe sets the new variable from the old one:

```css
--beckui-x: var(--becket-x, <default>);
```

Every `@deprecated` tag names the replacement in backticks after `Use` or `Prefer`, then includes
the text `Removed in`.

That file does not publish. npm and the GitHub Releases sidebar come from the release workflow.
Runbook: [`.cursor/skills/publish-becket/SKILL.md`](./.cursor/skills/publish-becket/SKILL.md). Turbo
only **builds**.
