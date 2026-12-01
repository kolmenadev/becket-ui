# Model and effort routing

The toolkit picks a model and an effort level for every model task from the rules in this file. The aim is the cheapest setting that fully meets the task's done-checks. Never start higher "to be safe".

Contents
1. The model tiers
2. The effort levels
3. The cost ladder and the routing rules
4. Size, risk and the routing profile
5. Starting settings
6. The orchestrator's own work
7. The usage log
8. Changing a setting
9. When the session cannot choose a model or an effort

---

## 1. The model tiers

| Tier | Model | Agent tool value | API model ID | Use for |
|---|---|---|---|---|
| T0 | none | — | — | Scripts. Anything with one right answer. No model tokens. |
| T1 | Claude Haiku 5.5 | `haiku` | `claude-haiku-5-5` | Mechanical language work: summaries, grouping, matching, clear verdicts |
| T2 | Claude Sonnet 5.5 | `sonnet` | `claude-sonnet-5-5` | The workhorse: reviewing code, judging checks, writing verification scripts for hard claims |
| T3 | Claude Opus 5.5 | `opus` | `claude-opus-5-5` | Review of risk files, where a missed problem is expensive |
| T4 | Claude Fable 5.2 | `fable`, if the session lists it | `claude-fable-5-2` | Exceptional use only, with the user's approval for that one task |

Cost rises from T0 to T4, and that order is all routing needs. Model names and prices change: use the names the session shows, and do not quote a price from memory. If an exact cost matters, read the current pricing page at docs.claude.com.

---

## 2. The effort levels

Effort is how much reasoning a task gets before it answers. More effort costs more tokens on the same model.

| Effort | Use for | Line the toolkit puts in the brief |
|---|---|---|
| `minimal` | Summaries on small changes, matching, a title | "Do exactly this. No exploration, no alternatives, no commentary." |
| `low` | Routine judgment with clear criteria: summaries, docs review, clear verdicts, simple checks | "Work directly. Check the done-list once before returning." |
| `medium` | Work with trade-offs: reviewing code, risk files, checks that can block | "Consider the main alternative and the edge cases in the done-list before answering." |
| `high` | Only by escalation, or for a risk file on a lite review | "Reason through the options, the failure modes and the consequences. Say what would change your answer." |

**How to apply an effort level.** Look at what the session offers and use the first that exists:

1. If the subagent call or the session has an effort or thinking setting, set it to the matching level. Check the tool's own parameters. Never invent one.
2. If it has only extended thinking on or off, use off for `minimal` and `low`, and on for `medium` and `high`.
3. If it has neither, the line in the brief is what carries the level. That line is in every brief in cases 1 and 2 as well.

---

## 3. The cost ladder and the routing rules

**The ladder, cheapest first:**

`script` → `haiku minimal` → `haiku low` → `sonnet low` → `sonnet medium` → `sonnet high` → `opus medium` → `opus high` → `fable` (approval only)

**Rules, applied in order**

1. **A script first.** A step with one right answer is a script. Fifty of the 63 steps are.
2. **Nothing to do costs nothing.** A model step runs only when it has work: see the "No call when" column in section 5.
3. **Start at the step's setting** for the routing profile of this review (section 4).
4. **Done-checks decide.** Every task has two to four done-checks. The toolkit tests the output files against them. A task is finished when they pass, not when the output looks plausible.
5. **Escalate one step, and only after a failed check.** First failure: one fix at the same setting, with only the failed checks added to the brief. Second failure on the same task: one step up the ladder. `opus high` is the ceiling; after two failures there the run stops and the user decides.
6. **Batch.** Small files share a call; findings share a verification task; checks share a call.
7. **Parallelise** the tasks of a stage.
8. **Stable prefixes.** The fixed parts of every review prompt come first and are byte-identical, so prompt caching applies.
9. **Condense once.** Guideline files over the inline budget become a rules digest, made once and cached by content.
10. **Files out, a return block back.** The orchestrator does not re-read deliverables.

