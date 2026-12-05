# 20.2 Guides findings · Bere (becket-reviewer)

| | |
|---|---|
| Step | 20.2 of the review pipeline, in pass 20: Becket |
| Runs as | A script. No model tokens. |
| Stage | verify, right after the model findings are parsed (14.7) |
| Reads | `guides.json`, `findings.json`, `guides_check.inline` in `config.json` |
| Writes | `findings.json` (checker findings added) |

## 1. Mission

Put the checker's serious findings in the same stream as the model's, so they are deduplicated, capped, anchored and posted the same way, at no model cost.

## 2. What the script does

1. Take the in-scope findings whose level is listed in `guides_check.inline` (default `must`).
2. Add each to `findings.json` with id `G<nnn>`, type `refactor`, severity `minor` for `must` and `trivial` otherwise, the header `Becket guides | <level>`, the message, the rule, and how to keep it with `// style-check keep: <reason>` where the guide accepts one.
3. Mark them as decided by the checker: verification (pass 15) skips them, and no learning is needed to explain them.
4. Leave the other levels to the walkthrough count (18.8) and the CI annotations.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 20.2
```

## 4. Done when

- [ ] Every added finding names its rule and sits on a reviewed line.

## 5. Never

- Add a kept finding.
- Reword the checker's message into a different claim.
