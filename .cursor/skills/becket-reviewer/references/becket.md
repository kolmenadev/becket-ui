# What Bere knows about Becket

Everything here lives in `scripts/bere.py` (search for the constant named in each section). Change it there,
run `python3 -I tests/test_bere.py`, and say why in the commit. The guides themselves are never copied into this
skill: Bere reads them at every review from the base commit (the checkout when no base is known), so a guide
change applies to the reviews after it merges.

Contents
1. File groups and the guide sections each call carries
2. Rules the checker decides
3. Risk files
4. The shipping checks (step 20.3)
5. What is never reviewed
6. Becket-specific defaults

---

## 1. File groups (`GUIDE_GROUPS`)

Each changed file gets the first group whose globs match. A review call carries the sections of every group
among its files, each section once, quoted from the checkout. "Common" is the CODING-STYLE judgment list from
the becket-guides checklist (`checklist.md` § docs/CODING-STYLE.md), added to every group that holds code.

| Group | Files | Sections | Common |
|---|---|---|---|
| changeset | `.changeset/*.md` | CONTRIBUTING.md § Versions · checklist § Shipping | no |
| docs | `README.md`, `docs/**`, `packages/*/README.md`, other `*.md` | `.cursor-config/remotes.mdc` (all) | no |
| config | `*.json`, `*.yml`, `*.yaml`, `*.toml` | checklist § Shipping | no |
| story | `*.stories.tsx` | becket.mdc § Storybook rules · checklist § building-with-becket | yes |
| test | `*.test.*`, `*.spec.*`, `packages/a11y/**` | becket.mdc § Accessibility tests | yes |
| app | `*.examples.tsx`, `apps/next-example/**` | checklist § building-with-becket · building-with-becket § 11. Before you finish | yes |
| recipe | `packages/tokens/recipes/**`, `preset/**`, `*.recipe.ts` | becket.mdc § Sizing and spacing · § Brand vs status colors | yes |
| component | `packages/react/src/components/**` | checklist § becket.mdc · becket.mdc § Golden rules, § Component API rules, § Accessibility & UX checklist, § Browser support | yes |
| helper | `packages/react/src/helpers/**` | becket.mdc § Folder structure · § Shared gradient border helper · § Browser support | yes |
| tokens | rest of `packages/tokens/**` | becket.mdc § Brand vs status colors | yes |
| mcp | `packages/mcp/**` | checklist § building-with-becket (the code its tools suggest) | yes |
| storybook | `apps/docs/**` | becket.mdc § Storybook rules | yes |
| code | anything else | — | yes |

Component and helper calls carry [becket.mdc § Browser support](../../../../.cursor-config/becket.mdc#browser-support):
current stable Chrome, Edge, Firefox and Safari, no minimum versions. `<dialog>` and the Popover API are required
with no fallback, so a direct `showModal()`, `showPopover()` or `togglePopover()` is not a finding. CSS anchor
positioning is the one feature that needs a JS fallback. Cite the section as `becket.mdc § Browser support`.

A section is found by the start of its heading (case and a leading number ignored) and runs to the next heading
of the same or a higher level, so sub-sections come along. A heading that no longer exists shows as
`MISSING` at intake: rename the entry in `GUIDE_GROUPS`.

The model routing group (`file_key`) is separate from the guide group: `risk`, `code`, `test`, `story`,
`recipe` or `docs`. See `model-routing.md` §5.

## 2. Rules the checker decides (`scripted_rules`)

Step 20.1 runs `node .cursor/skills/becket-guides/scripts/style-check.mjs --base <base>` in the checkout, where
`<base>` is the PR's base commit, else `origin/<base branch>`, else `origin/main`. It needs `pnpm install` (the
checker loads `@typescript/typescript6`) and the base fetched. For a pull request whose author is not an OWNER,
MEMBER or COLLABORATOR of the repo: read it with `gh pr diff`, or in a separate clone (never the main checkout or
one of its worktrees) with `git -c core.hooksPath=/dev/null` on every command; fetch it, compare its head SHA with
the pull request's, then check it out. Run no `pnpm` command and no repo script there, and no commit, push or
agent session with project hooks. If its dependencies are really needed, use a disposable machine with no
credentials. On such a PR the check reports "not run", and it stays "not run".

- Its findings are kept only on lines this review covers (the PR's own changes; on a re-review, those in a
  hunk that changed since).
- Levels in `guides_check.inline` (default `must`) become inline comments, typed `Becket guides`, never
  verified (a script already decided them), and deduplicated against model findings on the same lines.
