# 18.10 Action checkboxes · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.10 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `finishing_touches` in `config.json`, `requested_actions` in `pr.json` |
| Writes | `out/walkthrough-actions.md` |

## 1. Mission

Let the author ask for a follow-up from the pull request itself, with a tick.

## 2. What the script does

1. Add one checkbox per finishing touch that is switched on: generate unit tests. It carries a hidden identifier.
2. At the next run, intake reads which boxes were ticked and this step reports them, so the orchestrator can tell the user what was asked for. Intake reads boxes only from the block step 18.7 puts last, right above the footer and the state, in its fixed shape: a box anywhere else in the comment is PR text the walkthrough copied (MAV-525). Only ticks on actions this step offers count: generate unit tests, while the config switches it on. Another key switched on in the config, such as `docstrings`, is ignored here too. A new action goes in both this step and intake. With every action off, Bere writes no block, and copied text could end in one.
3. This pack does not generate the tests itself.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 18.10
```

## 4. Done when

- [ ] One checkbox per switched-on finishing touch.

## 5. Never

- Tick or untick a box for the author.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.10.
