# 19.3 Follow-up actions · Bere (becket-reviewer)

| | |
|---|---|
| Step | 19.3 of the review pipeline, in pass 19: follow up on earlier comments |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `followup/candidates.json`, `followup/verdicts-*.json`, `follow_up` in `config.json` |
| Writes | `followup/summary.json`, `out/followup.json` |

## 1. Mission

Tell the author, on the thread itself, that a comment was dealt with, and clear it out of the way.

## 2. What the script does

1. For each comment judged `addressed`, prepare a reply on its thread: `Addressed in commit <sha>.` followed by the evidence.
2. With `follow_up.resolve` on, the default, also resolve the thread. With it off, the reply is posted and the thread stays open.
3. Comments judged `not_addressed` or `unclear`, and comments with no verdict, are left exactly as they are.
4. Write the counts to `followup/summary.json`. The review details and the report show them.
5. In a dry run, the default, the actions are written to `out/followup.json` and listed in `out/POSTING-PLAN.md`. They are sent when posting is on, or later by `send`. Sending twice does nothing the second time.

## 3. How to run it

```bash
python3 scripts/bere.py run 19.3 --ws <workspace>
```

## 4. Done when

- [ ] Every addressed comment has one prepared reply.
- [ ] No action is prepared for a comment that is not addressed or unclear.

## 5. Never

- Resolve a thread without a verdict of `addressed`.
- Reply on a thread that stays open, to say it is still open.
- Resolve another reviewer's thread.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- This step is an addition to the reference description, which covers steps 13 to 18 in detail; it implements that description's step 19.
