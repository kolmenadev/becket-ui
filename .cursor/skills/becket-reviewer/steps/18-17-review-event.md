# 18.17 Review event · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.17 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `filtered.json`, `enforcement.json`, `request_changes_workflow`, the author and the signed-in user in `pr.json` |
| Writes | `out/review-event.json` |

## 1. Mission

Say with the right weight what the review found.

## 2. What the script does

1. By default the review is a plain comment.
2. With `request_changes_workflow` on: request changes while there are actionable comments or a failed `error` check; approve when nothing is open.
3. GitHub does not let an author approve or request changes on their own pull request. When the signed-in user is the author, the event falls back to a plain comment, and blocking rests on the commit status of step 18.21.

## 3. How to run it

```bash
python3 scripts/bere.py run 18.17 --ws <workspace>
```

## 4. Done when

- [ ] The event is one of `COMMENT`, `REQUEST_CHANGES`, `APPROVE`, with its reason.

## 5. Never

- Approve while a comment is open.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.17.
