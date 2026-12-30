# Configuration

Bere's built-in defaults are Becket's configuration: nothing needs a config file.

**A pull request can't loosen its own review.** The reviewed checkout may set only presentation keys: `language` (an ISO code such as `en` or `pt-BR`; anything else is ignored), `collapse_walkthrough`, `changed_files_summary`, `sequence_diagrams`, `estimate_code_review_effort` and `high_level_summary_in_walkthrough`. Every other key is about what the models are told, what is flagged, or what Bere writes, runs, reads, reports or lets pass: the instruction keys (`tone_instructions`, `path_instructions`, `high_level_summary_instructions`, `auto_title_instructions`), `profile`, posting and who may post, the status context, checks and their modes, skip rules, files, verification, budgets, routing. Those come from `--config` when given, else from the config file as it is at the base commit, else from the defaults. When the checkout sets them differently, intake prints a NOTE and ignores them. File keys (`guideline_files`, `learnings_file`) are read at the base commit and never outside the repository.

Contents
1. Keys and defaults
2. An example
3. The learnings file
4. What differs from the reference tool's defaults

---

## 1. Keys and defaults

| Key | Default | What it does |
|---|---|---|
| `language` | `"en-US"` | Language of the review, as an ISO code. |
| `tone_instructions` | direct, names the guide section | Tone of the review, in a sentence. |
| `profile` | `"chill"` | `chill` drops nitpicks; `assertive` posts them. |
| `post` | `false` | Send the writes to the pull request. Off means dry run. The user can also say so per run. |
| `post_as` | `[]` | GitHub logins Bere may post as, outside CI. Checked with `gh api user` in every run before its first write. An empty list refuses every login. No login is in the code: Becket UI's `.bere.json` at the repo root sets `["mkolmena"]`, and like every key outside the presentation ones it is read from `--config` or the base commit, never from the reviewed head. |
| `ci_post_as` | `["github-actions[bot]"]` | The same, in GitHub Actions. The workflow's `GITHUB_TOKEN` cannot read `/user`, so a failed lookup counts as the bot. |
| `fail_status_on_error_checks` | `true` | A failed `error` check sets the commit status to failure, even when the review is a plain comment. |
| `request_changes_workflow` | `false` | Request changes while a finding at `request_changes_at` or above is open (new, or an earlier thread not fixed or justified) or an `error` check failed, and fail the `bere` status meanwhile. Once nothing blocks, dismiss Bere's own changes-requested review. Never approves. Becket UI's `.bere.json` turns it on. |
| `request_changes_at` | `"major"` | The lowest severity that blocks: `critical`, `major`, `minor`, `trivial`. |
| `high_level_summary` | `true` | Put a summary block in the PR description. |
| `high_level_summary_placeholder` | `"@bere summary"` | Text in the description that the summary replaces. |
| `high_level_summary_instructions` | release-note voice for consumers | Custom wording rules for the summary. |
| `high_level_summary_in_walkthrough` | `false` | Also show the summary in the walkthrough comment. |
| `auto_title_placeholder` | `"@bere"` | Text in the PR title that asks for a generated title. |
| `auto_title_instructions` | the repo's commit-title style | Custom wording rules for the title. |
| `review_status` | `true` | Post review details, and the reason when a review is skipped. |
| `commit_status` | `true` | Set a commit status: pending while running, then success or failure. Off, a failed lockfile or workflow gate blocks a merge only through a "Changes requested" review, where `request_changes_workflow` is on and the PR was reviewed. |
| `fail_commit_status` | `false` | Set failure when the review could not be posted. |
| `collapse_walkthrough` | `false` | Fold the walkthrough. |
| `changed_files_summary` | `true` | Changes table in the walkthrough. |
| `sequence_diagrams` | `false` | One Mermaid sequence diagram of the main changed flow. |
| `estimate_code_review_effort` | `true` | A 1 to 5 score and minutes, by rule. |
| `assess_linked_issues` | `true` | Show the linked issue table when the `issue_assessment` check ran. |
| `suggested_labels` | `false` | Suggest labels. |
| `auto_apply_labels` | `false` | Apply the suggested labels, except `bere-workflow-ok`, which only a maintainer adds (ci.md, "The workflow gate"). |
| `labeling_instructions` | `[]` | List of `label` and `instructions`; when set, only these labels are used. |
| `suggested_reviewers` | `false` | Suggest reviewers from recent authors of the changed files. |
| `auto_assign_reviewers` | `false` | Request the suggested reviewers. |
| `path_filters` | `[]` | Globs. A leading `!` excludes. With any include pattern, only matching files are reviewed. These hold for code too, but a PR left with nothing to review because of them, with code among the files left out, fails the `bere` status instead of passing. |
| `path_instructions` | `[]` | List of `path` glob and `instructions`, added to the review prompt of matching files. |
| `abort_on_close` | `true` | Stop posting when the pull request is closed or merged during the review. |
| `review_simple_changes` | `false` | Review every file, even trivial ones. Switches triage off. |
| `auto_review` | see below (skips `wip`, `[skip bere]`, Dependabot, Renovate) | Skip rules (title keywords match whole words): `drafts`, `ignore_title_keywords`, `labels`, `base_branches`, `ignore_usernames`, and `auto_incremental_review`. |
| `becket_checks` | see below | Becket's shipping checks (step 20.3): `branch_name`, `changeset`, `pr_size` (with `max_files`), `tree_hygiene` (with `forbidden_terms`), `a11y_tests`, `bere_version`, each with a `mode` (`off`, `warning`, `error`). |
| `guides_check` | see below | The becket-guides checker (step 20.1): `enabled`, `inline` (levels posted inline), `timeout_s`, `script`. |
| `pre_merge_checks` | see below | Built-in checks `title`, `description`, `issue_assessment`, each with a `mode` (`off`, `warning`, `error`), and `custom_checks`. A `docstrings` key is ignored: CODING-STYLE forbids docstrings, so Bere has no docstring-coverage check. |
| `finishing_touches` | see below | Action checkboxes in the walkthrough: `unit_tests`. A `docstrings` key is ignored, for the same reason. |
| `guideline_files` | `[]` | Extra files whose text goes into every review prompt. The Becket guides go in by file group without this (`becket.md` §1). |
| `learnings_file` | `".cursor/skills/becket-reviewer/learnings.md"` | Path of the learnings file in the repository. |
| `risk_paths` | Becket's, `becket.md` §3 | Globs of files that are always reviewed at the risk setting. `{a,b}` alternatives work. |
| `max_files` | `150` | Above this many changed files the review is skipped with a reason. |
| `max_inline_comments` | `20` | Cap on inline comments; the rest are listed in the review body. 10 on a lite review. |
| `verify` | see below | Verification: `enabled`, `max_rounds` per finding, `timeout_s`, `max_output_bytes`, `min_severity` (verify everything at or above it), `batch` (findings per task), `post_inconclusive` (post a finding the check could not settle; off by default, critical and security findings, and major findings on a risk file, are always posted as something to verify). |
| `budgets` | see below | Per-call token budgets: `summary_batch_tokens`, `review_batch_tokens`, `file_max_tokens`, `reserve_tokens`, `margin_tokens`, `rules_inline_tokens`. |
| `second_opinion` | `["high", "inconclusive_major", "unclear_blocking", "tooling", "security", "always_path"]` | When Bere asks CodeRabbit to review too (step 18.17): the merge risk is High, a major or worse finding couldn't be verified, a reply on a blocking thread couldn't be judged, the PR changes a file in `second_opinion_paths`, a security finding is open (even outside the diff, where it doesn't raise the risk), or the PR changes a file under `second_opinion_yield.always_paths`. The last two ask on their own and the yield never skips them (D2, MAV-392). Once per head commit, and only where `second_opinion_yield` says CodeRabbit still finds what Bere misses. `[]` never asks. Read from the base, like the other gating keys. |
| `second_opinion_paths` | CI workflows, `.githooks/`, `scripts/`, skill scripts and Python | Globs for the `tooling` reason, matched against the whole PR. `[]` turns that reason off. Read from the base. |
| `second_opinion_yield` | `{"window": 10, "sample": 5, "always_paths": [".github/workflows/**"]}` | Weighs each due reason by CodeRabbit's yield (step 18.17, MAV-392): a reason is skipped for the PR when, in every file group it covers, the ledger's last `window` reviews asked for it found nothing Bere missed. PR numbers divisible by `sample` ask anyway. A High risk, an open security finding and a file under `always_paths` always ask. `window: 0` always asks. Read from the base. |
| `coderabbit_ledger` | `".cursor/skills/becket-reviewer/references/coderabbit-ledger.jsonl"` | Path of the CodeRabbit ledger in the repository, read at the base commit like the learnings file. `lessons --coderabbit` appends to it (§3). |
| `second_opinion_label` | `coderabbit-review` | The label Bere adds to ask CodeRabbit (step 18.17); it must be one of `reviews.auto_review.labels` in `.coderabbit.yaml`. CodeRabbit ignores `@coderabbitai review` posted by a bot, so a label is how Bere asks. Bere removes it once CodeRabbit has reviewed. `send` adds or removes only this label, and `coderabbit-retry` (`bere-retry.yml`) takes it off and puts it back when CodeRabbit's review limit has reset. `dependabot` (`bere-prep.yml`) adds it to a passing Dependabot PR that moves a major version, unless `second_opinion` is `[]` (ci.md, "Dependabot PRs"). Read from the base. |
| `follow_up` | `{"enabled": true, "resolve": false, "batch": 8, "thanks": true, "trusted_associations": ["OWNER", "MEMBER", "COLLABORATOR"]}` | Follow-up on this reviewer's earlier comments at each re-review: `trusted_associations` (whose replies count as the author's: the PR author always does, anyone else only with one of these GitHub author associations; other replies are not weighed, don't reopen an answered thread, never start a follow-up and never reach the model, and comments from them on the diff stay out of the review input too; like every key but the presentation ones, only `--config` or the config at the base commit can set it), `enabled`, `resolve` (also resolve a thread Bere confirmed, with nothing left to say, when the author replied on it; off by default, on in Becket's `.bere.json`), `batch` (comments per task), `thanks` (about a third of confirmed threads the author answered also get a short friendly reply with an emoji: 🚀 🧡 🎉 for a fix, 💛 👍 for an accepted reason, 🫰 👀 for a point Bere held back; GitHub reactions have no 🫰 💛 🧡, so emoji go in the text, picked by thread id; never keeps a thread open). |
| `only_changed_lines` | `true` | Drop a finding that is not on a line the pull request changed (on a re-review: in a hunk that changed since the last review). |
| `status_context` | `"bere"` | Name of the commit status. |
| `routing_overrides` | `{}` | Model and effort per routing row; see `model-routing.md` section 8. |

