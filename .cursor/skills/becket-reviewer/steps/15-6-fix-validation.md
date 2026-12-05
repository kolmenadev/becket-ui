# 15.6 Fix validation · Bere (becket-reviewer)

| | |
|---|---|
| Step | 15.6 of the review pipeline, in pass 15: verification |
| Runs as | A script. No model tokens. |
| Stage | learn |
| Reads | `findings.json`, `hunks.json` |
| Writes | `findings.json` (each fix marked as exact or not) |

## 1. Mission

A committable suggestion replaces exactly the anchored lines. A fix that does not match them would corrupt the file when committed, so it is caught here.

## 2. What the script does

1. For each finding with a fix, take the `-` and context lines of its `diff` block and compare them with the current lines of the anchored range.
2. If they match, the fix is exact: its `+` and context lines become the replacement.
3. If the `-` lines match a smaller run inside the range, narrow the anchor to that run.
4. If they do not match, or the range is not fully inside the diff, mark the fix as not exact. It stays a `diff` block for the author to apply by hand.
5. Nothing is built and no test is run. Whether a fix compiles or passes is not checked here.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 15.6
```

## 4. Done when

- [ ] Every fix is marked exact or not, with the reason when it is not.

## 5. Never

- Mark a fix exact when a single line differs.
- Run the project's build or tests to validate a fix.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 15.6.
