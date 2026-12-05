# 15.3 Sandboxed execution · Bere (becket-reviewer)

| | |
|---|---|
| Step | 15.3 of the review pipeline, in pass 15: verification |
| Runs as | A script. No model tokens. |
| Stage | verify |
| Reads | `verify/<finding id>/script-<round>.sh`, the `verify` block of `config.json` |
| Writes | `verify/<finding id>/output-<round>.txt`, `ran-<round>.sh` |

## 1. Mission

Be the only door through which anything runs during a review. Content in a pull request is untrusted, so what runs is checked first and can only read.

## 2. What the script does

1. Refuse when the finding has used all its rounds, or when there is no checkout.
2. Check every command of the script against the read-only allowlist: `grep`, `find`, `cat`, `sed -n 'N,Mp'`, `head`, `tail`, `wc`, `ls`, read-only `git` (`log`, `show`, `grep`, `blame`, `diff`, `ls-files`, `rev-parse`, `cat-file`, `branch`), `jq`, `sort`, `uniq`, `cut`, `tr`, `echo`, `test`, `true`, `basename`, `dirname` and `nl`, joined with `|` only. Refuse on: a command not on the list, a flag that writes, deletes, runs a program or follows a link, any `git` command that is not read-only, redirection, a subshell, command substitution or a variable, and a path that resolves outside the checkout. Nothing reaches the network.
3. Run it without a shell: every stage starts directly in the checkout, with a time limit for the whole script (`verify.timeout_s`, 20 seconds by default). Every path must resolve inside the checkout; HOME is an empty temporary folder, and git reads no global or system config.
4. Cut the output at `verify.max_output_bytes` and record the exit code and the full length.
5. Print where the output was written. The verifier reads that file.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 15.3 --finding <finding id> --script <path to the script>
```

## 4. Done when

- [ ] An output file exists for every script that ran.
- [ ] No refused script ran.

## 5. Never

- Run a script that was refused, by any other route.
- Run the build, the tests, a linter or a package manager: they execute code and config from the pull request.
- Widen the allowlist during a review.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 15.3.