Longer defaults:

`auto_review`

```json
{
 "drafts": false,
 "ignore_title_keywords": ["wip", "[skip bere]"],
 "labels": [],
 "base_branches": [],
 "ignore_usernames": ["dependabot[bot]", "renovate[bot]"],
 "auto_incremental_review": true
}
```

`pre_merge_checks`

```json
{
 "title": {
  "mode": "off"
 },
 "description": {
  "mode": "off"
 },
 "issue_assessment": {
  "mode": "off"
 },
 "custom_checks": []
}
```

`finishing_touches`

```json
{
 "unit_tests": {
  "enabled": false
 }
}
```

`becket_checks`

```json
{
 "branch_name": {"mode": "warning"},
 "changeset": {"mode": "error"},
 "pr_size": {"mode": "error", "max_files": 100},
 "tree_hygiene": {"mode": "error", "forbidden_terms": []},
 "a11y_tests": {"mode": "warning"},
 "bere_version": {"mode": "error"}
}
```

`guides_check`

```json
{"enabled": true, "inline": ["must"], "timeout_s": 120, "script": ".cursor/skills/becket-guides/scripts/style-check.mjs"}
```

`verify`

```json
{
 "enabled": true,
 "max_rounds": 2,
 "timeout_s": 20,
 "max_output_bytes": 6000,
 "min_severity": "",
 "batch": 6,
 "post_inconclusive": false
}
```

