# 18.19 Failure fallback · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.19 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `out/review.json` |
| Writes | `out/fallback-*.json` |

## 1. Mission

Lose one comment to a bad anchor, not the whole review.

## 2. What the script does

1. Run only when step 18.12 was rejected.
2. Post each inline comment on its own. Skip any that is rejected, and count it.
3. Then post the review body as a plain comment review.
4. Report how many comments were posted and how many were skipped.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 18.19
```

## 4. Done when

- [ ] Every comment was either posted or counted as skipped.

## 5. Never

- Retry a rejected comment on a different line.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.19.
