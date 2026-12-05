# 18.6 Auto title · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.6 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script first. A model task only when the script cannot finish the step. |
| Stage | review, then post |
| Reads | `short-summary.md`, the title in `pr.json`, `auto_title_placeholder`, `auto_title_instructions` |
| Writes | `artefacts/title.txt`, `out/title.json` |

## 1. Mission

Name the pull request from what it changes, only when the author asked by putting the placeholder in the title.

## 2. What happens

1. If the title does not hold `@bere`, do nothing. No model runs.
2. Otherwise write one line of at most 72 characters that says what the change does, in the imperative, with no trailing full stop.
3. Follow `auto_title_instructions` when the brief quotes them.
4. The script then sets the title. In a dry run, the default, the payload is written to `out/` and listed in `out/POSTING-PLAN.md`. It is sent only when posting is on.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 18.6
```

`scripts/bere.py` is in this skill's folder; give its full path. Either it finishes the step and prints one line, or it prints the model task to dispatch: its id, model, effort and the path of its brief.

For the model task, read the brief first. Where the brief and this page differ, the brief wins. Write only the files the brief names.

On its own: Give it a summary of a change and it returns a title of at most 72 characters.

## 4. Output format

```text
Compute order totals from price and quantity
```

## 5. Done when

- [ ] One line, at most 72 characters, no trailing full stop, no placeholder text.

## 6. Never

- Replace a title that holds no placeholder.

## 7. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| No placeholder in the title | none (script) | — | — |
| Write the title | `haiku` | `minimal` | — |

## 8. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.6.
