# 20.3 Becket shipping checks · Bere (becket-reviewer)

| | |
|---|---|
| Step | 20.3 of the review pipeline, in pass 20: Becket |
| Runs as | A script. No model tokens. |
| Stage | review, after the custom checks are loaded (17.3) |
| Reads | `files.json`, `hunks.json`, `pr.json` (branch, file count), the checkout (`packages/react/package.json`, component tests), `becket_checks` in `config.json` |
| Writes | `checks/becket-<key>.json` per check that is on, the `becket` list in `checks-plan.json` |

## 1. Mission

Decide Becket's shipping rules by script and put them in the pre-merge table, where a failed `error` check sets the `bere` status to failure.

## 2. What the script does

`references/becket.md` §4 has the table. In order:

1. **Branch name** against `<type>/<scope>/<short-description>` (git-branch-naming.mdc). `changeset-release/*` and the base branch pass; an unknown branch is inconclusive.
2. **Changeset** (CONTRIBUTING.md "Versions"): consumer-facing change needs one; docs, test and CI-only changes get none; it names a `@becket-ui/*` bump; no `major` below 1.0; exports removed from an entry point need more than `patch` and a sentence on what to migrate.
3. **PR size** against `pr_size.max_files` (100: CodeRabbit's limit, CLAUDE.md).
4. **Tree hygiene** (remotes.mdc): no internal wiki file added under `docs/`, and no Jira key, Atlassian link, "Jira", "Confluence" or forbidden term added to a README or a shipped guide.
5. **Accessibility tests** (becket.mdc): each changed interactive component has a `<Name>.test.tsx` that uses `@becket-ui/a11y`; an APG widget's test also uses user-event.
6. **Bere version**: a change under `.cursor/skills/becket-reviewer/`, other than its tests, evals or `learnings.md`, moves the `VERSION` line in `scripts/bere.py`.

Each result is `pass`, `fail` or `inconclusive`, with an explanation and a resolution.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 20.3
```

## 4. Done when

- [ ] One JSON file per check that is on, each with name, mode, verdict, explanation and resolution.

## 5. Never

- Guess a verdict without the evidence (no checkout means `inconclusive` where the check needs files).
