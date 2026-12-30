# Bere in GitHub Actions

Bere reviews Becket UI's pull requests with the two workflows below. After changing either, try it on a
throwaway PR, and check the Review step's options against the Agent SDK's current docs (`claude-agent-sdk`,
`ClaudeAgentOptions`).

Contents
1. Why the run is split
2. The workflows
3. Identity, permissions and forks
4. Keeping Bere's own tests in CI

---

## 1. Why the run is split

The API key and the PR's code never share a job. On a GitHub-hosted runner every step of a job runs as the same
user, with passwordless sudo, so once PR code runs anywhere in a job it can read whatever that job holds. The
workflow is the boundary, not the process (MAV-296, MAV-313).

| Part | Workflow and job | Runs | Holds |
|---|---|---|---|
| Prep | `bere-prep.yml` · `prep`, on `pull_request` | intake and the guides checker (step 20.1) on the PR's checkout, after `pnpm install` of its lockfile | a read-only token, no secret |
| Target | `bere.yml` · `target`, on `workflow_run` | reads the PR number and head commit from the event and checks them against the API | a read-only token |
| Review | `bere.yml` · `review` | intake again, then Claude Code with this skill as a **dry run**, started by the Agent SDK | the API key or the subscription token (one step, one of the two), a read-only token, the PR head as data |
| Send | `bere.yml` · `send` | `bere.py send`, from the default branch's copy | `GH_TOKEN` with write access to the PR |

Two things keep the key away from PR code, and each needs the other:

- `bere.yml` runs on `workflow_run`, which GitHub always takes from the default branch. A PR can't edit the keyed
  jobs, and they run nothing the PR controls (the table under the workflows lists every step). Its other trigger,
  `workflow_dispatch`, can run from any branch, so its `target` job stops a manual run that isn't on `main`, or
  that someone outside its list started, before any job with the key.
- `ANTHROPIC_API_KEY` and `CLAUDE_CODE_OAUTH_TOKEN` are secrets of the `bere` and `bere-manual` environments, which
  deploy only from `main`. Repository secrets reach every workflow a same-repo PR adds or edits, so with a
  repository secret any branch could add a `pull_request` workflow that prints the key, split or not. Everything
  this page says about the key holds for the token too.

`pull_request_target` was the alternative. It runs the workflow file of the PR's base branch, which anyone who
can push could have made, and a `main`-only environment would then leave every PR into another branch without a
review. It would also have lost the guides checker, which needs the PR's dependencies installed.

The review job takes one thing from the prep run: the guides checker's result, `guides.json`. With
`BERE_GUIDES_FROM` set, step 20.1 reads it as JSON, keeps only a checker line's fields and scopes them again, and
never starts node. Everything else the review job builds itself, with a second intake from the event, the API and
its own checkout of the PR head, so a prep run that a PR rewrote can't steer it. The PR number and head commit
come from the event, through `target`, and never from an artifact. A PR can still rewrite its own prep run and
hand over a forged guides result, empty or with made-up findings, so the guides findings are advisory: CI's own
`pnpm lint:style` is the check that counts.

The model-driven part holds no write token. The Review step gives Claude Code `GH_TOKEN`, and every command it
runs inherits it, so the `review` job gets only read permissions and that token is its read-only `github.token`.
The checkouts keep no token (`persist-credentials: false`). Text inside a PR, which Bere treats as data anyway, then has
nothing to post with. The workspace moves to the `send` job as an artifact. `send` runs no model and sends only the
payloads the dry run left in `out/`. The model could have edited those, so `send` takes the PR, its head commit
and the config from the event and the default branch's checkout, and sends nothing if one staged write isn't a call
a review makes on that PR: another endpoint or PR, extra payload keys, an `APPROVE`, a dismissal of a review that
isn't Bere's own changes-requested one, a status on another commit, or a follow-up on a thread Bere didn't start.
It also refuses if the PR closed or got new commits meanwhile.

Bere asks CodeRabbit for a second opinion by adding the `coderabbit-review` label (which `.coderabbit.yaml` lists under `reviews.auto_review.labels`), not by commenting `@coderabbitai review`: CodeRabbit ignores commands posted by bots. The `send` job's `issues: write` covers the label. `send` adds only that label, removes only that label, and posts a note with no command in it. It may also edit Bere's own earlier second-opinion note, only to put the one "Outdated" line in front of it.

CodeRabbit's free plan often answers the label with "Review limit reached … Next included review available in N minutes", and Bere runs only on pushes, so an unchanged head would never be asked again. `bere-retry.yml` (section 2) asks again once the stated wait has passed, by taking the label off and putting it back (MAV-439).

CodeRabbit's free tier allows about one review an hour, so the ask follows its yield (`second_opinion_yield`, MAV-392). Intake reads the ledger, `.cursor/skills/becket-reviewer/references/coderabbit-ledger.jsonl`, at the base commit, so CI uses `main`'s copy with no extra secret. For each reason due and each file group it covers, step 18.17 counts the last 10 reviews asked for that reason there and the valid CodeRabbit findings in that group that no Bere finding overlapped. Where all 10 found nothing Bere missed, the reason is skipped: no label, no note, and the walkthrough's merge-risk block says so with the yield and a hidden `bere:second-opinion-skip:<reason>:<group>` mark. PR numbers divisible by 5 ask anyway, to notice drift. A High merge risk, an open security finding and a file under `.github/workflows/**` always ask, the last two even when no other reason holds. The ledger grows only through a pull request: a maintainer runs `bere.py lessons --coderabbit` locally (it refuses in Actions), which reads merged PRs with `gh`, appends their CodeRabbit findings and outcomes, and prints proposed "Look for" learnings for a person to write. No workflow reads CodeRabbit's comments into a prompt. The ledger holds numbers, outcomes and titles of at most 120 characters; step 18.17 reads only the numbers and outcomes, and no step reads a title.

## 2. The workflows

They live at `.github/workflows/bere-prep.yml`, `.github/workflows/bere.yml` and
`.github/workflows/bere-retry.yml`. Their text is below so this page
stays the reference. Only the `uses:` pins may lag behind the files: Dependabot moves them there, and Bere's tests
let a copy differ from its workflow in a pin and its version comment, on no other line (MAV-409).

Setup, once:

1. Merge the skill (`.cursor/skills/becket-reviewer/`) into `main` in its own PR.
2. Create an API key in the Claude Console, ideally in a workspace of its own with a monthly spend limit. In the
   repository's Settings → Environments, create `bere`, set its deployment branches to `main` only, and save the
   key there as `ANTHROPIC_API_KEY` (`gh secret set ANTHROPIC_API_KEY --env bere`). Keep no repository secret
   of that name.
   For manual runs (fork PRs, section 3), also create `bere-manual`: deployment branches `main` only, the
   maintainers who may approve a run as required reviewers, "Allow administrators to bypass" off, and the same
   `ANTHROPIC_API_KEY`.
3. To bill a Claude subscription instead of the key (MAV-436), add a subscription token. Only the maintainer
   whose subscription pays creates it, and no agent handles it:
   - Create: run `claude setup-token` on your own machine while signed in to the subscription (Pro, Max, Ultra,
     Team or Enterprise). It opens the browser sign-in, prints a one-year token starting `sk-ant-oat`, and saves
     it nowhere.
   - Store: paste it straight into both environments, as `CLAUDE_CODE_OAUTH_TOKEN`
     (`gh secret set CLAUDE_CODE_OAUTH_TOKEN --env bere`, then `--env bere-manual`; `gh` reads it from the
     prompt, so it stays out of your shell history). Keep no repository secret of that name, and no copy of it
     anywhere else.
   - Use: the Review step takes the token whenever the environment has it, and the key only when it doesn't. The
     key stays empty in that case and the script drops it before Claude Code starts, because Claude Code would
     otherwise prefer the key. Keep the key in the environments as the fallback, or delete it. The step's log line
     and `Usage`'s report say "subscription" instead of a dollar amount, since the run is billed to no one in
     dollars and draws on the subscription's usage limits, shared with your own Claude use.
   - Revoke: delete the secret from both environments
     (`gh secret delete CLAUDE_CODE_OAUTH_TOKEN --env bere`, and `--env bere-manual`); the next run uses the key
     again. That stops Bere using it but doesn't end the token. To end it, sign out of all sessions in your
     Claude account's settings, which also signs out your own devices. A run with a revoked or expired token fails
     with "OAuth token revoked" or "401 OAuth access token has expired". Replace the token before its year is up.
4. Merge both workflow files in a second PR. `bere.yml` runs from the default branch only, so that PR isn't
   reviewed by it; the next one is.
5. After a few good reviews, make `bere` a required status check on `main` if a failed `error` check should block
   merging.

