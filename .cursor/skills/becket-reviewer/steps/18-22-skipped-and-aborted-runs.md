# 18.22 Skipped and aborted runs · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.22 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | open, then post |
| Reads | `pr.json` (skip reason), `review_status`, `abort_on_close` |
| Writes | `out/skip.md`, `out/skip-comment.json` or `out/walkthrough.json`, and `out/status-final.json` when there was nothing to review |

## 1. Mission

Never leave the author guessing. A review that does not run says why.

## 2. What the script does

1. At the start: when intake found a reason to skip, stop the review and, with `review_status` on, post the reason. Reasons: a draft, an ignored title keyword, an ignored author, a missing enabling label, a base branch that is not reviewed, `@bere ignore` in the description, too many files, no reviewable files, or no new commits since the last review.
2. `bere` is a required check, so a skip that is not an opt-out must still put it on the head commit. When the only reason is "no reviewable files after the filters" (the whole pull request holds none; a push that leaves nothing new to review in one that does is never a skip: it gets a full review, or a follow-up run when every change was already reviewed, MAV-527), and `commit_status` is on, set `bere` to `success` with "Review skipped: <reason>". When one of the PR's files couldn't be read (`not_reviewed` in `pr.json`), set it to `failure` with "Not reviewed: <files>" instead, whatever the lockfile gate or the workflow gate says, and name each file in the comment. Not when the last review's record names no `failed_checks`, being from before MAV-523: then the reason says so and no status is posted, unless a gate failed or a file couldn't be read (step 18.11). A draft, an ignored title, author or label, `@bere ignore`, too many files and no new commits post no status. When `path_filters` leave code unreviewed and nothing else to review, set `bere` to `failure` with "Review skipped: <reason>": no status would leave an earlier run's `success` on the same head standing. A description is cut at 140 characters.
   When the PR changes `pnpm-lock.yaml`, the status and the comment give the lockfile gate's result instead of "Review skipped", and a failed gate sets `failure` (`references/ci.md`, "The lockfile gate"). An outside PR that changes a workflow gets the workflow gate's result the same way, and with both the failed one gives the status. When `path_filters` leave code unreviewed too, the comment gives both, and the status names the failed gate, or the code when every gate passed.
   When the comment of an earlier skip is already there, it is edited to the new result. A walkthrough that holds a review, a complete state block anywhere in it, is left as it is: only intake requires the block at the very end (MAV-525). So a skip after a review says why only in the status, if it sets one: writing to that walkthrough could put back an older state over a review that was posted in the meantime, or, with another login's walkthrough, post the whole review again. A lock file counts as no code, so a filter that leaves out only lock files is a skip with no reviewable files, and passes unless a gate failed. One that is executable or on a risk path counts as code, so leaving it out fails.
   When a `CHANGES_REQUESTED` review of Bere's still stands (`request_changes_workflow` on), the skip does not post `success` at once: the run stays on the follow-up path, so the block is re-checked first. An unread file on a PR that already has a walkthrough takes that path too, with or without a new commit: the follow-up run names the file there and fails the status. The same holds while an unresolved thread's replies can't be read to the start (MAV-523), with or without a new commit. A failed `bere` alone doesn't put a rerun with no new commit on the follow-up path: the failure may come from a pre-merge check or a review that wasn't posted, and only a full review (`--full`) weighs those again. A follow-up, such as one a reply starts, doesn't pass over them either: a check it doesn't run keeps the failure the walkthrough's record holds, and a blocking finding the record holds that no comment of Bere's carries still blocks (MAV-523). That is also how the status clears without a new commit once a block is lifted by hand (a dismissal, or a resolve with no changes-requested review of Bere's left standing). A resolve while that review stands needs only a rerun, which follows up and re-checks the block. It lifts the block only when the thread's replies can be read to the start: otherwise the review keeps `bere` failing until an owner, member or collaborator dismisses it and runs a full review (`--full`), as `references/ci.md` says.
3. Before posting: with `abort_on_close` on, check that the pull request is still open. If it was closed or merged, post nothing more.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 18.22 --phase gate
python3 -I scripts/bere.py run --ws <workspace> 18.22 --phase abort
```

## 4. Done when

- [ ] A skipped review states its reason.
- [ ] A skip for "no reviewable files" leaves `bere` at `success`, or at the result of the lockfile gate or the workflow gate, or at `failure` when a file couldn't be read, so the required check appears.
- [ ] Nothing is posted to a closed pull request.

## 5. Never

- Review a draft that the config says to skip.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.22.
