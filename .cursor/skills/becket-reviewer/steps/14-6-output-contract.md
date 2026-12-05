# 14.6 Output contract · Bere (becket-reviewer)

| | |
|---|---|
| Step | 14.6 of the review pipeline, in pass 14: review |
| Runs as | A script. No model tokens. |
| Stage | verify |
| Reads | `raw/<batch id>.txt`, `batches.json` |
| Writes | nothing; it reports what breaks the contract |

## 1. Mission

Make the reviewer's output machine-readable without asking it for JSON, which breaks on code. A fixed text shape parses reliably.

## 2. What the script does

1. The contract is part of every review prompt. Its shape is shown below.
2. After a review call, the script checks its output: every file of the batch has a `## FILE:` section; each entry has a range, a valid type and a valid severity; start is not after end.
3. A broken contract fails the review task's check. The task gets one fix at the same setting, with the failed lines quoted, before anything is raised.

## 3. Rules of the contract

- `<start>-<end>:` are new-file line numbers, both inside the same hunk. One line: `43-43`.
- Type: `bug`, `security`, `potential-issue`, `refactor` or `nitpick`.
- Severity: `critical`, `major`, `minor`, `trivial` or `info`.
- The `diff` block, the `VERIFY:` line and the `AGENT:` line are optional.
- A `diff` block's `-` lines are the current lines of the range, character for character, with no line numbers.
- Every entry ends with a line holding only `---`.
- A file with nothing to report gets `LGTM!` under its header.
- A header without the two `|` separators is still accepted, as a `potential-issue` of severity `minor`.

## 4. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 14.6
```

## 5. Output format

````text
## FILE: src/orders/total.js

43-43: bug | major | Missing quantity makes the total NaN
`item.qty` can be undefined for legacy rows.
```diff
-  for (const item of items) sum += item.price * item.qty
+  for (const item of items) sum += item.price * (item.qty ?? 1)
```
VERIFY: some callers pass items without qty
AGENT: In src/orders/total.js default a missing qty to 1 before multiplying.
---
````

## 6. Done when

- [ ] Every raw output parses.
- [ ] Every file of every batch has a section.

## 7. Never

- Repair a broken output by hand. Send it back to the review task with the failed lines.

## 8. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 9. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 14.6.
