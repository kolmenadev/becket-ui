# CodeRabbit review pipeline: steps 13 to 18 in detail

Compiled 17 November 2026 from the walkthrough given in conversation, with every detail from it kept and the supporting detail added.

Scope: one CodeRabbit review of one pull request, from the first model call to the last write on the PR. Steps 13 to 17 are the model passes. Step 18 is the posting of results. Steps 1 to 12 (trigger, queue, sandbox, clone, configuration, diff, file filter, hunks, context, static tools) appear only as the inputs they hand over.

Contents:

1. How to read this document
2. Inputs handed over by steps 8 to 12
3. Step 13: summarise and triage (13.1 to 13.7)
4. Step 14: review (14.1 to 14.7)
5. Step 15: verification (15.1 to 15.6)
6. Step 16: filter (16.1 to 16.7)
7. Step 17: pre-merge checks (17.1 to 17.7)
8. Step 18: post to the pull request (18.1 to 18.23)
9. Order of operations at a glance
10. Config reference for steps 13 to 18
11. Open points and one correction

---

## 1. How to read this document

CodeRabbit's review engine is closed-source. Every statement below carries a tag that says where it comes from, so a documented fact is never confused with a reconstruction.

| Tag | Meaning | Confidence |
|---|---|---|
| `[docs]` | Stated in CodeRabbit's documentation, config comments or public repositories. Checked on 17 Nov 2026 against the repositories listed below. | High |
| `[output]` | Visible in what CodeRabbit posts on a pull request: comment text, section titles, hidden markers. Stated without looking it up, so the exact wording on a live PR may differ. | High for the behaviour, medium for the exact label |
| `[platform]` | A rule of GitHub's own API or UI. True for any app, not specific to CodeRabbit. | High |
| `[OSS]` | Behaviour of the open-source predecessor, `coderabbitai/ai-pr-reviewer` (a GitHub Action). That repository returned 404 on 17 Nov 2026, so this is stated without re-reading it. Today's hosted engine may differ. | Medium: a skeleton, not the current engine |
| `[inferred]` | A reconstruction from the items above. | Low to medium |

Public repositories checked on 17 Nov 2026:

- `coderabbitai/awesome-coderabbit`: example configs. It includes a commented default config (`configs/default/coderabbit-default-with-comment.yaml`) that states the purpose and default of each option, the starter configs, and the pre-merge check packs with their README.
- `coderabbitai/skills`: the CLI and coding-agent integration. It documents the finding fields, the severity values, the header format of a review comment, the titles of the agent-prompt block, the in-progress message and the bot logins.
- `coderabbitai/openai-chat-tokens`: the token-estimation library.
- `coderabbitai/agentic-patterns`: CodeRabbit's own short description of its "agent mode".

Limits of this document:

- The exact prompts, the model used at each step, the thresholds and the internal data model of today's engine are not public.
- A number taken from the predecessor (word limits, batch size, temperature, retries) is that project's default. It is not a statement about today's value.
- The commented default config is an example file and may lag the current schema. Some keys used in newer starter configs are absent from it. Section 10 marks those as "default not verified".
- Two articles are relied on without having been looked up: a Google Cloud article on CodeRabbit's architecture and a Kudelski Security report from 2025. Check both before citing them.

---

## 2. Inputs handed over by steps 8 to 12

The model passes do not start from the raw pull request. They start from these prepared inputs.

