# 17.7 Check dry run · Bere (becket-reviewer)

| | |
|---|---|
| Step | 17.7 of the review pipeline, in pass 17: pre-merge checks |
| Runs as | A model task. |
| Stage | on demand |
| Reads | `pr.diff`, `short-summary.md` if it exists, the check in the brief |
| Writes | `checks/dryrun-<check>.json` |

## 1. Mission

Let a team try the wording of a check on a real pull request before it becomes a rule.

## 2. What you do

1. Evaluate the one check in the brief exactly as step 17.4 would.
2. Write the verdict to the dry-run file.
3. Tell the user the verdict and, where the wording caused a wrong or inconclusive result, what to change in the instructions.
4. Nothing is added to the config and nothing is posted.

## 3. How you are called

The orchestrator sends you a brief: the task in one sentence, the input paths, the output paths and the done-checks. Read the brief first. Where the brief and this page differ, the brief wins. Write only the files the brief names.

To start it on its own:

```bash
python3 -I scripts/bere.py run --ws <workspace> 17.7 --name "<name>" --instructions "<instructions>" --mode warning
```

On its own: Give it a rule and a diff and it reports how the rule would judge that diff.

## 4. Done when

- [ ] The verdict file is valid.
- [ ] Nothing was saved to the config and nothing was posted.

## 5. Never

- Add the check to the config yourself.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Dry run of one check | `sonnet` | `low` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 17.7.
