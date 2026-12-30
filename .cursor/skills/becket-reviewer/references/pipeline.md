# The pipeline: stages, steps and order

Contents
1. The eight stages
2. All 63 steps
3. Calls that are merged
4. When a step costs nothing
5. What differs from the reference

---

## 1. The eight stages

`next` works through the stages in this order. In a stage, the script steps run first, in the order shown. Then every model task of the stage is handed over at once, to run in parallel.

| # | Stage | Script steps, in order | Model tasks |
|---|---|---|---|
| 1 | open | 18.22 (gate), 18.1, 18.2 | — |
| 2 | summarise | 13.3, 13.4, 13.2 (pre) | 13.1 |
| 3 | group | 13.2 (parse) | 13.5 |
| 4 | brief | — | 13.7, rules digest |
| 5 | review | 20.1, 14.1, 14.4, 14.3, 14.2, 17.1, 17.3, 20.3, 19.1 | 13.6, 14.5, 17.2, 17.4, 18.6, 19.2 |
| 6 | verify | 14.6, 14.7, 20.2, 15.1 | 15.2 + 15.5 |
| 7 | learn | 15.5 (apply), 15.6, 16.1, 16.2 | 16.3 |
| 8 | post | 16.4, 16.5, 16.6, 16.7, 17.5, 17.6, 18.22 (abort), 18.5, 18.4, 18.3, 18.6 (apply), 18.8, 18.9, 18.10, 18.13, 18.14, 18.15, 19.3, 18.11, 18.16, 18.17, 18.18, 18.7, 18.12, 18.19, 18.20, 18.21, 18.23 | — |

Step numbers follow the reference description. The order of execution does not always: the budget guard (13.3) runs before the summaries (13.1); hunks are formatted (14.4), then packed (14.3), then assembled into prompts (14.2); and the opening signals of pass 18 run first.

A step shown with a phase runs twice: 13.2 before and after the summaries, 18.22 at the start and before posting, 18.6 as a model task and then as a write.

---

## 2. All 63 steps

Each step's instructions are in `steps/<step>.md`. What every step shares (the rules, the done-check and
model-and-effort rules, the return block) is in `steps/00-shared-rules.md`, which every brief names first.

