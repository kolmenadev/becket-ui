# 15.4 Verification loop · Bere (becket-reviewer)

| | |
|---|---|
| Step | 15.4 of the review pipeline, in pass 15: verification |
| Runs as | A script. No model tokens. |
| Stage | verify |
| Reads | `verify/<finding id>/output-*.txt`, `verify.max_rounds` in `config.json` |
| Writes | nothing; it reports the rounds used and left |

## 1. Mission

Let a first answer raise a follow-up question, and stop there. An open-ended loop is where review cost runs away.

## 2. What the script does

1. Count the rounds a finding has used: one per script that ran.
2. Report how many are left. The limit is `verify.max_rounds`, two by default.
3. When no round is left, step 15.3 refuses further scripts and the verifier must write its verdict, `inconclusive` if the evidence is not enough.
4. After the stage, report the total: findings checked and rounds used.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 15.4 --finding <finding id>
```

## 4. Done when

- [ ] No finding used more rounds than the limit.

## 5. Never

- Raise the limit for one finding during a review.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 15.4.
