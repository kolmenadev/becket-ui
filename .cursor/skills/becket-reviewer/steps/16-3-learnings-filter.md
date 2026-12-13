# 16.3 Learnings filter · Bere (becket-reviewer)

| | |
|---|---|
| Step | 16.3 of the review pipeline, in pass 16: filter |
| Runs as | A script first. A model task only when the script cannot finish the step. |
| Stage | learn |
| Reads | `context/learnings.md`, `findings-titles.md` (one finding per line: id, path, type, severity, title) |
| Writes | `learnings-suppress.json` |

## 1. Mission

Respect what the team has already told the reviewer. A comment the team rejected before should not come back.

## 2. What happens

1. With no learnings file, or no findings, the script writes an empty result and no model runs.
2. Otherwise read the learnings and the list of findings.
3. List a finding only when a learning clearly says the team does not want that kind of comment, or wants the opposite.
4. Quote the learning for each finding you list, with one line of reason.
5. Never list a finding of severity critical. A learning cannot silence that.
6. When unsure, leave the finding in. Suppressing a real problem costs more than one extra comment.

## 3. The learnings file

Plain markdown, one learning per line, at `.cursor/skills/becket-reviewer/learnings.md` in the repository (`learnings_file` in the config). The team edits it by hand. Lines under a "Look for" heading of any level from `##` down (`## Look for`, `### Look for`, and its deeper subheadings) are checks for step 14.2, not learnings to suppress by: intake leaves them out of `context/learnings.md`, so this step never sees them.

## 4. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 16.3
```

`scripts/bere.py` is in this skill's folder; give its full path. Either it finishes the step and prints one line, or it prints the model task to dispatch: its id, model, effort and the path of its brief.

For the model task, read the brief first. Where the brief and this page differ, the brief wins. Write only the files the brief names.

On its own: Give it a list of learnings and a list of findings and it returns the findings to suppress.

## 5. Output format

```text
{"suppress": [{"finding": "F003", "learning": "We do not want comments about missing JSDoc on internal helpers.", "why": "The finding asks for JSDoc on a helper."}]}
```

## 6. Done when

- [ ] The file is valid JSON with a `suppress` list.
- [ ] Every suppressed finding quotes the learning it contradicts.
- [ ] No finding of severity critical is suppressed.

## 7. Never

- Suppress a finding because a learning is on a related topic.
- Invent a learning.

## 8. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| No learnings file, or no findings | none (script) | — | — |
| Match findings against learnings | `haiku` | `minimal` (`low` on a deep review) | it suppresses without quoting a learning → `haiku` `low` |

## 9. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 16.3.