| Step | Skill | Runs as | Stage | Reads | Writes |
|---|---|---|---|---|---|
| 13.1 Per-file summary | `becket-reviewer-13-1-file-summary` | model | summarise | the patch files named in the brief (`patches/<file id>.patch`); the PR title and description in the brief | `summaries/<file id>.md`, one file per patch |
| 13.2 Triage verdict | `becket-reviewer-13-2-triage-verdict` | script | summarise, then group | `files.json`, `hunks.json`, `summaries/*.md`, `context/look-for.json` | `summaries/<file id>.md` for rule-approved files, `triage.json`, cleaned summaries |
| 13.3 Budget guard | `becket-reviewer-13-3-budget-guard` | script | summarise | `files.json`, the `budgets` block of `config.json` | `files.json` (skip reasons), `budget.json` |
| 13.4 Similar-change skip | `becket-reviewer-13-4-similar-change-skip` | script | summarise | `files.json`, `hunks.json` | `files.json` (skip reasons), `similar.json` |
| 13.5 Changeset grouping | `becket-reviewer-13-5-changeset-grouping` | mixed | group | `summaries-all.md` (path, then summary, entries separated by `---`) | `changesets.md`, in the same format |
| 13.6 PR-level artefacts | `becket-reviewer-13-6-pr-artefacts` | mixed | review | `changesets.md`, `short-summary.md`, the switches in `config.json` | `artefacts/walkthrough.md`, `artefacts/pr-summary.md`, `artefacts/changes-table.md`, `artefacts/effort.json`, and when switched on `artefacts/diagrams.md` and `artefacts/labels.json` |
| 13.7 Short summary for the reviewer | `becket-reviewer-13-7-short-summary` | mixed | brief | `changesets.md` | `short-summary.md` |
| 14.1 Work list | `becket-reviewer-14-1-work-list` | script | review | `files.json`, `triage.json` | `worklist.json` |
| 14.2 Prompt assembly | `becket-reviewer-14-2-prompt-assembly` | script | review | `batches.json`, `formatted.json`, `short-summary.md`, `context/rules.md` or `context/rules-src.md`, `context/learnings.md`, `context/look-for.json`, `context/checks.json`, `config.json`, `pr.json` | `prompts/<batch id>.md` and its `.system.md` and `.user.md` split, token counts in `batches.json` |
| 14.3 Hunk packing | `becket-reviewer-14-3-hunk-packing` | script | review | `worklist.json`, `formatted.json`, `files.json`, `context/threads.json`, `budget.json` | `batches.json` |
| 14.4 Hunk format | `becket-reviewer-14-4-hunk-format` | script | review | `hunks.json`, `worklist.json` | `formatted.json` |
| 14.5 Review model call | `becket-reviewer-14-5-model-call` | model | review | one `prompts/<batch id>.md`: rules, context, output contract and hunks | `raw/<batch id>.txt` |
| 14.6 Output contract | `becket-reviewer-14-6-output-contract` | script | verify | `raw/<batch id>.txt`, `batches.json` | nothing; it reports what breaks the contract |
| 14.7 Parsing and anchoring | `becket-reviewer-14-7-parse-and-anchor` | script | verify | `raw/*.txt`, `hunks.json`, `files.json` | `findings.json` |
| 15.1 Verification selection | `becket-reviewer-15-1-verification-selection` | script | verify | `findings.json`, `pr.json`, the `verify` block of `config.json` | `verify-plan.json` |
| 15.2 Verification script generation | `becket-reviewer-15-2-script-generation` | model | verify | the findings and their claims in the brief | `verify/<finding id>/script-<round>.sh` |
| 15.3 Sandboxed execution | `becket-reviewer-15-3-sandboxed-execution` | script | verify | `verify/<finding id>/script-<round>.sh`, the `verify` block of `config.json` | `verify/<finding id>/output-<round>.txt`, `ran-<round>.sh` |
| 15.4 Verification loop | `becket-reviewer-15-4-verification-loop` | script | verify | `verify/<finding id>/output-*.txt`, `verify.max_rounds` in `config.json` | nothing; it reports the rounds used and left |
| 15.5 Verification verdict | `becket-reviewer-15-5-verdict` | model | verify, then learn | `verify/<finding id>/output-<round>.txt`, the finding in the brief | `verify/<finding id>/verdict.json` |
| 15.6 Fix validation | `becket-reviewer-15-6-fix-validation` | script | learn | `findings.json`, `hunks.json` | `findings.json` (each fix marked as exact or not) |
| 16.1 Dedupe within the run | `becket-reviewer-16-1-dedupe-within-run` | script | learn | `findings.json` | `findings.json` (repeats marked as merged) |
| 16.2 Dedupe against history | `becket-reviewer-16-2-dedupe-against-history` | script | learn | `findings.json`, `context/threads.json`, the fingerprints in the stored state | `findings.json` (duplicates marked) |
| 16.3 Learnings filter | `becket-reviewer-16-3-learnings-filter` | mixed | learn | `context/learnings.md`, `findings-titles.md` (one finding per line: id, path, type, severity, title) | `learnings-suppress.json` |
| 16.4 Profile and severity | `becket-reviewer-16-4-profile-and-severity` | script | post | `findings.json`, `learnings-suppress.json`, `profile` in `config.json` | `findings.json` (dropped findings marked, headers set) |
| 16.5 Anchor check | `becket-reviewer-16-5-anchor-check` | script | post | `findings.json`, `hunks.json` | `findings.json` (each finding marked inline or not) |
| 16.6 Fix formatting | `becket-reviewer-16-6-fix-formatting` | script | post | `findings.json` | `findings.json` (fix block and agent prompt per finding) |
| 16.7 Overflow | `becket-reviewer-16-7-overflow` | script | post | `findings.json`, `max_inline_comments` in `config.json` | `filtered.json` |
| 17.1 Check scheduling | `becket-reviewer-17-1-check-scheduling` | script | review | `pre_merge_checks` in `config.json` | `checks-plan.json` |
| 17.2 Built-in checks | `becket-reviewer-17-2-builtin-checks` | mixed | review | `pr.json` (title and body), `short-summary.md`, `changesets.md`, `context/issues.json`, `hunks.json` | `checks/title.json`, `checks/description.json`, `checks/issue_assessment.json`, `artefacts/issue-assessment.md` |
| 17.3 Custom checks | `becket-reviewer-17-3-custom-checks` | script | review | `pre_merge_checks.custom_checks` in `config.json` | `custom-checks.json` |
| 17.4 Check evaluation | `becket-reviewer-17-4-check-evaluation` | model | review | `pr.diff`, `short-summary.md`, the checks in the brief; files of the checkout when the check needs them | `checks/custom-<check>.json`, one per check |
| 17.5 Check verdict | `becket-reviewer-17-5-check-verdict` | script | post | `checks/*.json`, `checks-plan.json`, `custom-checks.json` | `checks.json` |
| 17.6 Check enforcement | `becket-reviewer-17-6-check-enforcement` | script | post | `checks.json`, `request_changes_workflow` in `config.json` | `enforcement.json` |
| 17.7 Check dry run | `becket-reviewer-17-7-check-dry-run` | model | on demand | `pr.diff`, `short-summary.md` if it exists, the check in the brief | `checks/dryrun-<check>.json` |
| 18.1 Commit status pending | `becket-reviewer-18-1-commit-status-pending` | script | open | `pr.json`, `commit_status` and `status_context` in `config.json` | `out/status-pending.json` |
| 18.2 In-progress comment | `becket-reviewer-18-2-in-progress-comment` | script | open | `pr.json` | `out/placeholder.md` |
| 18.3 Summary placement | `becket-reviewer-18-3-summary-placement` | script | post | `out/summary-wrapped.md`, the PR body in `pr.json`, `high_level_summary_placeholder` | `out/description.md` |
| 18.4 Idempotent block | `becket-reviewer-18-4-idempotent-block` | script | post | `out/summary-block.md` | `out/summary-wrapped.md` |
| 18.5 Summary shape | `becket-reviewer-18-5-summary-shape` | script | post | `artefacts/pr-summary.md`, `high_level_summary` and `high_level_summary_in_walkthrough` | `out/summary-block.md` |
| 18.6 Auto title | `becket-reviewer-18-6-auto-title` | mixed | review, then post | `short-summary.md`, the title in `pr.json`, `auto_title_placeholder`, `auto_title_instructions` | `artefacts/title.txt`, `out/title.json` |
| 18.7 One comment, edited in place | `becket-reviewer-18-7-walkthrough-comment` | script | post | `out/walkthrough-sections.md`, `out/walkthrough-checks.md`, `out/walkthrough-actions.md`, `out/walkthrough-state.md` | `out/walkthrough.md` |
| 18.8 Sections and switches | `becket-reviewer-18-8-walkthrough-sections` | script | post | `artefacts/*`, the switches in `config.json` | `out/walkthrough-sections.md`, `out/reviewers.json` |
| 18.9 Pre-merge results | `becket-reviewer-18-9-pre-merge-results` | script | post | `checks.json` | `out/walkthrough-checks.md` |
| 18.10 Action checkboxes | `becket-reviewer-18-10-action-checkboxes` | script | post | `finishing_touches` in `config.json`, `requested_actions` in `pr.json` | `out/walkthrough-actions.md` |
| 18.11 Hidden state | `becket-reviewer-18-11-hidden-state` | script | post | `pr.json`, `filtered.json`, `followup/summary.json`, the stored state of the last run | `out/walkthrough-state.md`, `last-run.json` |
| 18.12 One atomic review | `becket-reviewer-18-12-atomic-review` | script | post | `out/anchors.json`, `out/comments/*.md`, `out/review-body.md`, `out/review-details.md`, `out/review-event.json` | `out/review.json` |
| 18.13 Anchoring fields | `becket-reviewer-18-13-anchoring-fields` | script | post | `findings.json`, `filtered.json` | `out/anchors.json` |
| 18.14 Inline comment layout | `becket-reviewer-18-14-inline-comment-layout` | script | post | `findings.json` | `out/comments/<finding id>.md` |
| 18.15 Review body | `becket-reviewer-18-15-review-body` | script | post | `filtered.json`, `findings.json` | `out/review-body.md` |
| 18.16 Review details | `becket-reviewer-18-16-review-details` | script | post | `files.json`, `triage.json`, `verify-plan.json`, `config.json`, the usage log | `out/review-details.md` |
| 18.17 Review event | `becket-reviewer-18-17-review-event` | script | post | `filtered.json`, `enforcement.json`, `context/coderabbit-ledger.jsonl`, `request_changes_workflow`, the author and the signed-in user in `pr.json` | `out/review-event.json`, `out/merge-risk.json` and `.md` (with the second-opinion yield) |
| 18.18 Merge effect | `becket-reviewer-18-18-merge-effect` | script | post | branch protection of the base branch, through the GitHub CLI | `out/merge-effect.json` |
| 18.19 Failure fallback | `becket-reviewer-18-19-failure-fallback` | script | post | `out/review.json` | `out/fallback-*.json` |
| 18.20 Labels and reviewers | `becket-reviewer-18-20-labels-and-reviewers` | script | post | `artefacts/labels.json`, `out/reviewers.json`, `auto_apply_labels`, `labeling_instructions`, `auto_assign_reviewers` | `out/apply-labels.json`, `out/request-reviewers.json` |
| 18.21 Final status | `becket-reviewer-18-21-final-status` | script | post | `filtered.json`, `enforcement.json`, `out/dismissal-*.json`, `credited` in `pr.json`, `followup/summary.json`, `commit_status`, `fail_commit_status` | `out/status-final.json`; sends 18.17's dismissals after the walkthrough |
| 18.22 Skipped and aborted runs | `becket-reviewer-18-22-skipped-and-aborted-runs` | script | open, then post | `pr.json` (skip reason), `review_status`, `abort_on_close` | `out/skip.md` |
| 18.23 Other surfaces | `becket-reviewer-18-23-other-surfaces` | script | post | `findings.json`, `filtered.json` | `out/findings.ndjson` |
| 19.1 Follow-up selection | `becket-reviewer-19-1-follow-up-selection` | script | review | `context/review-threads.json`, `files.json`, `hunks.json`, files of the checkout | `followup/candidates.json`, `followup/input.md` |
| 19.2 Follow-up verdict | `becket-reviewer-19-2-follow-up-verdict` | model | review | `followup/input.md`: one section per earlier comment, with the changes since and the current code | `followup/verdicts-<n>.json` |
| 19.3 Follow-up actions | `becket-reviewer-19-3-follow-up-actions` | script | post | `followup/candidates.json`, `followup/verdicts-*.json`, `follow_up` in `config.json` | `followup/summary.json`, `out/followup.json` |
| 20.1 Becket guides check | `becket-reviewer-20-1-guides-check` | script | review | the checkout at the reviewed commit, `guides_check` in `config.json`, `files.json`, `hunks.json` | `guides.json` |
| 20.2 Guides findings | `becket-reviewer-20-2-guides-findings` | script | verify | `guides.json`, `findings.json`, `guides_check.inline` | `findings.json` (checker findings added as inline candidates) |
| 20.3 Becket shipping checks | `becket-reviewer-20-3-becket-checks` | script | review | `files.json`, `hunks.json`, `pr.json`, the checkout (`packages/react/package.json`, component tests), `becket_checks` in `config.json` | `checks/becket-<key>.json`, `checks-plan.json` |

