# 18.12 One atomic review · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.12 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `out/anchors.json`, `out/comments/*.md`, `out/review-body.md`, `out/review-details.md`, `out/review-event.json` |
| Writes | `out/review.json` |

## 1. Mission

Deliver the review as one unit. The reader gets one notification, not one per comment.

## 2. What the script does

1. Build one payload: the head `commit_id`, the event, the body, and the list of inline comments with their anchors.
2. When there is nothing to say inline, outside the diff or as overflow, and the event is a plain comment, create no review: the walkthrough carries the result. Duplicates alone do not justify a review.
3. If the call is rejected, hand over to step 18.19.
4. In a dry run, the default, the payload is written to `out/` and listed in `out/POSTING-PLAN.md`. It is sent only when posting is on.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 18.12
```

## 4. Done when

- [ ] `out/review.json` holds one payload with every inline comment, or the step reports that no review is needed.

## 5. Never

- Post the comments one by one when the single call works.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.12.