`budgets`

```json
{
 "summary_batch_tokens": 16000,
 "review_batch_tokens": 26000,
 "file_max_tokens": 60000,
 "reserve_tokens": 6000,
 "margin_tokens": 1000,
 "rules_inline_tokens": 1500
}
```

---

## 2. An example

The repo's root `.bere.json`, which makes the branch rule blocking, posts `prefer` findings inline too, keeps a
first-party product name out of the READMEs, and adds one judgment check. Bere reads the first config file it
finds and doesn't merge them, so these keys go into the existing `.bere.json` next to `post_as`, not into the
skill's `config.json`:

```json
{
  "post_as": ["mkolmena"],
  "becket_checks": {
    "branch_name": {"mode": "error"},
    "tree_hygiene": {"forbidden_terms": ["<product name>"]}
  },
  "guides_check": {"inline": ["must", "prefer"]},
  "pre_merge_checks": {
    "custom_checks": [
      {"name": "Theming stays overridable", "mode": "warning",
       "instructions": "Review changed recipes and theme files. Fail if a value a company would rebrand (color, radius, font, spacing unit) is written as a literal instead of a token or a --beckui-- variable. Pass otherwise."}
    ]
  }
}
```

---

## 3. The learnings file

Plain markdown at `.cursor/skills/becket-reviewer/learnings.md`, one learning per line. It is tracked, so every review and CI read the same file; when it doesn't exist, step 16.3 costs nothing. The team edits it by hand, usually after disagreeing with a comment.