---

## 3. Calls that are merged

- **13.1 with 13.2.** One call writes each summary and its triage line. The script of 13.2 reads the line. The criteria of 13.2 travel in the brief of 13.1.
- **14.5 with 14.6.** The output contract of 14.6 is part of every review prompt. The script of 14.6 checks the output.
- **15.2 to 15.5.** One verification task handles up to six findings: it writes a script (15.2), runs it through the toolkit (15.3), may use one more round (15.4), and writes the verdict (15.5). It loads the skills of 15.2 and 15.5.
- **Script steps of a stage** run in one `next` call.
- **Small files** share one summary call and one review call. Up to four custom checks share one call.

---

## 4. When a step costs nothing

| Step | No model call when |
|---|---|
| 13.1 | every file was approved by rule (rename, formatting or comments only) |
| 13.5 | the review has ten files or fewer |
| 13.6 | one or two files, and no diagram or labels are wanted |
| 13.7 | the changesets total 350 words or fewer |
| 14.5 | every file was approved at triage |
| 15.2, 15.5 | no finding carries a claim to check, there is no checkout at the head, or verification is off |
| 16.3 | there is no learnings file, or there are no findings |
| 17.2 | no built-in check is on |
| 17.4 | no custom check is on |
| 19.2 | this reviewer has no open comment, or every open comment sits on unchanged code |
| 17.7 | always, unless asked for |
| 20.x | always: they are scripts |
| 18.6 | the title does not hold the placeholder |

