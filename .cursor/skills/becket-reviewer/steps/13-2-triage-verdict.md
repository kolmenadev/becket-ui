# 13.2 Triage verdict · Bere (becket-reviewer)

| | |
|---|---|
| Step | 13.2 of the review pipeline, in pass 13: summarise and triage |
| Runs as | A script. No model tokens. |
| Stage | summarise, then group |
| Reads | `files.json`, `hunks.json`, `summaries/*.md`, `context/look-for.json` |
| Writes | `summaries/<file id>.md` for rule-approved files, `triage.json`, cleaned summaries |

## 1. Mission

Keep trivial files out of the expensive review pass. Code reads the verdict, never a model, so the decision costs nothing and cannot drift.

## 2. What the script does

1. Phase `pre`, before step 13.1: approve by rule, with no model call, a file whose change is a rename only, whitespace or formatting only, or comments only (in languages whose comment marks it knows). A changed line counts as a comment only when the whole line is one: a `//` or `#` line, a blank or `*` line inside a block comment that closes within the hunk, with nothing after its `*/`, or a `/* … */` alone on its line. Code after a closing `*/`, a `*` line with no block open in the hunk, any other line inside a block (a `/*` inside a multi-line string opens no comment), a second `/*` inside a block (Rust, Swift and Kotlin nest them), and a comment mark added or removed around unchanged code all go to the model. Plain `.css` has no `//` comment, so the rule doesn't read `.css` files. The formatting rule runs first and approves only changes to indentation, line ends and blank lines; in Python, YAML and Makefiles, where indentation is code, only line ends and blank lines. Whitespace inside a line, and a line break inside a line (a lone carriage return, U+2028 or U+2029), go to the model. So does a line that moves, within a hunk or to another one, since the formatting rule compares each hunk whole, in order. Neither rule reads strings, so a hunk with a multi-line string opener on any line (a backtick, `"""`, `'''`, a heredoc `<<`, a YAML `|` or `>` block, or a backslash at the end of a line, which continues a string or a C `//` comment) goes to the model; a string that opens and closes outside the hunk is not seen. It writes a one-line summary and `[TRIAGE]: APPROVED` for each.
2. A risk file is never approved by rule.
3. Phase `parse`, after step 13.1: match `[TRIAGE]: NEEDS_REVIEW|APPROVED` in every summary with a regular expression.
4. A summary with no triage line counts as `NEEDS_REVIEW`. So does every risk file, whatever the line says, and every file a "Look for" learning's glob matches, unless a rule approved it (a rename, formatting or comments only).
5. With `review_simple_changes: true` in the config, every file is `NEEDS_REVIEW`.
6. Strip the triage line from each summary and write `triage.json`: path, verdict, and whether a rule or the model decided.

## 3. Triage criteria

These go into the brief of step 13.1, word for word.

- `NEEDS_REVIEW`: any modification to logic or functionality, even a minor one. This includes changes to control structures, function calls and variable assignments that could change behaviour.
- `APPROVED`: only very minor changes that do not affect logic: typos, formatting, renaming for clarity.
- Weigh the number of lines changed, the potential impact on the overall system, and the likelihood of new bugs or security vulnerabilities.
- When in doubt: `NEEDS_REVIEW`.

## 4. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 13.2 --phase pre
python3 -I scripts/bere.py run --ws <workspace> 13.2 --phase parse
```

## 5. Done when

- [ ] `triage.json` has a verdict for every file that is not skipped.
- [ ] No summary still holds a `[TRIAGE]` line.
- [ ] Every risk file is `NEEDS_REVIEW`.

## 6. Never

- Ask a model for a verdict the triage line already states.
- Approve a risk file.

## 7. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 8. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 13.2.
