# 14.3 Hunk packing · Bere (becket-reviewer)

| | |
|---|---|
| Step | 14.3 of the review pipeline, in pass 14: review |
| Runs as | A script. No model tokens. |
| Stage | review |
| Reads | `worklist.json`, `formatted.json`, `files.json`, `context/threads.json`, `budget.json` |
| Writes | `batches.json` |

## 1. Mission

Fill each review call up to its budget and no further, and give each call the cheapest setting its files allow.

## 2. What the script does

1. Sort the work list into four groups by what the file is: `risk`, `code`, `test`, `docs` (docs, config and styles). Each group has its own starting model and effort.
2. Count the tokens of the fixed prefix once. The room left in a call is the review budget minus that prefix. Each group also gives up the tokens of its guide sections and of the "Look for" checks its files match, which every call of it carries in full. Hunks keep at least 2,000 tokens: when guides and checks leave less, the step's line warns which groups run over the budget and by how much, and their batches carry `over_budget`.
3. Walk the hunks of each group in file order and add them to the current call while they fit. A hunk that does not fit starts a new call, so nothing is left unreviewed.
4. For each hunk, look up existing comment chains on its lines. Include them only if they still fit; otherwise keep the hunk and leave the chains out.
5. Several small files can share one call. That is cheaper than one call per file, because the prefix is paid once.

## 3. Differs from the reference

The open-source predecessor made one call per file and left out hunks that did not fit. Here overflow goes to a further call, and small files share a call.

## 4. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 14.3
```

## 5. Done when

- [ ] Every hunk of every work-list file is in exactly one batch.
- [ ] No batch is over its budget.
- [ ] Every batch carries a model and an effort.

## 6. Never

- Drop a hunk because it does not fit.
- Mix a risk file into a cheaper group.

## 7. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 8. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 14.3.
