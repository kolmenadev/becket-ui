# Bere in GitHub Actions

Not installed yet. This is the shape to start from when Bere moves into CI. Try it on a test PR first, and
check the action's inputs against its current docs (`anthropics/claude-code-action`, v1: `prompt`,
`claude_args`, `anthropic_api_key` or `claude_code_oauth_token`).

Contents
1. Why the run is split in three
2. The workflow
3. Identity, permissions and forks
4. Keeping Bere's own tests in CI

---

## 1. Why the run is split in three

| Part | Runs as | Needs |
|---|---|---|
| Intake | `bere.py intake`, from the base branch's copy of Bere | `GH_TOKEN` to read the PR, its threads and checks |
| Plan and loop | Claude Code with this skill, as a **dry run** | the workspace and the checkout; no GitHub token, no network to GitHub |
| Send | `bere.py send`, from the base branch's copy | `GH_TOKEN` with write access to the PR |

The model-driven part holds no write token: the checkout keeps none (`persist-credentials: false`), and the
review step gets no `GH_TOKEN`. Text inside a PR, which Bere treats as data anyway, then has nothing to post
with. Confirm at setup that the action itself exposes no GitHub token to Claude's tools. `send` writes only the payloads the dry run left in `out/`, and refuses if the PR closed
or got new commits meanwhile.

## 2. The workflow

The workflow lives at `.github/workflows/bere.yml`. Its text is below so this page stays the reference. It needs
Bere merged on the base branch first, because it runs the base branch's copy of Bere.

Setup, once:

1. Merge the skill (`.cursor/skills/becket-reviewer/`) into `main` in its own PR.
2. Install the Claude GitHub App on `kolmenadev/becket-ui` (github.com/apps/claude). The action authenticates
   through it (`id-token: write`).
3. Locally, run `claude setup-token` while signed in to the Claude subscription that pays for reviews, and save
   the token as the repository secret `CLAUDE_CODE_OAUTH_TOKEN` (`gh secret set CLAUDE_CODE_OAUTH_TOKEN`). For API
   billing instead, save `ANTHROPIC_API_KEY` and swap the `claude_code_oauth_token` input for `anthropic_api_key`.
4. Merge `.github/workflows/bere.yml` in a second PR. That PR is the first one Bere reviews.
5. After a few good reviews, make `bere` a required status check on `main` if a failed `error` check should block
   merging.

```yaml
# Bere: Becket UI's automatic PR reviewer (.cursor/skills/becket-reviewer).
# Setup and the reasons behind each step: .cursor/skills/becket-reviewer/references/ci.md
name: Bere

on:
  pull_request:
    types: [opened, synchronize, reopened, ready_for_review]

permissions:
  contents: read
  pull-requests: write # the review, its inline comments, the summary in the description
  statuses: write # the `bere` commit status
  issues: write # the walkthrough comment lives on the PR's issue thread
  id-token: write # claude-code-action authenticates as the Claude GitHub App

concurrency:
  group: bere-${{ github.event.pull_request.number }}
  cancel-in-progress: true

jobs:
  review:
    # Same-repo PRs only (forks get no secrets and their code must not run here), no drafts, no bots
    # (the Changesets "Version Packages" PR is opened by github-actions[bot]).
    if: >-
      github.event.pull_request.head.repo.full_name == github.repository &&
      !github.event.pull_request.draft &&
      github.event.pull_request.user.type != 'Bot'
    runs-on: ubuntu-latest
    timeout-minutes: 40
    steps:
      # The reviewed code: the PR head, not the merge commit. No token left in .git/config.
      - uses: actions/checkout@fbc6f3992d24b796d5a048ff273f7fcc4a7b6c09 # v5.1.0
        with:
          ref: ${{ github.event.pull_request.head.sha }}
          fetch-depth: 0
          persist-credentials: false

      # The reviewer: Bere as it is on the base branch, so a PR that edits Bere cannot review itself.
      - uses: actions/checkout@fbc6f3992d24b796d5a048ff273f7fcc4a7b6c09 # v5.1.0
        with:
          ref: ${{ github.event.pull_request.base.sha }}
          path: .bere-base
          persist-credentials: false
          sparse-checkout: .cursor/skills/becket-reviewer

      - name: Prepare Bere
        run: |
          mv .bere-base "$RUNNER_TEMP/bere-base"
          # Read-only and fingerprinted: Send refuses if anything rewrote the reviewer during the review.
          chmod -R a-w "$RUNNER_TEMP/bere-base"
          find "$RUNNER_TEMP/bere-base" -type f -exec sha256sum {} + | sort > "$RUNNER_TEMP/bere-base.sha256"
          echo "BERE=$RUNNER_TEMP/bere-base/.cursor/skills/becket-reviewer/scripts/bere.py" >> "$GITHUB_ENV"
          echo "WS=$RUNNER_TEMP/bere" >> "$GITHUB_ENV"
          # Nothing the PR ships may steer its own review: no settings or hooks, no CLAUDE.md at any
          # depth, no agents, commands or skills, no MCP servers. Intake quotes the guides from the base.
          rm -rf .claude .mcp.json
          find . -type f \( -name CLAUDE.md -o -name CLAUDE.local.md \) -not -path './.git/*' -print -delete
          mkdir -p .claude/skills
          ln -s "$RUNNER_TEMP/bere-base/.cursor/skills/becket-reviewer" .claude/skills/becket-reviewer

      - uses: pnpm/action-setup@fc06bc1257f339d1d5d8b3a19a8cae5388b55320 # v5.0.0
      - uses: actions/setup-node@a0853c24544627f65ddf259abe73b1d18a591444 # v5.0.0
        with:
          node-version: 22
          cache: pnpm
      # The guides checker loads @typescript/typescript6 from the workspace. No install scripts.
      - run: pnpm install --frozen-lockfile --ignore-scripts

      - name: Intake
        env:
          GH_TOKEN: ${{ github.token }}
        run: >-
          python3 "$BERE" intake --ws "$WS"
          --pr ${{ github.event.pull_request.number }} --repo ${{ github.repository }}
          --repo-dir "$GITHUB_WORKSPACE"

      - name: Review (dry run, no GitHub token)
        uses: anthropics/claude-code-action@4411a9e9b0283becf4b924f7bce360fd7756c78c # v1.0.290
        with:
          claude_code_oauth_token: ${{ secrets.CLAUDE_CODE_OAUTH_TOKEN }}
          prompt: |
            /becket-reviewer Automation mode. Intake is already done in the workspace ${{ env.WS }}.
            K is ${{ env.BERE }}; run it exactly as `python3 ${{ env.BERE }} <command>`.
            Run the plan and the loop as a dry run, dispatching each task as a subagent at its model.
            Do not post and do not run send.
          claude_args: >-
            --model sonnet
            --max-turns 80
            --allowedTools "Bash(python3 ${{ env.BERE }} *),Read(/${{ runner.temp }}/**),Edit(/${{ runner.temp }}/bere/**),Agent"

      - name: Send
        env:
          GH_TOKEN: ${{ github.token }}
        run: |
          find "$RUNNER_TEMP/bere-base" -type f -exec sha256sum {} + | sort | diff -q - "$RUNNER_TEMP/bere-base.sha256"
          python3 "$BERE" send --ws "$WS"
```

