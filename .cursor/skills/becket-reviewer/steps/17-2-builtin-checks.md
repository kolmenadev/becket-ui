# 17.2 Built-in checks · Bere (becket-reviewer)

| | |
|---|---|
| Step | 17.2 of the review pipeline, in pass 17: pre-merge checks |
| Runs as | A script first. A model task only when the script cannot finish the step. |
| Stage | review |
| Reads | `pr.json` (title and body), `short-summary.md`, `changesets.md`, `context/issues.json`, `hunks.json` |
| Writes | `checks/title.json`, `checks/description.json`, `checks/issue_assessment.json`, `artefacts/issue-assessment.md` |

## 1. Mission

Check the pull request as a whole against three standing rules, each with its own verdict.

## 2. What happens

1. Title: does it say what the change does? Fail it when it misses a change the summary shows, or misleads.
2. Description: does it explain what changed and why? Fail it when it is empty or does not cover the change.
3. Linked issue: list each objective of the issue and say whether the change addresses it, with one line of explanation. Write the table to `artefacts/issue-assessment.md`. Fail only when an objective is clearly not addressed. With no linked issue the script writes `inconclusive`.
4. Write one JSON file per check, in the format below. A fail names what is missing in one or two sentences and gives a resolution.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 17.2
```

`scripts/bere.py` is in this skill's folder; give its full path. Either it finishes the step and prints one line, or it prints the model task to dispatch: its id, model, effort and the path of its brief.

For the model task, read the brief first. Where the brief and this page differ, the brief wins. Write only the files the brief names.

On its own: Give it a PR title, description and summary and it returns a verdict for each built-in check.

## 4. Output format

```text
{"name": "PR title", "mode": "warning", "verdict": "fail",
 "explanation": "The title covers the totals change only. It does not mention the permission change.",
 "resolution": "Mention the permission change, or split it into its own pull request."}
```

## 5. Done when

- [ ] Each file is JSON with name, mode, verdict (pass, fail or inconclusive), explanation and resolution.
- [ ] A fail names what is missing or wrong.
- [ ] The issue table has one row per objective.

## 6. Never

- Fail a title or description on style.
- Pass an issue objective because the pull request mentions it: it must be addressed by the change.

## 7. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Title and description | `haiku` | `low` | — |
| Linked issue assessment | `sonnet` | `low` (`medium` on a deep review) | an objective is missed after one fix → `sonnet` `medium` |

## 8. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 17.2.