```yaml
# Bere's keyless half: the only part of a review that touches the PR's own code. No secret, a read-only token.
# The keyed half (bere.yml) starts when this run finishes. Why: .cursor/skills/becket-reviewer/references/ci.md
name: Bere prep

on:
  pull_request:
    types: [opened, synchronize, reopened, ready_for_review]

permissions: {}

jobs:
  prep:
    # Same-repo PRs only, no drafts, no bots (the Changesets "Version Packages" PR is opened by the
    # becket-version-packages App). A PR can edit this file, so bere.yml checks all three again from the API.
    if: >-
      github.event.pull_request.head.repo.full_name == github.repository &&
      !github.event.pull_request.draft &&
      github.event.pull_request.user.type != 'Bot'
    runs-on: ubuntu-latest
    timeout-minutes: 15
    # A new push cancels the prep it makes stale, before it can start a review.
    concurrency:
      group: bere-prep-${{ github.event.pull_request.number }}
      cancel-in-progress: true
    permissions:
      contents: read
      pull-requests: read
      issues: read
      statuses: read
      checks: read
    steps:
      # The reviewed code: the PR head, not the merge commit. No token left in .git/config.
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          ref: ${{ github.event.pull_request.head.sha }}
          fetch-depth: 0
          persist-credentials: false

      # Bere as it is on the base branch, outside the checkout.
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          ref: ${{ github.event.pull_request.base.ref }}
          path: .bere-base
          persist-credentials: false
          sparse-checkout: .cursor/skills/becket-reviewer

      - name: Prepare Bere
        run: |
          mv .bere-base "$RUNNER_TEMP/bere-base"
          echo "BERE=$RUNNER_TEMP/bere-base/.cursor/skills/becket-reviewer/scripts/bere.py" >> "$GITHUB_ENV"
          echo "WS=$RUNNER_TEMP/bere" >> "$GITHUB_ENV"

      - uses: pnpm/action-setup@73e46992e05b19abd31f2f3c20e0e7370d762115 # v6.1.1
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with:
          node-version-file: .nvmrc
          cache: pnpm
      # The guides checker loads @typescript/typescript6 from the workspace. No install scripts and no .pnpmfile.cjs
      # hooks, which pnpm runs even with --ignore-scripts.
      - run: pnpm install --frozen-lockfile --ignore-scripts --ignore-pnpmfile

      - name: Intake
        id: intake
        env:
          GH_TOKEN: ${{ github.token }}
        run: >-
          python3 "$BERE" intake --ws "$WS"
          --pr ${{ github.event.pull_request.number }} --repo ${{ github.repository }}
          --repo-dir "$GITHUB_WORKSPACE"

      # Step 20.1 alone. bere.yml reads its result as data and never runs the checker itself.
      - name: Guides check
        if: steps.intake.outputs.skip != 'true'
        run: python3 "$BERE" run 20.1 --ws "$WS"

      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        if: steps.intake.outputs.skip != 'true'
        with:
          name: bere-guides
          path: ${{ runner.temp }}/bere/guides.json
          if-no-files-found: warn
          retention-days: 1

  # main requires the `bere` status, and review skips bot PRs, so the Changesets "Version Packages" PR would never
  # get one and could never merge. It passes without a review only while it holds nothing but what Changesets
  # writes: removed changesets, changelogs, and package.json lines that set a version. In pre mode (MAV-508) a
  # changeset moves unchanged into .changeset/pre/ instead, and pre.json may change in its `changesets` list. Commit
  # authors are not checked, since anyone can write them. Only publish.yml's `version` job, the one holder of the
  # App's key, opens a PR as becket-version-packages[bot] (MAV-442).
  release:
    if: >-
      github.event.pull_request.head.repo.full_name == github.repository &&
      github.event.pull_request.user.login == 'becket-version-packages[bot]' &&
      github.event.pull_request.head.ref == 'changeset-release/main'
    runs-on: ubuntu-latest
    timeout-minutes: 5
    permissions:
      pull-requests: read
      statuses: write
    steps:
      - name: Pass the release PR
        env:
          GH_TOKEN: ${{ github.token }}
          PR: ${{ github.event.pull_request.number }}
          HEAD_SHA: ${{ github.event.pull_request.head.sha }}
        run: |
          # Every read below must see HEAD_SHA, the commit the status goes on: a push mid-run fails it.
          [ "$(gh api "repos/$GITHUB_REPOSITORY/pulls/$PR" --jq .head.sha)" = "$HEAD_SHA" ] || { echo "::error::The PR moved past $HEAD_SHA."; exit 1; }
          # A package.json line passes only as one half of a bump: each key added is a key removed. A pre.json line
          # passes only as a bare string, the `changesets` key or a closing bracket, with each `changesets` key added
          # a key removed: `changesets` stays pre.json's only list, so a bare string can only be one of its entries.
          # A missing patch (too large to show) counts as a change, so it fails.
          others=$(gh api "repos/$GITHUB_REPOSITORY/pulls/$PR/files" --paginate --jq '.[] | select((
              (.status == "removed" and (.filename | test("^\\.changeset/[^/]+\\.md$"))) or
              (.status == "renamed" and .changes == 0 and (.filename | test("^\\.changeset/pre/[^/]+\\.md$"))
                and (.previous_filename | test("^\\.changeset/[^/]+\\.md$"))
                and (.previous_filename | ltrimstr(".changeset/")) == (.filename | ltrimstr(".changeset/pre/"))) or
              (.status == "modified" and .filename == ".changeset/pre.json" and
                ([(.patch // "+no patch") | splits("\n") | select(test("^[-+]"))] as $lines
                  | ($lines | all(test("^[-+] *(\"[A-Za-z0-9._-]+\",?|\"changesets\": \\[(\\],?)?|\\],?)$")))
                    and ([$lines[] | select(test("^\\+ *\"changesets\""))] | length)
                      == ([$lines[] | select(test("^- *\"changesets\""))] | length))) or
              (.status == "modified" and (.filename | test("^packages/[^/]+/CHANGELOG\\.md$"))) or
              (.status == "modified" and (.filename | test("^packages/[^/]+/package\\.json$")) and
                ([(.patch // "+no patch") | splits("\n") | select(test("^[-+]"))] as $lines
                  | ($lines | all(test("^[-+] *\"(version|@becket-ui/[a-z-]+)\": \"\\^?[0-9]+\\.[0-9]+\\.[0-9]+[^\"]*\",?$")))
                    and ([$lines[] | select(startswith("+")) | capture("\"(?<key>[^\"]+)\"").key] | sort)
                      == ([$lines[] | select(startswith("-")) | capture("\"(?<key>[^\"]+)\"").key] | sort)))
            ) | not) | .filename')
          if [ -n "$others" ]; then
            echo "::error::The release PR changes more than Changesets writes: $others"
            exit 1
          fi
          [ "$(gh api "repos/$GITHUB_REPOSITORY/pulls/$PR" --jq .head.sha)" = "$HEAD_SHA" ] || { echo "::error::The PR moved past $HEAD_SHA."; exit 1; }
          gh api "repos/$GITHUB_REPOSITORY/statuses/$HEAD_SHA" -f state=success -f context=bere \
            -f description="Version Packages PR: only bumps and changelogs, so no review."

  # The same gap for Dependabot's PRs (MAV-405). `bere.py dependabot` passes one without a model only while it holds
  # what a dependency bump writes, and fails it naming the first file that doesn't; the rules are in that command.
  # Dependabot's runs get a read-only token unless the job asks for more, which a `permissions` block may:
  # https://docs.github.com/en/code-security/dependabot/troubleshooting-dependabot/troubleshooting-dependabot-on-github-actions#changing-github_token-permissions
  # This file is the PR's copy, so the job uses no action a bump could move, and checks nothing out: the runner's gh
  # and python3 run Bere as it is on main, read through the API, on the PR's files and commits as data.
  dependabot:
    if: >-
      github.event.pull_request.head.repo.full_name == github.repository &&
      github.event.pull_request.user.login == 'dependabot[bot]' &&
      startsWith(github.event.pull_request.head.ref, 'dependabot/')
    runs-on: ubuntu-latest
    timeout-minutes: 5
    concurrency:
      group: bere-dependabot-${{ github.event.pull_request.number }}
      cancel-in-progress: true
    permissions:
      contents: read # Bere and its config, from main
      pull-requests: write # the PR, its files and its commits; a major bump's label
      statuses: write # the `bere` commit status
      issues: write # a major bump's note
    steps:
      - name: Check the bump
        env:
          GH_TOKEN: ${{ github.token }}
          PR: ${{ github.event.pull_request.number }}
          HEAD_SHA: ${{ github.event.pull_request.head.sha }}
        run: |
          # One commit of main for both files, so Bere and its config agree.
          main=$(gh api "repos/$GITHUB_REPOSITORY/commits/main" --jq .sha)
          mkdir -p "$RUNNER_TEMP/main/.cursor/skills/becket-reviewer/scripts"
          for file in .bere.json .cursor/skills/becket-reviewer/scripts/bere.py; do
            gh api -H "Accept: application/vnd.github.raw" "repos/$GITHUB_REPOSITORY/contents/$file?ref=$main" \
              > "$RUNNER_TEMP/main/$file"
          done
          python3 -I "$RUNNER_TEMP/main/.cursor/skills/becket-reviewer/scripts/bere.py" dependabot \
            --repo "$GITHUB_REPOSITORY" --pr "$PR" --head-sha "$HEAD_SHA" --repo-dir "$RUNNER_TEMP/main"
```

