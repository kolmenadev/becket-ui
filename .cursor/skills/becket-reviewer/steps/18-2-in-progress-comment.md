# 18.2 In-progress comment · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.2 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | open |
| Reads | `pr.json` |
| Writes | `out/placeholder.md` |

## 1. Mission

Tell the reader at once that a review is running, in the comment that will later hold the walkthrough.

## 2. What the script does

1. Create one top-level comment with a hidden marker, the commit range, and the count of files selected and lines changed.
2. When the walkthrough comment of an earlier run exists, leave it: it stays readable until the new one is ready.
3. Remember the comment id, so step 18.7 edits this same comment.
4. In a dry run, the default, the payload is written to `out/` and listed in `out/POSTING-PLAN.md`. It is sent only when posting is on.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 18.2
```

## 4. Done when

- [ ] Exactly one walkthrough comment exists or is planned.

## 5. Never

- Create a second comment when one already exists.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.2.
