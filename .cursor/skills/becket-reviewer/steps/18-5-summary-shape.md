# 18.5 Summary shape · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.5 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `artefacts/pr-summary.md`, `high_level_summary` and `high_level_summary_in_walkthrough` |
| Writes | `out/summary-block.md` |

## 1. Mission

Decide what the summary block holds and whether it also appears in the walkthrough.

## 2. What the script does

1. With `high_level_summary` off, write no block.
2. Otherwise put the summary text of step 13.6 under a `Summary` heading.
3. `high_level_summary_instructions` shaped the text when it was written. `high_level_summary_in_walkthrough` also shows it in the walkthrough comment.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 18.5
```

## 4. Done when

- [ ] The block is empty when the switch is off, and holds the summary when it is on.

## 5. Never

- Edit the summary's wording here.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.5.
