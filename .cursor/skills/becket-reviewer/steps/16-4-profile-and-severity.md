# 16.4 Profile and severity · Bere (becket-reviewer)

| | |
|---|---|
| Step | 16.4 of the review pipeline, in pass 16: filter |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `findings.json`, `learnings-suppress.json`, `profile` in `config.json` |
| Writes | `findings.json` (dropped findings marked, headers set) |

## 1. Mission

Set how much is posted. `chill` keeps the review to what matters; `assertive` also posts nitpicks.

## 2. What the script does

1. Drop the findings listed by step 16.3, except any of severity critical.
2. Under `chill`, the default, drop every finding of type `nitpick`. Under `assertive`, keep them; they are labelled as nitpicks.
3. Give each surviving finding its header, in the form `_issue type_ | _severity_`, for example `_Potential issue_ | _Major_`.
4. A team that wants fewer comments still can add a catch-all `path_instructions` entry; that acts earlier, on the review prompt.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 16.4
```

## 4. Done when

- [ ] Every live finding has a header.
- [ ] Under `chill` no nitpick is live.

## 5. Never

- Change a severity here. Only verification changes a severity.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 16.4.
