# 13.5 Changeset grouping · Bere (becket-reviewer)

| | |
|---|---|
| Step | 13.5 of the review pipeline, in pass 13: summarise and triage |
| Runs as | A script first. A model task only when the script cannot finish the step. |
| Stage | group |
| Reads | `summaries-all.md` (path, then summary, entries separated by `---`) |
| Writes | `changesets.md`, in the same format |

## 1. Mission

Give the pull request one running summary in which related files sit together. It feeds the changes table and the short summary.

## 2. What happens

1. With ten files or fewer there is nothing to group: the script passes the summaries through and no model runs.
2. Otherwise work through the entries ten at a time, keeping a running result, in the order given: new entries are appended at the end.
3. Deduplicate, and group files with related or similar changes into a single changeset.
4. Answer in the same format as the input: one line of comma-separated paths, the summary, then a line holding only `---`.
5. Every input path appears in exactly one changeset.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 13.5
```

`scripts/bere.py` is in this skill's folder; give its full path. Either it finishes the step and prints one line, or it prints the model task to dispatch: its id, model, effort and the path of its brief.

For the model task, read the brief first. Where the brief and this page differ, the brief wins. Write only the files the brief names.

On its own: Give it a list of file summaries and it returns them grouped into changesets.

## 4. Output format

```text
src/orders/total.js, src/orders/report.js
Totals are computed from price and quantity; the report uses the new total.
---
```

## 5. Done when

- [ ] Every input file path appears in exactly one changeset.
- [ ] Each changeset is a path line, a summary, then `---`.

## 6. Never

- Drop a file.
- Add review advice: this is still a summary.

## 7. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Ten files or fewer: pass the summaries through | none (script) | — | — |
| Group more than ten files | `haiku` | `low` (`minimal` on a lite review) | files are lost or duplicated after one fix → `sonnet` `low` |

## 8. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 13.5.
