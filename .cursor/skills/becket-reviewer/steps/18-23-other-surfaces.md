# 18.23 Other surfaces · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.23 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `findings.json`, `filtered.json` |
| Writes | `out/findings.ndjson` |

## 1. Mission

Give other tools the review in a form they can read line by line, with no pull request involved.

## 2. What the script does

1. Write one `finding` event per finding: id, file name, lines, issue type, severity, title, comment, suggestions and fix instructions.
2. End with a `complete` event that carries the status and the finding count.
3. GitHub is the only platform this pack posts to. For another platform, feed the payloads in `out/` to your own adapter.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 18.23
```

## 4. Done when

- [ ] `out/findings.ndjson` ends with a `complete` event whose count matches the findings.

## 5. Never

- Claim a clean review from an empty file: check the `complete` event.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.23.
