# 17.3 Custom checks · Bere (becket-reviewer)

| | |
|---|---|
| Step | 17.3 of the review pipeline, in pass 17: pre-merge checks |
| Runs as | A script. No model tokens. |
| Stage | review |
| Reads | `pre_merge_checks.custom_checks` in `config.json` |
| Writes | `custom-checks.json` |

## 1. Mission

A custom check is a rule in plain language with a mode. Load them once, and reject a malformed one before a model spends tokens on it.

## 2. What the script does

1. Read each entry: `name`, `mode` (`warning` or `error`) and `instructions`.
2. Refuse an entry with no name, a name over 60 characters, a mode that is neither `warning` nor `error`, or no instructions. Record the reason.
3. Write the valid and the refused checks to `custom-checks.json`.

## 3. Writing a good check

State four things in the instructions: what to review, when to fail, what not to flag, and when to pass. Say when to return inconclusive if evidence may be missing. Start a new check in `warning` and promote it to `error` only once it is reliable for the repository.

```json
{"name": "Query parameterisation", "mode": "warning",
 "instructions": "Review all new or modified database query construction. Fail if a query is built by concatenating untrusted input into the query text. Do not flag queries composed from fixed, code-defined fragments. Pass when no untrusted value can alter the query structure."}
```

## 4. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 17.3
```

## 5. Done when

- [ ] Every valid check has a name, a mode and instructions.
- [ ] Every refused check has a reason.

## 6. Never

- Fix a malformed check by guessing what was meant.

## 7. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 8. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 17.3.
