# 19.3 Follow-up actions · Bere (becket-reviewer)

| | |
|---|---|
| Step | 19.3 of the review pipeline, in pass 19: follow up on earlier comments |
| Runs as | A script. No model tokens. |
| Stage | post |
| Reads | `followup/candidates.json`, `followup/verdicts-*.json`, `follow_up` in `config.json` |
| Writes | `followup/summary.json`, `out/followup.json` |

## 1. Mission

Tell the author, on the thread itself and in a glance, that a comment was dealt with. The author already said what changed, so Bere reacts and adds one line rather than retelling the fix. Where `follow_up.resolve` is on, Bere resolves the thread once it has confirmed and the author has replied. A thread the PR's author resolves still blocks: the author's resolution never lifts a block, even when the author signs in as a Bere login. Only Bere's own verdict (`addressed` or `justified`), or a resolve by an owner, member or collaborator who isn't the author, settles it (MAV-522).

## 2. What the script does

1. Prepare one action per thread, by verdict. The reaction goes on the author's last reply; when nobody replied, there is only the reply.

   | Verdict | Reaction | Reply |
   |---|---|---|
   | `addressed`, nothing left | 🚀 | none |
   | `addressed`, with a `follow_up` | 👍 | `🐝 One more thing: <follow_up>` |
   | `justified` | 👍 | none |
   | `not_addressed` and `certain`, and the author replied | none | `🐝 This still applies: <evidence>` |
   | `unclear`, or a `not_addressed` that is only `likely`, and the author replied | none | `🐝 I can't settle this from what I can see: <evidence> A maintainer can decide and resolve it.` |

   An author who replied always gets an answer: a confirmation, a counter-argument, or what Bere could not check. Silence on a reasoned "Invalid" left the PR blocked with nobody told why (MAV-361). The author already said what they changed, so agreeing is a reaction. A reply only says what the author hasn't: what a fix still misses, or why an argument doesn't hold. The reaction goes on the author's last reply, or on Bere's own comment when the author only pushed a fix.

   Bere's verdict on the author's last word answers the thread, and a newer reply from the author reopens it. Step 18.11 records each `addressed` or `justified` verdict, with the author's newest reply, in the walkthrough's hidden state; a later run reads that record. A reaction answers the thread only when the CI bot left it: on a laptop Bere reacts as the login the maintainer signs in with, so a reaction there can't be told from a person's (MAV-524). A thread whose replies can't be read to the start is never answered (MAV-523). A reply carries a hidden marker naming the reply it answered, so that reply isn't weighed twice. A reaction that fails counts the action as failed; a later `send` retries it, except on a thread whose replies can't be read to the start. `send`, and the direct post at this step, read the threads and Bere's latest published record again as they stand, so a thread another run answered or settled since intake gets no second reply. When the comments can't be read, the direct post sends no follow-up, and `send` stops before its first write, since the walkthrough it publishes could replace a newer record unseen. Each action names the author's newest reply its verdict weighed; when the author has written again since, neither `send` nor the direct post at this step replies or resolves, and the thread waits for the next review. The direct post also turns that thread's verdict into `unclear`, as it does for a thread whose replies can no longer be read to the start, so step 18.11 doesn't record it as settled and the merge gate at 18.17 keeps its block. `send` holds a staged `success` status and a staged dismissal of Bere's changes-requested review while any such thread, moved or unread, has an action, so neither a pass nor a lifted block rests on a verdict that no longer stands. A thread intake counted answered by Bere's record alone has no action, so `send` reads it again too, even with nothing else to follow up, and holds both while it has moved or can't be read to the start; the direct post does the same check at step 18.21. An action staged by a Bere older than 0.40.0 names no such reply, so `send` refuses the workspace and asks for a fresh review. This run's own record, published by an earlier `send` and told apart by its run id, doesn't count as another run's answer, so a reply that failed after the walkthrough went out is retried. A resolve that `send` retries is skipped for a thread whose replies can't be read to the start: it stays open for a person.
2. Threads stay open unless `follow_up.resolve` is true. With it on, Bere resolves a thread only for `addressed` or `justified` with no reply of its own to post, and only when the author replied on it. A fix pushed with no reply gets the reaction and stays open on GitHub; Bere's record keeps it from blocking.
3. Comments judged `not_addressed` or `unclear`, or with no verdict, are left exactly as they are when the author never replied.
4. Write the counts to `followup/summary.json`. The review details and the report show them.
5. In a dry run, the default, the actions are written to `out/followup.json` and listed in `out/POSTING-PLAN.md`. They are sent when posting is on, or later by `send`. Sending twice does nothing the second time.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 19.3
```

## 4. Done when

- [ ] Every addressed or justified comment has one prepared reply, and a reaction when the author replied.
- [ ] A comment not addressed gets a reply only when the author argued it; an unclear one gets nothing.

## 5. Never

- Resolve a thread unless `follow_up.resolve` is on, the verdict is `addressed` or `justified`, there is no "one more thing" to post, and the author replied.
- Reply on a thread that stays open and nobody answered, to say it is still open.
- React to a comment outside the thread, or with anything but a GitHub reaction.
- Resolve another reviewer's thread.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- This step is an addition to the reference description, which covers steps 13 to 18 in detail; it implements that description's step 19.
