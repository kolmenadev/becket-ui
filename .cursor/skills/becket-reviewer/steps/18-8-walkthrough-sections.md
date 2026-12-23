# 18.8 Sections and switches · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.8 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `artefacts/*`, the switches in `config.json` |
| Writes | `out/walkthrough-sections.md`, `out/reviewers.json` |

## 1. Mission

Show the reader what the team chose to see, and nothing they switched off.

## 2. What the script does

1. When a re-review covers the whole pull request instead of what changed, a line says why, whatever the config.
2. Walkthrough: always on; `collapse_walkthrough` folds it.
3. Summary: when `high_level_summary_in_walkthrough` is on.
4. Changes table: `changed_files_summary`.
5. Sequence diagram: `sequence_diagrams`, when one was written.
6. Estimated review effort: `estimate_code_review_effort`.
7. Linked issue assessment: `assess_linked_issues`, when step 17.2 wrote the table.
8. Suggested labels: `suggested_labels`.
9. Every section that holds the PR's or a model's text goes through `escape_markup` (`references/pipeline-reference.md`, section 18.14).
10. Suggested reviewers: `suggested_reviewers`, taken from recent authors of the changed files through the GitHub CLI.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 18.8
```

## 4. Done when

- [ ] Every section shown has its switch on and its content present.

## 5. Never

- Show an empty section.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.8.
