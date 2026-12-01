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
    # (the Changesets "Version Packages" PR is opened by github-actions[bot]; the release job covers it).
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
        id: intake
        env:
          GH_TOKEN: ${{ github.token }}
        run: >-
          python3 "$BERE" intake --ws "$WS"
          --pr ${{ github.event.pull_request.number }} --repo ${{ github.repository }}
          --repo-dir "$GITHUB_WORKSPACE"

      # One review per burst of pushes: a push during this wait cancels the run (the concurrency group above)
      # before the model starts. Nothing to wait for when intake skipped.
      - name: Wait for more pushes
        if: steps.intake.outputs.skip != 'true'
        run: sleep 60

      # The Agent SDK, not claude-code-action: the API key's promotional credit covers Agent SDK and
      # API usage but not Claude Code, so the action's runs failed with "Credit balance is too low".
      # This job holds the API key, so every package is pinned by hash, like the actions by SHA. The
      # set is claude-agent-sdk 0.2.183 resolved with `--uploaded-prior-to 2026-11-17`, so every
      # release was at least two weeks old when this was written. Each line lists the hash of every
      # CPython manylinux x86_64 wheel of that version, so a new Python on the runner still installs.
      - name: Install the Agent SDK
        if: steps.intake.outputs.skip != 'true'
        run: |
          python3 -m venv "$RUNNER_TEMP/agent-sdk"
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
          "$RUNNER_TEMP/agent-sdk/bin/pip" install --quiet --require-hashes --no-deps --only-binary=:all: \
            -r "$RUNNER_TEMP/agent-sdk.txt"

      # A skipped intake (no new commits, a `wip` title, an opt-out) needs no model: `next` below still reports it.
      - name: Review (dry run, read-only token)
        if: steps.intake.outputs.skip != 'true'
        env:
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
          # This job's read-only token, so nothing the review runs can post.
          GH_TOKEN: ${{ github.token }}
          PROMPT: |
            /becket-reviewer Automation mode. Intake is already done in the workspace ${{ env.WS }}.
            K is ${{ env.BERE }}; run it exactly as `python3 ${{ env.BERE }} <command>`.
            Run the plan and the loop as a dry run, dispatching each task as a subagent at its model.
            Run every subagent in the foreground and wait for its result: this run ends when your turn
            does, and a background subagent ends with it. Keep running `next` until it prints done or
            skipped. Do not post and do not run send.
        run: |
          "$RUNNER_TEMP/agent-sdk/bin/python" - <<'EOF'
          import asyncio
          import dataclasses
          import json
          import os
          import sys

          from claude_agent_sdk import ClaudeAgentOptions, ResultMessage, query

          temp = os.environ["RUNNER_TEMP"]


          # style-check keep: asyncio.run needs a coroutine, so the loop can't be inlined.
          async def review():
              outcome = None
              # One JSON line per message, flushed as it arrives: a run cut off by the timeout or by a newer push
              # still leaves what it spent for `usage`, and what the model saw for the artifact.
              with open(os.path.join(temp, "transcript.jsonl"), "w") as transcript:
                  try:
                      # Default mode denies any call no rule allows. The preset keeps Claude Code's own system
                      # prompt, which the SDK otherwise replaces with an empty one. Only user settings load:
                      # the skill links from the base checkout, and the checkout's .claude was deleted above.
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
                              allowed_tools=[
                                  f"Bash(python3 {os.environ['BERE']} *)",
                                  f"Read(/{temp}/**)",
                                  f"Edit(/{temp}/bere/**)",
                                  "Agent",
                              ],
                              cwd=os.environ["GITHUB_WORKSPACE"],
                          ),
                      ):
                          # Each message as its dataclass, named by its class: the shape `usage` reads.
                          transcript.write(
                              json.dumps({"type": type(message).__name__, **dataclasses.asdict(message)}, default=str)
                              + "\n"
                          )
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
          print(f"Review run finished: {outcome.num_turns} turns, ${outcome.total_cost_usd or 0:.2f}")
          EOF

      # Kept for 3 days so a review that stopped early can be read; it holds what the model saw and did.
      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        if: always() && steps.intake.outputs.skip != 'true'
        with:
          name: bere-transcript
          path: ${{ runner.temp }}/transcript.jsonl
          if-no-files-found: warn
          retention-days: 3

      # What the review really cost, read from the transcript offline. It never fails the review.
      - name: Usage
        if: always() && steps.intake.outputs.skip != 'true'
        continue-on-error: true
        working-directory: ${{ runner.temp }}
        run: |
          python3 -I "$BERE" usage --transcript "$RUNNER_TEMP/transcript.jsonl" --ws "$WS"
          cat "$WS/usage-actual.md" >> "$GITHUB_STEP_SUMMARY"

      # Kept 90 days, against the transcript's 3: usage.json holds counts, model names and task ids, no PR content.
      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        if: always() && steps.intake.outputs.skip != 'true'
        with:
          name: bere-usage
          path: ${{ runner.temp }}/bere/usage.json
          if-no-files-found: warn
          retention-days: 90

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

  # main requires the `bere` status, and review skips bot PRs, so the Changesets "Version Packages" PR would never
  # get one and could never merge. It passes without a review only while it holds nothing but what Changesets
  # writes: removed changesets, changelogs, and package.json lines that set a version. Commit authors are not
  # checked, since anyone can write them. The bot's pushes start this run only once a maintainer approves it.
  release:
    if: >-
      github.event.pull_request.head.repo.full_name == github.repository &&
      github.event.pull_request.user.login == 'github-actions[bot]' &&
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
          # A package.json line passes only as one half of a bump: each key added is a key removed. A missing
          # patch (too large to show) counts as a change, so it fails.
          others=$(gh api "repos/$GITHUB_REPOSITORY/pulls/$PR/files" --paginate --jq '.[] | select((
              (.status == "removed" and (.filename | test("^\\.changeset/[^/]+\\.md$"))) or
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
```

Check before relying on it:

- The tool rules use Claude Code's permission syntax. `Bash(python3 <path> *)` allows only Bere's own script.
  `Read(/<abs>/**)` and `Edit(/<abs>/**)` start with `/` followed by an absolute path, which gives the `//` form
  that rule syntax uses for absolute paths. `Edit` rules also cover the Write tool. `Agent` allows subagents.
  Never widen Bash to `python3 *`, which would let PR text steer the model into running arbitrary code.
- Subagents in the action pick their model through the Agent tool's `model` setting. If a run shows the loop
  going inline, the settings were advisory (SKILL.md §5).
- `max_turns=40` in the review step is the cost cap of this path. Three measured standard reviews (MAV-294,
  2026-11-30; runs 46352763746, 46361420732 and 46362248903) took 9, 11 and 16 turns, so p95 is 16 and 40 is
  2.5 times that. One on the Agent SDK (run 46585959935, 2026-12-01) took 18. The margin leaves room for a deep
  review's extra batches, retries and verification. Each `next` is one turn, and so is each message that
  dispatches a stage's tasks. A run that hits the cap ends as `error_max_turns`: the review step fails on that
  subtype, the steps after it don't run and `send` sends nothing. The likeliest way to hit it is the model doing
  tasks inline instead of as subagents, which costs several turns per task. Raise the cap from `bere.py usage`
  numbers, not by guess.
- `--permission-mode default` matters: the action otherwise starts Claude in auto mode, where a call no rule
  allows can still run. In default mode, a call outside the rules is denied, because there is no one to ask.
- The action replaces the checkout's `.claude` with the base branch's, so the skill is linked as a user skill
  (`~/.claude/skills/becket-reviewer`), which the action leaves alone.
- Claude Code can run subagents in the background, and the action's run ends with the main turn, which loses
  them. The prompt asks for foreground subagents, and `Check the review finished` fails the job when `next`
  still has tasks pending, so a half-done review is never sent. `bere-transcript` keeps the model's run for
  three days for that case.
- Intake writes `skip` to its step outputs. When it skips (no new commits since the last review, a `wip`
  title, an opt-out), the wait, the Agent SDK install, the review step, the transcript upload and `Usage`
  don't run, so the run makes no API call. `Check the review finished` still runs `next`, which reports
  `skipped` and stages what send posts for a skip (18.22): the skip comment, or nothing after "no new
  commits". The workspace artifact still uploads, so `send` runs as for any finished review.
- `Wait for more pushes` sleeps 60 seconds before the model starts. A push in that time starts a new run, and
  the concurrency group cancels this one before it has spent anything, so a burst of pushes costs one review.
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