```markdown
- `Flex` keeps `JUSTIFY_MAP` and `ALIGN_MAP` until MAV-138 decides the naming: do not flag them.
- A story may render a raw element when it shows what Becket replaces.
```

Bere writes the points it held back (it was not certain, or the point concerned code outside its input) to `followup/lessons.json` of each review and to its archive record. `python3 .cursor/skills/becket-reviewer/scripts/bere.py lessons --learnings .cursor/skills/becket-reviewer/learnings.md` lists them from past local reviews as lines you can edit and paste. Add `--thumbs-up` to list only those whose Bere comment you gave a 👍 on GitHub (read live with `gh`). Nothing reaches the file until you add it. A CI run keeps its workspace as the `bere-workspace` artifact for three days, including `followup/lessons.json`: unzip it and pass `--ws <folder>`. `lessons` otherwise scans only local archives, so lessons from CI are lost after three days unless you do.

Learnings are used twice: every review prompt carries them (step 14.2), and step 16.3 suppresses a finding that contradicts one. A learning never silences a finding of severity critical, and it is not the way to silence the guides checker: fix the code, or keep a name with `// style-check keep: <reason>` where the guide accepts one.

**"Look for" checks** (MAV-392). Lines under a `## Look for` heading (any heading level from `##` down that starts with "Look for") are checks, not suppressions, one per line as `` - In `<glob>`: <the check> ``:

```markdown
## Look for

- In `scripts/**/*.mjs`: an entry point that converts `process.argv[1]` checks first that it is set; an import from `node -e` or stdin leaves it undefined. (source: https://github.com/kolmenadev/becket-ui/pull/260)
```

