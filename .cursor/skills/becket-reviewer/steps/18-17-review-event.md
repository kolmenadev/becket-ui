# 18.17 Review event · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.17 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `filtered.json`, `findings.json`, `enforcement.json`, `context/review-threads.json`, `followup/summary.json`, `context/bere-reviews.json`, `request_changes_workflow` and `request_changes_at`, the author and the signed-in user in `pr.json` |
| Writes | `out/review-event.json`, `out/merge-risk.json`, `out/merge-risk.md`, `out/dismissal.json` when Bere lifts its own block |

## 1. Mission

Say with the right weight what the review found: block the merge for what matters, comment on the rest, and lift the block once it's dealt with.

## 2. What the script does

1. By default the review is a plain comment.
2. List what blocks: this review's findings at `request_changes_at` (default `major`) or above, and Bere's earlier threads at that severity that are still open, meaning not resolved, not answered for good, and not judged fixed or justified by step 19.3 in this run.
3. With `request_changes_workflow` on: request changes while something blocks or an `error` check failed. Otherwise it stays a comment. Bere never approves, because lesser comments may still be open.
4. GitHub keeps a reviewer's last approve, request or dismissal, and a plain comment doesn't replace it. So when nothing blocks and Bere's last such review requested changes, prepare its dismissal (`out/dismissal.json`). It runs in follow-up-only runs too.
5. Rate the merge risk from the same open list and the failed checks (`references/becket.md` §5): the level, what drives it, and the commit it covers, in `out/merge-risk.md` for the walkthrough.
6. GitHub does not let an author request changes on their own pull request. When the signed-in user is the author, the event falls back to a plain comment, and blocking rests on the `bere` status of step 18.21, which fails while something blocks.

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
