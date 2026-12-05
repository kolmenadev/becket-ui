# 17.6 Check enforcement · Bere (becket-reviewer)

| | |
|---|---|
| Step | 17.6 of the review pipeline, in pass 17: pre-merge checks |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `checks.json`, `request_changes_workflow` in `config.json` |
| Writes | `enforcement.json` |

## 1. Mission

Make the consequence of a failed check predictable: a warning informs, an error blocks, and only when the team has switched blocking on.

## 2. What the script does

1. A failed check in `warning` mode informs and never blocks.
2. A failed check in `error` mode blocks the review only when `request_changes_workflow` is on. With `fail_status_on_error_checks`, the default, it fails the `bere` status either way.
3. When it blocks, step 18.17 requests changes and step 18.21 sets the commit status to failure.
4. When errors failed but blocking is off, record a note that says so.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 17.6
```

## 4. Done when

- [ ] `enforcement.json` says whether the run blocks, and lists the failures by mode.

## 5. Never

- Block on an inconclusive check.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 17.6.
