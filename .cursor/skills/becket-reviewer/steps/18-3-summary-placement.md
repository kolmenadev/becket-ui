# 18.3 Summary placement · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.3 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `out/summary-wrapped.md`, the PR body in `pr.json`, `high_level_summary_placeholder` |
| Writes | `out/description.md` |

## 1. Mission

Put the summary where the author asked for it, and touch nothing else in the description.

## 2. What the script does

1. If the description already holds the block, replace it (step 18.4).
2. Else, if it holds the placeholder `@bere summary`, replace the placeholder.
3. Else append the block at the end.
4. If the result equals the current description, write nothing.
5. In a dry run, the default, the payload is written to `out/` and listed in `out/POSTING-PLAN.md`. It is sent only when posting is on.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 18.3
```

## 4. Done when

- [ ] `out/description.md` holds the author's text unchanged, plus exactly one summary block.

## 5. Never

- Rewrite or reorder the author's own text.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.3.
