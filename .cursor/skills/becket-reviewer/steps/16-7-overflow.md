# 16.7 Overflow · Bere (becket-reviewer)

| | |
|---|---|
| Step | 16.7 of the review pipeline, in pass 16: filter |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `findings.json`, `max_inline_comments` in `config.json` |
| Writes | `filtered.json` |

## 1. Mission

Keep the review readable. Past a cap, the weakest findings are listed in the review body and not posted inline.

## 2. What the script does

1. Sort the findings fit for an inline comment by severity.
2. Keep up to `max_inline_comments` of them (25 by default, 10 on a lite review) as inline comments.
3. Put the rest under `Additional comments not posted`.
4. Write `filtered.json` with the buckets: inline, nitpicks, outside the diff, duplicates, not posted and dropped (each with its reason), and the count of actionable comments.
5. The review body leads with that count.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 16.7
```

## 4. Done when

- [ ] Every finding is in exactly one bucket.
- [ ] The inline bucket is not over the cap.
- [ ] Every dropped finding has a reason.

## 5. Never

- Drop a finding without recording why.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 16.7.
