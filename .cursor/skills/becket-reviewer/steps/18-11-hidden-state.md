# 18.11 Hidden state · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.11 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `pr.json`, `filtered.json`, `followup/summary.json`, the stored state of the last run |
| Writes | `out/walkthrough-state.md`, `last-run.json` |

## 1. Mission

Carry the review's memory on the pull request itself, so an incremental run works from any machine, including a fresh one in automation.

## 2. What the script does

1. Record the head SHA reviewed, the list of reviewed commits and the fingerprints of the findings posted. Record too, under `settled`, each earlier thread Bere judged `addressed` or `justified`, with the id of the author's newest reply at that point, even one Bere had already answered (0 when the author never replied). This run's verdicts replace earlier ones. A later run counts the thread answered, and a resolve of it settled, until the author writes again: this is how Bere's own resolve is told apart from the author's, who may sign in as the same login (MAV-522, MAV-524). The step runs after 19.3 so the record holds this run's verdicts. It records the failed error-mode checks (kind and name, as a custom check may share a scripted one's name) and the findings meant to go inline too, which a follow-up can't weigh again and keeps from the last full review (MAV-523). A record with no `failed_checks`, written before MAV-523, can't say a check failed, so intake doesn't take its head as reviewed: the next run reviews the whole PR and runs every check again, with no follow-up alone. When the filters leave no file to review, no check runs again, so that run neither follows up nor posts a status, with `--full` too, which doesn't lift the filters: the status stays as the last review left it until a run with a file to review runs the checks again. A failed lockfile or workflow gate still fails it.
2. Encode it and put it in an HTML comment at the end of the walkthrough comment.
3. Intake reads it back at the next run: it gives the starting commit of the incremental diff and the findings already raised. Only a block at the very end of Bere's comment counts; one higher up is PR text the walkthrough copied, such as a file path (MAV-525).
4. A copy is kept in the workspace as `last-run.json`.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 18.11
```

## 4. Done when

- [ ] The state block holds the head SHA of this run.

## 5. Never

- Store secrets, tokens or file contents in the state.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.11.