| Input | Content | From step | Tag |
|---|---|---|---|
| Review range | First review: merge-base to head. Later pushes: only the commits since the last reviewed SHA, when `reviews.auto_review.auto_incremental_review` is true (default true). `@coderabbitai full review` starts over. | 8 | `[docs]` |
| File list | The changed files left after `reviews.path_filters` (globs; a leading `!` excludes) and the built-in exclusions for lock files, generated code, binaries and minified assets. The same patterns are applied to `git sparse-checkout` when the repository is cloned. | 9 | `[docs]` |
| Hunks | Each file's patch split into hunks. Each hunk is a new hunk annotated with new-file line numbers plus the old hunk it replaces. | 10 | `[OSS]` |
| Code-graph context | Definitions, references and callers of the changed symbols, and files that historically change together. | 11 | `[docs]` |
| Semantic index | Embeddings of the repository's functions, classes and tests in a vector store (LanceDB, per a published case study), used to pull similar code. | 11 | `[docs]` |
| Intent | PR title, description, commit messages and linked issues (the Git platform's issues, Jira, Linear). | 11 | `[docs]` |
| Team rules | `reviews.path_instructions`; ast-grep rules (`reviews.tools.ast-grep` with `rule_dirs`, `utils_dirs`, `essential_rules`, `packages`); guideline files it detects itself, such as `AGENTS.md`, `CLAUDE.md` and `.cursorrules`. | 11 | `[docs]` |
| Learnings | Natural-language preferences stored from earlier chat replies. Scope is `knowledge_base.learnings.scope`: `local` (this repository), `global` (the organisation) or `auto` (default). | 11 | `[docs]` |
| History and external sources | Past pull requests (`knowledge_base.pull_requests.scope`), issues (`knowledge_base.issues.scope`), web search (`knowledge_base.web_search.enabled`, default true), the Jira and Linear knowledge base, MCP servers and linked repositories. | 11 | `[docs]` |
| Static tool findings | Output of linters and scanners chosen by file type and run with the repository's own configs where present. The default config lists ast-grep, ShellCheck, Ruff, markdownlint, LanguageTool, Biome, Hadolint, SwiftLint, PHPStan, golangci-lint, yamllint, Gitleaks, Checkov, detekt, ESLint, RuboCop, Buf, Regal, actionlint, PMD, Cppcheck, Semgrep, CircleCI, SQLFluff, Prisma Lint, Oxc and Shopify Theme Check. Findings are evidence for the model and are not posted raw. | 12 | `[docs]` |
| CI results | The GitHub Checks integration, `reviews.tools.github-checks`: `enabled` (default true) and `timeout_ms` (default 90000, allowed 0 to 300000), the time it waits for all checks to conclude so it can explain failures. | 12 | `[docs]` |
| Run state | The last reviewed SHA and the bot's own existing threads on the PR. | 8, 19 | `[output]` `[OSS]` |

---

## 3. Step 13: summarise and triage

Purpose: turn every changed file into a short summary, decide which files deserve a deep review, and build the PR-level summaries that both the reviewer model and the human reader will use.

### 13.1 Per-file summary `[OSS]`

One request is made per changed file, to a small, fast model (the predecessor called it the "light" model). Requests are dispatched in parallel under a concurrency cap. The predecessor kept one cap for model calls and a separate cap for GitHub API calls.

The prompt holds three things: the PR title, the PR description and that one file's diff.

The instruction asks for a summary of the diff in about 100 words. The summary must mention, where they apply:

- changes to the signatures of exported functions
- changes to global data structures and variables
- any change that affects the external interface or behaviour of the code

These three are what other files depend on, so they are what a later pass needs to know about a file it is not looking at. `[inferred]`

- Input: PR title, PR description, one file's diff.
- Output: one short summary per file.

### 13.2 Triage verdict `[OSS]`

The same call ends with one machine-readable line:

```text
[TRIAGE]: NEEDS_REVIEW
```

or

```text
[TRIAGE]: APPROVED
```

The criteria given to the model:

- `NEEDS_REVIEW`: any modification to logic or functionality, even a minor one. This includes changes to control structures, function calls and variable assignments that could change behaviour.
- `APPROVED`: only very minor changes that do not affect logic, such as fixing typos, formatting, or renaming variables for clarity.
- Factors to weigh: the number of lines changed, the potential impact on the overall system, and the likelihood of introducing bugs or security vulnerabilities.
- When in doubt: `NEEDS_REVIEW`.

Code, not a model, reads the verdict: a regular expression matches the line, the verdict is stored as a flag on the file, and the line is stripped from the summary text. The predecessor had an option to review simple changes as well, which switched triage off.

- Output: a needs-review flag per file, and the cleaned summary.

### 13.3 Budget guard `[OSS]` `[docs]`

Tokens are counted before a request is sent. The request budget is:

```text
request budget = model context window
               - tokens reserved for the response
               - safety margin (100 tokens in the predecessor)
```

A file whose diff does not fit the budget is not summarised and not reviewed. It is reported as skipped because its diff is too large. The predecessor also capped the number of files per PR (150 by default, as far as I know). `[OSS]`

CodeRabbit publishes its token estimator, `@coderabbitai/openai-chat-tokens`. `[docs]` It is a TypeScript library that estimates the prompt tokens of a chat-completion request. It is built on tiktoken and accounts for three things a naive count misses:

- how chat messages are formatted before they reach the model
- function definitions, which are rewritten into TypeScript-style type definitions
- the results of function calls

That the hosted engine uses this library at exactly this point is `[inferred]`.

### 13.4 Similar-change skip `[output]`

Files whose changes repeat a pattern already reviewed are skipped. The review details list them under "Files skipped from review as they are similar to previous changes".

The mechanism is not public. A plausible reading is that a mechanical change repeated across many files (a rename, an import path change) is reviewed once. `[inferred]` The effect is fewer model calls and no repeated comment per file. Step 16.1 does the same job at the level of findings.

### 13.5 Changeset grouping `[OSS]` `[output]`

File summaries are processed in batches (ten at a time in the predecessor). For each batch a model is told that:

- the changesets are in chronological order and new ones are appended at the end
- each entry is one or more file names plus the summary of the changes to those files
- a separator stands between entries

Its task is to deduplicate and to group files with related or similar changes into a single changeset, and to answer in the same format as the input. The result of one batch is fed in with the next batch, so a single running "raw summary" of the whole PR builds up.

- Output: the grouped changesets, which become the changes table of the walkthrough (18.8).

### 13.6 PR-level artefacts `[OSS]` `[docs]`

The grouped summary is the source for everything the human reads at PR level. These are generated here and posted in step 18.

| Artefact | Rule in the predecessor `[OSS]` | Switch and default today `[docs]` |
|---|---|---|
| Walkthrough | A high-level summary of the overall change, not of specific files, within 80 words. | Always generated. `collapse_walkthrough` (default false) puts it in a collapsible section. |
| Changes table | A markdown table of files and their summaries. Files with similar changes share one row to save space. | `changed_files_summary` (default true) |
| Summary for the PR description | Release-note style: purpose and user impact, each change categorised as New Feature, Bug Fix, Documentation, Refactor, Style, Test, Chore or Revert; a bullet list of 50 to 100 words; user-visible features first, no code-level detail. | `high_level_summary` (default true); `high_level_summary_instructions` for custom wording |
| Sequence diagrams | Not in the predecessor. | `sequence_diagrams` (default true) |
| Effort estimate | Not in the predecessor. | `estimate_code_review_effort` |
| Linked-issue assessment | Not in the predecessor. | `assess_linked_issues` (default true) |
| Possibly related issues and PRs | Not in the predecessor. | `related_issues`, `related_prs` (default true) |
| Suggested labels and reviewers | Not in the predecessor. | `suggested_labels`, `suggested_reviewers` (default true) |
| Poem | Not in the predecessor. | `poem` (default true) |

### 13.7 Short summary for the reviewer `[OSS]`

A separate call writes a summary whose only reader is the review model. The rules:

- at most 500 words
- summarise only the changes in the PR and stick to the facts
- give no instructions on how to perform the review
- do not say that files need a thorough review, and do not caution about potential issues
- do not say that the changes affect the logic or functionality of the code

This summary is injected into every review prompt (14.2), so each file is reviewed with knowledge of the whole PR. The rules keep it as context and stop it steering the reviewer's judgement. `[inferred]`

- Output: one short summary for the whole PR.

---

## 4. Step 14: review

Purpose: produce candidate findings, each tied to a file and a line range.

### 14.1 Work list `[OSS]`

Only files flagged `NEEDS_REVIEW` in 13.2 go forward, minus the files skipped in 13.3 and 13.4.

On an incremental run, only the hunks from the new commits go forward. The predecessor also required each file to appear in the base-to-head diff, so a file changed and later reverted inside the PR is not reviewed.

### 14.2 Prompt assembly

Each file's prompt is built in this order.

| # | Section | Content | Tag |
|---|---|---|---|
| 1 | System message | The reviewer role: a highly experienced software engineer who reviews the hunks thoroughly and suggests code to improve logic, security, performance, data races, consistency, error handling, maintainability, modularity, complexity, optimisation and best practices (DRY, SOLID, KISS). It is told not to comment on minor code style or on missing comments and documentation, and to resolve significant concerns while deliberately disregarding minor ones. | `[OSS]` |
| 2 | Tone and language | `tone_instructions` (default empty; sets the tone of reviews and chat) and `language` (an ISO language code, default `en-US`). | `[docs]` |
| 3 | PR intent | Title and description. | `[OSS]` |
| 4 | Whole-PR summary | The short summary from 13.7. | `[OSS]` |
| 5 | Team rules | The `reviews.path_instructions` entries whose `path` glob matches the file, the detected guideline files, and ast-grep rule results. | `[docs]` |
| 6 | Learnings | Stored preferences retrieved by similarity to the code under review. | `[docs]` |
| 7 | Code context | Code-graph context (definitions, call sites) and similar code from the semantic index. | `[docs]` |
| 8 | Tool findings | Linter and scanner findings on these lines, and CI results. | `[docs]` |
| 9 | Existing threads | Comment chains already on these lines, if they fit (14.3). | `[OSS]` |
| 10 | Task rules | See the list below. | `[OSS]` |
| 11 | Hunks | In the format of 14.4. | `[OSS]` |

Task rules in the predecessor's review prompt:

- The input is new hunks annotated with line numbers, plus old hunks (the replaced code).
- Hunks are incomplete code fragments.
- The task is to review the new hunks for substantive issues, using the context, and to respond with comments only where necessary.
- No general feedback, no summaries, no explanations of the changes and no praise.
- Specific, objective insights only. No broad comments about potential impact on the system, and no questioning of the intent behind the changes.

CodeRabbit has said its prompts carry roughly as much context as code. Sections 5 to 9 are that context.

### 14.3 Hunk packing `[OSS]` `[inferred]`

The predecessor's algorithm:

1. Count the tokens of the fixed part of the prompt (sections 1 to 10).
2. Walk the file's hunks in order. Add each hunk's tokens to the running total while the total stays within the request budget (the formula of 13.3, with the review model's context window). Stop at the first hunk that does not fit.
3. For each packed hunk, fetch the existing comment chains whose lines fall inside the hunk's range. Include them if they still fit. If not, leave the chains out and keep the hunk.
4. Close each hunk's section with an end marker.

Overflow: the predecessor made one review call per file. Hunks that did not fit were left out of that call and so were not reviewed; it logged how many it packed. Sending the overflow in further calls is what a hosted engine presumably does today. `[inferred]` See the correction in section 11.

### 14.4 Hunk format `[OSS]`

Four markers separate the parts: `---new_hunk---`, `---old_hunk---`, `---comment_chains---` and `---end_change_section---`.

- New hunk: each reviewable line is prefixed with its new-file line number and a colon. Surrounding context lines may be left unnumbered, which tells the model not to comment on them.
- Old hunk: the replaced code, with no line numbers.
- Comment chains: present only when existing threads fit.

Illustrative layout (the code is invented):

```text
---new_hunk---
41: export function total(items) {
42:   let sum = 0
43:   for (const item of items) sum += item.price * item.qty
44:   return sum
45: }

---old_hunk---
export function total(items) {
  return items.length
}

---comment_chains---
(text of an existing thread on these lines, if any)

---end_change_section---
```

The numbers matter because the model must return line ranges and GitHub anchors comments on new-file line numbers. Printing the numbers in the prompt means the model reads them and never has to count lines.

### 14.5 Model call `[OSS]` `[inferred]`

In the predecessor: a stronger model (the "heavy" model), low temperature (0.05 by default), retries on failure (five attempts by default, as far as I know), a per-call timeout (six minutes by default, as far as I know) and a concurrency cap. `[OSS]`

Today: a mix of OpenAI and Anthropic models, with reasoning models for this pass. Which model runs at which step is not published. `[inferred]`

### 14.6 Output contract `[OSS]` `[docs]`

The predecessor required plain text in a fixed shape:

- Each comment starts with a line range, `start-end:`. Both numbers must lie inside the same hunk. A single-line comment uses the same number twice.
- The comment body is markdown.
- Code goes in fenced blocks with the language identifier. Snippets carry no line numbers.
- A fix is a `diff` block with `+` and `-` lines. The predecessor told the model not to use `suggestion` blocks.
- The line range of a comment with a fix must exactly match the lines the fix replaces.
- A range with nothing to report gets the text `LGTM!`.
- `---` separates comments.

Illustrative response (invented):

````text
43-43:
`item.qty` can be undefined for legacy rows, which makes the sum `NaN`.
```diff
-  for (const item of items) sum += item.price * item.qty
+  for (const item of items) sum += item.price * (item.qty ?? 1)
```
---
41-42:
LGTM!
---
````

Today's findings are structured. The fields below are named as they appear in the CLI's agent output. `[docs]`

| Field | Meaning |
|---|---|
| `fileName` | The file the finding is in. |
| Line range | The start and end line of the finding. |
| Issue type | For example potential issue, refactor suggestion or nitpick. "Security" is an issue type, not a severity. |
| Severity | One of `critical`, `major`, `minor`, `trivial`, `info`, `none`. |
| Comment | The explanation shown to the reader. |
| `suggestions` | Proposed code changes. |
| `codegenInstructions` | Fix instructions written for a coding agent. When absent, the comment is the fallback. |

Structured output through function or tool calling is `[inferred]`; the token library's handling of function definitions points that way.

### 14.7 Parsing and anchoring `[OSS]`

1. Find each range line with a regular expression and collect the text up to the next `---`.
2. Strip line-number prefixes that leaked into code blocks.
3. Discard entries that say `LGTM!` (the predecessor had an option to post them).
4. Check that each range lies inside one of the file's hunks.
5. If it does not, remap the comment to the hunk with the greatest line overlap and add a note that gives the original lines.
6. Buffer the comment (file, start line, end line, body) for steps 15, 16 and 18.

---

## 5. Step 15: verification

Purpose: test a finding against the real repository before a human sees it, so a confident but wrong comment is dropped.

### 15.1 Selection `[inferred]`

Findings that depend on code outside the hunk are sent for checking. Examples:

- "this function is called elsewhere with two arguments"
- "this key is missing from the other locale files"
- "this package version does not exist"

Findings that are fully decidable from the hunk itself (a typo, an inverted condition) need no check.

### 15.2 Script generation `[output]`

The model writes a shell script to gather the missing evidence.

| Tool | Typical use |
|---|---|
| `rg` (ripgrep) | Find usages, strings and config keys across the repository. |
| `fd` | Locate files by name or pattern. |
| `ast-grep --pattern` | Structural search: function signatures, call shapes. |
| `cat`, `sed -n` | Read a file or a line range. |
| `git log` and other git queries | History of a file or a line. |
| `jq` | Read JSON: manifests, lock files, API responses. |
| Registry and advisory lookups | Check that a package version exists or that an advisory applies. |
| Web query | Library documentation, API behaviour, deprecations. |

The posted comment shows this work in a collapsed "Analysis chain", as "Script executed" entries and "Web query" entries.

### 15.3 Execution `[inferred]`

The script runs in the sandbox of step 6, against the full clone at the head SHA. Per the Google Cloud article, that sandbox is Cloud Run's microVM-based runtime, with Jailkit and cgroups separating each review's processes.

The script's output is returned to the model, presumably truncated and under a time limit. The posted comment shows the length of each output.

The sandbox matters because scripts and linters execute content that arrives in the PR. In 2025 Kudelski Security reported that a malicious `.rubocop.yml` in a PR obtained code execution on CodeRabbit's servers and exposed the app's private key, because RuboCop ran outside the sandbox. CodeRabbit moved the tools into the sandbox and rotated its secrets.

### 15.4 Loop `[output]` `[inferred]`

The model reads the output and may write a follow-up script. Several scripts often appear in one comment, which shows the loop. `[output]` The number of rounds must be bounded; the bound is not public. `[inferred]`

### 15.5 Verdict `[inferred]`

| Result of the check | What happens to the finding |
|---|---|
| Confirmed | Kept, and enriched with the evidence (for example the file paths found). |
| Partly wrong | Rewritten to match what the repository shows. |
| Refuted | Dropped. |
| Inconclusive | Downgraded, or phrased as something for the author to verify. |

Older CodeRabbit comments carried a "Verification agent" header and titles such as "Verification successful". `[output]`

### 15.6 Fix validation `[inferred]`

A proposed patch has to apply to the exact anchored line range, because step 18.14 turns it into a block that replaces those lines.

Whether a fix is also built and tested is unconfirmed:

- CodeRabbit's "agent mode" description in `coderabbitai/agentic-patterns` says one agent proposes a fix, another critiques it, and another applies it in a sandbox and runs the build and tests, with failing suggestions discarded.
- The pre-merge check documentation says custom checks do not run the test suite or the build (17.4).

Treat build and test execution during a standard review as unconfirmed.

---

## 6. Step 16: filter

Purpose: decide which verified findings are posted, where, and in what form. This step is what controls noise.

### 16.1 Dedupe within the run `[inferred]`

The same issue found in several batches or files is merged into one finding. A pattern that repeats is raised once, not once per occurrence. How similarity is computed is not public.

### 16.2 Dedupe against history `[output]` `[docs]`

Findings are compared with the bot's own existing threads on the PR. A repeat is listed under "Duplicate comments" in the review body and is not posted again. `[output]`

It recognises its own threads by the author login and by hidden markers in the comment body. The documented bot logins are `coderabbitai[bot]`, `coderabbitai` and `coderabbit[bot]`. `[docs]`

### 16.3 Learnings `[docs]`

A finding that contradicts a stored learning is suppressed. Learnings come from earlier chat replies in which someone corrected the bot or stated a convention. `knowledge_base.learnings.scope` decides whether the repository's or the organisation's learnings apply. `knowledge_base.opt_out: true` disables every knowledge-base feature that needs data retention, and opting out removes the stored data.

In Bere, `learnings.md` holds a second kind of line under a `## Look for` heading: a check for files matching a glob, often written from a valid CodeRabbit finding Bere missed (MAV-392). This step reads only the other lines; step 14.2 adds the checks whose glob matches a file of the review call.

### 16.4 Profile and severity `[docs]` `[output]`

`reviews.profile` sets how much is posted. The default is `chill`. `assertive` yields more feedback, which may be considered nitpicking. `[docs]` Under `chill` nitpicks are dropped; under `assertive` they are posted and labelled as nitpicks. `[output]`

Every surviving comment opens with a header in the form `_issue type_ | _severity_`. `[docs]` The severity is one of Critical, Major, Minor, Trivial, Info or None. `[docs]`

A team can cut volume further with instructions, which act on the review prompt of 14.2. CodeRabbit's "quiet" starter config does this with a catch-all `path_instructions` entry: comment only on issues that would block merging, limit the review to three to five items, group similar issues into one comment, and mention a repeated pattern once. `[docs]`

### 16.5 Anchor check `[platform]` `[output]`

GitHub accepts an inline review comment only on a line that is part of the diff. A finding on any other line cannot be anchored, so it goes into the review body under "Outside diff range comments".

### 16.6 Fix formatting `[platform]` `[output]` `[docs]`

- If the fix replaces exactly the anchored lines, it becomes a `suggestion` block. GitHub renders that with a commit button, and committing it replaces the anchored lines with the block's content. `[platform]`
- Otherwise it stays a `diff` block, for the author to apply by hand. `[output]`
- A collapsed prompt for coding agents is attached. Its documented titles are "Prompt to fix issue", "Prompt for Coding Agents", the transitional "Prompt for Coding Agent" and the legacy "Prompt for AI Agents". `[docs]`

### 16.7 Overflow `[output]`

Lower-value findings are not posted inline. They are collapsed under "Additional comments not posted" in the review body. The review body leads with "Actionable comments posted: n", where n counts the inline comments.

### Where each finding ends up

| Finding | Destination in step 18 |
|---|---|
| Actionable, on a diff line | Inline comment (18.14) |
| Nitpick | Posted and labelled under `assertive`, with a collapsed list in the review body; dropped under `chill` |
| On a line outside the diff | Review body, "Outside diff range comments" (18.15) |
| Repeat of an existing thread | Review body, "Duplicate comments" (18.15) |
| Lower value | Review body, "Additional comments not posted" (18.15) |
| Refuted in step 15, or against a learning | Dropped |

---

## 7. Step 17: pre-merge checks

Purpose: answer one question before code lands: does this pull request meet the team's standards? Each check is a rule with a verdict, separate from the line-by-line findings.

### 17.1 When they run `[docs]`

Whenever a pull request opens or updates, and on demand with `@coderabbitai run pre-merge checks`.

### 17.2 Built-in checks `[docs]`

| Key under `reviews.pre_merge_checks` | What it checks |
|---|---|
| `title` | The PR title. |
| `description` | The PR description. |
| `docstrings` | Docstring coverage. |
| `issue_assessment` | Alignment with the linked issue: what the issue asks for against what the diff does. |

Each has a `mode`: `off`, `warning` or `error`.

### 17.3 Custom checks `[docs]`

Custom checks are entries under `reviews.pre_merge_checks.custom_checks`. They can also be added in the web app under Settings, Pre-merge checks. Each entry has:

- `name`: a short label
- `mode`: `warning` or `error`
- `instructions`: the rule in plain language

Good instructions, as the published check packs write them, state four things: what to review, when to fail, what not to flag, and when to pass. Some also say when to return inconclusive.

```yaml
reviews:
  request_changes_workflow: true   # needed for an `error` check to block (17.6)
  pre_merge_checks:
    title:
      mode: warning
    description:
      mode: warning
    docstrings:
      mode: "off"
    issue_assessment:
      mode: warning
    custom_checks:
      - name: "Query parameterisation"
        mode: warning
        instructions: >-
          Review all new or modified database query construction. Fail if a
          query is built by concatenating or interpolating untrusted input
          into the query text. Do not flag queries composed from fixed,
          code-defined fragments. Pass when no untrusted value can alter the
          query structure.
```

Advice from the pack README: pick only the checks that match your policies; adapt their paths, terminology and exceptions to the repository; add them to the existing config without replacing unrelated settings; start a new check in `warning` and promote it to `error` only once it is reliable for that repository.

### 17.4 Evaluation `[docs]`

Each check inspects a secure, read-only workspace. It does not:

- run the test suite or the build
- inspect generated build artefacts
- verify reviewer approvals
- post inline review comments

Those jobs stay with CI, branch protection and the normal review instructions.

### 17.5 Verdict `[docs]`

Each check reports pass, failure or inconclusive, with an explanation. Inconclusive is for evidence that cannot be established from the pull request. One published dependency check, for example, tells the model to return inconclusive when the version or the affected range cannot be determined.

### 17.6 Enforcement `[docs]`

- `warning` informs and never blocks.
- `error` blocks a merge only when `reviews.request_changes_workflow` is on.

### 17.7 Dry run `[docs]`

A check can be tested on a PR before it is saved:

```text
@coderabbitai evaluate custom pre-merge check --name <name> --instructions <instructions> --mode warning
```

---

## 8. Step 18: post to the pull request

Purpose: write the results onto the PR. This is a sequence of separate API writes, made with the installation token from step 5. They appear as the bot user (`coderabbitai[bot]`). The order of the calls is `[inferred]`; section 9 lists it.

Platform constraints that shape this step `[platform]`:

- An inline comment must sit on a line that is part of the diff.
- A `suggestion` block replaces exactly the lines its comment is anchored to.
- A comment body is limited to 65,536 characters, which is one reason long sections are collapsed or truncated.
- All comments submitted in one review produce one notification.

### Opening signals, sent when the job starts

#### 18.1 Commit status pending `[docs]` `[platform]`

With `reviews.commit_status: true` (the default) it sets the commit status to pending while the review is in progress. `[docs]` The status is named CodeRabbit and sits on the head SHA, so it appears in the PR's checks list. `[output]` A commit status belongs to one SHA and has a state (`pending`, `success`, `failure` or `error`), a context name and a description. `[platform]`

#### 18.2 In-progress comment `[output]` `[docs]`

It creates its single top-level PR comment straight away, as a placeholder. The placeholder says the changes are being processed, asks the reader to come back in a few minutes, and lists the commit range and the files selected. `[output]` The agent integration detects a review in progress by looking for the text "Come back again in a few minutes" in a CodeRabbit comment or review body. `[docs]` `reviews.in_progress_fortune` adds a fortune line while you wait. `[docs]`

### PR description and title

#### 18.3 Summary placement `[docs]`

With `reviews.high_level_summary: true` (the default) it edits the PR description. If the description contains the placeholder `@coderabbitai summary` (`reviews.high_level_summary_placeholder`), the summary replaces it. Otherwise the summary is appended.

#### 18.4 Idempotent block `[output]` `[OSS]`

The summary sits between a pair of hidden HTML comment markers. A later run replaces only the text between the markers and leaves the author's own description alone. The predecessor did the same with its release notes.

#### 18.5 Summary shape `[docs]`

`reviews.high_level_summary_instructions` sets the content, for example "a brief description of the changes in 50 words or less". `reviews.high_level_summary_in_walkthrough` (default false) also includes the summary in the walkthrough comment.

#### 18.6 Auto title `[docs]`

If the PR title contains the keyword `@coderabbitai` (`reviews.auto_title_placeholder`), it generates a title. `reviews.auto_title_instructions` (default empty) guides the wording.

### Walkthrough comment

#### 18.7 One comment, edited in place `[output]` `[OSS]`

The placeholder from 18.2 is overwritten with the final content. Every later run edits the same comment, so the PR has one walkthrough that is always current. It finds the comment by a hidden marker in the body that identifies it as the auto-generated summary comment.

#### 18.8 Sections and their switches `[docs]`

| Section | Content | Switch under `reviews` (default) |
|---|---|---|
| Walkthrough | A paragraph on the overall change. | Always on; `collapse_walkthrough` (false) folds it |
| Changes | A table of file groups and the summary of each. | `changed_files_summary` (true) |
| Sequence diagrams | Mermaid diagrams of the changed flows. GitHub renders Mermaid natively. | `sequence_diagrams` (true) |
| Effort estimate | A 1 to 5 score with a label, and the minutes a human review should take. | `estimate_code_review_effort` |
| Linked-issue assessment | A table of objective, addressed or not, and explanation, plus any out-of-scope changes. | `assess_linked_issues` (true) |
| Possibly related issues | Issues that look related. | `related_issues` (true) |
| Possibly related PRs | Pull requests that look related. | `related_prs` (true) |
| Suggested labels | Labels that fit the change. | `suggested_labels` (true) |
| Suggested reviewers | People who fit the change. | `suggested_reviewers` (true) |
| Poem | A short poem about the change. | `poem` (true) |

#### 18.9 Pre-merge results `[output]`

The verdicts from step 17 go into this comment as a failed table and a passed table. Each row has the check name, the status, the explanation and, for a failure, the resolution.

#### 18.10 Action checkboxes `[output]` `[docs]`

Finishing touches appear as checkboxes, for example "generate docstrings" and "generate unit tests". Ticking one edits the comment. GitHub then sends a comment-edited webhook, and CodeRabbit acts on it. Each checkbox carries a hidden identifier. `[output]`

The switches are `reviews.finishing_touches.docstrings.enabled` (default true) and `reviews.finishing_touches.unit_tests.enabled`. Custom finishing touches can be defined under `reviews.finishing_touches.custom`, each with a `name` and `instructions`. `[docs]`

#### 18.11 Hidden state `[output]` `[OSS]`

The comment ends with an encoded "internal state" block inside HTML comments. It carries what the next run needs, such as the commits already reviewed. The predecessor stored the reviewed commit IDs in the same comment, also as hidden HTML comments. Keeping the state on the PR means an incremental run (step 19) can find its starting point from the PR itself.

### The review with inline comments

#### 18.12 One atomic review `[platform]` `[OSS]`

All inline comments go in a single "create review" call tied to the head `commit_id`. The reader gets one notification, not one per comment. `[platform]` The predecessor first deleted any leftover pending review, created a pending review, added the comments and then submitted it. `[OSS]`

#### 18.13 Anchoring fields `[platform]`

| Field | Meaning |
|---|---|
| `commit_id` | The head SHA that was reviewed. |
| `path` | The file. |
| `line` | The last line of the range, as a new-file line number. |
| `side` | `RIGHT` for the new version of the file. |
| `start_line` | The first line, for a multi-line comment. |
| `start_side` | The side of the first line. |
| `body` | The comment text of 18.14. |

GitHub rejects a comment whose line is not part of the diff. That is why step 16.5 moved those findings out.

#### 18.14 Inline comment layout

Each comment is built in this order:

1. A header of issue type and severity, in the form `_type_ | _severity_`. `[docs]`
2. A bold one-line title, then the explanation. `[output]`
3. A collapsed analysis chain with the scripts and web queries of step 15. `[output]`
4. The fix: a `suggestion` block, which GitHub turns into a commit button that replaces exactly the anchored lines, or a `diff` block. `[platform]` `[output]` A committable suggestion comes with a caution to check that it replaces the highlighted code correctly before committing. `[output]`
5. A collapsed prompt for coding agents, titled "Prompt for Coding Agents" or "Prompt to fix issue". `[docs]`
6. Hidden markers that identify the comment as CodeRabbit's. `[output]`

Bere escapes what it copies (MAV-526). In every comment, review, reply and description it writes, text from the PR or a
model goes through `escape_markup`, and code it fences itself through `fenced`:

- In prose, `<` becomes `&lt;`, which GitHub shows as `<`. No tag or HTML comment in that text takes effect.
- In a code span or a fence, GitHub shows `&lt;` as it is, so `<Button>` stays `<Button>`. Only a `<` that starts a Bere
  marker changes there, because the next run looks for markers in the raw text, where code is no different.
- Where the two could disagree about what is code, all of that text counts as prose: a code span over two lines, a fence
  inside a list or a quote, a backtick in a link's address. Some code then shows `&lt;`.
- A `suggestion` keeps its code exactly, since one click commits it. Code that holds a Bere marker is a `diff` block
  instead. A fence is longer than any run of backticks inside it.

Illustrative skeleton (invented content; the exact wording on a live PR differs):

````markdown
_Potential issue_ | _Major_

**Guard against a missing quantity**

`item.qty` can be undefined for legacy rows, which makes the sum `NaN`.

<details>
<summary>Analysis chain</summary>

Script executed:
rg -n "qty" src/orders

(output of the script)
</details>

```suggestion
  for (const item of items) sum += item.price * (item.qty ?? 1)
```

<details>
<summary>Prompt for Coding Agents</summary>

In src/orders/total.js around line 43, default a missing `qty` to 1 before multiplying.
</details>

<!-- hidden markers that identify the comment as CodeRabbit's -->
````

#### 18.15 Review body `[output]`

The body leads with "Actionable comments posted: n". Below are collapsed lists for:

- nitpick comments
- outside diff range comments (16.5)
- duplicate comments (16.2)
- additional comments not posted (16.7)

It also holds one combined prompt that covers all the review comments, for handing the whole review to a coding agent.

#### 18.16 Review details `[docs]` `[output]`

With `reviews.review_status: true` (the default) it posts review details on each review. `[docs]` The collapsed section lists `[output]`:

- the configuration source (the repository's `.coderabbit.yaml` or the web settings), the profile and the plan
- the commit range that was reviewed
- files selected for processing
- files ignored due to path filters
- files with no reviewable changes
- files skipped as similar to previous changes (13.4)
- the additional context used, such as learnings and path instructions

This section is the audit trail of the run: it shows what the review did and did not look at.

#### 18.17 Review event `[docs]` `[platform]`

A review is submitted with one of three events: comment, request changes or approve. `[platform]`

- Default (`reviews.request_changes_workflow: false`): a plain comment review.
- With `reviews.request_changes_workflow: true`: it requests changes while its comments are open and approves once they are resolved. On GitLab all discussions must be resolved. `[docs]`

**Bere's second opinion.** Bere also decides here whether to ask CodeRabbit to review (`second_opinion`): the merge risk is High, a major finding couldn't be verified, a reply on a blocking thread couldn't be judged, or the PR changes CI, scripts or Python tooling. Since MAV-392 a due reason is weighed by CodeRabbit's yield, read from `references/coderabbit-ledger.jsonl` at the base commit:

- For each reason and each file group it covers (`tooling` covers only the groups with a file in `second_opinion_paths`), take the last `window` (10) reviews the ledger records as asked for that reason in that group (one per head CodeRabbit reviewed, with the groups of that head's diff, so a file pushed after the last review counts for none), and count the valid CodeRabbit findings in that group that no Bere finding overlapped (same file, overlapping lines, same kind, with a bug and a potential issue counted as one kind).
- Ask when any group has fewer than 10 recorded reviews or a finding Bere missed. Skip when every group has 10 and none, unless the PR number is divisible by `sample` (5), which asks anyway to notice drift.
- Always ask for a High merge risk, an open security finding, or a file under `always_paths` (`.github/workflows/**`). The last two are reasons of their own (`security`, `always_path`), so they ask even when no other reason holds.
- The merge-risk block names the yield that decided: why it asked, or "No second opinion for: <reason>" with the yield and a hidden `bere:second-opinion-skip:<reason>:<group>` mark that `lessons --coderabbit` reads back to count the quota saved.

#### 18.18 Merge effect `[platform]`

A "changes requested" review blocks merging only where branch protection requires reviews. Without that rule it is advisory. The CodeRabbit commit status can also be made a required status check.

#### 18.19 Failure fallback `[OSS]`

If the batch call is rejected, the predecessor posted the comments one by one and skipped any that failed. One bad anchor then costs one comment, not the whole review.

### Closing actions

#### 18.20 Labels and reviewers `[docs]`

- `reviews.auto_apply_labels` (default false) applies the suggested labels to the PR.
- `reviews.labeling_instructions` (default empty) is a list of `label` and `instructions` pairs. When it is set, only those labels are considered, and earlier PRs still inform the choice. When it is empty, suggestions rest on earlier PRs alone.
- `reviews.auto_assign_reviewers` (default false) assigns the suggested reviewers.

#### 18.21 Final status `[docs]`

The commit status moves to success when the review is complete. With `reviews.fail_commit_status: true` (default false) it is set to failure when the PR cannot be reviewed for any reason.

#### 18.22 Skipped and aborted runs `[docs]` `[output]`

- When a review is skipped, `reviews.review_status` makes it post the reason, for example a draft, a base branch that is not reviewed, or a rate limit.
- A skip for "no reviewable files after the filters" (for example after the base branch was merged into the PR) also sets the required `bere` status to `success` with "Review skipped: <reason>" when `commit_status` is on, so the check appears on the head commit (MAV-338). When the PR changes `pnpm-lock.yaml`, the status and the comment give the lockfile gate's result instead (MAV-546), and so does an outside PR that changes a workflow with the workflow gate's (MAV-512). A draft, an ignored title, author or label, `@bere ignore`, too many files and no new commits post no status.
- With `reviews.abort_on_close: true` (the default) a review in progress is aborted when the PR is closed or merged, so nothing more is posted.

#### 18.23 Other surfaces `[docs]`

GitLab, Azure DevOps and Bitbucket get the same content through their own comment and approval APIs.

The CLI posts nothing to a PR. `coderabbit review --agent` streams NDJSON events:

- findings, each with its severity and the fields of 14.6
- heartbeat events, which show liveness and not completion
- a completion event with a status; a status of `review_skipped` with zero findings means no review ran, not that the code is clean
- `action_required` with `status: "awaiting_confirmation"` when a paid continuation needs confirming

`coderabbit pullrequest <number-or-url> --show-prompts --agent` returns the combined PR prompt of 18.15 as a `type: prompt` event.

### GitHub REST calls behind step 18 `[platform]`

| Action | Call |
|---|---|
| Set a commit status (18.1, 18.21) | `POST /repos/{owner}/{repo}/statuses/{sha}` |
| Edit the PR title and description (18.3 to 18.6) | `PATCH /repos/{owner}/{repo}/pulls/{pull_number}` |
| Create the top-level comment (18.2) | `POST /repos/{owner}/{repo}/issues/{issue_number}/comments` |
| Edit it in place (18.7) | `PATCH /repos/{owner}/{repo}/issues/comments/{comment_id}` |
| Create the review with inline comments (18.12) | `POST /repos/{owner}/{repo}/pulls/{pull_number}/reviews` |
| Add labels (18.20) | `POST /repos/{owner}/{repo}/issues/{issue_number}/labels` |
| Request reviewers (18.20) | `POST /repos/{owner}/{repo}/pulls/{pull_number}/requested_reviewers` |

These are the REST calls that do each job. Whether CodeRabbit uses them or the GraphQL equivalents is not public. `[inferred]`

---

## 9. Order of operations at a glance

`[inferred]`

1. Set the commit status to pending (18.1).
2. Create the placeholder comment (18.2).
3. Run steps 13 to 17.
4. Edit the PR title and description (18.3 to 18.6).
5. Overwrite the placeholder with the walkthrough (18.7 to 18.11).
6. Submit the review with its inline comments (18.12 to 18.19).
7. Apply labels and request reviewers (18.20).
8. Set the final commit status (18.21).

The predecessor's order was: post an in-progress status comment, summarise, write the release notes into the description, submit the review, then update the summary comment with the reviewed commit IDs. `[OSS]`

---

## 10. Config reference for steps 13 to 18

Defaults come from the commented default config in `coderabbitai/awesome-coderabbit`. "Not verified" means the key is used in CodeRabbit's starter configs or check packs but is absent from that file.

| Key | Default | Effect | Sub-step |
|---|---|---|---|
| `language` | `en-US` | Language of reviews. | 14.2 |
| `tone_instructions` | empty | Tone of reviews and chat. | 14.2 |
| `reviews.profile` | `chill` | `assertive` yields more feedback, which may be considered nitpicking. | 16.4 |
| `reviews.request_changes_workflow` | false | Approve once CodeRabbit's comments are resolved; needed for an `error` check to block. | 17.6, 18.17 |
| `reviews.high_level_summary` | true | Summary in the PR description. | 13.6, 18.3 |
| `reviews.high_level_summary_placeholder` | `@coderabbitai summary` | Placeholder that the summary replaces. | 18.3 |
| `reviews.high_level_summary_instructions` | not verified | Custom wording for the summary. | 13.6, 18.5 |
| `reviews.high_level_summary_in_walkthrough` | false | Include the summary in the walkthrough comment. | 18.5 |
| `reviews.auto_title_placeholder` | `@coderabbitai` | Keyword in the title that triggers a generated title. | 18.6 |
| `reviews.auto_title_instructions` | empty | Custom wording for the title. | 18.6 |
| `reviews.review_status` | true | Post review details on each review, and a status when a review is skipped. | 18.16, 18.22 |
| `reviews.commit_status` | true | Pending while in progress, success when complete. | 18.1, 18.21 |
| `reviews.fail_commit_status` | false | Failure when the PR cannot be reviewed. | 18.21 |
| `reviews.collapse_walkthrough` | false | Walkthrough in a collapsible section. | 18.8 |
| `reviews.changed_files_summary` | true | Changes table. | 13.6, 18.8 |
| `reviews.sequence_diagrams` | true | Sequence diagrams. | 13.6, 18.8 |
| `reviews.estimate_code_review_effort` | not verified | Effort estimate. | 13.6, 18.8 |
| `reviews.assess_linked_issues` | true | Linked-issue assessment. | 13.6, 18.8 |
| `reviews.related_issues` | true | Possibly related issues. | 13.6, 18.8 |
| `reviews.related_prs` | true | Possibly related PRs. | 13.6, 18.8 |
| `reviews.suggested_labels` | true | Suggested labels. | 13.6, 18.8 |
| `reviews.auto_apply_labels` | false | Apply the suggested labels. | 18.20 |
| `reviews.labeling_instructions` | empty list | `label` and `instructions` pairs that restrict the labels considered. | 18.20 |
| `reviews.suggested_reviewers` | true | Suggested reviewers. | 13.6, 18.8 |
| `reviews.auto_assign_reviewers` | false | Assign the suggested reviewers. | 18.20 |
| `reviews.poem` | true | Poem in the walkthrough. | 13.6, 18.8 |
| `reviews.in_progress_fortune` | not verified | Fortune line in the in-progress comment. | 18.2 |
| `reviews.path_instructions` | empty list | Extra review guidance per path glob. | 14.2, 16.4 |
| `reviews.path_filters` | empty list | Include and exclude globs; also applied to sparse checkout. | Inputs |
| `reviews.abort_on_close` | true | Abort a review in progress when the PR is closed or merged. | 18.22 |
| `reviews.auto_review.auto_incremental_review` | true | Review each push incrementally. | Inputs |
| `reviews.pre_merge_checks.title.mode` | not verified | `off`, `warning` or `error`. | 17.2 |
| `reviews.pre_merge_checks.description.mode` | not verified | `off`, `warning` or `error`. | 17.2 |
| `reviews.pre_merge_checks.docstrings.mode` | not verified | `off`, `warning` or `error`. | 17.2 |
| `reviews.pre_merge_checks.issue_assessment.mode` | not verified | `off`, `warning` or `error`. | 17.2 |
| `reviews.pre_merge_checks.custom_checks` | none | List of `name`, `mode`, `instructions`. | 17.3 |
| `reviews.finishing_touches.docstrings.enabled` | true | Offer docstring generation. | 18.10 |
| `reviews.finishing_touches.unit_tests.enabled` | not verified | Offer unit-test generation. | 18.10 |
| `reviews.finishing_touches.custom` | not verified | Custom finishing touches, each with `name` and `instructions`. | 18.10 |
| `reviews.tools.github-checks.enabled` | true | Read CI check results. | Inputs |
| `reviews.tools.github-checks.timeout_ms` | 90000 | Wait for checks to conclude; 0 to 300000. | Inputs |
| `knowledge_base.learnings.scope` | `auto` | `local`, `global` or `auto`. | 14.2, 16.3 |
| `knowledge_base.web_search.enabled` | true | Web queries during verification. | 15.2 |
| `knowledge_base.opt_out` | false | Disable knowledge-base features that need data retention. | 16.3 |

---

## 11. Open points and one correction

### Correction to the conversation

An earlier message described 14.3 as "overflow goes into further calls" and tagged it `[OSS]`. That was wrong for the predecessor. It made one review call per file and left out the hunks that did not fit. This document states the predecessor's behaviour in 14.3 and marks further calls as `[inferred]` for today's engine.

### Open points

- Whether a standard review builds the project or runs its tests (15.6).
- The exact prompts and the model used at each step of today's engine (14.5).
- How the similar-change skip decides that two changes are similar (13.4).
- How today's engine handles hunks that do not fit one call (14.3).
- The bounds on verification: number of rounds, time limit, output truncation (15.3, 15.4).
- How duplicates are detected, within a run and against history (16.1, 16.2).
- The exact strings of the hidden markers and of the section titles in 18.9, 18.15 and 18.16.
- The order of the API calls in step 18, and REST against GraphQL (section 9).
- The defaults marked "not verified" in section 10.
