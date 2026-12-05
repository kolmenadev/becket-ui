# 18.13 Anchoring fields · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.13 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `findings.json`, `filtered.json` |
| Writes | `out/anchors.json` |

## 1. Mission

Tell GitHub exactly which lines each comment belongs to.

## 2. What the script does

1. `path`: the file. `line`: the last line of the range, as a new-file line number. `side`: `RIGHT`, the new version of the file.
2. For a multi-line range, add `start_line` and `start_side`.
3. The review's `commit_id` is the head SHA that was reviewed.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 18.13
```

## 4. Done when

- [ ] Every inline finding has an anchor.
- [ ] Every anchor is on the `RIGHT` side.

## 5. Never

- Anchor a comment on a line outside the diff.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.13.
