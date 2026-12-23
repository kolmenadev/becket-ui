# 18.20 Labels and reviewers · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.20 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `artefacts/labels.json`, `out/reviewers.json`, `auto_apply_labels`, `labeling_instructions`, `auto_assign_reviewers` |
| Writes | `out/apply-labels.json`, `out/request-reviewers.json` |

## 1. Mission

Act on suggestions only with the team's standing permission. Both switches are off by default.

## 2. What the script does

1. With `auto_apply_labels` on, add the suggested labels. When `labeling_instructions` lists labels, only those are applied. `bere-workflow-ok` never is: only a maintainer adds it (`references/ci.md`, "The workflow gate").
2. With `auto_assign_reviewers` on, request the suggested reviewers.
3. In a dry run, the default, the payload is written to `out/` and listed in `out/POSTING-PLAN.md`. It is sent only when posting is on.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 18.20
```

## 4. Done when

- [ ] Nothing is applied while both switches are off.

## 5. Never

- Remove a label or a reviewer.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.20.
