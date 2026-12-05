# 14.7 Parsing and anchoring · Bere (becket-reviewer)

| | |
|---|---|
| Step | 14.7 of the review pipeline, in pass 14: review |
| Runs as | A script. No model tokens. |
| Stage | verify |
| Reads | `raw/*.txt`, `hunks.json`, `files.json` |
| Writes | `findings.json` |

## 1. Mission

Turn text into records that every later step can filter, verify and post, each tied to lines that exist in the diff.

## 2. What the script does

1. Find each entry by its range line and collect its text up to the next `---`.
2. Split the header into type, severity and title. Pull out the first `diff` block as the fix, the `VERIFY:` line as the claim, and the `AGENT:` line as the fix instruction.
3. Strip line-number prefixes that leaked into a `diff` block.
4. Discard `LGTM!` entries.
5. Check that the range lies inside one hunk of the file. If it does not, move it to the hunk with the greatest line overlap and add a note with the original lines. A moved finding loses its fix.
6. A range that overlaps no hunk is kept without an anchor. Step 16.5 sends it to the review body.
7. Give each finding an id and a fingerprint (path, title words and the code on its lines), used later to spot repeats.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 14.7
```

## 4. Done when

- [ ] Every parsed entry is in `findings.json` with an id, a type, a severity and a fingerprint.
- [ ] Every anchored finding lies inside one hunk.

## 5. Never

- Guess a line range for an entry that has none.
- Keep the fix of a finding whose range was moved.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 14.7.
