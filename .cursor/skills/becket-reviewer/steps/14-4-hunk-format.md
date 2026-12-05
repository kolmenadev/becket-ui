# 14.4 Hunk format · Bere (becket-reviewer)

| | |
|---|---|
| Step | 14.4 of the review pipeline, in pass 14: review |
| Runs as | A script. No model tokens. |
| Stage | review |
| Reads | `hunks.json`, `worklist.json` |
| Writes | `formatted.json` |

## 1. Mission

Print the line numbers in the prompt so the reviewer reads them and never has to count. GitHub anchors comments on new-file line numbers, so these are the numbers that matter.

## 2. What the script does

1. Write `---new_hunk---`, then every line of the new side prefixed with its new-file line number and a colon. The marker line also names the lines that were added or changed.
2. Write `---old_hunk---`, then the replaced code with no line numbers.
3. The assembly step adds `---comment_chains---` when existing threads are included, and closes each hunk with `---end_change_section---`.
4. A hunk larger than one call is split by lines into parts, each formatted the same way.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 14.4
```

## 4. Output format

```text
---new_hunk---  (lines added or changed: 42-44)
41: export function total(items) {
42:   let sum = 0
43:   for (const item of items) sum += item.price * item.qty
44:   return sum
45: }

---old_hunk---
export function total(items) {
  return items.length
}
```

## 5. Done when

- [ ] Every line of a new hunk carries its new-file line number.
- [ ] No old hunk carries line numbers.

## 6. Never

- Number the old hunk.
- Renumber lines from 1: the numbers are those of the new file.

## 7. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 8. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 14.4.
