# 18.11 Hidden state · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.11 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `pr.json`, `filtered.json`, the stored state of the last run |
| Writes | `out/walkthrough-state.md`, `last-run.json` |

## 1. Mission

Carry the review's memory on the pull request itself, so an incremental run works from any machine, including a fresh one in automation.

## 2. What the script does

1. Record the head SHA reviewed, the merge base it was measured from, the list of reviewed commits and the fingerprints of the findings posted.
2. Encode it and put it in an HTML comment at the end of the walkthrough comment.
3. Intake reads it back at the next run: it gives the starting commit of the incremental diff and the findings already raised. Only a block at the very end of Bere's comment counts; one higher up is PR text the walkthrough copied, such as a file path (MAV-525). The block counts only when a Bere login finished a `bere` status on the commit it names; without one, or when the statuses can't be read, intake ignores the whole block and the review is a full one (MAV-527). A merge base that is missing or isn't the current one makes it a full review too, and the walkthrough says so (MAV-529).
4. A copy is kept in the workspace as `last-run.json`.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 18.11
```

## 4. Done when

- [ ] The state block holds the head SHA and the merge base of this run.

## 5. Never

- Store secrets, tokens or file contents in the state.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.11.