Step 14.2 adds to a review call only the checks whose glob matches one of its files, so their cost grows with relevance, and step 13.2 never approves such a file at triage. Step 16.3 and the "Learnings" section of the prompt read only the other lines. Only `##` and deeper headings count here. The section ends at the next of them at the same level or higher (`## Other` ends a `## Look for`, and `### Other` ends a `### Look for`); a deeper heading inside it (`### Scripts`) groups its checks. A `# ` line, such as the header `lessons` prints over each proposal, never opens or ends a section. Step 13.4 never skips a file with a check of its own as a copy of one without it.

`python3 .cursor/skills/becket-reviewer/scripts/bere.py lessons --coderabbit --repo kolmenadev/becket-ui` is where the checks come from. Run it locally, never in CI (it refuses there). It reads, with `gh`, the CodeRabbit threads of every merged PR the ledger lacks, from its oldest PR on (or `--prs 256-266`; MAV-404: a PR that `--prs` added never moves the start past PRs no run has read; past 1,000 merged PRs from that start, all GitHub's search returns, it stops and asks for `--prs` ranges), and our "Valid"/"Invalid" replies (only from the PR author or an `OWNER`, `MEMBER` or `COLLABORATOR`). It appends one line per CodeRabbit finding to `references/coderabbit-ledger.jsonl`: the PR, the reviewed head it was posted on, path, lines, kind (Bere's taxonomy), severity, file group, a title of at most 120 characters, the outcome (`valid-fixed`, `valid-deferred` with its ticket, `invalid` or `open`), whether a Bere finding overlapped it, and the second-opinion reasons Bere had asked for on that head. It adds one `review` line per head CodeRabbit reviewed (or one on the merged head, when it reviewed none): whether CodeRabbit reviewed, why, the file groups of that head's diff from the base (MAV-399: a file pushed after the last review counts for no review), and, on the PR's newest line, the reasons Bere skipped (from the walkthrough's hidden marks). A head whose diff has 300 files or more, past what GitHub's compare lists, leaves the PR out. Then it prints a proposal for every valid finding no Bere finding overlapped:

```text
# kolmenadev/becket-ui#266: CodeRabbit, minor security on `.github/workflows/bere.yml`:55, valid-fixed; Bere missed it
- In `.github/workflows/**/*.yml`: <the check, in Bere's words> (source: https://github.com/kolmenadev/becket-ui/pull/266#discussion_r4884064647)
```

CodeRabbit's "Outside diff" entries in a review body count too, as `open` findings: no thread carries them, so no verdict can be read. A review counts for a reason only when it reviewed the commit Bere asked on; any other review is `manual`. Overlap is compared on one revision (the merged head, or the commit both comments were posted on), never across commits. The ledger is rewritten whole and swapped in, so a failed write leaves it as it was. A rerun with `--prs` adds nothing to the ledger and prints the proposals of those PRs again. It writes nothing to `learnings.md`, and a proposal holds none of CodeRabbit's text, which can quote a fork's diff: read the thread, then write the check in your own words. A line that still holds the placeholder loads nowhere. A thread a learning already names as its source isn't proposed again. Send the ledger and the learnings in one pull request. `lessons --coderabbit --report` prints, per file group and offline, CodeRabbit's findings, how many were valid, its precision (valid / all), the valid ones Bere missed, the reviews asked and the reviews the yield rule saved.

---

## 4. What differs from the reference tool's defaults

Follow-up on earlier comments (pass 19) is on by default. It reacts and replies on threads that were fixed or that the author showed don't apply, and leaves resolving to the author unless `follow_up.resolve` is true: then Bere resolves a thread it confirmed, with nothing left to say, when the author replied on it.

To save tokens and noise, these start switched off here: sequence diagrams, suggested labels, suggested reviewers, and every pre-merge check. The poem and the "possibly related issues and PRs" sections are not part of this pack. Posting itself is off until `post` is true or the user says to post.
