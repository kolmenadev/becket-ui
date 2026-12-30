# 16.6 Fix formatting · Bere (becket-reviewer)

| | |
|---|---|
| Step | 16.6 of the review pipeline, in pass 16: filter |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `findings.json` |
| Writes | `findings.json` (fix block and agent prompt per finding) |

## 1. Mission

Give the author the shortest path to a fix: one click when the fix is exact, a clear diff when it is not, and a ready prompt for an agent.

## 2. What the script does

1. A fix that step 15.6 marked exact, on a finding fit for an inline comment, becomes a `suggestion` block. GitHub shows a commit button that replaces exactly the anchored lines.
2. Any other fix stays a `diff` block, for the author to apply by hand. So does code that holds a Bere marker, since the marker can't be posted as it is and a suggestion commits exactly what it shows.
3. Write the prompt for coding agents: the file, the lines and what to change, starting with an instruction to verify the finding against the current code first. It uses the reviewer's `AGENT:` line when there is one.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 16.6
```

## 4. Done when

- [ ] Every finding with an exact fix on a diff line has a `suggestion` block.
- [ ] Every live finding has an agent prompt.

## 5. Never

- Emit a `suggestion` block for a fix that is not exact: committing it would replace the wrong lines.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 16.6.
