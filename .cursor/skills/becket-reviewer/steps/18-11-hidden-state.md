# 18.11 Hidden state · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.11 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `pr.json`, `filtered.json`, `files.json`, `files-all.json`, `hunks.json`, `triage.json`, `formatted.json`, `batches.json`, `followup/summary.json`, `enforcement.json`, `findings.json`, the task states, the stored state of the last run |
| Writes | `out/walkthrough-state.md`, `last-run.json` |

## 1. Mission

Carry the review's memory on the pull request itself, so an incremental run works from any machine, including a fresh one in automation.

## 2. What the script does

1. Record the head SHA reviewed, the merge base it was measured from, the base branch's commit the review rules were read at, the list of reviewed commits, the fingerprints of the findings posted, and `selection`, which names how files were chosen for review (`MAV-533`). Record too, under `settled`, each earlier thread Bere judged `addressed` or `justified`, with the id of the author's newest reply at that point, even one Bere had already answered (0 when the author never replied). This run's verdicts replace earlier ones. A later run counts the thread answered, and a resolve of it settled, until the author writes again: this is how Bere's own resolve is told apart from the author's, who may sign in as the same login (MAV-522, MAV-524). The step runs after 19.3 so the record holds this run's verdicts. It records the failed error-mode checks (kind and name, as a custom check may share a scripted one's name) and the findings meant to go inline too, which a follow-up can't weigh again and keeps from the last full review (MAV-523). A record with no `failed_checks`, written before MAV-523, can't say a check failed, so intake doesn't take its head as reviewed: the next run reviews the whole PR and runs every check again, with no follow-up alone. When the filters leave no file to review, no check runs again, so that run neither follows up nor posts a status, with `--full` too, which doesn't lift the filters: the status stays as the last review left it until a run with a file to review runs the checks again. A failed lockfile or workflow gate, a file intake couldn't read (MAV-534), or code that `path_filters` leave unreviewed, still fails it (step 18.22). That holds when no finished status confirms the record, too, and a follow-up on such a record leaves `failed_checks` out of the one it writes. A follow-up on a walkthrough that holds no record at all, as a skipped run leaves it, names them: no earlier check can have failed.
2. Record the ledger: for each file of the pull request whose every hunk a review covered (triage approved it, or a review call that passed its checks held all of it), a hash of each hunk. A file with no hunk (a rename, a mode change, an image git shows as binary) has one hash of its own, so a later run can tell it from a new one; an SVG or another text file the filters leave out has none, and nor does a binary no filter names. A file that was skipped (too large, or a repeat of another) or has a hunk no call read isn't in it. That includes a deleted file triage sent on, since step 14.4 packs no hunk without a new side, and a hunk split over several calls that also removes lines, since those carry only its new side. It isn't in it, so the next review reads it whole. A follow-up covers nothing new and carries the ledger over (MAV-528). The state also names the commit where a review last read something, for a run that passes on it.
3. Encode it and put it in an HTML comment at the end of the walkthrough comment.
4. Intake reads it back at the next run: it gives the starting commit of the incremental diff and the findings already raised. Only a block at the very end of Bere's comment counts; one higher up is PR text the walkthrough copied, such as a file path (MAV-525). The block counts only when a Bere login finished a `bere` status on the commit it names; without one, or when the statuses can't be read, intake ignores the whole block and the review is a full one (MAV-527). A state without a merge base, without a ledger or with another `selection` (from a review that chose files another way, such as one that filtered code out by its path) makes it a full review too, and so does a change to the review rules on the base branch since the commit they were last read at (Bere's config, `learnings.md`, the guides), merged into the pull request or not; the walkthrough says so (MAV-529).
5. A copy is kept in the workspace as `last-run.json`.
6. Step 18.7 drops the ledger as a whole when the comment would pass GitHub's 65,536 characters, so the next review is a full one. A ledger takes about 40 characters a hunk and 1.4 times each path: 100 files with 4 hunks each need about 25,000.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 18.11
```

## 4. Done when

- [ ] The state block holds the head SHA and the merge base of this run.

## 5. Never

- Store secrets, tokens or file contents in the state.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.11.