Check before relying on it:

- The tool rules use Claude Code's permission syntax. `Bash(python3 <path> *)` allows only Bere's own script.
  `Read(/<abs>/**)` and `Edit(/<abs>/**)` start with `/` followed by an absolute path, which gives the `//` form
  that rule syntax uses for absolute paths. `Edit` rules also cover the Write tool. `Agent` allows subagents.
  Never widen Bash to `python3 *`, which would let PR text steer the model into running arbitrary code.
- Subagents in the action pick their model through the Agent tool's `model` setting. If a run shows the loop
  going inline, the settings were advisory (SKILL.md §5).
- 80 turns covers a large PR: each `next` and each dispatched task is one turn.
- Actions are pinned by SHA like ci.yml; update them together.

## 3. Identity, permissions and forks

- A workflow changed in a PR runs as the PR changed it (`pull_request` uses the PR's copy). Only people who can push
  branches to the repository trigger it with secrets, and they could edit the workflow anyway: that's the trust
  boundary. Fork PRs never reach it.
- On a subscription token, reviews draw on the same usage limits as your own Claude use. A review of a medium PR
  ran about eight model tasks (three Haiku, four Sonnet, one Opus); re-reviews of new commits are smaller.
- With `github.token`, writes come from `github-actions[bot]`. The token cannot read `/user`, so `bere.py`
  counts a failed lookup as the bot and checks it against `ci_post_as`. Using a personal token instead means
  adding that login to `ci_post_as`.
- The bot is not the PR's author, so with `request_changes_workflow` on it can request changes on the
  maintainer's own PRs. Locally, as `mkolmena`, GitHub only allows a comment there; the `bere` commit status
  carries the result.
- Make `bere` a required status in branch protection if a failed `error` check should block merging.
- A title with `wip` or `[skip bere]`, or `@bere ignore` in the description, skips the review and posts no
  `bere` status. That is only safe once `bere` is a required status check.
- Fork PRs are skipped by the `if:` above. To review one locally, run Bere from a copy of main, not from the
  fork's checkout (`git worktree add ../maverick-main origin/main`, then that copy's `bere.py` with
  `--repo-dir` pointing at the fork's checkout). Bere then takes its config and the guides from the base commit
  and skips the guides check when the fork changes the checker or its dependencies, or tracks files under
  `node_modules`. Don't `pnpm install` a fork you don't trust; without it the guides check reports "not run"
  (the dependencies are not installed by pnpm).

## 4. Keeping Bere's own tests in CI

Add one line to `.github/workflows/ci.yml`, next to `pnpm test:style-check`:

```yaml
      - run: python3 -I .cursor/skills/becket-reviewer/tests/test_bere.py
```

The tests need no network and no gh. They also pin how Bere reads the guides: a renamed heading in becket.mdc
shows as `MISSING` at intake, not as a test failure, because the tests use their own fixtures.