---

## 4. Size, risk and the routing profile

Intake measures the selected files, after filters.

| Size | Files | Changed lines |
|---|---|---|
| XS | up to 3 | up to 60 |
| S | up to 10 | up to 400 |
| M | up to 40 | up to 2,000 |
| L | more | more |

A file is a **risk file** when its path matches `risk_paths` (Becket's: the public entry points and package manifests, APG widgets, tokens and theme, the MCP server, release, CI and the gates; see `becket.md` §3), or when its added lines mention secrets, `dangerouslySetInnerHTML`, `eval` or process spawning, or, in library code, `as any`, `@ts-ignore`, `tabIndex={-1}` or `outline: none`. Tests and stories are never risk files by path.

| Routing profile | When |
|---|---|
| `lite` | Size XS, or every selected file is docs, config, styles or stories |
| `standard` | Everything else |
| `deep` | Any risk file, or size L |

A review call is also routed by what its files are:

| Group | Files |
|---|---|
| `risk` | Risk files |
| `code` | Source code that is not a test, story, recipe or risk file |
| `test` | Test files |
| `story` | Storybook stories |
| `recipe` | Panda recipes and presets in `packages/tokens` |
| `docs` | Documentation, config and style files |

---

## 5. Starting settings

The key in the first column is the name to use in `routing_overrides`. Every step not listed is a script.

| Key | Task | `lite` | `standard` | `deep` | No call when |
|---|---|---|---|---|---|
| `13.1` | 13.1 Per-file summaries | `haiku` `minimal` | `haiku` `low` | `haiku` `low` | every file was approved by rule |
| `13.5` | 13.5 Changeset grouping | `haiku` `minimal` | `haiku` `low` | `haiku` `low` | ten files or fewer |
| `13.6` | 13.6 Walkthrough and summary | `haiku` `low` | `sonnet` `low` | `sonnet` `low` | one or two files, no diagram or labels |
| `13.6:diagrams` | 13.6 with a sequence diagram | `sonnet` `low` | `sonnet` `medium` | `sonnet` `medium` | `sequence_diagrams` is off |
| `13.7` | 13.7 Short summary | `haiku` `minimal` | `haiku` `low` | `haiku` `low` | the changesets total 350 words or fewer |
| `14.5:docs` | 14.5 Review call, `docs` group | `haiku` `low` | `haiku` `low` | `haiku` `low` | no such file needs review |
| `14.5:test` | 14.5 Review call, `test` group | `sonnet` `low` | `sonnet` `low` | `sonnet` `low` | no such file needs review |
| `14.5:story` | 14.5 Review call, `story` group | `haiku` `low` | `sonnet` `low` | `sonnet` `low` | no such file needs review |
| `14.5:recipe` | 14.5 Review call, `recipe` group (tokens recipes and presets) | `sonnet` `low` | `sonnet` `medium` | `sonnet` `medium` | no such file needs review |
| `14.5:code` | 14.5 Review call, `code` group | `sonnet` `low` | `sonnet` `medium` | `sonnet` `medium` | no such file needs review |
| `14.5:risk` | 14.5 Review call, `risk` group | `sonnet` `high` | `opus` `medium` | `opus` `medium` | no risk file |
| `15` | 15.2 + 15.5 Verification, up to six findings per task | `haiku` `low` | `haiku` `low` | `sonnet` `low` | no finding carries a claim, or no checkout |
| `15:critical` | 15.2 + 15.5 when a finding is critical, security or in a risk file | `sonnet` `low` | `sonnet` `low` | `sonnet` `medium` | as above |
| `16.3` | 16.3 Learnings filter | `haiku` `minimal` | `haiku` `minimal` | `haiku` `low` | no learnings file, or no findings |
| `17.2` | 17.2 Title and description checks | `haiku` `low` | `haiku` `low` | `haiku` `low` | both are off |
| `17.2:issue` | 17.2 Linked issue assessment | `sonnet` `low` | `sonnet` `low` | `sonnet` `medium` | the check is off, or no issue is linked |
| `17.4` | 17.4 Custom checks, all in `warning` mode | `sonnet` `low` | `sonnet` `low` | `sonnet` `medium` | no custom check is on |
| `17.4:error` | 17.4 Custom checks, a batch with an `error` check | `sonnet` `medium` | `sonnet` `medium` | `sonnet` `medium` | no custom check is on |
| `17.7` | 17.7 Dry run of one check | `sonnet` `low` | `sonnet` `low` | `sonnet` `low` | not asked for |
| `18.6` | 18.6 Title | `haiku` `minimal` | `haiku` `minimal` | `haiku` `minimal` | the title holds no placeholder |
| `19.2` | 19.2 Follow-up verdicts, up to eight comments per task | `haiku` `low` | `haiku` `low` | `haiku` `low` | no open comment of this reviewer sits on changed code |
| `19.2:critical` | 19.2 when a comment is critical, security or in a risk file | `sonnet` `low` | `sonnet` `low` | `sonnet` `low` | as above |
| `rules-digest` | Rules digest (the orchestrator's own task) | `haiku` `minimal` | `haiku` `minimal` | `haiku` `minimal` | the guideline files fit inline, or the digest is cached |

---

## 6. The orchestrator's own work

| Task | Model | Effort |
|---|---|---|
| The loop: intake, plan, `next`, dispatch, report | `sonnet`, or `haiku` when the session allows | `low` |
| Rules digest from long guideline files, once per version of the files | `haiku` | `minimal` |
| Explaining a routing choice, proposing a config change | `sonnet` | `low` |

**Recommended session model for the orchestrator itself:** Sonnet. The loop is mechanical, and the judgment lives in the tasks. If the session runs on a higher model than the loop needs, say so in one line, so the user can switch.

---

## 7. The usage log (`<workspace>/usage-log.md`)

The toolkit writes it. One row per script step and per model task attempt.

```
| Step | Runs as | Model | Effort | Input | Output | Result | Note |
|---|---|---|---|---|---|---|---|
| 13.3 | script | - | - | - | - | DONE | 7 files within budget, 0 skipped as too large |
| 14.5-b02 | model | opus | medium | 1295 | 310 | DONE | passed its checks |
```

Token counts are estimates from file sizes (about 3.2 characters per token): the brief and the input files it names going in, the output files coming out. They leave out the subagent's own system prompt and the skill it loads, so real use is higher by a fixed amount per task. Use the log to compare runs and to spot the expensive step, not as an invoice.

For what a CI review really cost, run `python3 scripts/bere.py usage --transcript transcript.jsonl --ws <workspace>` from this skill's folder (offline). It reads the billed usage from the review's transcript, the Agent SDK step's or claude-code-action's, once per message, and writes `usage.json` and `usage-actual.md`. Cost is split into the orchestrator, subagent overhead (each subagent's first request, then the re-sends in its later turns), task work (the estimate above) and what the transcript doesn't record, and it flags a dispatch at a model its route doesn't name.

---

## 8. Changing a setting

Add `routing_overrides` to the config. A key is a row of section 5; the value is a model and an effort.

```json
{"routing_overrides": {"14.5:risk": ["sonnet", "high"], "13.6": ["haiku", "low"]}}
```

An override applies to every profile. Run intake again for it to take effect. Lower a setting when its tasks pass first time across several reviews; raise one when its tasks keep escalating. The usage log shows both.

---

## 9. When the session cannot choose a model or an effort

If there is no subagent tool with a model setting, the orchestrator does each task inline on the session's model. Before each task it tells the user, in one line, which model and effort the task is designed for ("next: 14.5-b02, designed for Opus at medium effort"), so the user can switch in the app. The escalation rules still apply; a raised setting is then also advisory.