When a review is skipped (a draft, an ignored title, no new commits and so on), only step 18.22 runs.

---

## 5. What differs from the reference

The reference is the description in `pipeline-reference.md`. This pack follows it step for step, with these deliberate differences.

- **Pass 20 is Bere's.** The Becket guides check (20.1, 20.2) and the Becket shipping checks (20.3) are scripts. The guides reach the review prompts by file group, quoted by section (`becket.md` §1), instead of one guideline blob condensed by a model.
- **Pass 19 is an addition.** The reference describes steps 13 to 18 in detail. Following up on earlier comments (replying on the ones the new code addressed, and resolving them) is its step 19, built here as steps 19.1 to 19.3.
- **A re-review reads the pull request's own diff.** It is narrowed to the hunks the last review didn't cover: the state lists a hash of every hunk it did (its file and mode, its context and its lines, and which of the identical blocks in the base file it changes), so a hunk that changed in any way is reviewed whole, a line removed next to a reviewed one included, and so is a file that was skipped or never read (MAV-528). A finding that is not on a changed line is dropped.
- **A re-review narrows only from a commit it can vouch for.** The commit the last state names has to be a full commit id that a Bere login finished a `bere` status on, and an ancestor of the head. The state has to hold that list and its merge base, too. When the base moved, what counts is what the pull request does to the new one: a merge that keeps old text and undoes a fix makes a new hunk, which is reviewed (MAV-529). When Bere's config, `learnings.md` or a guide it quotes changed on the base branch since the last review, merged in or not, the review is a full one, since no earlier review applied that rule. When any of this can't be shown, the whole pull request is reviewed and the walkthrough says why (MAV-527).
- **A pull request that is exactly the one already reviewed passes without a review.** Every hunk is in the state's list and nothing on the list is gone, no file is left that was skipped or not read (a deleted file triage sent to review, a binary no filter names and a skip reason this version doesn't know included; a file the filters leave out doesn't count, since no review reads it), the last `bere` status is a success, and every thread and review could be read. The run then takes the follow-up path: open threads, a standing block, the lockfile and workflow gates and the shipping checks still decide the status, which names the commit that was reviewed. Short of any of that, a push that leaves nothing new to read gets a full review.
- **Triage by rule first.** Renames, formatting-only and comment-only changes are approved by a script before any model sees them.
- **No hunk is left out.** A hunk that does not fit a call starts a new call. Small files share a call.
- **Verification is narrow.** Only findings that carry a `VERIFY:` claim are checked, and only with read-only search commands from an allowlist.
- **No build, no tests.** Nothing from the pull request is executed, in any step.
- **No docstring-coverage check.** CODING-STYLE forbids docstrings, so the reference's check is left out. The effort estimate and the changes table are scripts.
- **The reviewer is you.** Comments are posted under the signed-in user's name. On your own pull request the review event is a plain comment, and blocking rests on the commit status.
- **Switched off by default:** sequence diagrams, suggested labels and reviewers, every pre-merge check, and posting itself.
- **Not in this pack:** the poem, possibly related issues and PRs, the generation of docstrings (left out, as above) and of unit tests (the checkbox is rendered and a tick is reported), and posting to GitLab, Azure DevOps or Bitbucket.