```yaml
# Bere: Becket UI's automatic PR reviewer (.cursor/skills/becket-reviewer), the keyed half. It runs when a
# bere-prep.yml run finishes, always from the default branch, and runs nothing the PR controls. A maintainer can also
# start it for one PR, which is how a fork PR, which never gets a prep run, gets its review and its `bere` status.
# Setup and the reasons behind each step: .cursor/skills/becket-reviewer/references/ci.md
name: Bere

on:
  workflow_run:
    workflows: [Bere prep]
    types: [completed]
  workflow_dispatch:
    inputs:
      pr:
        description: The pull request to review. Read its whole diff first.
        required: true
        type: number
      sha:
        description: The full SHA of the head commit whose diff you read. The run stops if the PR's head is another.
        required: true
        type: string

permissions: {}

jobs:
  # Which pull request and which commit: from the event only, never from the prep run's artifact.
  target:
    # A finished run of bere-prep.yml for one same-repo pull request. Another workflow a branch names "Bere prep", a
    # push-triggered run and a fork (whose workflow_run lists no pull request) don't count. A head branch with several
    # PRs is skipped, since the event doesn't say which one the run was for. A manual run always gets here, and its
    # first step decides whether it goes on.
    if: >-
      github.event_name == 'workflow_dispatch' || (
      github.event.workflow_run.conclusion == 'success' &&
      github.event.workflow_run.event == 'pull_request' &&
      github.event.workflow_run.path == '.github/workflows/bere-prep.yml' &&
      github.event.workflow_run.head_repository.full_name == github.repository &&
      github.event.workflow_run.pull_requests[0] != null &&
      github.event.workflow_run.pull_requests[1] == null)
    runs-on: ubuntu-latest
    timeout-minutes: 5
    permissions:
      pull-requests: read
    outputs:
      review: ${{ steps.check.outputs.review }}
      pr: ${{ steps.check.outputs.pr }}
      head_sha: ${{ steps.check.outputs.head_sha }}
      manual: ${{ github.event_name == 'workflow_dispatch' }}
    steps:
      # A manual run can be started by anyone with write access, from any branch. It stops here unless it runs this
      # file as it is on main and was started (or re-run) by someone on the list, which only a push to main changes.
      # The key's environment also deploys from main only, and waits for a maintainer's approval (ci.md, section 3).
      - name: Check who started the manual run
        if: github.event_name == 'workflow_dispatch'
        env:
          ACTOR: ${{ github.triggering_actor }}
        run: |
          if [ "$GITHUB_REF" != refs/heads/main ]; then
            echo "::error::A manual Bere run runs only from main, not $GITHUB_REF."
            exit 1
          fi
          case "$ACTOR" in
            mkolmena) ;;
            *)
              echo "::error::$ACTOR can't start a manual Bere run."
              exit 1
              ;;
          esac

      # bere-prep.yml's conditions live in a file the PR can edit, so they're checked again here. The head must still
      # be the commit prep ran on: newer commits get their own prep run, which starts their review. A manual run
      # reviews the commit the maintainer read and named, a fork's included (no job here runs the PR's code), and
      # fails if the head is any other: a push after the read would otherwise be reviewed unread, with the key loaded.
      - name: Check the pull request
        id: check
        env:
          GH_TOKEN: ${{ github.token }}
          PR: ${{ github.event_name == 'workflow_dispatch' && inputs.pr || github.event.workflow_run.pull_requests[0].number }}
          HEAD_SHA: ${{ github.event_name == 'workflow_dispatch' && inputs.sha || github.event.workflow_run.head_sha }}
          MANUAL: ${{ github.event_name == 'workflow_dispatch' }}
        run: |
          why=$(gh api "repos/$GITHUB_REPOSITORY/pulls/$PR" --jq '
            if .state != "open" then "it is \(.state)"
            elif .draft then "it is a draft"
            elif .user.type == "Bot" then "a bot opened it"
            elif .head.repo.full_name != env.GITHUB_REPOSITORY and env.MANUAL != "true" then "its head is in a fork"
            elif .head.sha != env.HEAD_SHA and env.MANUAL == "true" then "its head is \(.head.sha), not the commit you read"
            elif .head.sha != env.HEAD_SHA then "it has newer commits, whose own prep run starts their review"
            else "" end')
          if [ -n "$why" ] && [ "$MANUAL" = true ]; then
            echo "::error::No review of #$PR at $HEAD_SHA: $why."
            exit 1
          fi
          if [ -n "$why" ]; then
            echo "::notice::No review of #$PR: $why."
            echo "review=false" >> "$GITHUB_OUTPUT"
          else
            { echo "review=true"; echo "pr=$PR"; echo "head_sha=$HEAD_SHA"; } >> "$GITHUB_OUTPUT"
          fi

  review:
    needs: target
    # A re-run of this job alone keeps target's outputs and skips its check of who started it, so the list is checked
    # here too, before the environment asks for approval. Keep it the same as the case in target's first step.
    if: >-
      needs.target.outputs.review == 'true' &&
      (github.event_name != 'workflow_dispatch' || contains(fromJSON('["mkolmena"]'), github.triggering_actor))
    runs-on: ubuntu-latest
    timeout-minutes: 40
    # ANTHROPIC_API_KEY and CLAUDE_CODE_OAUTH_TOKEN are secrets of these environments, which deploy only from main. A
    # workflow a PR adds or edits runs on the PR's ref, so it can't read either. A manual run uses bere-manual, which
    # also waits for a maintainer's approval (ci.md, section 3).
    environment: ${{ needs.target.outputs.manual == 'true' && 'bere-manual' || 'bere' }}
    # A new push cancels the review it makes stale. Only this job: send is never cut off mid-post.
    concurrency:
      group: bere-review-${{ needs.target.outputs.pr }}
      cancel-in-progress: true
    # Read-only: the Review step hands this job's token to Claude's tools (GH_TOKEN), so it must not be able to
    # post. Writing happens in the send job, after the model is gone.
    permissions:
      actions: read # the prep run's guides result
      contents: read
      pull-requests: read
      issues: read
      statuses: read
      checks: read
    outputs:
      base_sha: ${{ steps.prepare.outputs.base_sha }}
      # A skip still sends its note; a review a newer push made stale sends nothing.
      send: ${{ steps.intake.outputs.skip == 'true' || steps.wait.outputs.go == 'true' }}
    env:
      PR: ${{ needs.target.outputs.pr }}
      HEAD_SHA: ${{ needs.target.outputs.head_sha }}
    steps:
      # The reviewer: Bere as it is on the default branch, at the commit this run started from. Not the PR's base
      # branch, which anyone who can push a branch could have written.
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          ref: ${{ github.sha }}
          persist-credentials: false
          sparse-checkout: .cursor/skills/becket-reviewer

      # The reviewed code, as data: the PR head, moved out of the folder where the Review step starts Claude Code.
      # Nothing in this job runs it: no install, no checker, and git reads only the config actions/checkout wrote.
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          ref: ${{ needs.target.outputs.head_sha }}
          path: .pr
          fetch-depth: 0
          persist-credentials: false

      - name: Prepare Bere
        id: prepare
        run: |
          # A folder the PR commits can look like a bare repository; git then reads its config, which can name
          # commands. From here on, every git in this job opens only the repositories it's pointed at explicitly.
          git config --global safe.bareRepository explicit
          # send checks out this same commit.
          echo "base_sha=$(git rev-parse HEAD)" >> "$GITHUB_OUTPUT"
          mv .pr "$HOME/bere-pr"
          mkdir -p "$RUNNER_TEMP/bere-base/.cursor/skills"
          cp -R .cursor/skills/becket-reviewer "$RUNNER_TEMP/bere-base/.cursor/skills/"
          # Read-only and fingerprinted: the job fails if anything rewrote the reviewer during the review.
          chmod -R a-w "$RUNNER_TEMP/bere-base"
          find "$RUNNER_TEMP/bere-base" -type f -exec sha256sum {} + | sort > "$RUNNER_TEMP/bere-base.sha256"
          echo "BERE=$RUNNER_TEMP/bere-base/.cursor/skills/becket-reviewer/scripts/bere.py" >> "$GITHUB_ENV"
          echo "WS=$RUNNER_TEMP/bere" >> "$GITHUB_ENV"
          # Bere reads the guides check from the prep run, and never runs node here (step 20.1).
          echo "BERE_GUIDES_FROM=$RUNNER_TEMP/prep/guides.json" >> "$GITHUB_ENV"
          # The only checkout Bere may read: the model can edit the workspace, and its pr.json names the checkout.
          echo "BERE_REPO_DIR=$HOME/bere-pr" >> "$GITHUB_ENV"
          # A user skill, because the Review step loads user settings only.
          mkdir -p ~/.claude/skills
          ln -s "$RUNNER_TEMP/bere-base/.cursor/skills/becket-reviewer" ~/.claude/skills/becket-reviewer

      - name: Intake
        id: intake
        env:
          GH_TOKEN: ${{ github.token }}
        run: python3 -I "$BERE" intake --ws "$WS" --pr "$PR" --repo "$GITHUB_REPOSITORY" --repo-dir "$HOME/bere-pr"

      # The checker's findings from the prep run, as JSON. Missing, 20.1 says so and the review prompts check the
      # rules instead. A manual run has no prep run, so it never runs the checker.
      - uses: actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333 # v8.0.2
        if: steps.intake.outputs.skip != 'true' && github.event_name == 'workflow_run'
        continue-on-error: true
        with:
          name: bere-guides
          path: ${{ runner.temp }}/prep
          run-id: ${{ github.event.workflow_run.id }}
          github-token: ${{ github.token }}

      # One review per burst of pushes. A push starts a new prep run, whose review only queues (and cancels this one)
      # minutes later, so after the wait this run checks the head itself and leaves the model unstarted if it moved.
      # Nothing to wait for when intake skipped.
      - name: Wait for more pushes
        id: wait
        if: steps.intake.outputs.skip != 'true'
        env:
          GH_TOKEN: ${{ github.token }}
        run: |
          sleep 60
          # On its own line, so a failed lookup fails the step instead of reading as a moved head.
          head=$(gh api "repos/$GITHUB_REPOSITORY/pulls/$PR" --jq .head.sha)
          if [ "$head" = "$HEAD_SHA" ]; then
            echo "go=true" >> "$GITHUB_OUTPUT"
          else
            echo "go=false" >> "$GITHUB_OUTPUT"
            echo "::notice::#$PR has newer commits; their own prep run, or a new manual run, reviews them."
          fi

      # The Agent SDK, not claude-code-action: the API key's promotional credit covers Agent SDK and
      # API usage but not Claude Code, so the action's runs failed with "Credit balance is too low".
      # This job holds the API key, so every package is pinned by hash, like the actions by SHA. The
      # set is claude-agent-sdk 0.2.183 resolved with `--uploaded-prior-to 2026-11-17`, so every
      # release was at least two weeks old when this was written. Each line lists the hash of every
      # CPython manylinux x86_64 wheel of that version, so a new Python on the runner still installs.
      # The list is this file's own, and a workflow_run job always runs the default branch's file: nothing
      # from the PR or the prep run's artifact reaches pip or the venv. No key in this step.
      - name: Install the Agent SDK
        if: steps.wait.outputs.go == 'true'
        working-directory: ${{ runner.temp }}
        run: |
          python3 -I -m venv "$RUNNER_TEMP/agent-sdk"
          cat > "$RUNNER_TEMP/agent-sdk.txt" <<'EOF'
          annotated-types==0.8.0 \
              --hash=sha256:f072f4d804ea359e4eaf198b1af7a8b0943881a87f31bb764f8bf219bb9419e0
          anyio==4.16.0 \
              --hash=sha256:c66ae634e0b8228396b801741beb3294326d4b6102f7bba4041c0dfb58c29026
          attrs==26.1.0 \
              --hash=sha256:c647aa4a12dfbad9333ca4e71fe62ddc36f4e63b2d260a37a8b83d2f043ac309
          cffi==2.1.1 \
              --hash=sha256:194cffa889098ced9976c3fc6340305e43f6303657d298da55366907c05c22d6 \
              --hash=sha256:34e261f78cb6ceaaa36f42f2613f4380d94d9c759a9c73c769ee6e0247364632 \
              --hash=sha256:a931079504ecc49efed7744c476a5c343a92fabf66dec2db95edb1b2fdc770e2 \
              --hash=sha256:aeae0e330c9f6acd681f647d46cefd30c29f93e3392882e792e82080c9691399 \
              --hash=sha256:b0431303acaea1089ad4b3e9ce4e6518193def1118d4073ca848635ee4ea2e96 \
              --hash=sha256:c1453022f490d2459a11819d83ad1d586e9ff65a12ac3e705ffebd46d3685dcf
          claude-agent-sdk==0.2.183 \
              --hash=sha256:9b739884f6918bae22aff46c507aec7b45d0f97b2165ce20f4e4321eb4d86f4c
          click==8.5.1 \
              --hash=sha256:8bb5376d2006950386f8c6427613334a2acadc5f559cb80e638d00b4df957e37
          cryptography==50.0.2 \
              --hash=sha256:1981f1db4630889b9ef7803fadef12b056f428cb6b85c27ba57b774793b6093c \
              --hash=sha256:4061c0079120205fb760c58acab6443e217307dcf05e3702cf970e0689972856 \
              --hash=sha256:58a0c478eeca76fe5e07993c5a0703def34a6dc6a0cda4f5564639b33112ffe7 \
              --hash=sha256:630ebfea3bf689d075f82316324ff7433dc447fe6bc1bfc76524b74b4a9567d2 \
              --hash=sha256:9dab55f57c74c3cad24c323bacbbd04be4705ba6eb0d92e920b1fc4837ed5079 \
              --hash=sha256:e105ab60406787da31fccc883fc0f733af1efd78f0136a4599692c4083a73d0c \
              --hash=sha256:ee247f5c245c9a2fe7c8e2214e295918838e44e00a45a6718451e4004219e767 \
              --hash=sha256:f21e8a22c8605750c7af886bab299a363721264061b4ac0a30efb73cfd58efc5 \
              --hash=sha256:f2f9bd7f90c64fe89253f0a2c05e3c4856072660429ce8831b4235bf29403a67
          h11==0.16.0 \
              --hash=sha256:63cf8bbe7522de3bf65932fda1d9c2772064ffb3dae62d55932da54b31cb6c86
          httpcore2==2.16.2 \
              --hash=sha256:16051ae2a42f776007543f32de9349a317b23d2cbb4e1456b4bac0e88b87419a
          httpx2==2.16.2 \
              --hash=sha256:f05c13aade4c45dbf1c9060647a1058f0acad62398fad96e741269edb33d46f5
          idna==3.20 \
              --hash=sha256:ab7ae7122974553370f0bdb919e1a960b2cd1bc1ef0276416d896db81c14582c
          jsonschema==4.26.0 \
              --hash=sha256:d489f15263b8d200f8387e64b4c3a75f06629559fb73deb8fdfb525f2dab50ce
          jsonschema-specifications==2025.9.1 \
              --hash=sha256:98802fee3a11ee76ecaca44429fda8a41bff98b00a0f2838151b113f210cc6fe
          mcp==2.3.0 \
              --hash=sha256:dd0c44c089d16453e8ae31a3877a0054d7a2314caaa81f5e0541b9b1734b2377
          mcp-types==2.3.0 \
              --hash=sha256:968efdbdaedfab06adae40d378a34395f1090c5921d4be3c9cde283aaf76d91d
          opentelemetry-api==1.45.2 \
              --hash=sha256:2cbd737377e710ee740d261c94e93fa0f08e6d037c18f17513cc0a2d94479a34
          pycparser==3.12 \
              --hash=sha256:a076f3f489b39b43ed13563a1dafe42447445bec2e294154ec5c57fcdda4c85e
          pydantic==2.14.3 \
              --hash=sha256:3f7b347782ab7e4cf4c798496ae3a82787d9f21ec12676a9c564355eeef8daa8
          pydantic_core==2.50.4 \
              --hash=sha256:0574866e05f6adeecc520d87e87dd06210c0a51706341f6ef8421572f5a64444 \
              --hash=sha256:26cb012c4b8ca9f847bd0ac15978bd3d0f55b050bfbe6c47355edfc7e945029b \
              --hash=sha256:4eb15be588407148ef5937dc8d9256a71f6b115e6cddadb7aa20b6ee384680dc \
              --hash=sha256:bee28aab5a580eec673f7b68dfa8dece3dd37bd207ef8d22fafe23a8e9837296 \
              --hash=sha256:c81d98e27d9d9261909dcccab1ba5d6ea1c98b0bb9470e368604614fd1d36ddd \
              --hash=sha256:ed9c0b6f236648dbf30d57e9f57e1f74878caafa04833a19f529b5ba5164b7a8 \
              --hash=sha256:f1d62fb172db35c6478c9323da34ff37d1f3d37d7d44337a9d94ba8c583e5730 \
              --hash=sha256:fb2bb5b557080da398b866408117d98fe9731a12334afd0cdff221b458cdc5dc
          PyJWT==2.15.1 \
              --hash=sha256:42d59d631f7768a1028a64c7ff581a9bf7519804daf91fc5b6c56e30eec5e193
          python-multipart==0.0.34 \
              --hash=sha256:ebacd224bd686eee2f9aa1066a657affe07435a185834e05e5235e2e59173e91
          referencing==0.37.0 \
              --hash=sha256:381329a9f99628c9069361716891d34ad94af76e461dcb0335825aecc7692231
          rpds-py==2026.9.1 \
              --hash=sha256:136a1c3fe4402b7008bc81cb62ee538481795b61a7e83df88dff3b3f02b726ff \
              --hash=sha256:2c16ab111bc27c646ba8aa005d0527754edc538ebb636f0b1bf8e244b48d1945 \
              --hash=sha256:7868b85224291c6cb6759f9b5adb9745f486d226f62b16a614dd5a2a5ab2b35b \
              --hash=sha256:addeda51556dac7c1a2f14cda62db8b621cd12afba3091d03a96c72932387eab \
              --hash=sha256:eac2f5dbafd585dfe31f86a23ebf0d3ba480a9d49ebc87947267b5608d4ea0cd
          sniffio==1.3.1 \
              --hash=sha256:2f6da418d1f1e0fddd844478f41680e794e6051915791a034ff65e5f100525a2
          sse-starlette==3.7.0 \
              --hash=sha256:f1d3136caa12d129284fca3d2ded79bc9af943320b6472712955fea52a6d3eea
          starlette==1.10.0 \
              --hash=sha256:478c0ab3b4ced6e82719849c118fa406f0278a3499c1a898cd15cd31bdc38ce4
          truststore==0.10.5 \
              --hash=sha256:9aaaedaefaf06d8b206278cf8b5012bc897f485a874503501e12d776df78951c
          typing-inspection==0.4.5 \
              --hash=sha256:bc210535442b39e1bf2805e0c7a17dfd6a4ace760c84c7f7d16245d23a6b1c39
          typing_extensions==4.16.0 \
              --hash=sha256:481caa481374e813c1b176ada14e97f1f67a4539ce9cfeb3f350d78d6370c2e8
          uvicorn==0.54.0 \
              --hash=sha256:505bdb0f318731d45f1f712071fc781a8981f6847a31c902c9f5e652d4f67faf
          EOF
          "$RUNNER_TEMP/agent-sdk/bin/pip" install --quiet --isolated --require-hashes --no-deps --only-binary=:all: \
            -r "$RUNNER_TEMP/agent-sdk.txt"

      # A skipped intake (no new commits, a `wip` title, an opt-out) needs no model: `next` below still reports it.
      # The only step that sees a Claude credential. `-I` and the temp folder keep the working directory and PYTHON*
      # variables out of the interpreter that holds it.
      - name: Review (dry run, read-only token)
        if: steps.wait.outputs.go == 'true'
        working-directory: ${{ runner.temp }}
        env:
          # One credential, never both (MAV-436): the subscription token when the environment has one, else the API
          # key. The script drops the empty one before Claude Code starts.
          CLAUDE_CODE_OAUTH_TOKEN: ${{ secrets.CLAUDE_CODE_OAUTH_TOKEN }}
          ANTHROPIC_API_KEY: ${{ secrets.CLAUDE_CODE_OAUTH_TOKEN == '' && secrets.ANTHROPIC_API_KEY || '' }}
          # This job's read-only token, so nothing the review runs can post.
          GH_TOKEN: ${{ github.token }}
          PROMPT: |
            /becket-reviewer Automation mode. Intake is already done in the workspace ${{ env.WS }}.
            K is ${{ env.BERE }}. Run every command exactly as
            `python3 -I ${{ env.BERE }} <command> --ws ${{ env.WS }}` followed by its other arguments,
            with nothing before it and no pipe, redirect or `;`. Only plan, next, run and check are allowed.
            Run the plan and the loop as a dry run, dispatching each task as a subagent at its model.
            Run every subagent in the foreground and wait for its result: this run ends when your turn
            does, and a background subagent ends with it. Keep running `next` until it prints done or
            skipped. Do not post and do not run send.
        run: |
          "$RUNNER_TEMP/agent-sdk/bin/python" -I - <<'EOF'
          import asyncio
          import dataclasses
          import json
          import os
          import re
          import sys

          from claude_agent_sdk import ClaudeAgentOptions, HookMatcher, ResultMessage, query

          temp = os.environ["RUNNER_TEMP"]
          # The loop's own commands on this workspace, nothing else: the hook below and the allow rules both use it.
          loop = [
              f"python3 -I {os.environ['BERE']} {command} --ws {os.environ['WS']}"
              for command in ("plan", "next", "run", "check")
          ]
          # Claude Code and every command it runs inherit this environment. Nothing they run needs the runner's
          # command files, so a redirect can't reach the environment, path or outputs of the steps after this one.
          for name in ("GITHUB_ENV", "GITHUB_PATH", "GITHUB_OUTPUT", "GITHUB_STATE", "GITHUB_STEP_SUMMARY"):
              os.environ.pop(name, None)
          # The credential the env block left empty goes too: Claude Code could read an empty key as a key it must use.
          for name in ("CLAUDE_CODE_OAUTH_TOKEN", "ANTHROPIC_API_KEY"):
              if not os.environ.get(name):
                  os.environ.pop(name, None)


          # style-check keep: the SDK calls it before every Bash command, so it must be a named coroutine.
          async def gate(hook_input, tool_use_id, context):
              # Deny by default. Claude Code runs read-only commands (echo, cat, ls, read-only git) with no allow
              # rule at all, and they would see the key. Only a loop command passes, with plain arguments after
              # it: nothing chained, redirected, expanded, quoted or prefixed, and no word that is --ws or --post or
              # a start of either (Bere takes no abbreviations, but the hook doesn't rely on that).
              words = str(hook_input.get("tool_input", {}).get("command", "")).split(" ")
              if " ".join(words[:6]) in loop and all(
                  re.fullmatch(r"[\w./:=@%+,-]+", word)
                  and not any(
                      len(name) >= 3 and option.startswith(name)
                      for name in (word.split("=", 1)[0],)
                      for option in ("--post", "--ws")
                  )
                  for word in words[6:]
              ):
                  return {}
              return {
                  "hookSpecificOutput": {
                      "hookEventName": "PreToolUse",
                      "permissionDecision": "deny",
                      "permissionDecisionReason": "Only these run here, each followed by plain arguments: "
                      + "; ".join(loop),
                  }
              }


          # style-check keep: asyncio.run needs a coroutine, so the loop can't be inlined.
          async def review():
              outcome = None
              # One JSON line per message, flushed as it arrives: a run cut off by the timeout or by a newer push
              # still leaves what it spent for `usage`, and what the model saw for the artifact.
              with open(os.path.join(temp, "transcript.jsonl"), "w") as transcript:
                  # The credential's name, never its value: `usage` reports a subscription run as billing no dollars.
                  transcript.write(
                      json.dumps(
                          {
                              "type": "Credential",
                              "name": "CLAUDE_CODE_OAUTH_TOKEN"
                              if "CLAUDE_CODE_OAUTH_TOKEN" in os.environ
                              else "ANTHROPIC_API_KEY",
                          }
                      )
                      + "\n"
                  )
                  try:
                      # Default mode denies any call no rule allows. The preset keeps Claude Code's own system
                      # prompt, which the SDK otherwise replaces with an empty one. Only user settings load: the
                      # skill links from the default branch's Bere, and the working folder is the default branch's
                      # checkout, so nothing the PR ships (.claude, CLAUDE.md, .mcp.json) is read.
                      async for message in query(
                          prompt=os.environ["PROMPT"],
                          options=ClaudeAgentOptions(
                              model="sonnet",
                              # The cost cap, set from measured runs (ci.md, section 2).
                              max_turns=40,
                              permission_mode="default",
                              system_prompt={"type": "preset", "preset": "claude_code"},
                              setting_sources=["user"],
                              skills=["becket-reviewer"],
                              # Bash runs only the loop's commands, with or without more arguments. Read covers Bere
                              # and the workspace, not the runner's own files in the same temp folder; Edit only the
                              # workspace.
                              allowed_tools=[
                                  *(f"Bash({command})" for command in loop),
                                  *(f"Bash({command} *)" for command in loop),
                                  f"Read(/{temp}/bere/**)",
                                  f"Read(/{temp}/bere-base/**)",
                                  f"Edit(/{temp}/bere/**)",
                                  "Agent",
                              ],
                              # The only tools Claude Code has: what a review uses, and Bash as the one that runs
                              # commands, so no other tool that runs or fetches anything gets past the hook.
                              tools=["Bash", "Read", "Edit", "Write", "Glob", "Grep", "Agent", "Skill", "TodoWrite"],
                              # Deny beats allow. Only scripts write these workspace files: the checkout's path, the
                              # config, the state, what intake read, the verification outputs, and what `send` posts
                              # from, which it checks only for shape (MAV-530). No kernel views. checks/ holds model
                              # verdicts too once a pre-merge check is on; .bere.json turns none on.
                              disallowed_tools=[
                                  "WebFetch",
                                  "WebSearch",
                                  *(
                                      f"Edit(/{temp}/bere/{name})"
                                      for name in (
                                          "pr.json",
                                          "config.json",
                                          "state.json",
                                          "00_STATE.md",
                                          "usage-log.md",
                                          "usage.json",
                                          "pr.diff",
                                          "files.json",
                                          "hunks.json",
                                          "guides.json",
                                          "last-run.json",
                                          "patches/**",
                                          "context/**",
                                          "briefs/**",
                                          "verify/*/output-*",
                                          "verify/*/ran-*",
                                          "triage.json",
                                          "worklist.json",
                                          "findings.json",
                                          "filtered.json",
                                          "checks.json",
                                          "checks/**",
                                          "enforcement.json",
                                          "out/**",
                                      )
                                  ),
                                  "Read(//proc/**)",
                                  "Read(//sys/**)",
                                  "Read(//dev/**)",
                              ],
                              hooks={"PreToolUse": [HookMatcher(matcher="Bash", hooks=[gate], on_failure="block")]},
                              cwd=os.environ["GITHUB_WORKSPACE"],
                          ),
                      ):
                          # Each message as its dataclass, named by its class: the shape `usage` reads. The key or
                          # token, and anything shaped like either (sk-ant-api…, sk-ant-oat…), are blanked out
                          # before the line is written, so an exception or a cut-off run can't leave one in the
                          # artifact.
                          line = json.dumps({"type": type(message).__name__, **dataclasses.asdict(message)}, default=str)
                          for name in ("CLAUDE_CODE_OAUTH_TOKEN", "ANTHROPIC_API_KEY"):
                              if os.environ.get(name):
                                  line = line.replace(os.environ[name], "[redacted]")
                          transcript.write(re.sub(r"sk-ant-[\w-]+", "[redacted]", line) + "\n")
                          transcript.flush()
                          if isinstance(message, ResultMessage):
                              outcome = message
                  except Exception as error:
                      # A CLI that exits non-zero raises here: keep its message for the log below.
                      outcome = error
              return outcome


          outcome = asyncio.run(review())
          # Say why, so a billing or API error shows in the log and not only in the artifact.
          if isinstance(outcome, Exception):
              sys.exit(f"The review run failed: {outcome}")
          # The subtype too, not only is_error: a run cut off at max_turns ends as error_max_turns, and
          # whether is_error is set for it has changed between CLI versions. It must fail, not send.
          if outcome is None or outcome.is_error or outcome.subtype != "success":
              sys.exit(f"The review run failed: {(outcome.result or outcome.subtype) if outcome else 'no result message'}")
          # A subscription run bills no dollars: the CLI's figure prices it at API rates, which nobody pays.
          print(
              f"Review run finished: {outcome.num_turns} turns, "
              + (
                  "subscription"
                  if "CLAUDE_CODE_OAUTH_TOKEN" in os.environ
                  else f"${outcome.total_cost_usd or 0:.2f}"
              )
          )
          EOF

      # What the review really cost, read from the transcript offline. It never fails the review.
      - name: Usage
        if: always() && steps.wait.outputs.go == 'true'
        continue-on-error: true
        working-directory: ${{ runner.temp }}
        run: |
          python3 -I "$BERE" usage --transcript "$RUNNER_TEMP/transcript.jsonl" --ws "$WS"
          cat "$WS/usage-actual.md" >> "$GITHUB_STEP_SUMMARY"

      - name: Check the reviewer is unchanged
        run: find "$RUNNER_TEMP/bere-base" -type f -exec sha256sum {} + | sort | diff -q - "$RUNNER_TEMP/bere-base.sha256"

      # The model can end its run with tasks still pending; `next` runs only scripts and says where the loop is.
      - name: Check the review finished
        if: steps.intake.outputs.skip == 'true' || steps.wait.outputs.go == 'true'
        working-directory: ${{ runner.temp }}
        run: python3 -I "$BERE" next --ws "$WS" --finished > "$RUNNER_TEMP/next.json"

      # Nothing leaves this job carrying an API key or a subscription token: both start sk-ant-. It looks only for
      # the pattern, holds neither, and prints file names, never their lines. The uploads below go only when it passed.
      # Real keys and tokens carry about 100 characters after sk-ant- (api03-…, oat01-…), and the docs and tests quote
      # at most 17 (MAV-440). 40 is well clear of both: a quoted prefix no longer fails the run, and a key cut to under
      # half its length still does.
      - name: Check the uploads hold no key
        id: nokey
        if: always()
        working-directory: ${{ runner.temp }}
        run: |
          if grep -rlE 'sk-ant-[A-Za-z0-9_-]{40,}' "$RUNNER_TEMP/transcript.jsonl" "$WS" 2>/dev/null; then
            echo "::error::Something shaped like an API key is in the files above, so nothing is uploaded."
            exit 1
          fi
          echo "clean=true" >> "$GITHUB_OUTPUT"

      # Kept for 3 days so a review that stopped early can be read; it holds what the model saw and did.
      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        if: always() && steps.wait.outputs.go == 'true' && steps.nokey.outputs.clean == 'true'
        with:
          name: bere-transcript
          path: ${{ runner.temp }}/transcript.jsonl
          if-no-files-found: warn
          retention-days: 3

      # Kept 90 days, against the transcript's 3: usage.json holds counts, model names and task ids, no PR content.
      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        if: always() && steps.wait.outputs.go == 'true' && steps.nokey.outputs.clean == 'true'
        with:
          name: bere-usage
          path: ${{ runner.temp }}/bere/usage.json
          if-no-files-found: warn
          retention-days: 90

      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        # Also when an earlier step failed, for debugging; not for a review a newer push made stale.
        if: always() && steps.wait.outputs.go != 'false' && steps.nokey.outputs.clean == 'true'
        with:
          name: bere-workspace
          path: ${{ runner.temp }}/bere
          include-hidden-files: true
          if-no-files-found: error
          retention-days: 3

  send:
    needs: [target, review]
    if: needs.review.outputs.send == 'true'
    runs-on: ubuntu-latest
    timeout-minutes: 10
    # One send per PR at a time, each run to the end. A send for an older head refuses on its own.
    concurrency:
      group: bere-send-${{ needs.target.outputs.pr }}
      cancel-in-progress: false
    permissions:
      contents: write # resolveReviewThread: the Actions token can reply but not resolve without it; send runs no model and no PR code
      pull-requests: write # the review, its inline comments, the summary in the description
      statuses: write # the `bere` commit status
      issues: write # the walkthrough comment lives on the PR's issue thread
    steps:
      # Only the default branch's Bere, at the commit the review used: send runs no model and reads no PR code.
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          ref: ${{ needs.review.outputs.base_sha }}
          path: .bere-base
          persist-credentials: false
          sparse-checkout: .cursor/skills/becket-reviewer

      - uses: actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333 # v8.0.2
        with:
          name: bere-workspace
          path: ${{ runner.temp }}/bere

      # The model wrote the workspace, so the target comes from the event (through the target job) and the config
      # from the default branch's checkout; send refuses any write the workspace stages that doesn't fit them.
      - name: Send
        env:
          GH_TOKEN: ${{ github.token }}
          PR: ${{ needs.target.outputs.pr }}
          HEAD_SHA: ${{ needs.target.outputs.head_sha }}
        run: >-
          python3 .bere-base/.cursor/skills/becket-reviewer/scripts/bere.py send --ws "$RUNNER_TEMP/bere"
          --repo "$GITHUB_REPOSITORY" --pr "$PR" --head-sha "$HEAD_SHA" --repo-dir .bere-base
```

