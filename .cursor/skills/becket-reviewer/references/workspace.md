# Workspace, files and formats

A review keeps its working files in one folder per pull request, outside the repository, so nothing lands in the pull request by accident. Default: `~/.bere/kolmenadev-becket-ui/pr-<number>/` (`BERE_HOME` moves `~/.bere`).

Contents
1. The folder
2. What `next` prints
3. The brief of a model task
4. The return block
5. The state file

---

## 1. The folder

```
<workspace>/
  00_STATE.md            the state, for people: stage, steps done, what is waiting, the next command
  state.json             the same for the toolkit: step status, tasks, attempts, the log
  usage-log.md           one row per script step and per model task attempt
  usage.json             `usage`: the measured cost by bucket, model and token class; usage-actual.md, the same as a table
  config.json            the resolved config (Becket defaults + .bere.json or the skill's config.json)
  pr.json                the pull request: number, title, body, head SHA, facts (size, profile, risk files)
  pr.diff                the diff under review
  files.json             every changed file: kind, guide group, size, risk, skip reason
  hunks.json             the hunks of every file
  patches/<file>.patch   one patch per file, for the summary step
  context/               guides/<group>.md (guide sections per file group), scripted-rules.md, learnings.md
                         (the "don't comment on" lines), look-for.json (the "Look for" checks and their globs),
                         coderabbit-ledger.jsonl (from the base, for the second-opinion yield), threads.json,
                         checks.json, issues.json, rules-src.md (extra guideline files, if any)
  guides.json            20.1: the becket-guides checker's findings, counts and kept list
  summaries/<file>.md    13.1
  triage.json            13.2      budget.json  13.3      similar.json  13.4
  changesets.md          13.5      short-summary.md  13.7
  artefacts/             13.6: walkthrough.md, pr-summary.md, changes-table.md, effort.json, diagrams.md, labels.json
  worklist.json          14.1      formatted.json  14.4     batches.json  14.3
  prompts/<batch>.md     14.2      raw/<batch>.txt  14.5
  prompts/<batch>.system.md, prompts/<batch>.user.md   14.2: the same prompt, split into its cached and per-PR parts
  findings.json          14.7, then updated by passes 15 and 16
  verify-plan.json       15.1      verify/<finding>/  scripts, outputs, verdict.json
  learnings-suppress.json 16.3     filtered.json  16.7
  checks-plan.json       17.1, 20.3   custom-checks.json  17.3   checks/<name>.json  17.2, 17.4, 20.3 (becket-*)   checks.json  17.5
  enforcement.json       17.6
  briefs/<task>.md       the brief of every model task
  out/                   everything meant for the pull request, and POSTING-PLAN.md
  last-run.json          the state carried to the next run
```

A finished review also leaves one record outside the workspace, in `~/.bere/archive/kolmenadev-becket-ui/pr-<number>/<time>-<commit>.json`: every finding, posted or dropped, with the reason, the verification verdict, the follow-up result and the reviewer version. The workspace is wiped at the next run of the same pull request; the archive is not. Each posted comment also carries a hidden version stamp, so a comment on GitHub can be traced to the version that wrote it.

Step skills write only the files their brief names. Only the toolkit writes `state.json`, `usage-log.md` and `00_STATE.md`.

---

## 2. What `next` prints

```json
{
 "state": "tasks",
 "tasks": [
  {"id": "14.5-b01", "model": "sonnet", "effort": "medium", "brief": "/…/briefs/14.5-b01.md"},
  {"id": "14.5-b02", "model": "opus", "effort": "medium", "brief": "/…/briefs/14.5-b02.md", "escalated_from": "sonnet high"}
 ]
}
```

- `state` is `tasks`, `done`, `skipped` or `blocked`.
- With `tasks`, only what a dispatch needs: the orchestrator re-sends this output on every later turn. A task handed back after a failed check has the checks in its brief. `escalated_from` appears when its setting was raised. What the script steps did is in `usage-log.md`.
- On `done` and `skipped`, `ran` lists the script steps that just ran, one line each. That line is the step's whole result; do not open its files. On `done`, `report` holds the report text.

---

## 3. The brief of a model task

The toolkit writes it. It is the whole prompt of the task. The fixed lines are identical across tasks.

```
ROLE: Do the step below exactly as the instructions say. Read the instructions first:
  - the rules every step shares — <the path of steps/00-shared-rules.md>
  - step <id> — <the installed step skill, or the path of its copy in the orchestrator's steps/ folder>
SETTING: You are running on <model> at <effort> effort. <effort line>
         If the task is beyond this setting, return NEEDS_REVIEW and say why.
TASK: <one sentence>
INPUTS (read only these):
  - <path> — <what it is>
OUTPUT:
  - <path> — <what goes there>
CONSTRAINTS: <only when there are any>
DONE WHEN:
  - <two to four checks>
DO NOT: widen the scope, ask the user directly, guess a missing fact, post anything to the pull request,
        or edit state.json. Write only the output files named above.
RETURN: only the return block of the skill.

<task-specific text: criteria, the findings to verify, the checks to evaluate>
RETRY: <only after a failed check: the checks that failed>
```

---

## 4. The return block

Every step skill ends a delegated task with exactly this. It is written once, in `steps/00-shared-rules.md`, with the
other rules every step shares.

```
STATUS: DONE | BLOCKED | NEEDS_REVIEW
OUTPUTS: <paths written>
CHECKS: <each done-check: pass | fail>
SUMMARY: <40 words or less: what was produced, key numbers, anything surprising>
OPEN_QUESTIONS: <exact questions, one per line, or "none">
SETTING: <model and effort used, or "script">
```

The orchestrator does not act on `CHECKS`: the toolkit tests the output files itself. It reads `OPEN_QUESTIONS` and passes them to the user.

---

## 5. The state file

`00_STATE.md` is rewritten after every `plan` and `next`.

```
# Bere — state

PR: #77 kolmenadev/becket-ui · range 1a2b3c4d5e..9f8e7d6c5b · size S · routing profile standard
Mode: dry run · checkout: <checkout>
Stage: review
Steps done: 23 of 63

## Waiting on

- 14.5-b01 (sonnet, medium) → /…/briefs/14.5-b01.md

## Next action

python3 bere.py next --ws /…
```

A review can be resumed after an interruption: run `next` again. It continues from the stage in the state file.
