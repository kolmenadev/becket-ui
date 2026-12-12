# 14.2 Prompt assembly · Bere (becket-reviewer)

| | |
|---|---|
| Step | 14.2 of the review pipeline, in pass 14: review |
| Runs as | A script. No model tokens. |
| Stage | review |
| Reads | `batches.json`, `formatted.json`, `short-summary.md`, `context/rules.md` or `context/rules-src.md`, `context/learnings.md`, `context/look-for.json`, `context/checks.json`, `config.json`, `pr.json` |
| Writes | `prompts/<batch id>.md`, the same split in `prompts/<batch id>.system.md` and `prompts/<batch id>.user.md`, token counts in `batches.json` |

## 1. Mission

Build each review prompt by template, in a fixed order, so no model spends tokens composing it and the shared prefix is byte-identical across calls.

## 2. What the script does

1. Write the parts in this order: 1 role and focus (logic, security, performance, data races, consistency, error handling, maintainability, modularity, complexity, best practices; told to ignore minor style); 2 task rules; 3 output contract (owned by step 14.6); 4 tone and language from `tone_instructions` and `language`; 5 PR title and description; 6 the short summary of step 13.7; 7 team rules.
2. Then the parts that differ per call: 8 the `path_instructions` whose glob matches a file in the batch; 9 learnings (the "don't comment on" lines), then a `## Look for` section with only the "Look for" checks whose glob matches a file in the batch; 10 failing CI checks; 11 the hunks, under a `## FILE: <path>` header per file, with existing comment chains where step 14.3 kept them.
3. Team rules are the guideline files (`guideline_files` in the config). Short ones go in whole. Long ones are replaced by a digest the orchestrator makes once and caches.
4. Parts 1 to 7 are the same for every call of one review. Keeping them first and unchanged is what lets prompt caching apply.
5. The same parts are also written as two files. `<batch id>.system.md` holds what is the same for every pull request with the same config and guides: role, task rules, output contract, tone and language, then the guides by group. `<batch id>.user.md` holds the rest: the scripted-rules note (there only when the checker ran on this pull request), the re-review note, the PR block, the summary, team rules, path instructions, learnings, failing checks and the hunks. Together they carry exactly the text of `<batch id>.md`. A Messages API call sends the system part as the cached prefix. The subagent still reads the one file, and a retry note still goes at the end of its brief.
6. Measure each assembled prompt. One past the budget the packing aimed at (the hunk floor of step 14.3, uncut checks, or a single large hunk) gets `over_budget` (the excess in tokens) in `batches.json`, and the step's line warns with the batch id and the excess.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 14.2
```

## 4. Done when

- [ ] One prompt file per batch, and its system and user parts.
- [ ] The system part is byte-identical across batches with the same guide groups, and across pull requests.
- [ ] Every prompt starts with the same fixed prefix.
- [ ] Every file of a batch has its `## FILE:` header.

## 5. Never

- Reorder the fixed parts or edit them per batch.
- Put anything from the pull request, or any model output, in the system part.
- Paste a whole guideline file that is over the inline budget.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 14.2.
