# 15.1 Verification selection · Bere (becket-reviewer)

| | |
|---|---|
| Step | 15.1 of the review pipeline, in pass 15: verification |
| Runs as | A script. No model tokens. |
| Stage | verify |
| Reads | `findings.json`, `pr.json`, the `verify` block of `config.json` |
| Writes | `verify-plan.json` |

## 1. Mission

Spend verification only where it can change the outcome: on findings that depend on code outside the hunk.

## 2. What the script does

1. Select every finding that carries a `VERIFY:` claim. The reviewer adds one whenever a finding depends on code it could not see.
2. Also select every finding whose wording shows it rests on something unseen ("relies on", "depends on", "may not", "assumes", "if it does not"), even without a claim. Such a finding is posted only if the check finds the defect.
3. The size of the review does not matter: a small review checks its claims too.
4. A finding that can be decided from the hunk itself (a typo, an inverted condition) is not selected.
5. `verify.min_severity` in the config replaces these rules: every finding at or above it is selected.
6. With no local checkout, with a checkout that is not at the pull request head, or with `verify.enabled: false`, nothing is selected and the reason is recorded. Findings are then posted as not checked.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 15.1
```

## 4. Done when

- [ ] `verify-plan.json` lists the selected finding ids, or the reason none were selected.

## 5. Never

- Select a finding to be safe. A check that cannot change the outcome is waste.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 15.1.
