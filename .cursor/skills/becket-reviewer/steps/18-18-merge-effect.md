# 18.18 Merge effect · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.18 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | branch protection of the base branch, through the GitHub CLI |
| Writes | `out/merge-effect.json` |

## 1. Mission

Tell the user what the review's verdict will do in practice. A request for changes blocks only where branch protection requires reviews.

## 2. What the script does

1. Read the protection rules of the base branch. This is a read-only call.
2. Report whether required reviews are on, and whether the `bere` status is a required check.
3. Without access to branch protection, which needs admin rights, report `unknown` and say why.

## 3. How to run it

```bash
python3 scripts/bere.py run 18.18 --ws <workspace>
```

## 4. Done when

- [ ] `out/merge-effect.json` holds both answers, or `unknown` with the reason.

## 5. Never

- Change a branch protection rule.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.18.
