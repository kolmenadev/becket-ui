# 19.1 Follow-up selection · Bere (becket-reviewer)

| | |
|---|---|
| Step | 19.1 of the review pipeline, in pass 19: follow up on earlier comments |
| Runs as | A script. No model tokens. |
| Stage | review |
| Reads | `context/review-threads.json`, `files.json`, `hunks.json`, files of the checkout |
| Writes | `followup/candidates.json`, `followup/input.md` |

## 1. Mission

Find the earlier comments worth a second look. A comment whose code has not changed and that nobody answered cannot have been addressed, so it stays open without any model call.

## 2. What the script does

1. Intake fetched this reviewer's own review threads, with GitHub's resolved and outdated flags. Take the unresolved ones.
2. A thread is a candidate when GitHub marks it outdated (the lines it sits on changed), when its file is among those changed since the last review (any file of the pull request, when a full review runs because nothing can say what changed), or when the author replied on it and Bere hasn't answered that reply yet. A thread is answered when Bere's final reply came after the author's last reply, when Bere's record (step 18.11) holds an `addressed` or `justified` verdict for that reply (for Bere's own comment when the author never replied), or when the CI bot reacted to it; intake reads the reactions through REST, which names the bot that left them and says it is one. A person's reaction never answers a thread, whatever the login (MAV-524), and a thread whose replies can't be read to the start is never answered (MAV-523). A thread the PR's author resolved is still open unless Bere's record settles it (MAV-522), and a record never settles one whose replies weren't read to the start, since the author's last word could be on the unread page. A reply is Bere's own only when it comes from a Bere login and carries Bere's marker: the author often signs in as the login Bere posts as locally. A reply such as "Invalid: …" changes no code and still needs a verdict, so intake runs the follow-up alone when it is the only thing new. A thread whose replies can't be read to the start is never a candidate: it stays open and blocking, since a verdict could settle it without what the unread page holds.
3. Every other thread sits on unchanged code with no answer. It is recorded as still open and nothing more is done with it.
4. For each candidate, write one section to `followup/input.md`: the earlier comment, the author's last reply, the guide sections that reply names (a heading written after `§`, or a guide file by name, quoted from where intake read the guides, the base commit or, with none, the checkout, and nothing when the reply cites none), each other repository file the reply or the comment names, once however often it is named and from the comment alone when nobody replied (first the lines they point to, every `path:12-20` for it up to 60 new lines, a number past six digits being no span, then up to four places a backticked name sits in the file, 80 lines in all; then the file's changes; a bare file name counts when one file has it, a path outside the diff and the checkout, or a symlink that resolves outside the checkout or can't be resolved, adds nothing, and the reply's files come first within 6,000 characters per thread), the changes to that file since the last review, and the current code around the comment's line, read from the checkout.
5. Mark a candidate as critical when its comment was critical or a security finding, or its file is a risk file. That raises the setting of its verdict task.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 19.1
```

## 4. Done when

- [ ] Every unresolved thread of this reviewer is either a candidate or recorded as unchanged.
- [ ] Every candidate has a section in `followup/input.md`.

## 5. Never

- Follow up on another reviewer's thread.
- Treat a resolved thread as open.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- This step is an addition to the reference description, which covers steps 13 to 18 in detail; it implements that description's step 19.
