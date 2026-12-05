# 13.3 Budget guard · Bere (becket-reviewer)

| | |
|---|---|
| Step | 13.3 of the review pipeline, in pass 13: summarise and triage |
| Runs as | A script. No model tokens. |
| Stage | summarise |
| Reads | `files.json`, the `budgets` block of `config.json` |
| Writes | `files.json` (skip reasons), `budget.json` |

## 1. Mission

Stop an oversized diff from being sent, truncated or paid for. A file that cannot fit is skipped and reported, not silently cut.

## 2. What the script does

1. Estimate each file's diff in tokens from its size: characters divided by 3.2, rounded up.
2. Work out the request budget for a call: `per-call cap - tokens reserved for the response - safety margin`.
3. Mark a file whose diff is over `budgets.file_max_tokens` as skipped, with the reason `diff too large`.
4. Write `budget.json` with the formula, the budgets for summary and review calls, and the skipped files.
5. The cap on the number of files (`max_files`, 150 by default) is applied earlier, at intake.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 13.3
```

## 4. Done when

- [ ] `budget.json` exists and names the formula and both call budgets.
- [ ] Every skipped file carries the reason and its estimated size.

## 5. Never

- Truncate a diff to make it fit.
- Read a file to measure it: the estimate comes from its size.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 13.3.