- Every level is counted in the walkthrough. CI annotates all of them on the PR.
- Kept findings (`// style-check keep: <reason>`) are counted, never posted.
- When the check ran, every review prompt gets "Checked by a script, not by you": the sentences of the
  checklist that carry the ⚙ mark. That covers every level, so `prefer` and `review` findings reach the PR only
  as counts and CI annotations unless `guides_check.inline` lists them. When the check didn't run, that block is
  left out and the prompts cover the rules.
- It is not run when the PR changes the checker (its script, its code in `packages/cli/` or its rules in
  `becket.config.json`), `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `packages/tokens/package.json`
  or `.npmrc` (that would run the PR's code; CI runs it), and it runs with only `PATH`, `HOME` and `LC_ALL` in
  its environment. A crash (no report line) is `failed`, never a clean run.
- It is not run when the checkout tracks files under any `node_modules` folder, or when
  the root's `node_modules/@typescript/typescript6` is not pnpm's copy in `node_modules/.pnpm` (Node would
  load the first one it finds up the tree, including one the PR committed).

## 3. Risk files (`risk_paths`, `RISK_CONTENT`, `RISK_CONTENT_LIB`)

A risk file is reviewed on the risk setting (Opus at medium effort on a standard or deep review) and makes the
routing profile `deep`.

- **Public API:** `packages/react/src/index.ts`, `packages/tokens/recipes/index.ts`, `packages/tokens/index.{d.ts,mjs}`,
  every `packages/*/package.json` and `scripts/build.mjs`.
- **APG widgets:** `<Name>.tsx` or a `<Name>/` folder for Dialog, Drawer, Menu, Tabs, Tooltip, Switch, Popover,
  Combobox, Select, Listbox, Toast, Accordion, Disclosure.
- **Tokens and theme:** `packages/tokens/theme/**`, `preset/**`, `panda.config.ts`, `theme-base.css`.
- **MCP server:** `packages/mcp/src/**`, because agents read and act on its text.
- **Release and gates:** `.github/workflows/**`, `.changeset/config.json`, `scripts/check-publishable.mjs`,
  `scripts/pack-check.mjs`, `scripts/api-report.mjs`, `.githooks/**`, the becket-guides checker (its scripts,
  `packages/cli/**` and `becket.config.json`), `.claude/settings*.json`, the root `package.json` and
  `pnpm-workspace.yaml`.
- **Content, any file:** secrets and tokens (`NPM_TOKEN`, `api_key`…), `dangerouslySetInnerHTML`, `innerHTML`,
  `eval(`, process spawning.
- **Content, library code only:** `as any`, `@ts-ignore`, `tabIndex={-1}`, `outline: none`.

On a risk file, a `major` finding that verification could not settle is still posted, opening with "Please verify"; elsewhere only critical and security findings are.

A test or story of a risk file is not a risk file: path rules skip them, and only the "any file" content rules
apply. The component carries the risk review.

## 4. The shipping checks (`becket_checks`, step 20.3)

Scripts, no model. They judge the whole PR, also on a re-review (from `files-all.json`), and run in follow-up-only runs too. A check that needs files on disk is inconclusive when the checkout is not the reviewed code. Each writes `checks/becket-<key>.json` and shows in the walkthrough's pre-merge table. A
failed `error` check sets the `bere` commit status to failure (`fail_status_on_error_checks`).

| Key | Default | Fails when | Source |
|---|---|---|---|
| `branch_name` | warning | the head branch is not `<type>/<scope>/<short-description>` with an allowed type, lowercase and hyphens. `changeset-release/*` and `main` pass. | git-branch-naming.mdc |
| `changeset` | error | consumer-facing files in `packages/{react,tokens,mcp}` changed with no changeset; a changeset was added for a docs, test or CI-only change; it names no package; `major` while below 1.0; exported names that disappear from an entry point (base vs head, compared by name) under `patch`, or without saying what to migrate. `changeset-release/*` PRs pass. | CONTRIBUTING.md § Versions |
| `pr_size` | error, 100 files | the PR changes more files than the limit | CLAUDE.md (CodeRabbit's limit) |
| `tree_hygiene` | error | `docs/BACKLOG.md`, `docs/PUBLISH.md` or a maintainer ABOUT page is added, or a README or a shipped guide gains a Jira key, an Atlassian link, "Jira", "Confluence" or a `forbidden_terms` entry | remotes.mdc |
| `a11y_tests` | warning | a changed interactive component (a native control, a handler, `role`, `tabIndex` or a state ARIA attribute) has no `<Name>.test.tsx` or `.test.ts`, the test doesn't use `@becket-ui/a11y`, or an APG widget's test doesn't use user-event | becket.mdc § Accessibility tests |
| `bere_version` | error | a file under `.cursor/skills/becket-reviewer/` changes, other than its tests, evals or `learnings.md`, and the `VERSION` value in `scripts/bere.py` doesn't go up: the minor for a change to what Bere posts or reads, the patch for a fix | Bere's own versioning (0.x) |

"Consumer-facing" excludes tests, stories, examples, visual tests, `__markup__`, `dist`, package `scripts/`
and `test/` folders, the shipped guides and Markdown. A package's `package.json` counts, unless, compared with the
merge base, only its `devDependencies` (MAV-410) and its `scripts` other than the install, `prepare`, pack and
publish hooks change.

## 5. Merge risk (step 18.17)

The walkthrough opens with a merge risk line, decided by script from what is open. That means this review's findings, plus Bere's earlier threads that aren't resolved, answered for good, or judged fixed or justified in this run.

| Level | When |
|---|---|
| 🔴 High | a critical or security finding is open, or a major one in a risk file (§3) |
| 🟡 Moderate | any other major finding is open, an `error` shipping check failed, or a file was not reviewed |
| 🟢 Low | nothing at major or above is open, no `error` check failed, and every file could be read |

Under the level, it lists what drives it: each finding with its file and severity (earlier threads linked), and each failed check. It also says that fixing or justifying those lowers the level, and names the commit it covers. A follow-up-only run recomputes it in place, so it never describes an older commit.

With `request_changes_at` at `major`, the default, every High or Moderate item blocks the merge (MAV-283): a finding on changed lines, or one of Bere's earlier threads still open. A failed `error` check sets Moderate and blocks too, though it isn't a finding. So does a file Bere couldn't read: one git marks as binary (a NUL byte, or `-diff` in `.gitattributes`) that isn't an image, font, PDF or `.zip`. It blocks on every run until the diff shows its text. A deleted file blocks nothing. Whatever rates High blocks at any threshold: a security finding, or a major finding in a risk file.

Findings outside the diff are named on their own line, "Outside the diff, unrated", and neither set the level nor block: no thread can track their fix, so a later run couldn't tell when they're gone.

A High risk, a major finding verification couldn't settle, a reply on a blocking thread Bere couldn't judge, or a change to CI, scripts or Python tooling (`second_opinion_paths`) also asks CodeRabbit for a second opinion by labelling the PR `coderabbit-review` (`second_opinion`, step 18.17), where its yield says it still finds what Bere misses: a reason whose last 10 reviews in a file group found nothing Bere missed is skipped, except on 1 PR in 5, a High risk, a security finding or a workflow file (`second_opinion_yield`, MAV-392). The valid findings Bere missed become "Look for" learnings through `lessons --coderabbit` (`config.md` §3). CodeRabbit reviews nothing else here: `.coderabbit.yaml` turns its automatic reviews off and tells it to leave the guides, accessibility, public API and changesets to Bere. A point CodeRabbit already raised on the same lines isn't posted again (step 16.2).

## 6. Never reviewed (`BUILTIN_EXCLUDES`)

Lock files, binaries and images, `dist/`, `styled-system/`, `__markup__/` snapshots, visual snapshot folders,
`CHANGELOG.md` files (Changesets writes them), the checker's pinned `repo-report.txt`, `.design-sync/`,
`.ds-sync/`, `.turbo/` and `*.tsbuildinfo`. Their source is what gets reviewed.
`pnpm-lock.yaml` still goes through a script on every PR that changes it: `references/ci.md`, "The lockfile gate".

A file that can run or ship is reviewed in those folders too (MAV-533): one on a risk path, one with an executable mode, and
code by extension (`.ts`, `.tsx`, `.mts`, `.cts`, `.js`, `.jsx`, `.mjs`, `.cjs`, `.py`, `.sh`, `.yml`, `.yaml`, `.json`). Lock files stay
out unless they're on a risk path or executable. A skipped file keeps its risk.

## 7. Becket-specific defaults

- Status context `bere`; placeholders `@bere summary` (description) and `@bere` (title); `@bere ignore` in the
  description skips the review; titles with the word `wip` or `[skip bere]` and Dependabot or Renovate PRs are skipped.
- `post_as: ["mkolmena"]`, from the repo's `.bere.json` (the code's default is empty), and `ci_post_as: ["github-actions[bot]"]`.
- At most 20 inline comments, 10 on a lite review.
- Learnings file `.cursor/skills/becket-reviewer/learnings.md` (tracked, so CI uses it too).
- Workspace and archive under `~/.bere/` (`BERE_HOME` overrides).
