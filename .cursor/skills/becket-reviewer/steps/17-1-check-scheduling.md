# 17.1 Check scheduling · Bere (becket-reviewer)

| | |
|---|---|
| Step | 17.1 of the review pipeline, in pass 17: pre-merge checks |
| Runs as | A script. No model tokens. |
| Stage | review |
| Reads | `pre_merge_checks` in `config.json` |
| Writes | `checks-plan.json` |

## 1. Mission

Run the checks the team switched on, every time the pull request opens or updates, and spend nothing when none are on.

## 2. What the script does

1. List the built-in checks whose `mode` is not `off`: `title`, `description`, `issue_assessment`.
2. List the custom checks whose `mode` is `warning` or `error`.
3. With nothing switched on, pass 17 costs no model tokens on this run.
4. Checks also run on demand: start a review, or dry-run one check with step 17.7.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 17.1
```

## 4. Done when

- [ ] `checks-plan.json` lists the built-in and custom checks to run.

## 5. Never

- Run a check whose mode is `off`.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 17.1.
