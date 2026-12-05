# 18.1 Commit status pending · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.1 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | open |
| Reads | `pr.json`, `commit_status` and `status_context` in `config.json` |
| Writes | `out/status-pending.json` |

## 1. Mission

Show in the pull request's checks list that a review is under way.

## 2. What the script does

1. With `commit_status` on, the default, set the state `pending` on the head SHA, under the context name `bere`, with the description `Bere is reviewing`.
2. In a dry run, the default, the payload is written to `out/` and listed in `out/POSTING-PLAN.md`. It is sent only when posting is on.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 18.1
```

## 4. Done when

- [ ] The pending status is written or sent, or the step reports that statuses are off.

## 5. Never

- Set a status on any commit but the head.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.1.
