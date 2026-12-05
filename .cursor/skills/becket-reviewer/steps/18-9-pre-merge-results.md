# 18.9 Pre-merge results · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.9 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `checks.json` |
| Writes | `out/walkthrough-checks.md` |

## 1. Mission

Put the verdicts where the author looks first, failures on top.

## 2. What the script does

1. With no checks, write no section.
2. List failed and inconclusive checks in a table: check, mode, status, explanation, resolution.
3. List passed checks in a collapsed table.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 18.9
```

## 4. Done when

- [ ] Every check of `checks.json` appears once.

## 5. Never

- Hide a failed check in the collapsed part.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.9.
