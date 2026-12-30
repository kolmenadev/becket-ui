# 18.21 Final status · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.21 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `pr.json`, `filtered.json`, `enforcement.json`, `out/dismissal-*.json`, `out/walkthrough.response.json`, `followup/summary.json`, `commit_status`, `fail_commit_status` |
| Writes | `out/status-final.json`, and sends the dismissals step 18.17 staged |

## 1. Mission

Close the status opened by step 18.1, with a state a required check can act on.

## 2. What the script does

1. `success` when the review completed, with the count of actionable comments, or the commit where every change was already reviewed.
2. `failure`, naming the files, when intake couldn't read one (`not_reviewed` in `pr.json`), whatever the review found. `failure` when a failed `error` check blocks (step 17.6).
3. With `request_changes_workflow` on, `failure` while a finding at `request_changes_at` or above is open (step 18.17), the author's own PR included, or while a block stands and Bere's earlier threads couldn't be read.
4. `failure` when the review could not be posted and `fail_commit_status` is on.
5. `failure` when the walkthrough could not be posted: it carries the record the next run reads, so a pass on this run's verdicts would not hold. `send` holds a passing status, and a dismissal of Bere's changes-requested review, when the walkthrough fails, and a later `send` retries them. A failing status still goes out: held, it would leave an earlier pass on the head.
6. Posting directly (`next --post`), first send the dismissals step 18.17 staged, after the walkthrough. A dismissal waits when the walkthrough failed, or when a thread Bere's record credited at intake (`credited` in `pr.json`), or one this run's verdict settled (`addressed` or `justified` in `followup/summary.json`), no longer stands: re-read now, its replies don't read to the start, or the author's newest reply isn't the one it was credited for or the verdict weighed. Such a thread also makes the status `failure`, since nobody weighed what is there now. The threads are read again before each dismissal and before the status. Once a read finds such a thread, every later dismissal and passing status is held; a `failure` is still sent (item 5). GitHub has no write that depends on the threads being unchanged, so a reply posted between the last read and the write can still be missed. `send` holds a pass and a dismissal on the same check, read again before each of them, for the threads it acted on as well as the credited ones (MAV-522, MAV-523).
7. `failure` with the first problem of the lockfile gate or the workflow gate when one failed, whatever the review found and whatever `request_changes_workflow` and `fail_status_on_error_checks` say. With `commit_status` off this step sets no status at all. A passed gate is named after the count.
8. In a dry run, the default, the payload is written to `out/` and listed in `out/POSTING-PLAN.md`. It is sent only when posting is on.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 18.21
```

## 4. Done when

- [ ] The final status is written or sent, or the step reports that statuses are off.

## 5. Never

- Leave a pending status behind.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.21.
