# 20.1 Becket guides check · Bere (becket-reviewer)

| | |
|---|---|
| Step | 20.1 of the review pipeline, in pass 20: Becket |
| Runs as | A script. No model tokens. |
| Stage | review, before the prompts are assembled |
| Reads | the checkout at the reviewed commit, `guides_check` in `config.json`, `files.json`, `hunks.json` |
| Writes | `guides.json` |

## 1. Mission

Let the repo's own checker decide every rule a parser can, so no model is paid to find a single-use name, a `get` prefix or a TODO without a ticket, and so Bere and the commit hook never disagree.

## 2. What the script does

1. In CI's keyed review job, `BERE_GUIDES_FROM` names the `guides.json` the keyless prep job wrote: read it as data, keep only well-formed checker lines, and go on at step 6. Node never starts there, whatever the workspace says (references/ci.md).
2. Skip with a reason when the check is off, there is no git checkout, the checkout is not at the reviewed commit, the checker script is missing, `node` is not installed, or pnpm didn't install the checkout's dependencies. For a pull request from a fork, that last reason says not to install the checkout, because installing it runs the PR's code.
3. Pick the base: the PR's base commit, else `origin/<base branch>`, else `origin/main`, else `main`, whichever the checkout knows.
4. Run `node .cursor/skills/becket-guides/scripts/style-check.mjs --base <base>` in the checkout, with `GITHUB_ACTIONS` removed so the output is plain text. Exit 0 means no findings, 1 means findings; anything else is a failure, recorded with the last lines of its error.
5. Parse every `path:line [level] message — rule` line, and the "Kept on purpose" list with each reason.
6. Mark a finding in scope when its line is one this review covers (the PR's own changes; on a re-review, those in a hunk that changed since). Count the in-scope findings per level.
7. When the check ran, the review prompts (14.2) say which rules were decided by the script, so the reviewers leave them alone.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 20.1
```

It prints one line: the base, the counts per level and the number kept on purpose.

## 4. Done when

- [ ] `guides.json` has a `status` of `ran`, `skipped` or `failed`, with the reason when it did not run.
- [ ] Every finding carries `in_scope`.

## 5. Never

- Run the checker with `--hook` or `--once`: those record findings as seen and would let a later commit through.
- Change files in the checkout.
