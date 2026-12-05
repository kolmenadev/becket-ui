# 13.6 PR-level artefacts · Bere (becket-reviewer)

| | |
|---|---|
| Step | 13.6 of the review pipeline, in pass 13: summarise and triage |
| Runs as | A script first. A model task only when the script cannot finish the step. |
| Stage | review |
| Reads | `changesets.md`, `short-summary.md`, the switches in `config.json` |
| Writes | `artefacts/walkthrough.md`, `artefacts/pr-summary.md`, `artefacts/changes-table.md`, `artefacts/effort.json`, and when switched on `artefacts/diagrams.md` and `artefacts/labels.json` |

## 1. Mission

Produce everything the reader sees at pull-request level. These texts are written here and posted in step 18.

## 2. What happens

1. The script always builds the changes table (one row per changeset, similar files on one row) and the effort estimate (a 1 to 5 score with a label, and minutes).
2. With one or two files and no diagram or labels wanted, the script also writes the walkthrough and the summary from the short summary. No model runs.
3. Otherwise you write the walkthrough: a high-level summary of the overall change, not of single files, within 80 words.
4. You write the summary for the description when `high_level_summary` is on: release-note style, each bullet with a category (New Feature, Bug Fix, Documentation, Refactor, Style, Test, Chore, Revert), 50 to 100 words in total, user-visible effect first, no code-level detail. Follow `high_level_summary_instructions` when the brief quotes them.
5. When the brief asks for a diagram: one Mermaid `sequenceDiagram` of the main changed flow, or the single line `NONE` if no flow changed.
6. When the brief asks for labels: a JSON list of at most three, only from the allowed labels if the brief lists any.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 13.6
```

`scripts/bere.py` is in this skill's folder; give its full path. Either it finishes the step and prints one line, or it prints the model task to dispatch: its id, model, effort and the path of its brief.

For the model task, read the brief first. Where the brief and this page differ, the brief wins. Write only the files the brief names.

On its own: Give it changesets and it returns the walkthrough and a release-note summary.

## 4. Output format

```text
- **New Feature:** Order totals are computed from price and quantity.
- **Bug Fix:** A missing quantity no longer produces NaN.
```

## 5. Done when

- [ ] `walkthrough.md` is at most 80 words and is about the overall change.
- [ ] `pr-summary.md` is a categorised bullet list of 50 to 100 words.
- [ ] Every file the brief names exists.

## 6. Never

- Describe files one by one in the walkthrough.
- Invent a flow for a diagram: write `NONE`.
- Suggest a label outside the allowed list.

## 7. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| One or two files, no diagram or labels: texts from the short summary | none (script) | — | — |
| Walkthrough and summary on a lite review | `haiku` | `low` | — |
| Walkthrough and summary on a standard or deep review | `sonnet` | `low` | — |
| The same, with a sequence diagram | `sonnet` | `medium` | the diagram misstates the flow after one fix → `sonnet` `high` |

## 8. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 13.6.
