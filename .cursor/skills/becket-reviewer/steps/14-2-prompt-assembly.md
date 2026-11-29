# 14.2 Prompt assembly · Bere (becket-reviewer)

| | |
|---|---|
| Step | 14.2 of the review pipeline, in pass 14: review |
| Runs as | A script. No model tokens. |
| Stage | review |
| Reads | `batches.json`, `formatted.json`, `short-summary.md`, `context/rules.md` or `context/rules-src.md`, `context/learnings.md`, `context/checks.json`, `config.json`, `pr.json` |
| Writes | `prompts/<batch id>.md`, token counts in `batches.json` |

## 1. Mission

Build each review prompt by template, in a fixed order, so no model spends tokens composing it and the shared prefix is byte-identical across calls.

## 2. What the script does

1. Write the parts in this order: 1 role and focus (logic, security, performance, data races, consistency, error handling, maintainability, modularity, complexity, best practices; told to ignore minor style); 2 task rules; 3 output contract (owned by step 14.6); 4 tone and language from `tone_instructions` and `language`; 5 PR title and description; 6 the short summary of step 13.7; 7 team rules.
2. Then the parts that differ per call: 8 the `path_instructions` whose glob matches a file in the batch; 9 learnings; 10 failing CI checks; 11 the hunks, under a `## FILE: <path>` header per file, with existing comment chains where step 14.3 kept them.
3. Team rules are the guideline files (`guideline_files` in the config). Short ones go in whole. Long ones are replaced by a digest the orchestrator makes once and caches.
4. Parts 1 to 7 are the same for every call of one review. Keeping them first and unchanged is what lets prompt caching apply.

## 3. How to run it

```bash
python3 scripts/bere.py run 14.2 --ws <workspace>
```

## 4. Done when

- [ ] One prompt file per batch.
- [ ] Every prompt starts with the same fixed prefix.
- [ ] Every file of a batch has its `## FILE:` header.

## 5. Never

- Reorder the fixed parts or edit them per batch.
- Paste a whole guideline file that is over the inline budget.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 14.2.
