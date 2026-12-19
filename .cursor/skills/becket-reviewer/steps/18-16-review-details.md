# 18.16 Review details · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.16 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `files.json`, `triage.json`, `verify-plan.json`, `config.json`, the usage log |
| Writes | `out/review-details.md` |

## 1. Mission

Let the reader see the limits of the review: which files it read, which it skipped and why, what context it used, and what it cost.

## 2. What the script does

1. With `review_status` off, write nothing.
2. Otherwise write a collapsed section with: the configuration source, the review profile and the routing profile; the commit range; the context used (guideline files, learnings); how many findings were verified, or why none were; the model calls by model and effort, with estimated tokens.
3. Then the file lists: selected for processing, ignored by path filters, with no reviewable changes, approved at triage, skipped as similar, skipped as too large. A file marked as binary that isn't an image, font, archive or PDF isn't in these folded lists: step 18.17 names it above them.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 18.16
```

## 4. Done when

- [ ] Every changed file appears in exactly one list.
- [ ] The model calls and their settings are stated.

## 5. Never

- Leave a skipped file out of the lists.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.16.
