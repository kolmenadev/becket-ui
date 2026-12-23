# 17.5 Check verdict · Bere (becket-reviewer)

| | |
|---|---|
| Step | 17.5 of the review pipeline, in pass 17: pre-merge checks |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `checks/*.json`, `checks-plan.json`, `custom-checks.json` |
| Writes | `checks.json` |

## 1. Mission

Give step 18 one clean list of verdicts. A check with no usable result is inconclusive, never a silent pass.

## 2. What the script does

1. Read the result file of every scheduled check.
2. Accept only the verdicts `pass`, `fail` and `inconclusive`.
3. A missing or malformed result becomes `inconclusive` with the explanation that the check was not evaluated.
4. When the PR changes `pnpm-lock.yaml`, add the lockfile gate's result as a check in `error` mode (`references/ci.md`, "The lockfile gate"). When a PR from outside changes a workflow or an action, add the workflow gate's result the same way ("The workflow gate").
5. Write `checks.json`: name, mode, kind, verdict, explanation and resolution for each.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 17.5
```

## 4. Done when

- [ ] Every scheduled check has exactly one entry.
- [ ] Every verdict is one of the three.

## 5. Never

- Turn a missing result into a pass.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 17.5.
