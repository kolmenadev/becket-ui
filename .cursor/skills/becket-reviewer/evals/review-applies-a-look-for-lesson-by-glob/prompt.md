---
tags: [becket-reviewer]
max_turns: 60
timeout_seconds: 1800
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash, Agent]
---

/becket-reviewer review pr.diff, title "Count stories and tests from the command line", branch chore/scripts/count-stories. This folder is a git checkout of the PR head (branch main), so give intake `--repo-dir .`. No GitHub access here so keep it a dry run, workspace ./bere-ws. Go ahead without asking me again.

Input files: pr.diff
