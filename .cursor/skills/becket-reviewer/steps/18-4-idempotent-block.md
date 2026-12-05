# 18.4 Idempotent block · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.4 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `out/summary-block.md` |
| Writes | `out/summary-wrapped.md` |

## 1. Mission

Make the edit to the description repeatable. Running the review ten times leaves one summary, not ten.

## 2. What the script does

1. Wrap the block between `<!-- bere:summary:start -->` and `<!-- bere:summary:end -->`.
2. On a later run, step 18.3 replaces only the text between the two markers.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 18.4
```

## 4. Done when

- [ ] The wrapped block starts and ends with the markers.

## 5. Never

- Use markers that could match the author's own text.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.4.
