# 18.7 One comment, edited in place · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.7 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `out/merge-risk.md`, `out/walkthrough-sections.md`, `out/walkthrough-checks.md`, `out/walkthrough-actions.md`, `out/walkthrough-state.md` |
| Writes | `out/walkthrough.md` |

## 1. Mission

Keep one walkthrough comment per pull request that is always current.

## 2. What the script does

1. Join the parts in order: marker, merge risk (step 18.17), sections, pre-merge results, the review details when no review is posted, the blocking notice, action checkboxes, footer, hidden state. The checkboxes come after every part that copies PR text, so intake reads ticks only from that fixed tail (MAV-525).
   In a follow-up-only run (`18.7:state`), the merge risk between its markers is replaced with the one computed for the new head, and only the state block at the very end is replaced: one higher up is PR text the walkthrough copied (MAV-525). The workflow gate's result (`references/ci.md`, "The workflow gate") goes right after the first marker, over the one an earlier follow-up put there.
   When the PR has no walkthrough to update, `18.7:state` posts a new one with the marker and the hidden state: the next run settles threads by that record, and the status passed on its verdicts waits for it.
2. When no review will be posted because nothing was found, add a line that says so and put the review details here.
3. Edit the comment created by step 18.2, or the one of an earlier run. Create a comment only when none exists.
4. In a dry run, the default, the payload is written to `out/` and listed in `out/POSTING-PLAN.md`. It is sent only when posting is on.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 18.7
```

## 4. Done when

- [ ] `out/walkthrough.md` starts with the marker and ends with the state block.

## 5. Never

- Post a second walkthrough comment.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.7.