Every step of the keyed jobs, and why none of them runs PR-controlled code:

| Job · step | What runs | Why no PR code runs |
|---|---|---|
| `target` · Check who started the manual run | a shell `if` and `case` | manual runs only. Its inputs are `GITHUB_REF` and the triggering login, as environment variables; it fails unless the run is on `main` and the login is on the list in this file |
| `target` · Check the pull request | `gh api` with a `--jq` filter | the default branch's file; its only inputs are the PR number and head commit, from the event or from the manual run's inputs, passed as environment variables, never written into the script. An automatic run goes on only for a successful `pull_request` run of `bere-prep.yml` itself, from this repository, for exactly one PR; a manual one also for a fork's PR, and fails unless the head is still the commit the maintainer named |
| `review` · checkout of the reviewer | actions/checkout of the default branch at `github.sha`, Bere's folder | the default branch, not the PR or its base branch |
| `review` · checkout of the PR head | actions/checkout of the head commit, moved to `~/bere-pr` | files are written, not run: no LFS, no submodules, no token. It sits outside the folder where the Review step starts Claude Code, so its `.claude`, `CLAUDE.md`, `.mcp.json` and `.npmrc` are never read |
| `review` · Prepare Bere | `git config --global safe.bareRepository explicit`, `git rev-parse`, `mv`, `cp`, `chmod`, `find`, `sha256sum`, `ln` | they work on the default branch's Bere; the PR tree is only moved. From here on git never opens a folder the PR committed as a bare repository, so it reads no git config the PR wrote |
| `review` · Intake | `python3 -I` with the default branch's `bere.py` | reads the PR from the API and the checkout as data, through git with the config actions/checkout wrote (its diff also passes `--no-ext-diff --no-textconv`). `-I` keeps the environment's `PYTHON*` variables and user site-packages out |
| `review` · download of the guides result | actions/download-artifact | automatic runs only; writes `guides.json` into `$RUNNER_TEMP/prep`; Bere only parses it |
| `review` · Wait for more pushes | `sleep 60`, then `gh api` for the PR's head | the model starts only if the head is still the commit prep ran on |
| `review` · Install the Agent SDK | `python3 -I -m venv`, then the venv's `pip install --isolated --require-hashes --no-deps --only-binary=:all:`, in `$RUNNER_TEMP` | the package list is a heredoc in this file, so the default branch's; only wheels with the hashes it names install, and nothing from the PR or the prep artifact reaches pip, the venv or its path. No key in this step |
| `review` · Review | the Agent SDK script in this file, run by the venv's `python -I -` in `$RUNNER_TEMP`; the only step with a Claude credential: the subscription token when the environment has one, else the API key, never both | `-I` and the temp folder keep `PYTHON*` variables and the working directory off the interpreter's path. Claude Code starts in the default branch's checkout with user settings only. Its tools are limited to what a review uses, with Bash the only one that runs commands, and a hook denies every Bash command but `python3 -I <the default branch's bere.py> plan\|next\|run\|check --ws <this workspace>` with plain arguments, including the read-only commands Claude Code would otherwise run unasked. Read covers Bere and the workspace, Edit the workspace except the files only scripts write, and `/proc`, `/sys`, `/dev` and the web are denied. Step 20.1 reads the prep result instead of starting node, and never starts it where the key is. Verification scripts must be in the workspace and go through Bere's read-only runner, rooted at `BERE_REPO_DIR` whatever the workspace says, whose git also opens no bare repository and whose commands get neither the key nor the token. The PR tree is outside Claude Code's working folder and its `Read` rules: the model sees the PR through the workspace and the runner, not by reading its files. The transcript is written with the key or token and anything shaped like either blanked out |
| `review` · Usage | `python3 -I bere.py usage` in `$RUNNER_TEMP` | parses the transcript as JSON |
| `review` · Check the reviewer is unchanged | `find`, `sha256sum`, `diff` | over the default branch's Bere |
| `review` · Check the review finished | `python3 -I bere.py next --finished` in `$RUNNER_TEMP` | Bere's own scripts; 20.1 reads the prep result as above |
| `review` · Check the uploads hold no key | `grep -rlE 'sk-ant-[A-Za-z0-9_-]{40,}'` over the transcript and the workspace, in `$RUNNER_TEMP` | holds no key and prints file names only; a quoted prefix such as `sk-ant-oat` is too short to match, a real key is not; the uploads run only if it found nothing |
| `review` · uploads (transcript, usage, workspace) | actions/upload-artifact | they read files |
| `send` · all | checkout of the same default-branch commit, download of this run's workspace, `bere.py send` | no key in this job. The target comes from `target`, the config from the default branch's checkout |

Check before relying on it:

- Three gates decide what Claude Code may do, and a call needs all that apply:
  - `tools` limits Claude Code to Bash, Read, Edit, Write, Glob, Grep, Agent, Skill and TodoWrite, so Bash is
    the only tool that runs a command, and nothing fetches from the web.
  - A PreToolUse hook in the script sees every Bash call and denies all but
    `python3 -I <bere.py> plan|next|run|check --ws <this workspace>` followed by plain arguments: no `;`, `&`,
    `|`, redirect, `$`, backtick, quote or newline, no variable before the command, and no word that is `--ws`
    or `--post` or a start of either (Bere's parser also takes no abbreviations, so `--p` is an error). It
    closes the exception rules alone leave open: Claude Code runs read-only commands (`echo`, `cat`, `ls`,
    `grep`, read-only `git` and more) without any allow rule, in every mode, and here they would see the key.
    Deny is the default, and a hook that fails blocks the call (`on_failure="block"`). That it also sees a
    subagent's Bash calls is what the SDK's hook input suggests, not yet seen in a CI run: check a transcript.
  - `allowed_tools` uses Claude Code's permission syntax. `Bash(python3 -I <bere.py> next --ws <workspace>)` and
    the same with ` *` after it, for each of the four commands, allow only those. `Read(/<abs>/**)` and
    `Edit(/<abs>/**)` start with `/` followed by an absolute path, which gives the `//` form that rule syntax uses
    for absolute paths. `Edit` rules also cover the Write tool. `Agent` allows subagents, and `skills` adds the
    rule for the skill. Never widen Bash to `python3 *`, which would let PR text steer the model into running
    arbitrary code.
  - `disallowed_tools` holds deny rules, which beat allow rules: WebFetch and WebSearch, `Read` of `/proc`,
    `/sys` and `/dev`, and `Edit` of the workspace files only scripts write (`pr.json`, `config.json`,
    `state.json`, what intake read, the briefs and the verification outputs). That includes everything `send`
    posts from (MAV-530): `send` checks each write's shape only, so an edited `out/review-event.json` or status
    would post as staged. `triage.json`, `worklist.json`, `findings.json`, `filtered.json`, `checks.json`,
    `checks/`, `enforcement.json` and `out/` are denied. `checks/` also holds model verdicts once a pre-merge
    check is on (17.2, 17.4); turning one on means narrowing that rule to `checks/becket-*.json`.
- The workspace can't move Bere's checkout. Prepare Bere sets `BERE_REPO_DIR` to the PR's checkout, and Bere
  refuses a workspace whose `pr.json` names another one, and an intake pointed elsewhere. Bere's read-only runner
  refuses a checkout root of `/` or under `/proc`, `/sys`, `/dev` or `$RUNNER_TEMP`, and any path argument that
  resolves into one of those or out of the checkout. `run 15.3` runs only a script in the workspace, and its
  refusals quote at most a short start of what they refused, with anything shaped like a key or a GitHub token
  blanked. Together these stop the routes the two reviews found for reading a file back through Bere; a new
  route would have to get past all of them.
- Bere's commands print the same form as the hook wants (`python3 -I`, `--ws` right after the command), and so do
  SKILL.md and the step pages, so a command the model copies from a brief or a page passes the hook.
- Subagents pick their model through the Agent tool's `model` setting. If a run shows the loop going inline,
  the settings were advisory (SKILL.md §5).
- `max_turns=40` is the cost cap of this path. Three measured standard reviews on claude-code-action (MAV-294,
  2026-11-30) took 9, 11 and 16 turns (p95 16), and one on the Agent SDK (run 46585959935, 2026-12-01) took 18.
  The margin leaves room for a deep review's extra batches, retries and verification. Each `next` is one turn,
  and so is each message that dispatches a stage's tasks. A run that hits the cap fails `Check the review
  finished` and sends nothing. The likeliest way to hit it is the model doing tasks inline instead of as
  subagents, which costs several turns per task. Raise the cap from `bere.py usage` numbers, not by guess.
- `permission_mode="default"` matters: a call outside the rules is denied, because there is no one to ask (the
  script registers no permission callback). Never switch it to `bypassPermissions` or `acceptEdits`.
- `setting_sources=["user"]` loads only `~/.claude`, so the skill is linked there as a user skill
  (`~/.claude/skills/becket-reviewer`), and no project `.claude`, `CLAUDE.md` or `.mcp.json` loads. `cwd` is the
  default branch's sparse checkout: Bere's folder plus the root's files (cone mode), with no `.claude` or
  `CLAUDE.md`. The PR head is in `~/bere-pr`, where Claude Code never starts and no rule lets it read.
- The SDK starts Claude Code with the step's whole environment, and its Bash tool passes that on: this is how
  `BERE`, `WS`, `BERE_GUIDES_FROM` and the read-only `GH_TOKEN` reach Bere. The Claude credential
  (`ANTHROPIC_API_KEY` or `CLAUDE_CODE_OAUTH_TOKEN`) reaches Bere's process too, and the `git` and `gh` it starts,
  none of them PR code; the hook keeps every other command out. Bere's read-only runner and the guides checker
  build a minimal environment for their commands, without the credential or `GH_TOKEN`, and step 20.1 never
  starts node while either credential is in the environment. Before it starts Claude Code, the script drops the
  credential the env block left empty, and `GITHUB_ENV`, `GITHUB_PATH`, `GITHUB_OUTPUT`, `GITHUB_STATE` and `GITHUB_STEP_SUMMARY`,
  so no command the model runs knows where to write the environment or outputs of the steps after it.
- `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB` is not set. It would strip the key from Bash commands' environment, but
  what it does besides is not settled for the bundled CLI (2.1.326): the docs describe a credential scrub and,
  on Linux, a separate process namespace, while a later CLI's own messages tie it to a subprocess sandbox pinned
  to the launch directory and a forced permission mode, which could stop Bere writing its workspace in
  `$RUNNER_TEMP`. Try it on a throwaway run before turning it on.
- The transcript is written with the key or token in use, and anything shaped like `sk-ant-…` (keys are
  `sk-ant-api…`, subscription tokens `sk-ant-oat…`), replaced by `[redacted]`. Its first line names which of the
  two ran, never its value, so `Usage` can report a subscription run without a dollar bill. Then
  `Check the uploads hold no key` greps the transcript and the workspace for that shape. It prints file names
  only, holds no key, and fails the job before any upload if it finds one.
- The SDK and its dependencies install from the hashed list in this file into a venv in `$RUNNER_TEMP`, before
  the Review step and without the key. `--require-hashes --no-deps --only-binary=:all:` installs exactly those
  wheels and runs no build, and `--isolated` ignores pip's environment variables and user config. The Review
  step's interpreter is that venv's, started with `-I`, so only the venv and the standard library are on its path.
- `Read` covers `bere/` and `bere-base/` in `$RUNNER_TEMP`, not the whole folder: the runner keeps its own files
  there (the step outputs and environment files), and the model has no reason to see them.
- The reviewer is the default branch's Bere for every PR, also one into another branch (a stacked PR). Its config
  still comes from the PR's base branch, as before: intake reads it from the checkout at the base commit.
- Claude Code can run subagents in the background, and the SDK's run ends with the main turn, which loses
  them. The prompt asks for foreground subagents, and `Check the review finished` fails the job when `next`
  still has tasks pending, so a half-done review is never sent. `bere-transcript` keeps the model's run for
  three days for that case.
- Intake writes `skip` to its step outputs. When it skips (no new commits since the last review, a `wip`
  title, an opt-out), the guides check in prep, the wait, the model, the transcript upload and `Usage` don't
  run, so the run makes no API call. `Check the review finished` still runs `next`, which reports `skipped` and stages what send
  posts for a skip today (18.22): the skip comment, or nothing after "no new commits". The workspace artifact
  still uploads, so `send` runs as for any finished review.
- `skip` is also `true` when every change was already reviewed and no thread waits for a verdict (MAV-528). Nothing
  is skipped then: the run is a follow-up with no model task, so that same `next` runs all of it, reports `done`,
  and stages the walkthrough with its new state (18.11, 18.7) and the final status (18.21) for `send`.
- A burst of pushes costs one review. A push while prep still runs cancels that prep (its own concurrency
  group), and a cancelled prep starts no review. A later push starts a new prep, whose review only queues minutes
  later, so `Wait for more pushes` sleeps 60 seconds and then asks the API for the PR's head: if it moved, the
  model, the finish check and send don't run, and the newer review takes over. That review's concurrency group
  still cancels this one if it's running by then.
- `--finished` makes `next` exit with an error unless the review is done or skipped, so the finish check is Bere's
  own code rather than a `python3 -c` in the checkout.
- `Usage` runs `bere.py usage` on the transcript: what the review really cost, by bucket (orchestrator,
  subagent overhead, task work, and what the stream doesn't record), from the bill's own counts and the
  `prices` table in the config. The table goes to the job summary and `usage.json` to the `bere-usage` artifact for
  90 days. It holds numbers, model names and task ids only, so it outlives the transcript. It never fails the job.
  It reads both transcript formats: the Agent SDK step's `transcript.jsonl` (each message as its dataclass,
  `usage.json` path `agent-sdk`) and claude-code-action's stream (`claude-code-action`), so older runs still
  count. The review step writes one line per message and flushes it, so a run the timeout or a newer push cuts
  off still leaves what it spent: `Usage` then reports it as cancelled, with no bill to check against. On a
  failed or cancelled review it still runs (`if: always()`); with no transcript, or one with no usage, it fails
  on its own (`continue-on-error`) and says so, never a zero-cost review. On a skip there is no transcript, so
  it doesn't run.
- Actions are pinned by SHA like ci.yml; update them together.

### Dependabot PRs

`main` requires the `bere` status, and the review skips bot PRs, so a Dependabot PR would never get one (MAV-405).
`bere-prep.yml`'s `dependabot` job gives it one with no model, like the `release` job does for the Changesets PR:
`bere.py dependabot` passes the bump while it holds only what a dependency bump writes, and fails it otherwise, with
the first problem in the status and every one in the job's log. It passes when all of these hold:

- The PR, read from the API rather than the event, was opened by `dependabot[bot]` from a `dependabot/` branch of
  this repository. Any other PR on such a branch gets nothing from this path: no status, no write.
- Every file is modified, none added, removed or renamed, and each is a `package.json`, `pnpm-lock.yaml`, the
  `package-lock.json` of `apps/next-example` or `apps/site`, a `.github/workflows/*.yml`, or
  `.github/ruff-requirements.txt`.
- In a workflow, every changed line is a `uses:` with a full SHA, and the same actions are removed and added: a pin
  and its version comment move, nothing else. A file too large for GitHub to show its patch fails.
- In a `package.json`, only the version of a package already listed moves, to a string that is a SemVer version
  (prerelease and build included, as `scripts/check-pins.test.mjs` reads them) or a range of them: no `npm:` alias,
  URL, git, file or workspace link, no dist-tag and no number. Every other key stays: `scripts`, the `pnpm` field and its
  overrides and `allowBuilds` among them. `pnpm-workspace.yaml` is not on the list, so its `overrides` and
  `allowBuilds` can't move either.
- `pnpm-lock.yaml`, read whole at the merge base and the head, passes [the lockfile gate](#the-lockfile-gate), where
  only `importers`, `packages` and `snapshots` may change: a Dependabot PR moves no source of the rest. In those `package-lock.json` files, only
  `packages` changes, every new or changed entry is `resolved` from `https://registry.npmjs.org/` with an
  `integrity`, and none brings an install script it didn't have: `npm ci` would run it.
- `.github/ruff-requirements.txt`, read whole on both sides, is still its comment, one `ruff==x.y.z` and that pin's
  `--hash=sha256:` lines, and only the version and the hashes moved, to a newer version. PyPI
  (`https://pypi.org/pypi/ruff/<version>/json`) lists every hash for that exact version and has yanked none of its
  files. An answer that doesn't arrive or can't be read fails the check: re-run the job to ask again.
- Every commit is Dependabot's own: authored by `dependabot[bot]`, committed and signed by GitHub (`web-flow`,
  verified), with one parent. A person's push to the branch, or the "Update branch" button's merge commit, fails it;
  comment `@dependabot rebase` to start over.
- Every file it has to read whole could be read. A failed read is a problem like the others, so the status says so.

A passing bump that moves a major version (the first number, or the second below 1.0, of a package in a manifest
or an action's version comment) also gets the `coderabbit-review` label and a note that whoever merges it reads the
release notes first. The note carries Bere's second-opinion marker for the head, so `bere-retry.yml` asks CodeRabbit
again once its review limit resets. One ask per head: a head whose note is already there gets no label call and no
second note. On a new head, a label an earlier head left on comes off first, since adding a label that is already on
starts nothing, and the note goes out only after the label went on. With `second_opinion: []` there is no label.

How it can post with Dependabot's token: workflows Dependabot starts on `pull_request` get a read-only
`GITHUB_TOKEN` and no Actions secrets, but a `permissions` block raises the token's scopes
([GitHub's docs](https://docs.github.com/en/code-security/dependabot/troubleshooting-dependabot/troubleshooting-dependabot-on-github-actions#changing-github_token-permissions)).
The job asks for `statuses: write`, `issues: write` (the note) and `pull-requests: write` (the label: adding one to a
PR needs it, and `issues: write` alone gets a 403), and only `contents: read` besides. It needs no secret. `bere-prep.yml` is the PR's copy, and a Dependabot PR can move a `uses:` pin in it, so the job uses
no action at all: one step, the runner's own `gh` and `python3`. It reads `bere.py` and `.bere.json` from one commit
of `main` through the API, checks nothing out, and reads the PR's files and commits as data. `bere.py` checks the
author and branch again, refuses to post as a login outside `ci_post_as`, and before it writes reads the PR
again: a new head, base branch or merge base mid-run sends nothing, since the file list follows a retarget and the old
text doesn't. `bere.yml`'s run after it stops at `target` ("a bot opened it"), so nothing else posts
`bere` on the PR.

What it doesn't cover: people with write access can push to a `dependabot/` branch, and can already post a `bere`
status from a workflow on a branch of their own, so the check guards against a bump that does more than a bump, not
against them. Major bumps of packages that only the lockfile lists (a security update of a transitive dependency)
get no label.

### The lockfile gate

The model never reads `pnpm-lock.yaml` (`references/becket.md` section 6), so a script does (MAV-546). On every PR
whose `pnpm-lock.yaml` differs from its merge base with the default branch, `lockfile_gate` in `bere.py` compares the
two, and the `bere` status fails with the first problem when the change holds one of these:

- A package that isn't `name@version` with a sha512 integrity and nothing else as its resolution: a tarball URL, a git
  repository, a `file:` or a directory. pnpm writes the integrity alone only for the default registry.
- Another integrity for a version that was already there, or a `name`, `version` or `patched` field on an entry.
- A dependency that takes an alias, a link or anything but a plain version, unless the base already has that name
  with that target. So `string-width-cjs` can move to a newer `string-width`, and nothing else can become an alias.
- A changed section other than `importers`, `packages` and `snapshots`, unless its source in the PR says the same:
  `overrides` equal to those of `pnpm-workspace.yaml` and `package.json`, the changed `settings` equal to
  `pnpm-workspace.yaml`'s, and `lockfileVersion` only with another `packageManager`. Any other section fails.
- A lockfile that can't be read, or YAML that pnpm wouldn't write (anchors, repeated keys, comments, double quotes).

The result is a row of the pre-merge checks, with the `name@version` pairs the PR adds and removes. When the lockfile is
all there is to review, the status and the comment give the gate's result instead of "Review skipped", and the next push
replaces that comment. A walkthrough that holds a review stays, so there only the status has the new result. With
`commit_status` on, `send` reads the lockfiles again with its own token, and a failed gate sends `failure` even when
`send` refuses the workspace's other writes, since the model could have edited the first result, left it out, marked it
as sent or staged a write to be refused. `send` posts a failed gate before it reads any write the workspace stages.
Two workspace checks come before the gate: a review that isn't finished, and a PR marked as Bere reviewing its own
change, stop `send` with nothing sent. On a new head that leaves `bere` missing, so the merge stays blocked; a rerun on
a head that already has a passing `bere` leaves that status as it was. No config turns the gate off, but with
`commit_status` off `send` doesn't read the lockfiles again: the gate blocks a merge only through the staged "Changes
requested" review, which needs `request_changes_workflow` on and a reviewed PR; otherwise it is a row of the pre-merge
checks.

A failure because a lockfile could not be read, such as during a GitHub outage, can need a new push to clear: once the
walkthrough holds a review of that head, a rerun finds no new commits and posts no passing status.

An alias or a workspace link the PR means to add fails too, and nobody can merge past a failed `bere`: `main`'s
ruleset has no bypass list. If a maintainer has read the lockfile change and wants it:

1. The maintainer dismisses Bere's "Changes requested" review on the PR, if there is one: it blocks the merge too.
2. A repository admin takes `bere` off the ruleset's required checks, merges that PR and puts `bere` back right away.
   Until it's back, every other PR can merge without Bere.

What it doesn't cover: whether a package or version from npm is the right one. A PR can still add one, and it is in the
list; a dependency that moves to another version already in the lockfile isn't. A registry set in `.npmrc` or
`pnpm-workspace.yaml` is the review's to catch, since the lockfile doesn't show it.

### The workflow gate

A PR from a fork runs its own copy of the workflows, so its `check` and `a11y-browser` can be jobs it wrote itself. The
`bere` status can't: it comes from `main`'s copy. So `workflow_gate` in `bere.py` fails `bere` when a PR from outside
adds, changes, renames or deletes a file under `.github/workflows/` or `.github/actions/`, and names each file in the
pre-merge checks (MAV-512). It compares the folders at the PR's head with those at its merge base with the default
branch, as the lockfile gate does and for the same reason.

A PR is from outside unless its branch is in this repository, or its author is an OWNER, MEMBER or COLLABORATOR and
the fork is the author's own.

To let such a PR through:

1. A maintainer reads the workflow change, then adds the label `bere-workflow-ok`.
2. The maintainer starts Bere for the head commit they read (section 3). On a head Bere already reviewed, the run
   follows up only, reads the label and posts the new status.

The label counts when all of these hold, each read from GitHub's API and none from the commits, whose dates are
whatever their author typed:

- It's on the PR now, and the last time it went on came after the latest push to the PR's branch. The time of that push
  is in the fork's activity log (`GET /repos/{fork}/activity`), whose newest entry has to be the push of this head. So a
  new push needs the label again: take it off and put it back.
- A person added it, with write access today (`write`, `maintain` or `admin`). A bot's label, and one from the triage
  role, don't count. Bere never adds it, also when `auto_apply_labels` is on and a model suggests it.

Anything the gate can't read fails it: the PR, either tree, a tree GitHub cut short, the PR's events, the activity log,
or the permission of who added the label. Like the lockfile gate, no config turns it off, `send` reads it again with its
own token before any other write, and a failure is posted even when `send` refuses the rest. With `commit_status` off
no status is set, so it blocks a merge only through a "Changes requested" review, as described there.

What it doesn't cover: what the changed workflow does, which is the maintainer's to read, and a fork PR that makes
`check` pass through the scripts `ci.yml` runs, such as those in `package.json`, which the review reads.

### The CodeRabbit retry

`bere-retry.yml` runs every 20 minutes and on a manual dispatch. It runs `bere.py coderabbit-retry`, which asks
again on at most one open PR carrying the `coderabbit-review` label, and only when all of these hold:

- Bere's latest `bere:second-opinion:<sha>` marker, in a comment by a login Bere posts as, is for the PR's current
  head. A head that moved gets its own ask from its own review.
- CodeRabbit (`coderabbitai[bot]` or `coderabbitai`) has no review on that head.
- CodeRabbit's latest comment, which it edits in place, carries its rate-limit marker, was last edited after Bere's
  latest ask on that head (the first ask or a retry), and the wait it states has passed. Only the numbers of the wait
  are read, in hours and minutes; with none, the wait is an hour.
- No `coderabbit-review` label went on anywhere in the repository in the last hour, by Bere or anyone. Each one
  spends the same free review, so this also spaces retries after first asks. The time comes from the repository's
  issue events, newest first, so no state is kept between runs.

When several PRs are ready, the one waiting longest goes first. The ask is the label taken off and put back, since
adding a label that is already on starts nothing and CodeRabbit ignores bot commands, then a note with no command in
it and a `bere:second-opinion-retry:<sha>` marker. That marker counts as the latest ask for the checks above, so a PR
is asked again only after CodeRabbit answers the retry with a new notice. Intake doesn't read it: the label still
comes off on the next review once CodeRabbit has reviewed. `--dry-run` says which PR would be asked and sends nothing.

What the workflow can do:

- No secret and no environment. The job's token has `pull-requests: write` for the label (taking one off a PR or
  putting it back needs it, and `issues: write` alone gets a 403) and to read the head and CodeRabbit's reviews,
  `issues: write` for the note, and `contents: read` for the checkout, like every checkout here.
- It checks out only Bere's folder at `main`, with no token left behind, and checks out no PR. A schedule always runs
  the default branch's file; a dispatch from another branch runs that branch's file, which gets nothing a person with
  write access doesn't already have.
- `bere.py` refuses to write unless the token's login is in `ci_post_as`, like `send`, and asks nothing when
  `second_opinion` is `[]`. Every write goes to the PR the checks chose, through three calls: delete the label, add
  it, post the note. Just before them it reads the PR again and stops if it closed or its head moved. A failed delete
  stops the run; a failed add is tried once more and then fails the run, naming the PR, since a PR without the label
  drops out of every later run.
- One run at a time (`concurrency`), so two runs can't both find the hour free.

```yaml
# Bere asks CodeRabbit again once its free-plan review limit resets (MAV-439). Bere runs only on pushes, so a PR whose
# head doesn't move would otherwise wait for a person. No secret, no PR code, and its only writes are one label and one
# note. Why each line: .cursor/skills/becket-reviewer/references/ci.md
name: Bere retry

on:
  schedule:
    - cron: "*/20 * * * *"
  workflow_dispatch:

permissions: {}

jobs:
  retry:
    runs-on: ubuntu-latest
    timeout-minutes: 5
    # One run at a time: two could both find the hour free and ask twice.
    concurrency:
      group: bere-retry
      cancel-in-progress: false
    permissions:
      contents: read # the checkout of main below; nothing else reads the repository
      issues: write # the note
      pull-requests: write # the label off and on (a PR's label needs it); each PR's head and CodeRabbit's reviews
    steps:
      # Bere as it is on main, whatever ref started the run. No PR is checked out.
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          ref: main
          persist-credentials: false
          sparse-checkout: .cursor/skills/becket-reviewer

      - name: Ask CodeRabbit again
        env:
          GH_TOKEN: ${{ github.token }}
        run: >-
          python3 -I .cursor/skills/becket-reviewer/scripts/bere.py coderabbit-retry
          --repo "$GITHUB_REPOSITORY" --repo-dir "$GITHUB_WORKSPACE"
```

## 3. Identity, permissions and forks

- `bere-prep.yml` runs as the PR changed it (`pull_request` uses the PR's copy), so to the keyed jobs its result
  is only data. `bere.yml` runs as it is on the default branch, and the key lives in the `bere` environment, which
  deploys only from `main`: people who can push a branch can't read it. People who can push to `main`, or change
  the environment's settings, still can, so keep `main` behind a pull-request rule. Fork PRs get no prep run and
  no automatic review; a maintainer starts the keyed review of one by hand (the last point below).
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
- The PR author's resolution does not lift a block, even when the author is a Bere login such as `mkolmena`: a
  thread the author resolved keeps blocking, and the walkthrough names who resolved it (MAV-522). A blocking thread
  settles only on Bere's own verdict (`addressed` or `justified`, recorded in the walkthrough's hidden state), or
  when an owner, member or collaborator other than the author resolves it. A reaction lifts nothing unless the CI
  bot left it (MAV-524), and a thread whose replies can't be read to the start keeps blocking and
  fails `bere` (MAV-523) until an owner, member or collaborator other than the author resolves it: that resolve is
  a person's decision, and Bere's record never settles such a thread. The resolve clears that thread, but while
  replies stay unreadable a changes-requested review of Bere's that still stands keeps `bere` failing: a maintainer
  dismisses that review too, then runs a full review (`--full`, locally): a rerun with no new commit skips and
  keeps the failed status, since the failure may come from a pre-merge check or a review that wasn't posted.
  Dismissing it doesn't make the history readable, and every other merge requirement still applies.
- Resolving a thread starts no workflow run, so a block from that thread stays until Bere runs again. After
  someone other than the author resolves the last blocking thread, re-run `Bere prep` from the PR's Checks tab (the
  keyed run follows it, and doesn't show on the PR itself), or run Bere locally: with no new commit, a
  changes-requested review of Bere's that still stands (`request_changes_workflow` on, as here) triggers a
  follow-up run that re-checks the block. It lifts the block only when every blocking thread's replies can be read
  to the start; otherwise the review keeps `bere` failing, as the item above says. A failed `bere` with no such
  review, or one already dismissed, needs a full review (`--full`, locally): a rerun with no new commit skips and
  keeps the failed status.
- A title with `wip` or `[skip bere]`, or `@bere ignore` in the description, skips the review and posts no
  `bere` status. That is only safe once `bere` is a required status check.
- Fork PRs are skipped by the automatic runs, because `bere-prep.yml` would run the fork's code and a fork's
  `workflow_run` names no PR. `main` requires the `bere` status, so a fork PR gets it from a manual run instead:
  read the fork's whole diff, then Actions → Bere → Run workflow on `main` with the PR number and the full SHA
  of the head commit you read (or `gh workflow run bere.yml -f pr=<n> -f sha=<sha>`). The run stops unless it's
  on `main`, its starter is on the list in `bere.yml`'s first step (repeated in the `review` job's `if`, so a
  re-run of that job alone checks it too), and the PR's head is still that commit: a
  push after your read is never reviewed unread. Its review job then waits in the `bere-manual` environment until a required reviewer
  approves it. Reading the diff is the real gate: the model reads the fork's text with the key loaded, as it
  reads any PR's. The run reviews the head as it is when it starts, checks the fork out only as data, and never
  runs the checker (step 20.1 reports "not run"; CI's own style check still runs on the PR). It posts the review
  and the `bere` status like an automatic run. A fork's new commits need a new read and a new manual run. When the
  fork changes a workflow or an action, `bere` also needs [a maintainer's label](#the-workflow-gate).
- To review a fork locally instead, run Bere from a copy of main, not from the
  fork's code (`git worktree add ../becket-ui-main origin/main`, then that copy's `bere.py` with
  `--repo-dir` pointing at the separate clone below). Bere then takes its config and the guides from the base
  commit and skips the guides check when the fork changes the checker or its dependencies, or tracks files under
  `node_modules`. For a pull request whose author is not an OWNER, MEMBER or COLLABORATOR of the repo: read it
  with `gh pr diff`, or in a separate clone (never the main checkout or one of its worktrees) with
  `git -c core.hooksPath=/dev/null` on every command; fetch it, compare its head SHA with the pull request's,
  then check it out. Run no `pnpm` command and no repo script there, and no commit, push or agent session with
  project hooks. If its dependencies are really needed, use a disposable machine with no credentials. The guides
  check then reports "not run" (the dependencies are not installed by pnpm), and on such a PR it stays "not run".

## 4. Keeping Bere's own tests in CI

Add one line to `.github/workflows/ci.yml`, next to `pnpm test:style-check`:

```yaml
      - run: python3 -I .cursor/skills/becket-reviewer/tests/test_bere.py
```

The tests need no network and no gh. They also pin how Bere reads the guides: a renamed heading in becket.mdc
shows as `MISSING` at intake, not as a test failure, because the tests use their own fixtures.
