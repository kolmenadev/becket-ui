# 14.1 Work list · Bere (becket-reviewer)

| | |
|---|---|
| Step | 14.1 of the review pipeline, in pass 14: review |
| Runs as | A script. No model tokens. |
| Stage | review |
| Reads | `files.json`, `triage.json` |
| Writes | `worklist.json` |

## 1. Mission

Send to review only what needs it: files triaged `NEEDS_REVIEW`, minus those skipped as too large or as repeats.

## 2. What the script does

1. Take every file that is not skipped and whose triage verdict is `NEEDS_REVIEW`.
2. On an incremental run the file list already holds only files changed since the last reviewed commit that are still part of the pull request. A file changed and later reverted is not on it. When that would leave nothing of a pull request that has reviewable files, the run is a follow-up if the pull request is exactly the one already reviewed, and otherwise the list holds the whole pull request.
3. Write the file ids to `worklist.json`.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 14.1
```

## 4. Done when

- [ ] `worklist.json` lists only `NEEDS_REVIEW` files that are not skipped.

## 5. Never

- Add an approved file back because it looks interesting.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 14.1.
