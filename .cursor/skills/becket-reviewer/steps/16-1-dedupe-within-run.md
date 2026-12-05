# 16.1 Dedupe within the run · Bere (becket-reviewer)

| | |
|---|---|
| Step | 16.1 of the review pipeline, in pass 16: filter |
| Runs as | A script. No model tokens. |
| Stage | learn |
| Reads | `findings.json` |
| Writes | `findings.json` (repeats marked as merged) |

## 1. Mission

Raise each issue once. A pattern repeated across files is one comment that lists the other places.

## 2. What the script does

1. Order the findings by severity, so the strongest one of a group is kept.
2. Merge two findings on the same file with overlapping lines when they share a type or their titles share half their words.
3. Merge two findings anywhere when they share a type and their titles are nearly the same. The kept finding lists the other locations.
4. A merged finding is marked with the id of the one that absorbed it, so the audit trail stays complete.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 16.1
```

## 4. Done when

- [ ] No two live findings overlap on the same lines with the same type.
- [ ] Every merged finding names the finding it was merged into.

## 5. Never

- Merge findings of different types because they sit on the same line.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 16.1.
