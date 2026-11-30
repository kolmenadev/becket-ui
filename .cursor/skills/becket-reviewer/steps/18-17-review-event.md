# 18.17 Review event · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.17 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `filtered.json`, `findings.json`, `enforcement.json`, `context/review-threads.json`, `followup/summary.json`, `context/bere-blocks.json`, `request_changes_workflow` and `request_changes_at`, the author and the signed-in user in `pr.json` |
| Writes | `out/review-event.json`, `out/merge-risk.json`, `out/merge-risk.md`, `out/dismissal-<review id>.json` for each block Bere lifts |

## 1. Mission

Say with the right weight what the review found: block the merge for what matters, comment on the rest, and lift the block once it's dealt with.

## 2. What the script does

1. By default the review is a plain comment.
2. List what blocks. That means this review's findings on changed lines at `request_changes_at` (default `major`) or above, and Bere's earlier threads at that severity that are still open (not resolved, not answered for good, and not judged fixed or justified by step 19.3 in this run). Whatever rates the merge risk High blocks at any threshold: a security finding, or a major finding in a risk file. Whether a file is a risk file is judged on the whole PR (`files-all.json`), so an earlier thread keeps its risk on a re-review that only reads the new commits. Findings outside the diff never block, at any severity, because no thread can settle them. The guides checker's findings don't block either, because their levels aren't severities.
3. With `request_changes_workflow` on: request changes while something blocks or an `error` check failed. Otherwise it stays a comment. Bere never approves, because lesser comments may still be open.
4. GitHub keeps each reviewer's last approve, request or dismissal, and a plain comment doesn't replace it. Intake records, for each Bere login (laptop and CI apart), a last review that requested changes (`context/bere-blocks.json`). When nothing blocks, prepare a dismissal for each. It runs in follow-up-only runs too, and intake starts one when a block stands with no new commit, because resolving a thread starts no run.
5. When Bere's earlier threads couldn't all be read, or its reviews couldn't be read, nothing is dismissed, and step 18.21 keeps the status failed while a block may stand. An empty list from a failed read proves nothing.
6. Rate the merge risk from what can block and the failed checks, and name outside-diff findings on their own line, unrated (`references/becket.md` §5): the level, what drives it, and the commit it covers, in `out/merge-risk.md` for the walkthrough.
7. GitHub does not let an author request changes on their own pull request. When the signed-in user is the author, the event falls back to a plain comment, and blocking rests on the `bere` status of step 18.21, which fails while something blocks.

## 3. How to run it

```bash
python3 scripts/bere.py run 18.17 --ws <workspace>
```

## 4. Done when

- [ ] The event is `COMMENT` or `REQUEST_CHANGES`, with its reason and the list of what blocks.

## 5. Never

- Approve.
- Dismiss a review that isn't Bere's own changes-requested one.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.17.
