# 16.5 Anchor check · Bere (becket-reviewer)

| | |
|---|---|
| Step | 16.5 of the review pipeline, in pass 16: filter |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `findings.json`, `hunks.json` |
| Writes | `findings.json` (each finding marked inline or not) |

## 1. Mission

GitHub accepts an inline comment only on a line that is part of the diff. A comment that would be rejected is caught here and moved, not lost.

## 2. What the script does

1. Drop a finding that is not on a line the pull request changed (on a re-review: in a hunk that changed since the last review), with one line of tolerance. A comment on code the author did not touch is the most common false alarm. `only_changed_lines: false` in the config switches this off.
2. For each remaining finding, check that its start and end lines lie inside one hunk of its file, on the new side.
3. Mark it as fit for an inline comment, or not.
4. A finding that is not fit goes to `Outside diff range comments` in the review body, with its full text.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 16.5
```

## 4. Done when

- [ ] Every live finding is marked as inline or as outside the diff.

## 5. Never

- Shift a finding to a nearby diff line to make it fit.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 16.5.
