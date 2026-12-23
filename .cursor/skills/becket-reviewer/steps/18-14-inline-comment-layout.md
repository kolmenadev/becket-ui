# 18.14 Inline comment layout · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.14 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `findings.json` |
| Writes | `out/comments/<finding id>.md` |

## 1. Mission

Make every comment read the same way, so the author finds the problem, the evidence and the fix in the same place each time.

## 2. What the script does

1. 1. The header: `_issue type_ | _severity_`.
2. 2. A bold one-line title, then the explanation.
3. 3. A note when the comment was moved into a hunk, and the other locations when the issue repeats.
4. 4. A collapsed analysis chain: each verification script and its output, then the verdict.
5. 5. The fix: a `suggestion` block or a `diff` block.
6. 6. A collapsed prompt for coding agents.
7. 7. A hidden marker with the finding's fingerprint, which is how step 16.2 recognises the comment later.
8. 8. `<` in the PR's and the model's text goes out as `&lt;`, except in code, where only the start of a Bere marker changes (`references/pipeline-reference.md`, section 18.14).

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 18.14
```

## 4. Done when

- [ ] Every posted comment has a header, a title, an explanation, an agent prompt and the marker.

## 5. Never

- Leave out the marker: without it the next run cannot recognise the comment.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.14.
