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
| Plan and loop | Claude Code with this skill, as a **dry run** | the workspace and the checkout; a read-only GitHub token |
| Send | `bere.py send`, from the base branch's copy, in its own job | `GH_TOKEN` with write access to the PR |

The model-driven part holds no write token. claude-code-action exports its GitHub token to Claude's tools
(`GH_TOKEN`, `GITHUB_TOKEN` and git's credentials), so the `review` job gets only read permissions and hands the
action that read-only `github.token` instead of letting it exchange one from the Claude GitHub App. The checkout
keeps no token (`persist-credentials: false`). Text inside a PR, which Bere treats as data anyway, then has
nothing to post with. The workspace moves to the `send` job as an artifact. `send` runs no model and sends only the
payloads the dry run left in `out/`. The model could have edited those, so `send` takes the PR, its head commit
and the config from the event and the base checkout, and sends nothing if one staged write isn't a call a review
makes on that PR: another endpoint or PR, extra payload keys, an `APPROVE`, a dismissal of a review that isn't
Bere's own changes-requested one, a status on another commit, or a follow-up on a thread Bere didn't start. It also refuses if the PR closed or got new commits meanwhile.

Bere asks CodeRabbit for a second opinion by adding the `coderabbit-review` label (which `.coderabbit.yaml` lists under `reviews.auto_review.labels`), not by commenting `@coderabbitai review`: CodeRabbit ignores commands posted by bots. The `send` job's `issues: write` covers the label. `send` adds only that label, removes only that label, and posts a note with no command in it. It may also edit Bere's own earlier second-opinion note, only to put the one "Outdated" line in front of it.

## 2. The workflow

The workflow lives at `.github/workflows/bere.yml`. Its text is below so this page stays the reference. It needs
Bere merged on the base branch first, because it runs the base branch's copy of Bere.

Setup, once:

1. Merge the skill (`.cursor/skills/becket-reviewer/`) into `main` in its own PR.
2. Create an API key in the Claude Console, ideally in a workspace of its own with a monthly spend limit, and
   save it as the repository secret `ANTHROPIC_API_KEY` (`gh secret set ANTHROPIC_API_KEY`). Reviews then bill
   to the Console's API credits. To bill a Claude subscription instead, run `claude setup-token` while signed in
   to it, save the token as `CLAUDE_CODE_OAUTH_TOKEN`, and swap the `anthropic_api_key` input for
   `claude_code_oauth_token`.
3. Merge `.github/workflows/bere.yml` in a second PR. That PR is the first one Bere reviews.
4. After a few good reviews, make `bere` a required status check on `main` if a failed `error` check should block
   merging.

```yaml
# Bere: Becket UI's automatic PR reviewer (.cursor/skills/becket-reviewer).
# Setup and the reasons behind each step: .cursor/skills/becket-reviewer/references/ci.md
name: Bere

on:
  pull_request:
    types: [opened, synchronize, reopened, ready_for_review]

permissions: {}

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
    # A new push cancels the review it makes stale. Only this job: send is never cut off mid-post.
    concurrency:
      group: bere-review-${{ github.event.pull_request.number }}
      cancel-in-progress: true
    # Read-only: claude-code-action exports its GitHub token to Claude's tools, so the token this job holds
    # must not be able to post. Writing happens in the send job, after the model is gone.
    permissions:
      contents: read
      pull-requests: read
      issues: read
      statuses: read
      checks: read
    outputs:
      base_sha: ${{ steps.prepare.outputs.base_sha }}
    steps:
      # The reviewed code: the PR head, not the merge commit. No token left in .git/config.
      - uses: actions/checkout@fbc6f3992d24b796d5a048ff273f7fcc4a7b6c09 # v5.1.0
        with:
          ref: ${{ github.event.pull_request.head.sha }}
          fetch-depth: 0
          persist-credentials: false

      # The reviewer: Bere as it is on the base branch, so a PR that edits Bere cannot review itself. The
      # branch, not the event's base.sha, which stays at an older commit after the base branch moves.
      - uses: actions/checkout@fbc6f3992d24b796d5a048ff273f7fcc4a7b6c09 # v5.1.0
        with:
          ref: ${{ github.event.pull_request.base.ref }}
          path: .bere-base
          persist-credentials: false
          sparse-checkout: .cursor/skills/becket-reviewer

      - name: Prepare Bere
        id: prepare
        run: |
          # send checks out this same commit, even if the base branch moves while the review runs.
          echo "base_sha=$(git -C .bere-base rev-parse HEAD)" >> "$GITHUB_OUTPUT"
          mv .bere-base "$RUNNER_TEMP/bere-base"
          # Read-only and fingerprinted: the job fails if anything rewrote the reviewer during the review.
          chmod -R a-w "$RUNNER_TEMP/bere-base"
          find "$RUNNER_TEMP/bere-base" -type f -exec sha256sum {} + | sort > "$RUNNER_TEMP/bere-base.sha256"
          echo "BERE=$RUNNER_TEMP/bere-base/.cursor/skills/becket-reviewer/scripts/bere.py" >> "$GITHUB_ENV"
          echo "WS=$RUNNER_TEMP/bere" >> "$GITHUB_ENV"
          # Nothing the PR ships may steer its own review: no .claude at any depth (settings, hooks, rules,
          # agents, commands, skills), no CLAUDE.md at any depth, files or links, no MCP servers. Intake
          # quotes the guides from the base.
          rm -f .mcp.json
          find . -path ./.git -prune -o -name .claude -prune -exec rm -rf {} +
          find . \( -type f -o -type l \) \( -name CLAUDE.md -o -name CLAUDE.local.md \) -not -path './.git/*' -print -delete
          # A user skill, because the action replaces the checkout's .claude with the base branch's.
          mkdir -p ~/.claude/skills
          ln -s "$RUNNER_TEMP/bere-base/.cursor/skills/becket-reviewer" ~/.claude/skills/becket-reviewer

      - uses: pnpm/action-setup@fc06bc1257f339d1d5d8b3a19a8cae5388b55320 # v5.0.0
      - uses: actions/setup-node@a0853c24544627f65ddf259abe73b1d18a591444 # v5.0.0
        with:
          node-version: 22
          cache: pnpm
      # The guides checker loads @typescript/typescript6 from the workspace. No PR code runs here: no
      # install scripts, and no .pnpmfile.cjs hooks, which pnpm runs even with --ignore-scripts.
      - run: pnpm install --frozen-lockfile --ignore-scripts --ignore-pnpmfile

      - name: Intake
        env:
          GH_TOKEN: ${{ github.token }}
        run: >-
          python3 "$BERE" intake --ws "$WS"
          --pr ${{ github.event.pull_request.number }} --repo ${{ github.repository }}
          --repo-dir "$GITHUB_WORKSPACE"

      - name: Review (dry run, read-only token)
        uses: anthropics/claude-code-action@4411a9e9b0283becf4b924f7bce360fd7756c78c # v1.0.290
        with:
          anthropic_api_key: ${{ secrets.ANTHROPIC_API_KEY }}
          # This job's read-only token instead of a Claude GitHub App token, which could post.
          github_token: ${{ github.token }}
          prompt: |
            /becket-reviewer Automation mode. Intake is already done in the workspace ${{ env.WS }}.
            K is ${{ env.BERE }}; run it exactly as `python3 ${{ env.BERE }} <command>`.
            Run the plan and the loop as a dry run, dispatching each task as a subagent at its model.
            Run every subagent in the foreground and wait for its result: this run ends when your turn
            does, and a background subagent ends with it. Keep running `next` until it prints done or
            skipped. Do not post and do not run send.
          # The action starts Claude in auto mode, where a call no rule allows can still run.
          # Default mode denies it.
          claude_args: >-
            --model sonnet
            --max-turns 80
            --permission-mode default
            --allowedTools "Bash(python3 ${{ env.BERE }} *),Read(/${{ runner.temp }}/**),Edit(/${{ runner.temp }}/bere/**),Agent"

      # Kept for 3 days so a review that stopped early can be read; it holds what the model saw and did.
      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        if: always()
        with:
          name: bere-transcript
          path: ${{ runner.temp }}/claude-execution-output.json
          if-no-files-found: warn
          retention-days: 3

      - name: Check the reviewer is unchanged
        run: find "$RUNNER_TEMP/bere-base" -type f -exec sha256sum {} + | sort | diff -q - "$RUNNER_TEMP/bere-base.sha256"

      # The model can end its run with tasks still pending; `next` runs only scripts and says where the loop is.
      - name: Check the review finished
        run: |
          python3 "$BERE" next --ws "$WS" > "$RUNNER_TEMP/next.json"
          python3 -c 'import json, sys; s = json.load(open(sys.argv[1]))["state"]; sys.exit(None if s in ("done", "skipped") else "The model stopped before the review finished: next says %s." % s)' "$RUNNER_TEMP/next.json"

      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        if: always()
        with:
          name: bere-workspace
          path: ${{ runner.temp }}/bere
          include-hidden-files: true
          if-no-files-found: error
          retention-days: 3

  send:
    needs: review
    runs-on: ubuntu-latest
    timeout-minutes: 10
    # One send per PR at a time, each run to the end. A send for an older head refuses on its own.
    concurrency:
      group: bere-send-${{ github.event.pull_request.number }}
      cancel-in-progress: false
    permissions:
      contents: read
      pull-requests: write # the review, its inline comments, the summary in the description
      statuses: write # the `bere` commit status
      issues: write # the walkthrough comment lives on the PR's issue thread
    steps:
      # Only the base branch's Bere: send runs no model and reads no PR code.
      - uses: actions/checkout@fbc6f3992d24b796d5a048ff273f7fcc4a7b6c09 # v5.1.0
        with:
          ref: ${{ needs.review.outputs.base_sha }}
          path: .bere-base
          persist-credentials: false
          sparse-checkout: .cursor/skills/becket-reviewer

      - uses: actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333 # v8.0.2
        with:
          name: bere-workspace
          path: ${{ runner.temp }}/bere

      # The model wrote the workspace, so the target comes from the event and the config from the base
      # checkout; send refuses any write the workspace stages that doesn't fit them.
      - name: Send
        env:
          GH_TOKEN: ${{ github.token }}
          PR: ${{ github.event.pull_request.number }}
          HEAD_SHA: ${{ github.event.pull_request.head.sha }}
        run: >-
          python3 .bere-base/.cursor/skills/becket-reviewer/scripts/bere.py send --ws "$RUNNER_TEMP/bere"
          --repo "$GITHUB_REPOSITORY" --pr "$PR" --head-sha "$HEAD_SHA" --repo-dir .bere-base
```

Check before relying on it:

- The tool rules use Claude Code's permission syntax. `Bash(python3 <path> *)` allows only Bere's own script.
  `Read(/<abs>/**)` and `Edit(/<abs>/**)` start with `/` followed by an absolute path, which gives the `//` form
  that rule syntax uses for absolute paths. `Edit` rules also cover the Write tool. `Agent` allows subagents.
  Never widen Bash to `python3 *`, which would let PR text steer the model into running arbitrary code.
- Subagents in the action pick their model through the Agent tool's `model` setting. If a run shows the loop
  going inline, the settings were advisory (SKILL.md §5).
- 80 turns covers a large PR: each `next` and each dispatched task is one turn.
- `--permission-mode default` matters: the action otherwise starts Claude in auto mode, where a call no rule
  allows can still run. In default mode, a call outside the rules is denied, because there is no one to ask.
- The action replaces the checkout's `.claude` with the base branch's, so the skill is linked as a user skill
  (`~/.claude/skills/becket-reviewer`), which the action leaves alone.
- Claude Code can run subagents in the background, and the action's run ends with the main turn, which loses
  them. The prompt asks for foreground subagents, and `Check the review finished` fails the job when `next`
  still has tasks pending, so a half-done review is never sent. `bere-transcript` keeps the model's run for
  three days for that case.
- Actions are pinned by SHA like ci.yml; update them together.

## 3. Identity, permissions and forks

- A workflow changed in a PR runs as the PR changed it (`pull_request` uses the PR's copy). Only people who can push
  branches to the repository trigger it with secrets, and they could edit the workflow anyway: that's the trust
  boundary. Fork PRs never reach it.
- With an API key, reviews bill to the key's Console workspace, and its spend limit caps them. A review of a
  medium PR ran about eight model tasks (three Haiku, four Sonnet, one Opus); re-reviews of new commits are
  smaller. On a subscription token instead, reviews draw on the same usage limits as your own Claude use.
- With `github.token`, writes come from `github-actions[bot]`. The token cannot read `/user`, so `bere.py`
  counts a failed lookup as the bot and checks it against `ci_post_as`. Using a personal token instead means
  adding that login to `ci_post_as`.
- The bot is not the PR's author, so with `request_changes_workflow` on it can request changes on the
  maintainer's own PRs. Locally, as `mkolmena`, GitHub only allows a comment there; the `bere` commit status
  carries the result.
- With a pull-request rule on the base branch (Becket UI's `main` has one), Bere's changes-requested review
  blocks the merge until it's dismissed, even with 0 required approvals. On the maintainer's own PR, where Bere
  can only comment locally, the `bere` status carries the block: make it a required status check (Settings →
  Rules → Rulesets) for that to hold. It fails on a failed `error` check and, with `request_changes_workflow`
  on, while a blocking finding is open.
- Resolving a thread starts no workflow run, so a block from that thread stays until Bere runs again. After
  resolving the last blocking thread, re-run the `bere` workflow from the PR's Checks tab, or run Bere locally:
  with no new commit, a block Bere left still triggers a follow-up run that re-checks it and lifts it.
- A title with `wip` or `[skip bere]`, or `@bere ignore` in the description, skips the review and posts no
  `bere` status. That is only safe once `bere` is a required status check.
- Fork PRs are skipped by the `if:` above. To review one locally, run Bere from a copy of main, not from the
  fork's checkout (`git worktree add ../becket-ui-main origin/main`, then that copy's `bere.py` with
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
