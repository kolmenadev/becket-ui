# 18.17 Review event · Bere (becket-reviewer)

| | |
|---|---|
| Step | 18.17 of the review pipeline, in pass 18: post to the pull request |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `filtered.json`, `findings.json`, `enforcement.json`, `context/review-threads.json`, `followup/summary.json`, `context/bere-blocks.json`, `context/coderabbit-ledger.jsonl`, `files-all.json`, `request_changes_workflow` and `request_changes_at`, the author and the signed-in user in `pr.json` |
| Writes | `out/review-event.json`, `out/merge-risk.json`, `out/merge-risk.md`, `out/dismissal-<review id>.json` for each block Bere lifts, `out/second-opinion.json` when it asks CodeRabbit |

## 1. Mission

Say with the right weight what the review found: block the merge for what matters, comment on the rest, and lift the block once it's dealt with.

## 2. What the script does

1. By default the review is a plain comment.
2. List what blocks. That means this review's findings on changed lines at `request_changes_at` (default `major`) or above, and Bere's earlier threads at that severity that are still open (not resolved, not answered for good, and not judged fixed or justified by step 19.3 in this run). Whatever rates the merge risk High blocks at any threshold: a security finding, or a major finding in a risk file. Whether a file is a risk file is judged on the whole PR (`files-all.json`), so an earlier thread keeps its risk on a re-review that only reads the new commits. Findings outside the diff never block, at any severity, because no thread can settle them. The guides checker's findings don't block either, because their levels aren't severities.
3. With `request_changes_workflow` on: request changes while something blocks, an `error` check failed, or a file was not reviewed. Otherwise it stays a comment. Bere never approves, because lesser comments may still be open.
4. GitHub keeps each reviewer's last approve, request or dismissal, and a plain comment doesn't replace it. Intake records, for each Bere login (laptop and CI apart), a last review that requested changes (`context/bere-blocks.json`). When nothing blocks and no file is left unreviewed, prepare a dismissal for each. This step only stages it: step 18.21 sends it, after the walkthrough that records the verdicts it rests on, so a failed walkthrough holds it, as in `send`. It runs in follow-up-only runs too, and intake starts one when a block stands with no new commit, because resolving a thread starts no run.
5. When Bere's earlier threads couldn't all be read, or its reviews couldn't be read, nothing is dismissed, and step 18.21 keeps the status failed while a block may stand. An empty list from a failed read proves nothing.
6. Rate the merge risk from what can block and the failed checks, and name outside-diff findings on their own line, unrated (`references/becket.md` §5): the level, what drives it, and the commit it covers, in `out/merge-risk.md` for the walkthrough. Name there each file intake couldn't read (`not_reviewed` in `pr.json`), with the reason: a file git marks as binary that isn't an image, font, PDF or `.zip`.
7. Ask CodeRabbit for a second opinion when Bere can't settle something itself and `second_opinion` lists the reason: `high` (the merge risk is High), `inconclusive_major` (verification couldn't confirm a finding at major or above), `unclear_blocking` (a reply on a blocking thread couldn't be judged), `tooling` (a file in the whole PR matches `second_opinion_paths`: CI, hooks, scripts, Python). CodeRabbit ignores `@coderabbitai review` when a bot posts it, so Bere adds the `second_opinion_label` label (`coderabbit-review`), which `.coderabbit.yaml` lists under `reviews.auto_review.labels`, and posts one note with the reasons and a `bere:second-opinion:<head>` marker, at most once per head commit (intake reads the marker only at the very end of Bere's own comments, where the note puts it: one higher up is PR text Bere copied, MAV-525). The note names the commit and holds no command. When a later head needs no second opinion, the note is edited once (`out/second-opinion-outdated.json`): a line in front says `Outdated: covers <old sha>. The latest review of <new sha> is in the walkthrough.`, and the marker stays. The merge risk names the reasons. CodeRabbit reviews only on request here, so this is the only way it runs. The label comes off on the next run once CodeRabbit has reviewed since the latest marker, or when no second opinion is due, and goes off before it is added again for a new head, so later pushes start no reviews. When CodeRabbit answers with its rate-limit notice, `bere-retry.yml` asks again on the same head once the stated wait has passed (`coderabbit-retry`, ci.md section 2).
8. Weigh each due reason by CodeRabbit's yield (`second_opinion_yield`, MAV-392), from `context/coderabbit-ledger.jsonl` (the ledger at the base commit). For each file group the reason covers (`tooling`: only the groups with a tooling file), take the last `window` (10) reviews asked for that reason in that group and count the valid CodeRabbit findings there that no Bere finding overlapped. Ask when a group has fewer than 10 reviews recorded or any such finding; skip when none has, unless the PR number is divisible by `sample` (5). A High merge risk, an open security finding or a file under `always_paths` (`.github/workflows/**`) always asks; the last two are reasons of their own (`security`, `always_path`), so they ask even when no other reason holds. Earlier skip marks in the walkthrough are kept, hidden, so a review saved on an earlier head stays counted. `merge-risk.md` names the yield behind each ask; a skipped reason gets a "No second opinion for" line with its yield and a hidden `<!-- bere:second-opinion-skip:<reason>:<group> -->` mark, and `merge-risk.json` lists every decision under `second_opinion_yield`. The ledger's titles are never read.
9. GitHub does not let an author request changes on their own pull request. When the signed-in user is the author, the event falls back to a plain comment, and blocking rests on the `bere` status of step 18.21, which fails while something blocks.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 18.17
```

## 4. Done when

- [ ] The event is `COMMENT` or `REQUEST_CHANGES`, with its reason and the list of what blocks.

## 5. Never

- Approve.
- Dismiss a review that isn't Bere's own changes-requested one.
- Say anything to CodeRabbit beyond the one label and the note: `send` refuses any other label, label removal path or comment body, and edits only Bere's own second-opinion note, only by that one line in front.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 18.17.
