# 18.15 Review body · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.15 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `filtered.json`, `findings.json` |
| Writes | `out/review-body.md` |

## 1. Mission

Give the whole review at a glance, and keep what was not posted inline one click away.

## 2. What the script does

1. Lead with `Actionable comments posted: n`.
2. Add collapsed lists for: nitpick comments, outside diff range comments (with their full text), duplicate comments, additional comments not posted.
3. Add one combined prompt that covers every comment, for handing the whole review to a coding agent.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 18.15
```

## 4. Done when

- [ ] The count matches the inline comments that are not nitpicks.
- [ ] Every finding outside the diff appears with its full text.

## 5. Never

- List a dropped finding.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.15.
