#!/usr/bin/env python3
# Forked from crkit 1.6.0 (the code-review pack) and fitted to Becket UI. Everything with one right answer is a
# script, so no model tokens are spent on it. Standard library only, so it runs on Python 3.9 or later with no install;
# PyYAML is used for a YAML config if it is there.
import argparse
import base64
import contextlib
import fnmatch
import hashlib
import http.client
import json
import os
import re
import shlex
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.parse
import urllib.request
import zlib
from pathlib import Path

# 0.x while what Bere posts and reads is still settling: each change to it bumps the minor, a fix to it the patch.
# 0.1.0 is #103-#110.
VERSION = "0.53.0"
NOTHING_TO_REVIEW = "no reviewable files after the filters"
# A person with write access adds it after reading an outside PR's workflow change (MAV-512). Bere never does.
WORKFLOW_LABEL = "bere-workflow-ok"
HOME_DIR = Path(os.environ.get("BERE_HOME", "~/.bere")).expanduser()
MARK_WALK = "<!-- bere:walkthrough -->"
MARK_SUM_A = "<!-- bere:summary:start -->"
MARK_SUM_B = "<!-- bere:summary:end -->"
# style-check keep: the hidden markers are a format Bere writes and reads back later; side by side, a change to one
# shows its reader
MARK_FIND = "<!-- bere:finding:%s -->"
MARK_VERSION = "<!-- bere:v:%s -->"  # which version of the reviewer wrote a comment
RE_MARK_FIND = re.compile(r"<!-- bere:finding:([0-9a-f]{6,40}) -->")
# Only the block at the very end of Bere's comment: the walkthrough copies PR text, such as file paths, above it, and
# a block planted there must not pass for the state (MAV-525).
RE_STATE = re.compile(r"<!-- bere:state:([A-Za-z0-9+/=]+) -->\s*\Z")
WALK_HEADER = "## \U0001f41d Bere \u00b7 Becket UI review"

SEVERITIES = ["critical", "major", "minor", "trivial", "info", "none"]
TYPES = ["bug", "security", "potential-issue", "refactor", "nitpick"]
TYPE_LABEL = {
    "bug": "Bug",
    "security": "Security",
    "potential-issue": "Potential issue",
    "refactor": "Refactor suggestion",
    "nitpick": "Nitpick",
}
# style-check keep: the line `lessons --coderabbit` proposes and the line intake refuses must hold the same text, so
# a proposal pasted into learnings.md without a person's words in it never reaches a prompt (MAV-392)
LESSON_PLACEHOLDER = "<the check, in Bere's words>"
# style-check keep: the second-opinion note is written with these words and `lessons --coderabbit` reads the reasons
# back from it; one table keeps the two in step
SECOND_OPINION_WHY = {
    "high": "the merge risk is High",
    "inconclusive_major": "a major finding could not be verified against the repository",
    "unclear_blocking": "a reply on a blocking thread could not be judged",
    "tooling": "the PR changes CI, scripts or Python tooling",
    "security": "a security finding is open",
    "always_path": "the PR changes a path that always asks",
}
LADDER = [
    ("haiku", "minimal"),
    ("haiku", "low"),
    ("sonnet", "low"),
    ("sonnet", "medium"),
    ("sonnet", "high"),
    ("opus", "medium"),
    ("opus", "high"),
]
EFFORT_LINE = {
    "minimal": "Do exactly this. No exploration, no alternatives, no commentary.",
    "low": "Work directly. Check the done-list once before returning.",
    "medium": "Consider the main alternative and the edge cases in the done-list before answering.",
    "high": "Reason through the options, the failure modes and the consequences. Say what would change your answer.",
}

DEFAULTS = {
    "language": "en-US",
    "tone_instructions": "Direct and specific. Name the guide section a finding rests on. No praise, no hedging.",
    "profile": "chill",
    "post": False,
    # Who Bere may post as, outside CI. No login is written in the code: it comes from the trusted config (--config,
    # or .bere.json at the base commit). Locally it is the account in the gh config dir that
    # .claude/settings.local.json points at (GH_CONFIG_DIR); in GitHub Actions it is the workflow's bot, from
    # ci_post_as. Posting under any other login is refused before the first write.
    "post_as": [],
    "ci_post_as": ["github-actions[bot]"],
    "request_changes_workflow": False,
    # With the workflow on, a finding at this severity or above blocks the merge until it is fixed or justified.
    "request_changes_at": "major",
    # A failed error-mode check (a missing changeset, a PR over the size limit) sets the commit status to
    # failure even when the review itself is a plain comment, which is the case on the author's own PR.
    "fail_status_on_error_checks": True,
    "high_level_summary": True,
    "high_level_summary_placeholder": "@bere summary",
    "high_level_summary_instructions": (
        "Release-note voice for library consumers: what changed in @becket-ui/react, @becket-ui/tokens "
        "or @becket-ui/mcp, and what a consumer must do."
    ),
    "high_level_summary_in_walkthrough": False,
    "auto_title_placeholder": "@bere",
    "auto_title_instructions": (
        "Imperative sentence, sentence case, no type prefix, Jira key last in parentheses when the "
        "branch or commits name one, like `Keep focus visible in forced colors (MAV-185)`."
    ),
    "review_status": True,
    "commit_status": True,
    "fail_commit_status": False,
    "collapse_walkthrough": False,
    "changed_files_summary": True,
    "sequence_diagrams": False,
    "estimate_code_review_effort": True,
    "assess_linked_issues": True,
    "suggested_labels": False,
    "auto_apply_labels": False,
    "labeling_instructions": [],
    "suggested_reviewers": False,
    "auto_assign_reviewers": False,
    "path_filters": [],
    "path_instructions": [],
    "abort_on_close": True,
    "review_simple_changes": False,
    "auto_review": {
        "drafts": False,
        "ignore_title_keywords": ["wip", "[skip bere]"],
        "labels": [],
        "base_branches": [],
        "ignore_usernames": ["dependabot[bot]", "renovate[bot]"],
        "auto_incremental_review": True,
    },
    "pre_merge_checks": {
        "title": {"mode": "off"},
        "description": {"mode": "off"},
        "issue_assessment": {"mode": "off"},
        "custom_checks": [],
    },
    # Becket's shipping rules, decided by a script (step 20.3). Modes: off, warning, error.
    "becket_checks": {
        "branch_name": {"mode": "warning"},
        "changeset": {"mode": "error"},
        "pr_size": {"mode": "error", "max_files": 100},
        "tree_hygiene": {"mode": "error", "forbidden_terms": []},
        "a11y_tests": {"mode": "warning"},
        "bere_version": {"mode": "error"},
    },
    # The becket-guides checker (step 20.1): its findings cost no model tokens. Levels listed in `inline`
    # become inline comments; every level is counted in the walkthrough. CI annotates all of them anyway.
    "guides_check": {
        "enabled": True,
        "inline": ["must"],
        "timeout_s": 120,
        "script": ".cursor/skills/becket-guides/scripts/style-check.mjs",
    },
    "finishing_touches": {"unit_tests": {"enabled": False}},
    # The guides reach the review prompts by file group (see GUIDE_GROUPS), not as one blob. These extra
    # files, if any, are appended to every prompt (or condensed once when they are long).
    "guideline_files": [],
    "learnings_file": ".cursor/skills/becket-reviewer/learnings.md",
    "risk_paths": [
        # public API: a change here is a release decision
        "packages/react/src/index.ts",
        "packages/tokens/recipes/index.ts",
        "packages/tokens/index.d.ts",
        "packages/tokens/index.mjs",
        "packages/*/package.json",
        "packages/*/scripts/build.mjs",
        # APG widgets: keyboard and focus behaviour is where an accessibility regression hides
        "packages/react/src/components/{Dialog,Drawer,Menu,Tabs,Tooltip,Switch,Popover,Combobox,Select,Listbox,Toast,Accordion,Disclosure}.tsx",
        "packages/react/src/components/{Dialog,Drawer,Menu,Tabs,Tooltip,Switch,Popover,Combobox,Select,Listbox,Toast,Accordion,Disclosure}/**",
        # tokens and theming: every consumer's look, and the override contract companies rely on
        "packages/tokens/theme/**",
        "packages/tokens/preset/**",
        "packages/tokens/panda.config.ts",
        "packages/tokens/theme-base.css",
        # the MCP server: tool text agents read and act on
        "packages/mcp/src/**",
        # release, CI and the gates themselves
        ".github/workflows/**",
        ".changeset/config.json",
        "scripts/check-publishable.mjs",
        "scripts/pack-check.mjs",
        "scripts/api-report.mjs",
        ".githooks/**",
        # the guides checker: style-check.mjs only loads it, from packages/cli (code) and becket.config.json (rules)
        ".cursor/skills/becket-guides/scripts/**",
        "packages/cli/**",
        "becket.config.json",
        ".claude/settings*.json",
        "package.json",
        "pnpm-workspace.yaml",
    ],
    "max_files": 150,
    "max_inline_comments": 20,
    "verify": {
        "enabled": True,
        "max_rounds": 2,
        "timeout_s": 20,
        "max_output_bytes": 6000,
        "min_severity": "",
        "batch": 6,
        "post_inconclusive": False,
    },
    "budgets": {
        "summary_batch_tokens": 16000,
        "review_batch_tokens": 26000,
        "file_max_tokens": 60000,
        "reserve_tokens": 6000,
        "margin_tokens": 1000,
        "rules_inline_tokens": 1500,
    },
    "follow_up": {
        "enabled": True,
        "resolve": False,
        "batch": 8,
        "thanks": True,
        "trusted_associations": ["OWNER", "MEMBER", "COLLABORATOR"],
    },
    # When Bere asks CodeRabbit to review too (MAV-287); [] never asks.
    "second_opinion": ["high", "inconclusive_major", "unclear_blocking", "tooling", "security", "always_path"],
    # `tooling` asks when the PR changes one of these: CodeRabbit's linters and security tools are stronger than
    # Bere on CI, hooks, scripts and Python (MAV-312).
    "second_opinion_paths": [
        ".github/workflows/**",
        ".githooks/**",
        "scripts/**",
        ".cursor/skills/**/scripts/**",
        ".cursor/skills/**/*.py",
    ],
    # CodeRabbit ignores a command posted by a bot, so Bere asks by adding the label `.coderabbit.yaml` lists (MAV-334).
    "second_opinion_label": "coderabbit-review",
    # CodeRabbit's free tier allows about one review an hour, so a reason stops asking for a file group once the last
    # `window` reviews it asked for there found nothing Bere missed, and asks again on PR numbers divisible by
    # `sample` to notice drift. High risk, a security finding and `always_paths` always ask. `window: 0` always asks
    # (MAV-392).
    "second_opinion_yield": {"window": 10, "sample": 5, "always_paths": [".github/workflows/**"]},
    # Every CodeRabbit finding and its outcome, read at the base commit; `lessons --coderabbit` appends to it.
    "coderabbit_ledger": ".cursor/skills/becket-reviewer/references/coderabbit-ledger.jsonl",
    "only_changed_lines": True,
    "status_context": "bere",
    "routing_overrides": {},
    # Dollars per million tokens, for `usage`. On the checked date they matched the price list and, to the cent,
    # what claude-code-action billed for three real reviews.
    "prices": {
        "checked": "2026-11-30",
        "per_mtok": {
            "claude-opus-5-5": {"input": 4.0, "write_5m": 5.0, "write_1h": 8.0, "cache_read": 0.2, "output": 20.0},
            "claude-sonnet-5-5": {"input": 2.0, "write_5m": 2.5, "write_1h": 4.0, "cache_read": 0.1, "output": 10.0},
            # Up to 100K prompt tokens, which no Bere task reaches.
            "claude-haiku-5-5": {"input": 0.1, "write_5m": 0.125, "write_1h": 0.2, "cache_read": 0.01, "output": 0.5},
        },
    },
}


# Which guide sections reach the review prompt of a file. The guides in the checkout are the source: their text
# is copied section by section, never condensed by a model. First matching group wins. `common` is added to
# every group that holds code. Paths follow .cursor/skills/becket-guides/references/guide-map.md.
CHECKLIST = ".cursor/skills/becket-guides/references/checklist.md"
MDC = ".cursor-config/becket.mdc"
BWB = "packages/react/guides/building-with-becket.md"
GUIDE_GROUPS = [
    ("changeset", [".changeset/*.md"], [("CONTRIBUTING.md", "Versions"), (CHECKLIST, "Shipping")], False),
    (
        "docs",
        ["README.md", "docs/**", "packages/*/README.md", "**/*.md", "**/*.mdx"],
        [(".cursor-config/remotes.mdc", None)],
        False,
    ),
    ("config", ["**/*.json", "**/*.yml", "**/*.yaml", "**/*.toml"], [(CHECKLIST, "Shipping")], False),
    ("story", ["**/*.stories.tsx", "**/*.stories.ts"], [(MDC, "Storybook rules"), (CHECKLIST, BWB)], True),
    ("test", ["**/*.test.*", "**/*.spec.*", "packages/a11y/**"], [(MDC, "Accessibility tests")], True),
    ("app", ["**/*.examples.tsx", "apps/next-example/**"], [(CHECKLIST, BWB), (BWB, "11. Before you finish")], True),
    (
        "recipe",
        ["packages/tokens/recipes/**", "packages/tokens/preset/**", "**/*.recipe.ts", "**/*.slot-recipe.ts"],
        [(MDC, "Sizing and spacing"), (MDC, "Brand vs status colors")],
        True,
    ),
    (
        "component",
        ["packages/react/src/components/**"],
        [
            (CHECKLIST, MDC),
            (MDC, "Golden rules"),
            (MDC, "Component API rules"),
            (MDC, "Accessibility & UX checklist"),
            # Without the supported range, a review asks for a Popover API fallback the range doesn't need (MAV-435).
            (MDC, "Browser support"),
        ],
        True,
    ),
    (
        "helper",
        ["packages/react/src/helpers/**"],
        [(MDC, "Folder structure"), (MDC, "Shared gradient border helper"), (MDC, "Browser support")],
        True,
    ),
    ("tokens", ["packages/tokens/**"], [(MDC, "Brand vs status colors")], True),
    ("mcp", ["packages/mcp/**"], [(CHECKLIST, BWB)], True),
    ("storybook", ["apps/docs/**"], [(MDC, "Storybook rules")], True),
    ("code", ["**"], [], True),
]
RE_HEADING = re.compile(r"^(#{1,6})\s+(.*?)\s*#*\s*$")


# style-check keep: intake, the second-opinion yield (18.17) and `lessons --coderabbit` all sort a path into its group
def file_group(path):
    return next(name for name, pats, _src, _c in GUIDE_GROUPS if any(gmatch(p, path) for p in pats))


# style-check keep: one caller (build_guides), but inlined it would push that function past 75 lines
def scripted_rules(checklist):
    blocks, cur = [], None
    for line in checklist.split("\n"):
        st = line.lstrip()
        if st.startswith("- "):
            cur = [st[2:]]
            blocks.append(cur)
        elif cur is not None and st and not st.startswith("#") and len(line) - len(st) >= 2:
            cur.append(st)
        else:
            cur = None
    out = []
    for b in blocks:
        t = re.sub(r"\s+", " ", re.sub(r"\*\*(.+?)\*\*", r"\1", " ".join(b)).replace("`", ""))
        if "\u2699" not in t:
            continue
        # Keep the sentences the gear marks: the rest of a bullet is judgment, which stays with the reviewer.
        sents = re.split(r"(?<=[.)])\s+(?=[A-Z/(])", t)
        keep = []
        for i, x in enumerate(sents):
            if "\u2699" in x:
                keep.append(x)
                if len(x.split()) <= 5 and i + 1 < len(sents) and "\u2699" not in sents[i + 1]:
                    keep.append(sents[i + 1])
        line = re.sub(r"\s+([.,:;])", r"\1", re.sub(r" {2,}", " ", " ".join(keep).replace("\u2699", ""))).strip()
        out.append("- " + (line if len(line) <= 220 else line[:220].rsplit(" ", 1)[0] + " …"))
    return out


# style-check keep: one caller (cmd_intake), but inlined it would push intake past 420 lines
def build_guides(repo_dir, ctx, *, base=None, replies=()):
    (ctx / "guides").mkdir(parents=True, exist_ok=True)
    found, missing, cache = set(), set(), {}
    # An author's "Invalid" that cites a guide section (`CODING-STYLE § Avoid hasty abstraction`) is weighed against
    # that section word for word (step 19.2). The groups above quote the checklist's summary of CODING-STYLE, which
    # leaves out reasons the guide accepts (MAV-361), so the section a reply names is quoted from the guide itself, in
    # a group no review prompt reads. `h` is then the reply after `§`, and the first heading it starts with is the one.
    # The text after `§` is read in a lookahead, so a second citation in the same reply is found on its own, and a
    # file name or section name in backticks or bold (`docs/CODING-STYLE.md` § **Name consistency**) counts like a
    # bare one.
    cited = sorted(
        {
            (f, "§" + m.group(1))
            for f in {"docs/CODING-STYLE.md", "CONTRIBUTING.md"}
            | {f for _n, _p, src, _c in GUIDE_GROUPS for f, _h in src}
            for reply in replies
            for m in re.finditer(
                r"(?<![\w-])"
                + re.escape(f.rsplit("/", 1)[-1].rsplit(".", 1)[0])
                + r"(?:\.mdc?)?[`*]*\s*§\s*[\"'`“*]*(?:\d+\.\s*)?[\"'`“*]*(?=([^\n]+))",
                " ".join(reply.split()),
                re.I,
            )
        }
    )
    for name, _pats, src, common in [*GUIDE_GROUPS, ("cited", [], cited, False)]:
        parts = []
        for f, h in src + ([(CHECKLIST, "docs/CODING-STYLE.md")] if common else []):
            if f not in cache and base:  # a guide the PR adds or rewrites is not yet the standard
                r = subprocess.run(["git", "-C", repo_dir, "show", f"{base}:{f}"], capture_output=True, text=True)
                cache[f] = r.stdout if r.returncode == 0 else None
            elif f not in cache:
                fp = Path(repo_dir) / f if repo_dir else None
                cache[f] = fp.read_text(encoding="utf-8", errors="replace") if fp and fp.is_file() else None
            if cache[f] is None:
                missing.add(f)
                continue
            found.add(f)
            if h is None:
                body = cache[f].strip()
            else:
                # The section under the first heading that starts with `h` (case and a leading number ignored), down
                # to the next heading of the same or a higher level.
                lines, fence, start, end, level, heading = cache[f].split("\n"), False, None, None, 0, h
                for i, line in enumerate(lines):
                    if line.startswith("```"):
                        fence = not fence
                    m = None if fence else RE_HEADING.match(line)
                    if not m:
                        continue
                    if start is not None and len(m.group(1)) <= level:
                        end = i
                        break
                    title = re.sub(r"^\d+\.\s*", "", m.group(2)).lower()
                    if start is None and (
                        re.match(re.escape(title) + r"(?!\w)", h[1:].lower())
                        if h.startswith("§")
                        else title.startswith(re.sub(r"^\d+\.\s*", "", h.lower()))
                    ):
                        start, level = i, len(m.group(1))
                        # Prompts keep the short name the table gives; a citation is shown under the real heading.
                        heading = m.group(2) if h.startswith("§") else h
                body = "\n".join(lines[start:end]).strip() if start is not None else ""
            if not body:
                if not str(h).startswith("§"):  # a reply that names no real section only goes unquoted
                    missing.add(f"{f} § {h}")
                continue
            # Quoted headings sit below the prompt's own `##` sections, so a guide never looks like a new part of it.
            top = min([len(m.group(1)) for m in (RE_HEADING.match(x) for x in body.split("\n")) if m] or [4])
            body = "\n".join(
                ("#" * min(6, len(m.group(1)) - top + 4) + " " + m.group(2)) if m else x
                for x, m in ((x, RE_HEADING.match(x)) for x in body.split("\n"))
            )
            parts.append("### From `{}`{}\n\n{}".format(f, (" § " + heading) if h else "", body))
        write_text(ctx / "guides" / (name + ".md"), "\n\n".join(parts).strip() + "\n")
    if CHECKLIST in cache and cache[CHECKLIST]:
        write_text(ctx / "scripted-rules.md", "\n".join(scripted_rules(cache[CHECKLIST])) + "\n")
    return sorted(found), sorted(missing)


# Starting settings. Key -> profile -> (model, effort). "script" steps are not listed: they cost no model tokens.
# style-check keep: built once at import: read for every task the driver creates
ROUTING = {
    "rules-digest": {"lite": ("haiku", "minimal"), "standard": ("haiku", "minimal"), "deep": ("haiku", "minimal")},
    "13.1": {"lite": ("haiku", "minimal"), "standard": ("haiku", "low"), "deep": ("haiku", "low")},
    "13.5": {"lite": ("haiku", "minimal"), "standard": ("haiku", "low"), "deep": ("haiku", "low")},
    "13.6": {"lite": ("haiku", "low"), "standard": ("sonnet", "low"), "deep": ("sonnet", "low")},
    "13.6:diagrams": {"lite": ("sonnet", "low"), "standard": ("sonnet", "medium"), "deep": ("sonnet", "medium")},
    "13.7": {"lite": ("haiku", "minimal"), "standard": ("haiku", "low"), "deep": ("haiku", "low")},
    "14.5:docs": {"lite": ("haiku", "low"), "standard": ("haiku", "low"), "deep": ("haiku", "low")},
    "14.5:test": {"lite": ("sonnet", "low"), "standard": ("sonnet", "low"), "deep": ("sonnet", "low")},
    "14.5:story": {"lite": ("haiku", "low"), "standard": ("sonnet", "low"), "deep": ("sonnet", "low")},
    "14.5:recipe": {"lite": ("sonnet", "low"), "standard": ("sonnet", "medium"), "deep": ("sonnet", "medium")},
    "14.5:code": {"lite": ("sonnet", "low"), "standard": ("sonnet", "medium"), "deep": ("sonnet", "medium")},
    "14.5:risk": {"lite": ("sonnet", "high"), "standard": ("opus", "medium"), "deep": ("opus", "medium")},
    "15": {"lite": ("haiku", "low"), "standard": ("haiku", "low"), "deep": ("sonnet", "low")},
    "15:critical": {"lite": ("sonnet", "low"), "standard": ("sonnet", "low"), "deep": ("sonnet", "medium")},
    "16.3": {"lite": ("haiku", "minimal"), "standard": ("haiku", "minimal"), "deep": ("haiku", "low")},
    "17.2": {"lite": ("haiku", "low"), "standard": ("haiku", "low"), "deep": ("haiku", "low")},
    "17.2:issue": {"lite": ("sonnet", "low"), "standard": ("sonnet", "low"), "deep": ("sonnet", "medium")},
    "17.4": {"lite": ("sonnet", "low"), "standard": ("sonnet", "low"), "deep": ("sonnet", "medium")},
    "17.4:error": {"lite": ("sonnet", "medium"), "standard": ("sonnet", "medium"), "deep": ("sonnet", "medium")},
    "17.7": {"lite": ("sonnet", "low"), "standard": ("sonnet", "low"), "deep": ("sonnet", "low")},
    "18.6": {"lite": ("haiku", "minimal"), "standard": ("haiku", "minimal"), "deep": ("haiku", "minimal")},
    "19.2": {"lite": ("haiku", "low"), "standard": ("haiku", "low"), "deep": ("haiku", "low")},
    "19.2:critical": {"lite": ("sonnet", "low"), "standard": ("sonnet", "low"), "deep": ("sonnet", "low")},
}

# The 63 sub-steps: id -> (skill slug, title, executor). Executor: script | model | mixed.
STEPS = {
    "13.1": ("13-1-file-summary", "Per-file summary", "model"),
    "13.2": ("13-2-triage-verdict", "Triage verdict", "script"),
    "13.3": ("13-3-budget-guard", "Budget guard", "script"),
    "13.4": ("13-4-similar-change-skip", "Similar-change skip", "script"),
    "13.5": ("13-5-changeset-grouping", "Changeset grouping", "mixed"),
    "13.6": ("13-6-pr-artefacts", "PR-level artefacts", "mixed"),
    "13.7": ("13-7-short-summary", "Short summary for the reviewer", "mixed"),
    "14.1": ("14-1-work-list", "Work list", "script"),
    "14.2": ("14-2-prompt-assembly", "Prompt assembly", "script"),
    "14.3": ("14-3-hunk-packing", "Hunk packing", "script"),
    "14.4": ("14-4-hunk-format", "Hunk format", "script"),
    "14.5": ("14-5-model-call", "Review model call", "model"),
    "14.6": ("14-6-output-contract", "Output contract", "script"),
    "14.7": ("14-7-parse-and-anchor", "Parsing and anchoring", "script"),
    "15.1": ("15-1-verification-selection", "Verification selection", "script"),
    "15.2": ("15-2-script-generation", "Verification script generation", "model"),
    "15.3": ("15-3-sandboxed-execution", "Sandboxed execution", "script"),
    "15.4": ("15-4-verification-loop", "Verification loop", "script"),
    "15.5": ("15-5-verdict", "Verification verdict", "model"),
    "15.6": ("15-6-fix-validation", "Fix validation", "script"),
    "16.1": ("16-1-dedupe-within-run", "Dedupe within the run", "script"),
    "16.2": ("16-2-dedupe-against-history", "Dedupe against history", "script"),
    "16.3": ("16-3-learnings-filter", "Learnings filter", "mixed"),
    "16.4": ("16-4-profile-and-severity", "Profile and severity", "script"),
    "16.5": ("16-5-anchor-check", "Anchor check", "script"),
    "16.6": ("16-6-fix-formatting", "Fix formatting", "script"),
    "16.7": ("16-7-overflow", "Overflow", "script"),
    "17.1": ("17-1-check-scheduling", "Check scheduling", "script"),
    "17.2": ("17-2-builtin-checks", "Built-in checks", "mixed"),
    "17.3": ("17-3-custom-checks", "Custom checks", "script"),
    "17.4": ("17-4-check-evaluation", "Check evaluation", "model"),
    "17.5": ("17-5-check-verdict", "Check verdict", "script"),
    "17.6": ("17-6-check-enforcement", "Check enforcement", "script"),
    "17.7": ("17-7-check-dry-run", "Check dry run", "model"),
    "18.1": ("18-1-commit-status-pending", "Commit status pending", "script"),
    "18.2": ("18-2-in-progress-comment", "In-progress comment", "script"),
    "18.3": ("18-3-summary-placement", "Summary placement", "script"),
    "18.4": ("18-4-idempotent-block", "Idempotent block", "script"),
    "18.5": ("18-5-summary-shape", "Summary shape", "script"),
    "18.6": ("18-6-auto-title", "Auto title", "mixed"),
    "18.7": ("18-7-walkthrough-comment", "One comment, edited in place", "script"),
    "18.8": ("18-8-walkthrough-sections", "Sections and switches", "script"),
    "18.9": ("18-9-pre-merge-results", "Pre-merge results", "script"),
    "18.10": ("18-10-action-checkboxes", "Action checkboxes", "script"),
    "18.11": ("18-11-hidden-state", "Hidden state", "script"),
    "18.12": ("18-12-atomic-review", "One atomic review", "script"),
    "18.13": ("18-13-anchoring-fields", "Anchoring fields", "script"),
    "18.14": ("18-14-inline-comment-layout", "Inline comment layout", "script"),
    "18.15": ("18-15-review-body", "Review body", "script"),
    "18.16": ("18-16-review-details", "Review details", "script"),
    "18.17": ("18-17-review-event", "Review event", "script"),
    "18.18": ("18-18-merge-effect", "Merge effect", "script"),
    "18.19": ("18-19-failure-fallback", "Failure fallback", "script"),
    "18.20": ("18-20-labels-and-reviewers", "Labels and reviewers", "script"),
    "18.21": ("18-21-final-status", "Final status", "script"),
    "18.22": ("18-22-skipped-and-aborted-runs", "Skipped and aborted runs", "script"),
    "18.23": ("18-23-other-surfaces", "Other surfaces", "script"),
    "19.1": ("19-1-follow-up-selection", "Follow-up selection", "script"),
    "19.2": ("19-2-follow-up-verdict", "Follow-up verdict", "model"),
    "19.3": ("19-3-follow-up-actions", "Follow-up actions", "script"),
    "20.1": ("20-1-guides-check", "Becket guides check", "script"),
    "20.2": ("20-2-guides-findings", "Guides findings", "script"),
    "20.3": ("20-3-becket-checks", "Becket shipping checks", "script"),
}

# Execution order. Scripts of a stage run first, in order; then every model task of the stage is
# returned together, to be run in parallel. "x:y" is phase y of step x.
# style-check keep: built once at import: read on every pass of the driver loop
STAGES = [
    {"name": "open", "scripts": ["18.22:gate", "18.1", "18.2"], "models": []},
    {"name": "summarise", "scripts": ["13.3", "13.4", "13.2:pre"], "models": ["13.1"]},
    {"name": "group", "scripts": ["13.2:parse"], "models": ["13.5"]},
    {"name": "brief", "scripts": [], "models": ["13.7", "rules-digest"]},
    {
        "name": "review",
        "scripts": ["20.1", "14.1", "14.4", "14.3", "14.2", "17.1", "17.3", "20.3", "19.1"],
        "models": ["13.6", "14.5", "17.2", "17.4", "18.6", "19.2"],
    },
    {"name": "verify", "scripts": ["14.6", "14.7", "20.2", "15.1"], "models": ["15.2"]},
    {"name": "learn", "scripts": ["15.5:apply", "15.6", "16.1", "16.2"], "models": ["16.3"]},
    {
        "name": "post",
        "scripts": [
            "16.4",
            "16.5",
            "16.6",
            "16.7",
            "17.5",
            "17.6",
            "18.22:abort",
            "18.5",
            "18.4",
            "18.3",
            "18.6:apply",
            "18.8",
            "18.9",
            "18.10",
            "18.13",
            "18.14",
            "18.15",
            "19.3",
            # After 19.3: the hidden state records the threads this run's follow-up settled.
            "18.11",
            "18.16",
            "18.17",
            "18.18",
            "18.7",
            "18.12",
            "18.19",
            "18.20",
            "18.21",
            "18.23",
        ],
        "models": [],
    },
]


# A re-review with nothing new to read can still have earlier comments to follow up. It runs only these.
# style-check keep: built once at import: read on every pass of the driver loop
FOLLOWUP_STAGES = [
    {"name": "open", "scripts": ["18.22:gate"], "models": []},
    {"name": "review", "scripts": ["19.1"], "models": ["19.2"]},
    # The shipping checks still run, so the new head's status reflects them and not only the follow-up.
    {
        "name": "post",
        "scripts": ["18.22:abort", "19.3", "20.3", "17.5", "17.6", "18.17", "18.11", "18.7:state", "18.21", "18.23"],
        "models": [],
    },
]


def stages(ws):
    return FOLLOWUP_STAGES if ws.pr.get("mode") == "followup" else STAGES


def read_json(p, default=None):
    p = Path(p)
    if not p.exists():
        return default
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except Exception:
        return default


def write_json(p, obj):
    p = Path(p)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(obj, indent=1, ensure_ascii=False), encoding="utf-8")


def read_text(p, default=""):
    p = Path(p)
    return p.read_text(encoding="utf-8", errors="replace") if p.exists() else default


def write_text(p, s):
    p = Path(p)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(s, encoding="utf-8")


# About 3.2 characters per token, rounded up: a size estimate, with no tokenizer to install.
def estimate_tokens(s):
    return int(len(s) / 3.2) + 1


def words(s):
    return len(re.findall(r"\S+", s))


def short_hash(s, n=12):
    return hashlib.sha1(s.encode("utf-8")).hexdigest()[:n]


def gmatch(pat, path):
    out, i = "", 0
    while i < len(pat):
        c = pat[i]
        if c == "{" and "}" in pat[i:]:  # {a,b} alternatives, one level deep
            j = pat.index("}", i)
            out += "(?:{})".format("|".join(re.escape(x) for x in pat[i + 1 : j].split(",")))
            i = j + 1
        elif pat.startswith("**/", i):
            out += "(?:.*/)?"
            i += 3
        elif pat.startswith("**", i):
            out += ".*"
            i += 2
        elif c == "*":
            out += "[^/]*"
            i += 1
        elif c == "?":
            out += "[^/]"
            i += 1
        else:
            out += re.escape(c)
            i += 1
    return bool(re.match("^" + out + "$", path)) or (("/" not in pat) and fnmatch.fnmatch(Path(path).name, pat))


def deep_merge(a, b):
    out = dict(a)
    for k, v in (b or {}).items():
        out[k] = deep_merge(out[k], v) if isinstance(v, dict) and isinstance(out.get(k), dict) else v
    return out


# style-check keep: the checkout and the base commit must be searched for the same config files
CONFIG_NAMES = (".bere.json", ".bere.yml", ".bere.yaml", ".cursor/skills/becket-reviewer/config.json")


def parse_config(txt, name):
    if name.endswith(".json"):
        user = json.loads(txt)
    else:
        try:
            import yaml  # noqa

            user = yaml.safe_load(txt) or {}
        except ImportError:
            sys.exit("A YAML config needs PyYAML (pip install pyyaml), or use .bere.json")
    if isinstance(user.get("reviews"), dict):  # accept the nested `reviews:` layout too
        user = deep_merge({k: v for k, v in user.items() if k != "reviews"}, user["reviews"])
    return user


# style-check keep: two callers (intake, whoami), but inlined it would push intake past 390 lines
def load_config(path, repo_dir):
    cand = [path] if path else []
    if repo_dir:
        cand += [str(Path(repo_dir) / n) for n in CONFIG_NAMES]
    user, src = {}, "defaults"
    for c in cand:
        if c and Path(c).exists():
            try:
                user = parse_config(Path(c).read_text(encoding="utf-8"), c)
            except (ValueError, SystemExit) as e:  # a broken file in the PR must not stop its own review
                if c == path:
                    raise
                print(f"        NOTE: {c} could not be read ({str(e)[:80]}); using the trusted config")
                user = {}
            src = (
                str(Path(c).relative_to(repo_dir))
                if repo_dir and str(Path(c)).startswith(str(repo_dir))
                else Path(c).name
            )
            break
    cfg = deep_merge(DEFAULTS, user)
    cfg["_source"] = src
    return cfg


def known_base(repo, pr):
    if not repo:
        return None
    for cand in [
        pr.get("base_sha"),
        ("origin/" + pr["base"]) if pr.get("base") else "",
        pr.get("base") or "",
        "origin/main",
        "main",
    ]:
        if (
            cand
            and subprocess.run(
                ["git", "-C", repo, "cat-file", "-e", cand + "^{commit}"], capture_output=True
            ).returncode
            == 0
        ):
            return cand
    return None


# The trust contract: the reviewed checkout may set only presentation keys. Every other key is rebuilt from the
# defaults, --config or the config at the base commit. Also returns the keys the checkout tried to set anyway.
# style-check keep: one caller (cmd_intake), but inlined it would push intake past 410 lines
def harden_config(cfg, *, explicit, repo_dir, base):
    trusted, src = {}, "defaults"
    if explicit and Path(explicit).exists():
        trusted, src = parse_config(Path(explicit).read_text(encoding="utf-8"), explicit), "--config"
    elif repo_dir and base:
        for n in CONFIG_NAMES:
            r = subprocess.run(["git", "-C", repo_dir, "show", f"{base}:{n}"], capture_output=True, text=True)
            if r.returncode == 0:
                trusted, src = parse_config(r.stdout, n), f"{n} at {base[:10]}"
                break
    safe = deep_merge(DEFAULTS, trusted)
    # The only keys the checkout may set: presentation only; never text that reaches a prompt as an instruction, nor
    # anything that changes what is flagged, what Bere writes, runs, reads from disk, where it reports, or whether the
    # PR passes. So a pull request cannot loosen its own review.
    hardened = dict(
        cfg,
        **{
            k: safe[k]
            for k in DEFAULTS
            if k
            not in (
                "language",
                "collapse_walkthrough",
                "changed_files_summary",
                "sequence_diagrams",
                "estimate_code_review_effort",
                "high_level_summary_in_walkthrough",
            )
        },
        _safety_source=src,
    )
    changed = sorted(k for k in DEFAULTS if cfg.get(k) != hardened.get(k))
    # The language goes into the prompts ("Write the review in language `%s`."), so only a language code may.
    if hardened.get("language") != safe["language"] and not re.fullmatch(
        r"[a-z]{2,3}(-[A-Z]{2})?", str(hardened.get("language"))
    ):
        hardened["language"] = safe["language"]
        changed = sorted(changed + ["language"])
    return hardened, changed


# style-check keep: two callers in intake, which inlined would grow past 400 lines
def repo_file(repo_dir, *, base, rel):
    if not repo_dir or not rel:
        return None
    # At the base commit the configured path is read as it is, never resolved in the reviewed checkout: a symlink
    # there would send the read to another base object or to none. An absolute path or a `..` would leave the
    # repository, so neither reads anything.
    if base:
        if Path(rel).is_absolute() or ".." in Path(rel).parts:
            return None
        r = subprocess.run(
            ["git", "-C", repo_dir, "show", f"{base}:{Path(rel).as_posix()}"], capture_output=True, text=True
        )
        return r.stdout if r.returncode == 0 else None
    # Python 3.12 and earlier raise RuntimeError on a symlink loop, even when not strict; a path that can't be
    # resolved is read as no file, like one outside the checkout.
    try:
        root = Path(repo_dir).resolve()
        target = (root / rel).resolve()
    except (OSError, RuntimeError):
        return None
    if root != target and root not in target.parents:
        return None
    return target.read_text(encoding="utf-8", errors="replace") if target.is_file() else None


def gh(args, *, payload=None, ok_fail=False):
    if not shutil.which("gh"):
        if ok_fail:
            return None
        sys.exit("The GitHub CLI `gh` is not installed or not on PATH.")
    r = subprocess.run(
        ["gh"] + args, input=(json.dumps(payload).encode() if payload is not None else None), capture_output=True
    )
    if r.returncode != 0:
        if ok_fail:
            return None
        sys.exit("gh {} failed: {}".format(" ".join(args[:3]), r.stderr.decode(errors="replace").strip()[:400]))
    # Decoded here, as text mode turns a lone carriage return in a diff into a line break. JavaScript ends a "//"
    # comment there, and the code after it, with no "+" in front, would be read as no part of the diff. Strict, as text
    # mode was: a file that is no UTF-8 raises, and the lockfile gate fails on it rather than read a lossy copy.
    return r.stdout.decode("utf-8").replace("\r\n", "\n")


def gh_api(method, path, *, payload=None, ok_fail=False, paginate=False):
    args = ["api", "-X", method, path]
    if paginate:  # one JSON document per line, so pages never need to be glued together
        args += ["--paginate", "--jq", ".[] | tojson"]
    if payload is not None:
        args += ["--input", "-"]
    out = gh(args, payload=payload, ok_fail=ok_fail)
    if out is None:
        return None
    try:
        if paginate:
            return [json.loads(line) for line in out.split("\n") if line.strip()]
        return json.loads(out) if out.strip() else {}
    except Exception:
        return {"raw": out}


# style-check keep: whoami reports the same posting gate require_poster enforces, so both read it here
def poster(cfg):
    ci = os.environ.get("GITHUB_ACTIONS") == "true"
    login = (gh(["api", "user", "--jq", ".login"], ok_fail=True) or "").strip()
    if ci and not login:
        # The workflow's GITHUB_TOKEN cannot read /user; its writes are made by the Actions bot.
        login = "github-actions[bot]"
    allowed = list(cfg.get("ci_post_as" if ci else "post_as") or [])
    if not login:
        return (
            False,
            "",
            "gh is not installed or not signed in (GH_CONFIG_DIR={})".format(
                os.environ.get("GH_CONFIG_DIR", "default")
            ),
        )
    if not allowed:
        return False, login, f"no login is allowed to post: `{'ci_post_as' if ci else 'post_as'}` is empty"
    if login not in allowed:
        return (
            False,
            login,
            (
                "gh is signed in as `{}`, and Bere posts only as {}. Check GH_CONFIG_DIR (now {}): "
                "the Becket repo's .claude/settings.local.json points it at ~/.config/gh-kolmena.".format(
                    login, " or ".join(f"`{x}`" for x in allowed), os.environ.get("GH_CONFIG_DIR", "unset")
                )
            ),
        )
    return True, login, ""


_CHECKED_POSTER = []  # per process: the login is checked again in every run that writes, never carried in state


def require_poster(ws):
    if _CHECKED_POSTER:
        return _CHECKED_POSTER[0]
    ok, login, why = poster(ws.cfg)
    if ws.pr.get("self_review"):
        ok, why = False, "this PR changes Bere and this Bere runs from its checkout; review it with Bere from main"
    if not ok:
        ws.state["post"] = False  # back to a dry run, so the next command cannot write by accident
        ws.save()
        sys.exit(
            "REFUSED TO POST: {}. Nothing was sent, and this workspace is a dry run again.".format(why.rstrip("."))
        )
    _CHECKED_POSTER.append(login)
    ws.state["posted_as"] = login
    return login


# style-check keep: four callers (cmd_intake, cmd_send, steps 19.3 and 18.21), most past 250 lines with this inlined
def fetch_threads(repo, number, *, logins, pr_author, trusted, settled):
    o, r = repo.split("/", 1)
    out, cur = [], None
    for _ in range(5):
        # GraphQL, because REST doesn't say whether a thread is resolved or outdated, or who resolved it.
        out_ = gh(
            [
                "api",
                "graphql",
                "-f",
                "query=query($o:String!,$r:String!,$n:Int!,$c:String){repository(owner:$o,name:$r){"
                "pullRequest(number:$n){reviewThreads(first:100,after:$c){pageInfo{hasNextPage endCursor} nodes{id "
                "isResolved resolvedBy{login} "
                "isOutdated path line originalLine comments(first:1){nodes{databaseId "
                "body author{login __typename}}} latest:comments(last:100){pageInfo{hasPreviousPage startCursor} "
                "nodes{databaseId body authorAssociation author{login __typename}}}}}}}}",
                "-f",
                f"o={o}",
                "-f",
                f"r={r}",
                "-F",
                f"n={int(number)}",
            ]
            + (["-f", f"c={cur}"] if cur is not None else []),
            ok_fail=True,
        )
        try:
            page = json.loads(out_)["data"]["repository"]["pullRequest"]["reviewThreads"]
        except Exception:
            return None  # a partial list would pass for "no open thread"
        for t in page["nodes"]:
            c = ((t.get("comments") or {}).get("nodes") or [{}])[0]
            body = c.get("body") or ""
            m = RE_MARK_FIND.search(body)
            author = c.get("author") or {}
            # GraphQL drops the `[bot]` that REST and post_as carry; adding it back by type keeps a user, or an app
            # named after one, from passing for the other.
            if m and author.get("login", "") + ("[bot]" if author.get("__typename") == "Bot" else "") in logins:
                replies, more = (
                    (t.get("latest") or {}).get("nodes") or [],
                    (t.get("latest") or {}).get("pageInfo") or {},
                )
                for _ in range(20):  # 100 replies a page: an older Bere reply still counts after a long discussion
                    if not more.get("hasPreviousPage"):
                        break
                    out_ = gh(
                        [
                            "api",
                            "graphql",
                            "-f",
                            "query=query($id:ID!,$c:String){node(id:$id){... on PullRequestReviewThread{"
                            "comments(last:100,before:$c){pageInfo{hasPreviousPage startCursor} "
                            "nodes{databaseId body authorAssociation author{login __typename}}}}}}",
                            "-f",
                            "id={}".format(t["id"]),
                        ]
                        + (["-f", "c={}".format(more["startCursor"])] if more.get("startCursor") else []),
                        ok_fail=True,
                    )
                    try:
                        older = json.loads(out_)["data"]["node"]["comments"]
                    except Exception:
                        break
                    if not isinstance(older, dict):
                        break
                    replies, more = (older.get("nodes") or []) + replies, older.get("pageInfo") or {}
                # The author's last word, so a reasoned "Invalid" is weighed, and a fix gets its reaction there.
                # Bere's own replies come from a Bere login and carry its marker. The author often signs in as the
                # login Bere posts as locally, so a reply from it without the marker is the author's. Anyone can
                # reply on a public repo, and this reply reaches the model and can get a finding resolved, so any
                # other login counts only as the PR author or a trusted association (MAV-360).
                others = [
                    x
                    for x in replies
                    if (
                        "<!-- bere:" not in str(x.get("body"))
                        if (x.get("author") or {}).get("login", "")
                        + ("[bot]" if (x.get("author") or {}).get("__typename") == "Bot" else "")
                        in logins
                        else (pr_author and (x.get("author") or {}).get("login") == pr_author)
                        or x.get("authorAssociation") in trusted
                    )
                ]
                # Bere's record says this run's verdict fixed or justified the author's last word. -1 matches no
                # comment, so a thread with no record is never credited by one. Nor is a thread whose replies weren't
                # read to the start: the author's last word can sit on the unread page, behind newer comments that
                # don't count (MAV-523).
                # style-check keep: read three times below
                credited = not more.get("hasPreviousPage") and settled.get(t["id"], -1) == (
                    others[-1].get("databaseId") if others else 0
                )
                out.append(
                    {
                        "thread_id": t["id"],
                        # A resolve settles the thread only when Bere's own record says it was fixed or justified
                        # for the author's last word, or someone other than the PR's author resolved it: GitHub lets
                        # only the author or an account with write access resolve, so that someone is an owner,
                        # member or collaborator. The author's own resolve never counts, even when the author is a
                        # Bere login, and nor does one GitHub can't name or one on a PR whose author is unknown
                        # (MAV-522).
                        "resolved": bool(t.get("isResolved"))
                        and (
                            credited
                            or bool(pr_author)
                            and (t.get("resolvedBy") or {}).get("login") not in (None, "", pr_author)
                        ),
                        "credited": credited,
                        "resolved_by": ((t.get("resolvedBy") or {}).get("login") or "")
                        if t.get("isResolved")
                        else None,
                        "history_read": not more.get("hasPreviousPage"),
                        "outdated": bool(t.get("isOutdated")),
                        "path": t.get("path"),
                        "line": t.get("line"),
                        "original_line": t.get("originalLine"),
                        "comment_id": c.get("databaseId"),
                        "body": body[:2500],
                        "fingerprint": m.group(1),
                        # Answered: Bere's last final reply, marked and from a Bere login, came after the author's
                        # last word; Bere's record says it fixed or justified that word; or the CI bot, a Bere login
                        # REST marks as a bot, reacted to it (to Bere's own comment when the author only pushed). A
                        # newer reply from the author reopens the thread. A person's reaction never counts, whatever
                        # the login: the maintainer signs in as the login Bere posts as locally, and a thumbs-up isn't
                        # a verdict (MAV-524).
                        # A history that couldn't be read to the start is never answered: what an unread page holds
                        # can't be weighed (MAV-523).
                        "answered": not more.get("hasPreviousPage")
                        and (
                            max(
                                (
                                    k
                                    for k, x in enumerate(replies)
                                    if "<!-- bere:followup -->" in str(x.get("body"))
                                    and (x.get("author") or {}).get("login", "")
                                    + ("[bot]" if (x.get("author") or {}).get("__typename") == "Bot" else "")
                                    in logins
                                ),
                                default=-1,
                            )
                            > max((k for k, x in enumerate(replies) if x in others), default=-1)
                            or credited
                            or not t.get("isResolved")
                            and any(
                                (r.get("user") or {}).get("type") == "Bot"
                                and (r.get("user") or {}).get("login") in logins
                                for r in gh_api(
                                    "GET",
                                    "repos/{}/pulls/comments/{}/reactions".format(
                                        repo, (others[-1] if others else c).get("databaseId")
                                    ),
                                    ok_fail=True,
                                )
                                or []
                                if isinstance(r, dict)
                            )
                        ),
                        # Bere's "still applies" names the reply it answered: that one isn't weighed again, a later
                        # reply or a fix is. Only Bere's own comments carry it: an outsider is outside `others` too,
                        # and a marker they paste must not hide the author's reply.
                        "reply": {
                            "comment_id": others[-1].get("databaseId"),
                            "body": str(others[-1].get("body"))[:1500],
                        }
                        if others
                        and str(others[-1].get("databaseId"))
                        not in {
                            n
                            for x in replies
                            if (x.get("author") or {}).get("login", "")
                            + ("[bot]" if (x.get("author") or {}).get("__typename") == "Bot" else "")
                            in logins
                            for n in re.findall(r"<!-- bere:followup-open:(\d+) -->", str(x.get("body")))
                        }
                        else None,
                        "reply_ids": [x.get("databaseId") for x in others],
                    }
                )
        if not page["pageInfo"]["hasNextPage"]:
            return out
        cur = page["pageInfo"]["endCursor"]
    return None  # more pages than were read: not the whole list


class Workspace:
    def __init__(self, path):
        self.p = Path(path).expanduser().resolve()
        self.cfg = read_json(self.p / "config.json", {})
        self.pr = read_json(self.p / "pr.json", {})
        # CI names the checkout (BERE_REPO_DIR). Every git call and every verification script takes its root from
        # repo_dir, so a pr.json that names any other folder, `/` say, is refused rather than followed.
        if (
            os.environ.get("BERE_REPO_DIR")
            and self.pr
            and os.path.realpath(str(self.pr.get("repo_dir") or "")) != os.path.realpath(os.environ["BERE_REPO_DIR"])
        ):
            sys.exit(f"pr.json names a checkout other than BERE_REPO_DIR ({os.environ['BERE_REPO_DIR']}): refused.")
        self.state = read_json(self.p / "state.json", {"steps": {}, "tasks": {}, "stage": 0, "log": []})

    def f(self, *parts):
        return self.p.joinpath(*parts)

    def save(self):
        write_json(self.f("state.json"), self.state)

    def files(self):
        return read_json(self.f("files.json"), [])

    def hunks(self):
        return read_json(self.f("hunks.json"), {})

    def profile(self):
        return self.pr.get("facts", {}).get("profile", "standard")

    def posting(self):
        return (
            bool(self.state.get("post"))
            and bool(self.pr.get("repo"))
            and bool(self.pr.get("number"))
            and shutil.which("gh") is not None
        )

    def mark(self, step, *, status, note=""):
        self.state["steps"][step] = {"status": status, "note": note}

    def log(self, step, *, executor, model, effort, tokens_in, tokens_out, result, note=""):
        self.state.setdefault("log", []).append(
            {
                "step": step,
                "executor": executor,
                "model": model,
                "effort": effort,
                "in": tokens_in,
                "out": tokens_out,
                "result": result,
                "note": note,
            }
        )

    def setting(self, key):
        ov = (self.cfg.get("routing_overrides") or {}).get(key)
        if ov:
            return (ov[0], ov[1])
        return ROUTING[key][self.profile()]


# style-check keep: compiled once, matched against every line of every patch
RE_HUNK = re.compile(r"^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@(.*)$")


# style-check keep: two callers (parse_diff, changed_since); inlined, parse_diff would pass 95 lines
def parse_patch(lines):
    hunks, h, old_rem, new_rem, nl = [], None, 0, 0, 0
    for line in lines:
        m = RE_HUNK.match(line)
        if m and (h is None or (old_rem <= 0 and new_rem <= 0)):
            old_len = int(m.group(2)) if m.group(2) is not None else 1
            new_len = int(m.group(4)) if m.group(4) is not None else 1
            h = {
                "idx": len(hunks),
                "old_start": int(m.group(1)),
                "new_start": int(m.group(3)),
                "new_end": int(m.group(3)) + max(new_len, 1) - 1,
                "header": m.group(5).strip(),
                "new": [],
                "old": [],
                "added": [],
                "removed": 0,
                "raw": [line],
            }
            hunks.append(h)
            old_rem, new_rem, nl = old_len, new_len, int(m.group(3))
            continue
        if h is None:
            continue
        if line.startswith("\\"):
            h["raw"].append(line)
            continue
        if line.startswith("+") and new_rem > 0:
            h["new"].append([nl, "+", line[1:]])
            h["added"].append(nl)
            nl += 1
            new_rem -= 1
            h["raw"].append(line)
        elif line.startswith("-") and old_rem > 0:
            h["old"].append(["-", line[1:]])
            h["removed"] += 1
            old_rem -= 1
            h["raw"].append(line)
        elif (line.startswith(" ") or line == "") and (old_rem > 0 or new_rem > 0):
            t = line[1:] if line else ""
            h["new"].append([nl, " ", t])
            h["old"].append([" ", t])
            nl += 1
            old_rem -= 1
            new_rem -= 1
            h["raw"].append(line)
    for h in hunks:
        if h["new"]:
            h["new_end"] = h["new"][-1][0]
    return hunks


# Git quotes a name with a character outside ASCII and writes the character's bytes in octal. Only those are turned
# back: an escaped quote or control character stays escaped, so no name can break the Markdown that shows it.
def unquote_name(name):
    return re.sub(
        r"\\\\|(?:\\[23][0-7]{2})+",
        lambda m: (
            m.group(0)
            if m.group(0) == "\\\\"
            else bytes(int(x, 8) for x in m.group(0).split("\\")[1:]).decode("utf-8", errors="replace")
        ),
        # The outer pair only: a name that ends in a quote has an escaped one before it.
        re.sub(r'^"(.*)"$', r"\1", name),
    )


# style-check keep: two callers (intake, changed_since), but inlined it would push intake past 410 lines
def parse_diff(text):
    files, cur, buf = [], None, []

    # style-check keep: closes the open file at every new file header and once more at the end
    def flush():
        if cur is not None:
            cur["hunks"] = parse_patch(buf)
            cur["patch"] = "\n".join(buf)

    for line in text.split("\n"):
        if line.startswith("diff --git "):
            flush()
            m = re.match(r'diff --git "?a/(.*?)"? "?b/(.*?)"?$', line)
            cur = {
                "path": unquote_name(m.group(2)) if m else "",
                "old_path": unquote_name(m.group(1)) if m else "",
                "status": "modified",
                "binary": False,
                "executable": False,
                "mode": [],
                "index": "",
            }
            files.append(cur)
            buf = []
        elif cur is None:
            continue
        elif not buf and line.startswith("new file mode"):
            cur["status"] = "added"
            cur["executable"] = line.endswith(" 100755")
            cur["mode"].append(line)
        elif not buf and line.startswith("deleted file mode"):
            cur["status"] = "removed"
            cur["executable"] = line.endswith(" 100755")
        elif not buf and (line.startswith("old mode") or line.startswith("new mode")):
            cur["executable"] = line == "new mode 100755"
            cur["mode"].append(line)
        elif not buf and line.startswith("index "):
            # It names the mode only when the change keeps it.
            cur["executable"] = cur["executable"] or line.endswith(" 100755")
            cur["index"] = line
        elif not buf and line.startswith("rename from "):
            cur["status"] = "renamed"
            cur["old_path"] = unquote_name(line[12:])
        elif not buf and line.startswith("rename to "):
            cur["path"] = unquote_name(line[10:])
        elif not buf and (line.startswith("Binary files") or line.startswith("GIT binary patch")):
            cur["binary"] = True
        elif not buf and (line.startswith("--- ") or line.startswith("+++ ") or line.startswith("similarity ")):
            continue
        elif line.startswith("@@") or buf:
            buf.append(line)
    flush()
    return files


# What select_file answers for a file no review reads, by its name alone. A run may pass on an earlier review whatever
# such a file holds; one skipped for any other reason, one added here later included, stops it.
FILTER_REASONS = (
    "ignored by path filter",
    "ignored by path filter, a code file",
    "not in the included paths",
    "not in the included paths, a code file",
    "ignored by built-in filter (lock file)",
    "ignored by built-in filter (generated or binary)",
)


# style-check keep: one caller (cmd_intake), but inlined it would push intake past 420 lines
def select_file(path, cfg, *, executable):
    # What can run or ship is reviewed wherever it sits: vitest runs a test in `__markup__/`, and the builds bundle
    # `vendor/` and `*.generated.ts` (MAV-533). Judged on the path, as risk_of leaves tests and stories out.
    exposed = executable or any(gmatch(p, path) for p in cfg.get("risk_paths") or [])
    # A lock file is .yaml or .json too, but no model reads one, and a filter that leaves it out leaves out no code.
    # style-check keep: read by the code test and the built-in filter; inlined, the glob list would be written twice
    lock = not exposed and any(
        gmatch(p, path)
        for p in (
            "**/package-lock.json",
            "**/yarn.lock",
            "**/pnpm-lock.yaml",
            "**/Cargo.lock",
            "**/poetry.lock",
            "**/go.sum",
            "**/Gemfile.lock",
            "**/composer.lock",
        )
    )
    code = (
        exposed
        or not lock
        and path.lower().endswith(
            (
                ".ts",
                ".tsx",
                ".mts",
                ".cts",
                ".js",
                ".jsx",
                ".mjs",
                ".cjs",
                ".py",
                ".sh",
                ".yml",
                ".yaml",
                ".json",
            )
        )
    )
    pats = cfg.get("path_filters") or []
    inc = [p for p in pats if not p.startswith("!")]
    exc = [p[1:] for p in pats if p.startswith("!")]
    # The config comes from the base commit, so its filters are the maintainers' choice and still hold, code or not.
    # skip_reason reads the ending: a run that such a filter leaves with nothing to review is no pass.
    if any(gmatch(p, path) for p in exc):
        return "ignored by path filter" + (", a code file" if code else "")
    if inc and not any(gmatch(p, path) for p in inc):
        return "not in the included paths" + (", a code file" if code else "")
    if inc:
        return None
    if lock:
        return "ignored by built-in filter (lock file)"
    if not code and any(
        gmatch(p, path)
        for p in (
            "**/*.min.css",
            "**/*.map",
            "dist/**",
            "build/**",
            "**/node_modules/**",
            "**/vendor/**",
            "**/*.snap",
            "**/*.png",
            "**/*.jpg",
            "**/*.jpeg",
            "**/*.gif",
            "**/*.webp",
            "**/*.ico",
            "**/*.svg",
            "**/*.pdf",
            "**/*.woff",
            "**/*.woff2",
            "**/*.ttf",
            "**/*.zip",
            "**/*.generated.*",
            "**/*.pb.go",
            "**/*_pb2.py",
            # Becket: generated or snapshot output. Its source is what gets reviewed.
            "**/dist/**",
            "**/styled-system/**",
            "**/__markup__/**",
            "**/*-snapshots/**",
            "**/CHANGELOG.md",
            ".cursor/skills/becket-guides/tests/repo-report.txt",
            ".design-sync/**",
            ".ds-sync/**",
            ".turbo/**",
            "**/*.tsbuildinfo",
        )
    ):
        return "ignored by built-in filter (generated or binary)"
    return None


# style-check keep: one caller (cmd_intake), but inlined it would push intake past 390 lines
def risk_of(f, cfg):
    # A test or story of a risk file is not itself one: it is reviewed at its own group's setting, and the
    # component it covers carries the risk review.
    paths = [] if f["kind"] in ("test", "story") else cfg.get("risk_paths", [])
    reasons = [f"path matches {p}" for p in paths if gmatch(p, f["path"])][:1]
    added = "\n".join(t for h in f["hunks"] for (_n, k, t) in h["new"] if k == "+")
    m = re.search(
        r"password|passwd|secret|api[_-]?key|private[_-]?key|NPM_TOKEN|\beval\(|\bexec\(|innerHTML|dangerouslySetInnerHTML"
        r"|child_process|subprocess\.|pickle\.loads|yaml\.load\(|verify\s*=\s*False",
        added,
        re.I,
    )
    # Library code only (tests and stories use these on purpose): focus or semantics taken away, casts never excused.
    m = m or (
        None
        if f["kind"] in ("test", "story")
        else re.search(r"\bas any\b|@ts-ignore|tabIndex=\{-1\}|outline:\s*['\"]?none", added)
    )
    if m:
        reasons.append(f"added lines mention `{m.group(0).strip()[:30]}`")
    return reasons


# style-check keep: one caller (cmd_intake), but inlined it would push intake past 400 lines
def classify(sel):
    n = len(sel)
    lines = sum(f["additions"] + f["deletions"] for f in sel)
    if n <= 3 and lines <= 60:
        size = "XS"
    elif n <= 10 and lines <= 400:
        size = "S"
    elif n <= 40 and lines <= 2000:
        size = "M"
    else:
        size = "L"
    risky = [f["path"] for f in sel if f["risk"]]
    soft = all(f["kind"] in ("docs", "config", "style", "story") for f in sel) if sel else True
    if risky or size == "L":
        profile = "deep"
    elif size == "XS" or soft:
        profile = "lite"
    else:
        profile = "standard"
    return {
        "size": size,
        "profile": profile,
        "files": n,
        "changed_lines": lines,
        "risk_files": risky,
        "kinds": {
            k: sum(1 for f in sel if f["kind"] == k)
            for k in ("code", "test", "story", "recipe", "docs", "config", "style")
        },
    }


# style-check keep: one caller (cmd_intake), but inlined it would push intake past 400 lines
def skip_reason(pr, cfg, *, files, total):
    ar = cfg.get("auto_review", {})
    title = (pr.get("title") or "").lower()
    if pr.get("state", "OPEN").upper() in ("CLOSED", "MERGED"):
        return "the pull request is {}".format(pr["state"].lower())
    if pr.get("draft") and not ar.get("drafts"):
        return "draft pull request (set auto_review.drafts to review drafts)"
    for kw in ar.get("ignore_title_keywords", []):
        # A whole word or token: "wip" must not skip "Close the Drawer on swipe".
        if kw and re.search(rf"(?<![\w]){re.escape(kw.lower())}(?![\w])", title):
            return f"title contains the ignored keyword `{kw}`"
    if pr.get("author") and pr["author"] in ar.get("ignore_usernames", []):
        return "author `{}` is on the ignore list".format(pr["author"])
    if ar.get("labels") and not set(ar["labels"]) & set(pr.get("labels", [])):
        return "none of the labels that enable a review are set"
    bb = ar.get("base_branches") or []
    if (
        bb
        and pr.get("base")
        and pr["base"] not in ("main", "master")
        and not any(re.fullmatch(b, pr["base"]) for b in bb)
    ):
        return "base branch `{}` is not reviewed".format(pr["base"])
    # Bere's own summary block and quoted text (code spans and blocks) mention the phrase without meaning it:
    # a summary of a PR that documents the opt-out would otherwise skip every later review of it.
    if "@bere ignore" in re.sub(
        r"```.*?```|`[^`\n]*`",
        "",
        re.sub(re.escape(MARK_SUM_A) + ".*?" + re.escape(MARK_SUM_B), "", pr.get("body") or "", flags=re.S),
        flags=re.S,
    ):
        return "`@bere ignore` is in the description"
    if total > cfg.get("max_files", 150):
        return f"{total:d} files changed, over the limit of {cfg['max_files']:d}"
    if all(f["skip"] for f in files):
        # Not NOTHING_TO_REVIEW, which posts success: step 18.22 fails the required check instead.
        left_out = [f["path"] for f in files if f["skip"].endswith(", a code file")]
        return "`path_filters` leaves code unreviewed: " + ", ".join(left_out) if left_out else NOTHING_TO_REVIEW
    return None


# None for a file means all of it. None for the whole result means it can't be worked out, and the review then
# covers the whole pull request.
# style-check keep: one caller (cmd_intake), but inlined it would push intake past 400 lines
def changed_since(last, pr, *, repo_dir, paths):
    head, hunks_by_path = pr.get("head_sha") or "HEAD", None
    if (
        repo_dir
        and subprocess.run(
            ["git", "-C", repo_dir, "cat-file", "-e", last + "^{commit}"], capture_output=True
        ).returncode
        == 0
    ):
        r = subprocess.run(
            # A folder the PR commits can be a bare repository with its own config: no external diff or textconv.
            ["git", "-C", repo_dir, "diff", "-U0", "--no-color", "--no-ext-diff", "--no-textconv", last, head, "--"]
            + (paths if len(paths) <= 400 else []),
            capture_output=True,
        )
        if r.returncode == 0:
            # Decoded as gh() and --diff are: text mode would split a line at a lone carriage return, shift the line
            # numbers after it, and so match them against the wrong lines of the full diff.
            hunks_by_path = {
                f["path"]: (None if f.get("binary") else f["hunks"])
                for f in parse_diff(r.stdout.decode("utf-8", errors="replace").replace("\r\n", "\n"))
            }
    if hunks_by_path is None:
        cmpj = gh_api("GET", "repos/{}/compare/{}...{}".format(pr["repo"], last, head), ok_fail=True)
        if not cmpj or cmpj.get("files") is None:
            return None
        hunks_by_path = {
            cf["filename"]: (parse_patch(cf["patch"].split("\n")) if cf.get("patch") else None) for cf in cmpj["files"]
        }
    changed = {}
    for path, hs in hunks_by_path.items():
        changed[path] = None if hs is None else set()
        for h in hs or []:
            changed[path].update(h["added"])
            if h["removed"] and not h["added"]:  # lines were only removed here: mark the two lines around the gap
                changed[path].update([max(h["new_start"], 1), h["new_start"] + 1])
    return changed


def cmd_intake(args):
    ws = Path(args.ws).expanduser().resolve()
    ws.mkdir(parents=True, exist_ok=True)
    for old in ws.iterdir():  # a new run starts clean: files of an earlier run must never pass for this one's
        if old.name != "last-run.json":
            shutil.rmtree(old) if old.is_dir() else old.unlink()
    repo_dir = args.repo_dir or (os.getcwd() if Path(".git").exists() else "")
    repo_dir = str(Path(repo_dir).expanduser().resolve()) if repo_dir else ""
    if os.environ.get("BERE_REPO_DIR") and repo_dir != os.path.realpath(os.environ["BERE_REPO_DIR"]):
        sys.exit(f"--repo-dir must be BERE_REPO_DIR ({os.environ['BERE_REPO_DIR']}) when that is set.")
    cfg = load_config(args.config, repo_dir)
    is_git = (
        bool(repo_dir)
        and subprocess.run(["git", "-C", repo_dir, "rev-parse", "--git-dir"], capture_output=True).returncode == 0
    )
    pr, threads, issue_comments, checks, issues, review_threads = {}, [], [], [], [], []
    if args.diff:
        # As in gh(): read_text would turn a lone carriage return into a line break.
        diff = Path(args.diff).read_bytes().decode("utf-8", errors="replace").replace("\r\n", "\n")
        pr = {
            "number": int(args.pr) if args.pr and str(args.pr).isdigit() else 0,
            "repo": args.repo or "",
            "title": args.title or "",
            "body": read_text(args.body_file) if args.body_file else "",
            "base": args.base or "",
            "head_sha": args.head or "",
            "draft": False,
            "state": "OPEN",
            "author": args.author or "",
            "labels": [],
            "source": "diff file",
            "branch": args.branch or "",
        }
    else:
        if not args.pr:
            sys.exit("Give --pr NUMBER (needs the GitHub CLI) or --diff FILE.")
        rarg = ["--repo", args.repo] if args.repo else []
        fields = (
            "number,title,body,baseRefName,headRefName,headRefOid,baseRefOid,isDraft,author,labels,state,url,"
            "closingIssuesReferences,changedFiles,isCrossRepository"
        )
        pr_json = json.loads(gh(["pr", "view", str(args.pr), "--json", fields] + rarg))
        m = re.search(r"github\.com/([^/]+/[^/]+)/pull/", pr_json.get("url", ""))
        repo = args.repo or (m.group(1) if m else "")
        pr = {
            "number": pr_json["number"],
            "repo": repo,
            "title": pr_json.get("title", ""),
            "body": pr_json.get("body", "") or "",
            "base": pr_json.get("baseRefName", ""),
            "head_sha": pr_json.get("headRefOid", ""),
            "base_sha": pr_json.get("baseRefOid", ""),
            "draft": bool(pr_json.get("isDraft")),
            "state": pr_json.get("state", "OPEN"),
            "author": (pr_json.get("author") or {}).get("login", ""),
            "labels": [label.get("name") for label in pr_json.get("labels", [])],
            "url": pr_json.get("url", ""),
            "source": "gh",
            "branch": pr_json.get("headRefName", ""),
            "fork": bool(pr_json.get("isCrossRepository")),
            "changed_files_total": pr_json.get("changedFiles"),
        }
        diff = gh(["pr", "diff", str(pr_json["number"])] + rarg)
        threads = (
            gh_api("GET", "repos/{}/pulls/{}/comments".format(repo, pr_json["number"]), ok_fail=True, paginate=True)
            or []
        )
        issue_comments = (
            gh_api("GET", "repos/{}/issues/{}/comments".format(repo, pr_json["number"]), ok_fail=True, paginate=True)
            or []
        )
        out = gh(["pr", "checks", str(pr_json["number"]), "--json", "name,state,bucket"] + rarg, ok_fail=True)
        checks = json.loads(out) if out else []
        for ref in (pr_json.get("closingIssuesReferences") or [])[:3]:
            it = gh_api("GET", "repos/{}/issues/{}".format(repo, ref.get("number")), ok_fail=True)
            if it:
                issues.append(
                    {"number": it.get("number"), "title": it.get("title", ""), "body": (it.get("body") or "")[:4000]}
                )
        me = gh(["api", "user", "--jq", ".login"], ok_fail=True)
        pr["viewer"] = (me or "").strip()
        pr["lockfile"] = lockfile_gate(repo, pr["head_sha"])
        pr["workflows"] = workflow_gate(repo, pr["number"], head=pr["head_sha"])

    cfg, untrusted = harden_config(
        cfg,
        explicit=args.config,
        repo_dir=repo_dir if is_git else "",
        base=known_base(repo_dir, pr) if is_git else None,
    )
    # Anyone can paste Bere's markers into a comment, so they count only in comments by a login Bere posts as, taken
    # from the hardened config.
    # style-check keep: read for the walkthrough, the review threads and the review comments
    bere_logins = set(cfg["post_as"]) | set(cfg["ci_post_as"])
    standing = []
    pr["coderabbit_review_at"] = ""
    if pr.get("source") == "gh":
        # GitHub counts each reviewer's last approve, request or dismissal. A Bere login whose last one requested
        # changes still blocks: a later run lifts it once nothing does, for each login (laptop and CI apart).
        last = {}
        reviews = gh_api(
            "GET", "repos/{}/pulls/{}/reviews".format(pr["repo"], pr["number"]), ok_fail=True, paginate=True
        )
        # Unread reviews can't show that no block stands, so they don't pass for an empty list.
        pr["reviews_complete"] = reviews is not None
        for r in reviews or []:
            if (r.get("user") or {}).get("login") in bere_logins and r.get("state") not in ("COMMENTED", "PENDING"):
                last[r["user"]["login"]] = r
            # CodeRabbit's own accounts, exactly: the REST API names it `coderabbitai[bot]`, GraphQL `coderabbitai`.
            # A substring would count any login that merely contains the name.
            if (r.get("user") or {}).get("login") in ("coderabbitai[bot]", "coderabbitai"):
                pr["coderabbit_review_at"] = max(pr["coderabbit_review_at"], r.get("submitted_at") or "")
        # Only the workflow lifts a block, so with it off a standing one is nothing to re-check.
        standing = [
            {"id": r.get("id"), "login": k}
            for k, r in last.items()
            if r.get("state") == "CHANGES_REQUESTED" and cfg.get("request_changes_workflow")
        ]
    # prior state: the hidden state block of our walkthrough comment, else the last run in this workspace
    prior, walk_id, ticks, walk_body, changed = {}, None, [], "", None
    pr["second_opinion_asked"] = []
    pr["second_opinion_at"] = ""
    pr["second_opinion_note"] = None
    for c in issue_comments if isinstance(issue_comments, list) else []:
        if (c.get("user") or {}).get("login") not in bere_logins:
            continue
        body = c.get("body", "") or ""
        # Bere's comments copy PR text, such as file paths, so a marker counts only where Bere puts it: at the very
        # end of its second-opinion note, which nothing follows (MAV-525).
        marked = re.findall(r"<!-- bere:second-opinion:([0-9a-f]{7,40}) -->\s*\Z", body)
        pr["second_opinion_asked"] += marked
        if marked:
            pr["second_opinion_at"] = max(pr["second_opinion_at"], c.get("created_at") or "")
            pr["second_opinion_note"] = {"id": c.get("id"), "head": marked[-1], "body": body}
        if MARK_WALK in body:
            walk_id, walk_body = c.get("id"), body
            m = RE_STATE.search(body)
            if m:
                try:
                    # dict(), so a block that decodes to anything else counts as unreadable too.
                    prior = dict(json.loads(base64.b64decode(m.group(1)).decode("utf-8")))
                except Exception:
                    prior = {}
            # Only the boxes in Bere's own block, which step 18.7 puts last, right above its footer and the state.
            # The whole run from the block's heading to the end has a fixed shape, so text copied from the PR above
            # it can't add a box (MAV-525). Anchored at the end, the block matches once at most. With an action
            # switched off, Bere writes no block, and copied text could end in one above the footer: only the actions
            # step 18.10 offers count, which is unit_tests alone, and only while the config switches it on. A new action
            # goes in both places.
            ticks = [
                t
                for t in re.findall(
                    r"- \[x\] <!-- bere:action:([a-z_]+) -->",
                    "".join(
                        re.findall(
                            r"## Finishing touches\r?\n\r?\nTick a box, then run the review again\.\r?\n\r?\n"
                            r"((?:- \[[ x]\] <!-- bere:action:[a-z_]+ -->[^\r\n]*\r?\n)+)\r?\n"
                            r"<sub>[^\r\n]*</sub>\r?\n\r?\n<!-- bere:state:[A-Za-z0-9+/=]+ -->\s*\Z",
                            body,
                        )
                    ),
                )
                if t == "unit_tests" and ((cfg.get("finishing_touches") or {}).get(t) or {}).get("enabled")
            ]
    pr["full_review_because"], pr["already_reviewed"], statuses = "", "", []
    # Before the state can be set aside just below: a record that says nothing about its failed checks holds back a
    # pass even when it can't be trusted for anything else.
    # style-check keep: read here, before `prior` is emptied, and used once the files are chosen
    are_checks_unknown = bool(prior.get("head_sha")) and "failed_checks" not in prior
    if prior and pr.get("source") == "gh":
        # The state narrows this review and hides findings it lists as posted, so it counts only when a Bere login
        # finished a status on the commit it names (MAV-527). Statuses that can't be read show nothing.
        if not isinstance(prior.get("head_sha"), str) or not re.fullmatch(r"[0-9a-f]{40}", prior["head_sha"]):
            pr["full_review_because"] = "the last review's state doesn't name the commit it covered"
        else:
            # GitHub lists the newest first.
            statuses = [
                s.get("state")
                for s in gh_api(
                    "GET",
                    "repos/{}/commits/{}/statuses?per_page=100".format(pr["repo"], prior["head_sha"]),
                    ok_fail=True,
                    paginate=True,
                )
                or []
                if isinstance(s, dict)
                and s.get("context") == cfg["status_context"]
                and (s.get("creator") or {}).get("login") in bere_logins
            ]
        if not pr["full_review_because"] and not {"success", "failure", "error"} & set(statuses):
            pr["full_review_because"] = (
                "no finished `{}` status from Bere was found on `{}`, the commit its last review names".format(
                    cfg["status_context"], prior["head_sha"][:10]
                )
            )
        if pr["full_review_because"]:
            prior = {}
    if pr.get("source") == "gh":
        review_threads = fetch_threads(
            pr["repo"],
            pr["number"],
            logins=bere_logins,
            pr_author=pr.get("author", ""),
            trusted=set(cfg["follow_up"].get("trusted_associations") or []),
            # Only whole comment ids: a malformed record settles nothing.
            settled={
                k: v
                for k, v in (prior.get("settled") if isinstance(prior.get("settled"), dict) else {}).items()
                if type(v) is int
            },
        )
        # A thread whose replies couldn't be read to the start can't show its block is gone, as a thread list that
        # couldn't be read can't (MAV-523).
        pr["threads_complete"] = review_threads is not None and all(t["history_read"] for t in review_threads)
        review_threads = review_threads or []
        # A thread Bere's record credited counts as answered with no follow-up action, so nothing else checks it again
        # before Bere passes or lifts its block: send and step 18.21 hold both unless the author's newest reply is
        # still the one it was credited for and the replies still read to the start.
        pr["credited"] = {t["thread_id"]: (t["reply_ids"] or [0])[-1] for t in review_threads if t["credited"]}
    # What the last review covered: for each file it read to the end, a hash of every hunk (step 18.11). None when the
    # state holds no such list, or holds something else in its place.
    ledger = prior.get("ledger")
    if not isinstance(ledger, dict) or not all(
        isinstance(hashes, list) and all(isinstance(x, str) for x in hashes) for hashes in ledger.values()
    ):
        ledger = None
    pr["merge_base"] = ""
    if pr.get("source") == "gh":
        # What the pull request does depends on the commit it is measured from: a merge that keeps the old text of a
        # line the base branch fixed reverts the fix, and no commit since the last review shows it (MAV-529). The hunks
        # measured from here do, so they are what a re-review compares.
        r = subprocess.run(
            ["git", "-C", repo_dir or ".", "merge-base", pr["base_sha"], pr["head_sha"]], capture_output=True, text=True
        )
        # No checkout, or one that doesn't hold both commits: GitHub's answer, or none.
        pr["merge_base"] = (r.stdout.strip() if r.returncode == 0 else "") or (
            (
                gh_api(
                    "GET",
                    "repos/{}/compare/{}...{}".format(pr["repo"], pr["base_sha"], pr["head_sha"]),
                    ok_fail=True,
                )
                or {}
            ).get("merge_base_commit")
            or {}
        ).get("sha", "")
        if prior and not prior.get("merge_base"):
            pr["full_review_because"] = "the last review's state doesn't record the base it was measured from"
        elif prior and not pr["merge_base"]:
            pr["full_review_because"] = "the commit this pull request branches from couldn't be read"
        elif prior and ledger is None:
            pr["full_review_because"] = "the last review's state doesn't list the hunks it covered"
        elif prior and prior.get("selection") != "MAV-533":
            # A review from before MAV-533 left code out by its path.
            pr["full_review_because"] = "the last review chose the files it read another way"
        elif prior and "failed_checks" not in prior:
            # A record from before MAV-523. A follow-up would read it as no failed check.
            pr["full_review_because"] = "the last review's state doesn't say which checks failed"
        elif (
            prior
            and prior.get("rules_base") != pr["base_sha"]
            and subprocess.run(
                [
                    # As in changed_since: a folder the PR commits can hold its own git config.
                    *("git", "-C", repo_dir or ".", "diff", "--quiet", "--no-ext-diff", "--no-textconv"),
                    *("--end-of-options", str(prior.get("rules_base")), pr["base_sha"], "--"),
                    *CONFIG_NAMES,
                    *cfg.get("guideline_files", []),
                    *([cfg["learnings_file"]] if cfg.get("learnings_file") else []),
                    CHECKLIST,
                    *sorted({path for _name, _globs, sources, _common in GUIDE_GROUPS for path, _heading in sources}),
                ],
                capture_output=True,
            ).returncode
        ):
            # The rules are read at the base branch's latest commit, so they can change with no merge into the pull
            # request. One that did was never applied to the hunks the ledger lists. Any exit but 0 is a change or no
            # answer.
            pr["full_review_because"] = "the review rules may have changed on the base branch since the last review"
    if not prior and pr.get("source") != "gh":
        # Only a review that was posted counts as "already reviewed" for a pull request on GitHub: its state
        # travels in the walkthrough comment. A local note from a dry run must never make a later run skip.
        prior = read_json(ws / "last-run.json", {})
        are_checks_unknown = bool(prior.get("head_sha")) and "failed_checks" not in prior
        if prior and prior.get("selection") != "MAV-533":
            # As above: on the same head it would skip the code the older choice left out.
            pr["full_review_because"] = "the last review chose the files it read another way"
    pr["walkthrough_comment_id"] = walk_id
    pr["requested_actions"] = ticks

    files = parse_diff(diff)
    for f in files:
        lower = f["path"].lower()
        name = lower.rsplit("/", 1)[-1]
        if ".stories." in name:
            f["kind"] = "story"
        elif lower.startswith(("packages/tokens/recipes/", "packages/tokens/preset/")) or ".recipe." in name:
            f["kind"] = "recipe"
        elif re.search(r"(\.test\.|\.spec\.|_test\.|/tests?/|/__tests__/|/e2e/)", lower) or name.startswith("test_"):
            f["kind"] = "test"
        elif lower.endswith((".md", ".mdx", ".txt", ".rst", ".adoc")) or lower.startswith("docs/"):
            f["kind"] = "docs"
        elif lower.endswith((".json", ".yml", ".yaml", ".toml", ".ini", ".cfg", ".env.example", ".editorconfig")):
            f["kind"] = "config"
        elif lower.endswith((".css", ".scss", ".less")):
            f["kind"] = "style"
        else:
            f["kind"] = "code"
        # One NUL byte, or a `-diff` attribute, makes git call a source file binary and leave its text out of the diff.
        # Only an image, a font, a PDF or a .zip is skipped for it (MAV-534). A .wasm runs, a `file:` dependency
        # installs from a .tgz, and the repo holds no audio or video, so a person decides on those.
        # A deleted file ships nothing, and could never leave the diff to clear the block.
        f["unread"] = (
            f["binary"]
            and f["status"] != "removed"
            and not lower.endswith(
                (
                    ".png",
                    ".jpg",
                    ".jpeg",
                    ".gif",
                    ".webp",
                    ".avif",
                    ".bmp",
                    ".tif",
                    ".tiff",
                    ".ico",
                    ".svg",
                    ".pdf",
                    ".woff",
                    ".woff2",
                    ".ttf",
                    ".otf",
                    ".eot",
                    ".zip",
                )
            )
        )
        f["skip"] = (
            "marked as binary, not reviewed"
            if f["unread"]
            else "binary file"
            if f["binary"]
            else select_file(f["path"], cfg, executable=f["executable"])
        )
        f["filtered"] = f["skip"] in FILTER_REASONS
        if not f["skip"] and not f["hunks"]:
            f["skip"] = "no reviewable changes"
        # The base side of the file, to tell one place in it from another below. Decoded as gh() decodes the diff.
        # Not for a file the filters leave out: nothing reads its hunks' hashes, and a lock file makes the search slow.
        base_lines = []
        if not f["filtered"]:
            r = subprocess.run(
                ["git", "-C", repo_dir or ".", "cat-file", "blob", "{}:{}".format(pr["merge_base"], f["old_path"])],
                capture_output=True,
            )
            if r.returncode == 0:
                base_lines = r.stdout.decode("utf-8", errors="replace").replace("\r\n", "\n").split("\n")
        # A file with no hunk (a rename, a mode change, a binary) counts as one unit of its own.
        for unit in f["hunks"] or [f]:
            # Line numbers move whenever the base branch does, so a hunk's place is which of the identical blocks in
            # the base file it changes: 1 of 1, unless the file repeats itself. One moved to another copy, a second one
            # like it, or a new copy on the base branch gets another hash. A block that isn't where the diff puts it,
            # or a base file that can't be read, gets none, and a hunk without a hash is never one already reviewed.
            # Nor does a file with no hunk, unless there was nothing to read in it or the filters name it, such as an
            # image: any other binary could be source nobody read.
            old = [t for _k, t in unit.get("old", [])]
            at = unit.get("old_start", 0) - 1
            # Only where the whole block still fits: a deleted file is one block as long as the file.
            places = (
                [n for n in range(len(base_lines) - len(old) + 1) if base_lines[n : n + len(old)] == old]
                if old
                else [at]
            )
            # 168 bits: the PR's author writes the text, so two hunks that share a hash must be out of reach. A new
            # mode is in it too, since a script that became executable is another change around the same lines.
            unit["hash"] = (
                base64.b64encode(
                    hashlib.sha256(
                        "\n".join(
                            [
                                f["path"],
                                f["old_path"],
                                f["status"],
                                *f["mode"],
                                f"{places.index(at) + 1} of {len(places)}",
                                *(unit["raw"][1:] if f["hunks"] else [f["index"]]),
                            ]
                        ).encode("utf-8")
                    ).digest()[:21]
                ).decode("ascii")
                if at in places
                and (
                    f["hunks"]
                    or f["skip"] == "no reviewable changes"
                    or (
                        f["skip"] == "binary file"
                        and select_file(f["path"], cfg, executable=f["executable"]) in FILTER_REASONS
                    )
                )
                else None
            )
            unit["seen"] = (
                not args.full and not pr["full_review_because"] and unit["hash"] in (ledger or {}).get(f["path"], [])
            )
    full_files = files  # the whole PR, before a re-review narrows it: the shipping checks judge the PR, not one push
    # From the whole PR too: an unread file blocks until it is gone from the diff, not until the next push. The names
    # go into Markdown and between Bere's own comment marks, so they can't hold either's characters.
    pr["not_reviewed"] = [
        {"path": re.sub(r"[`<>]", "?", f["path"]), "why": "git marks it as binary, so the diff has no text to read"}
        for f in full_files
        if f["unread"]
    ]
    incremental = False
    last = prior.get("head_sha")
    # style-check keep: tested for the same head, then again before a hunk's changed lines are named
    base_moved = (prior.get("merge_base") or "") != pr["merge_base"]
    if (
        last
        and pr.get("head_sha")
        and last == pr["head_sha"]
        and not args.full
        and not pr["full_review_because"]
        and not base_moved
    ):
        pr["skip_reason"] = "no new commits since the last review (use a full review to start over)"
    elif last and pr.get("source") == "gh" and cfg["auto_review"].get("auto_incremental_review") and not args.full:
        # What is reviewed is always the pull request's own diff. On a re-review it is narrowed to the hunks the last
        # one didn't cover: a hunk that changed in any way since, a line removed near a reviewed one included, and
        # every hunk of a file that wasn't read to the end (MAV-528).
        changed = changed_since(last, pr, repo_dir=repo_dir, paths=[f["path"] for f in files])
        # Commits the last review covered are part of this head only when its commit is an ancestor of it.
        r = subprocess.run(
            ["git", "-C", repo_dir or ".", "merge-base", "--is-ancestor", last, pr["head_sha"]], capture_output=True
        )
        if pr["full_review_because"]:
            pass
        elif r.returncode == 1 or (
            # Exit 1 is a no. Anything else (no checkout, a commit it doesn't hold) is no answer, so GitHub is asked.
            r.returncode != 0
            and (
                (
                    gh_api("GET", "repos/{}/compare/{}...{}".format(pr["repo"], last, pr["head_sha"]), ok_fail=True)
                    or {}
                ).get("merge_base_commit")
                or {}
            ).get("sha")
            != last
        ):
            pr["full_review_because"] = (
                f"`{last[:10]}`, the last commit reviewed, wasn't found among this head's ancestors, as after a rebase"
            )
        elif changed is None:
            pr["full_review_because"] = f"what changed since `{last[:10]}`, the last commit reviewed, couldn't be read"
        else:
            inc = []
            for f in files:
                keep = [h for h in f["hunks"] if not h["seen"]]
                # In a file covered before, the lines that changed since tell the reviewer where to look. In any other,
                # they would point away from lines nobody read, and on another base they hold what the base branch
                # changed and miss a line that undoes it.
                for h in keep if f["path"] in ledger and not base_moved else []:
                    h["since"] = sorted(
                        n for n in changed.get(f["path"]) or [] if h["new"] and h["new"][0][0] <= n <= h["new"][-1][0]
                    )
                # A skipped file is only listed, so it's here when it changed. It never enters the ledger.
                if f["path"] in changed if f["skip"] else keep:
                    inc.append(dict(f, hunks=keep, patch="\n".join("\n".join(h["raw"]) for h in keep)))
            if any(not f["skip"] for f in files) and all(f["skip"] for f in inc):
                # Nothing left to read. The run passes without a review only when the pull request is, unit for unit,
                # the one already reviewed: nothing new, nothing skipped, and nothing gone either, since what is left
                # may have been right only next to what went. Files the filters leave out are read by no review.
                if (
                    {f["path"]: {unit["hash"] for unit in f["hunks"] or [f]} for f in files if not f["filtered"]}
                    == {path: set(hashes) for path, hashes in ledger.items()}
                    and pr.get("changed_files_total") == len(files)
                    # A header that names no file leaves the name empty, and two of them would count as one file.
                    and all(f["path"] for f in files)
                    # What follows weighs threads, blocks and the scripted checks again. It can't weigh anything else
                    # that failed the last run, such as a review that wasn't posted, nor a check that needs a model.
                    and statuses[0] == "success"
                    and pr["threads_complete"]
                    and pr["reviews_complete"]
                    and (cfg.get("follow_up") or {}).get("enabled", True)
                    and not any(
                        check.get("mode") == "error"
                        for check in [
                            *(
                                cfg["pre_merge_checks"].get(k) or {}
                                for k in ("title", "description", "issue_assessment")
                            ),
                            *(cfg["pre_merge_checks"].get("custom_checks") or []),
                        ]
                    )
                ):
                    pr["already_reviewed"] = (
                        prior["read_at"] if re.fullmatch(r"[0-9a-f]{40}", str(prior.get("read_at"))) else last
                    )
                else:
                    # On the word of a state alone the run would pass as skipped (MAV-527).
                    pr["full_review_because"] = (
                        f"nothing new to review was found since `{last[:10]}`, the last commit reviewed, but what is "
                        "left isn't exactly what a passing review covered"
                    )
            else:
                files, incremental = inc, True
    if pr["full_review_because"] and changed is None:
        # Nothing says what changed, so any file of the pull request may have: the follow-up looks at every open thread
        # on one, or a fix elsewhere in its file would leave a blocking thread unread.
        changed = {f["path"]: None for f in files}
    pr["incremental"] = incremental
    pr["range"] = "{}..{}".format(
        ((last if incremental else "") or pr.get("base_sha") or pr.get("base") or "base")[:10],
        (pr.get("head_sha") or "head")[:10],
    )

    out_files, hunks, ntotal = [], {}, len(files)
    for i, f in enumerate(files):
        fid = f"f{i + 1:03d}"
        adds = sum(len(h["added"]) for h in f["hunks"])
        dels = sum(h["removed"] for h in f["hunks"])
        rec = {
            "fid": fid,
            "path": f["path"],
            "old_path": f.get("old_path"),
            "status": f["status"],
            "kind": f["kind"],
            "additions": adds,
            "deletions": dels,
            "tokens": estimate_tokens(f.get("patch", "")),
            "hunks": f["hunks"],
            "skip": f["skip"],
        }
        rec["risk"] = risk_of(rec, cfg)
        rec["guide_group"] = file_group(f["path"])
        hunks[fid] = rec.pop("hunks")
        for h in hunks[fid]:
            h.pop("raw", None)
        write_text(ws / "patches" / (fid + ".patch"), f.get("patch", ""))
        out_files.append(rec)
    sel = [f for f in out_files if not f["skip"]]
    pr["facts"] = classify(sel)
    if not pr.get("skip_reason"):
        pr["skip_reason"] = skip_reason(pr, cfg, files=out_files, total=ntotal)
    # A record from before MAV-523 can't say whether a custom check failed, and with no file left to review none runs
    # again: a skip would pass over that failure and a follow-up would read it as none. The status stays as the last
    # review left it until a run with a file to review runs the checks again; `--full` doesn't lift the filters, so it
    # changes nothing here. A failed gate or an unread file still fails it: that rests on no earlier check.
    if (
        pr.get("skip_reason") == NOTHING_TO_REVIEW
        and are_checks_unknown
        and not pr["not_reviewed"]
        and not any(gate["problems"] for gate in filter(None, (pr.get("lockfile"), pr.get("workflows"))))
    ):
        pr["skip_reason"] = (
            "no reviewable files, and the last review is from before Bere recorded which checks failed, so the "
            "status stays as it was until a run with a file to review runs the checks again"
        )
    pr["changed_since"] = {k: (sorted(v) if v is not None else None) for k, v in (changed or {}).items()}
    # An author's reply ("Invalid: …") changes no code, so it needs a follow-up even with no new commit.
    replied = [t for t in review_threads if not t["resolved"] and not t.get("answered") and t.get("reply")]
    waiting = [
        t for t in review_threads if not t["resolved"] and (t["outdated"] or t["path"] in pr["changed_since"])
    ] + [t for t in replied if not (t["outdated"] or t["path"] in pr["changed_since"])]
    if (cfg.get("follow_up") or {}).get("enabled", True) and (
        (pr.get("skip_reason") == NOTHING_TO_REVIEW and waiting)
        # A standing block counts too: a skipped run posts success, and the block has to be re-checked first.
        # So does an unread file once there is a walkthrough: only a follow-up run updates what it says. With no new
        # commit too: a Bere from before MAV-534 may have passed this head.
        or (
            (pr.get("skip_reason") == NOTHING_TO_REVIEW or (pr.get("skip_reason") or "").startswith("no new commits"))
            and pr["not_reviewed"]
            and pr["walkthrough_comment_id"]
        )
        # An open thread whose replies couldn't be read to the start too: a skip would pass it unweighed (MAV-523).
        # A thread resolved since starts no run: a rerun with no new commit re-checks a block Bere left. A failed
        # status alone doesn't follow up: it may come from a pre-merge check or a review that wasn't posted, which only
        # a full review weighs again.
        or (
            (pr.get("skip_reason") == NOTHING_TO_REVIEW or (pr.get("skip_reason") or "").startswith("no new commits"))
            and (standing or any(not t["resolved"] and not t.get("history_read", True) for t in review_threads))
        )
        # The workflow gate too: the label that lifts it goes on with no new commit.
        or ((pr.get("skip_reason") or "").startswith("no new commits") and (replied or pr.get("workflows")))
    ):
        # Nothing new to review, but code under earlier comments changed or the author answered: follow up alone.
        pr["skip_reason"], pr["mode"] = None, "followup"
    if pr["already_reviewed"] and not pr.get("skip_reason"):
        # The follow-up path, never a skip: open threads, a standing block and the shipping checks still decide the
        # status of this head.
        pr["mode"] = "followup"

    # context that later steps read
    ctx = ws / "context"
    ctx.mkdir(exist_ok=True)
    own = []
    for c in threads if isinstance(threads, list) else []:
        # These comments reach the review model next to the hunk they sit on, so an outsider's text stays out, as in
        # fetch_threads (MAV-360). CodeRabbit's accounts stay in: step 16.2 reads them to drop a point it already made.
        if not (
            (c.get("user") or {}).get("login") in bere_logins | {"coderabbitai[bot]", "coderabbitai", pr.get("author")}
            or c.get("author_association") in (cfg["follow_up"].get("trusted_associations") or [])
        ):
            continue
        body = c.get("body", "") or ""
        m = RE_MARK_FIND.search(body)
        own.append(
            {
                "id": c.get("id"),
                "path": c.get("path"),
                "line": c.get("line") or c.get("original_line"),
                "start_line": c.get("start_line"),
                "user": (c.get("user") or {}).get("login", ""),
                "body": body[:1500],
                "fingerprint": m.group(1) if m and (c.get("user") or {}).get("login") in bere_logins else None,
                "in_reply_to": c.get("in_reply_to_id"),
            }
        )
    write_json(ctx / "threads.json", own)
    write_json(ctx / "review-threads.json", review_threads)
    write_json(ctx / "bere-blocks.json", standing)
    write_text(ctx / "walkthrough-body.md", walk_body)
    write_json(ctx / "checks.json", checks)
    write_json(ctx / "issues.json", issues)
    rules, rules_src = "", []
    trusted_base = known_base(repo_dir, pr) if is_git else None
    # Empty when the checkout lacks the base commit and the rules came from another: the next review is then a full one.
    pr["rules_base"] = trusted_base if trusted_base and trusted_base == pr.get("base_sha") else ""
    if repo_dir:
        for g in cfg.get("guideline_files", []):
            txt = repo_file(repo_dir, base=trusted_base, rel=g)
            if txt is not None:
                rules += f"\n\n# {g}\n\n{txt}"
                rules_src.append(g)
        txt = repo_file(repo_dir, base=trusted_base, rel=cfg.get("learnings_file", ""))
        if txt is not None:
            # Two kinds of learning (MAV-392). Lines under a "Look for" heading are checks, each for a path glob:
            # `- In `<glob>`: <check>`. Step 14.2 gives a review call only those whose glob matches one of its files.
            # Every other line says what not to comment on, and goes where all of them went before: every review
            # prompt, and step 16.3. A proposal from `lessons --coderabbit` still holding the placeholder has no
            # person's words in it yet, so it loads nowhere. Only `##` and deeper open a section: `lessons` heads
            # each proposal with a `# ` line, which may be pasted along.
            # `look_level` is the depth of the open "Look for" heading, 0 outside one; a deeper heading inside it
            # (`### Scripts`) groups its checks and keeps the section open.
            suppress, look_for, look_level = [], [], 0
            for line in txt.splitlines():
                heading = RE_HEADING.match(line)
                if heading and len(heading.group(1)) >= 2 and not (look_level and len(heading.group(1)) > look_level):
                    look_level = len(heading.group(1)) if heading.group(2).strip().lower().startswith("look for") else 0
                    if look_level:
                        continue
                if not look_level:
                    suppress.append(line)
                    continue
                if heading:
                    continue
                m = re.match(r"^\s*[-*]\s+(?:In\s+)?`([^`]+)`\s*:\s*(\S.*)$", line)
                if m and LESSON_PLACEHOLDER not in line:
                    look_for.append({"glob": m.group(1).strip(), "check": m.group(2).strip()})
            write_text(ctx / "learnings.md", "\n".join(suppress).strip() + "\n" if "".join(suppress).strip() else "")
            write_json(ctx / "look-for.json", look_for)
        txt = repo_file(repo_dir, base=trusted_base, rel=cfg.get("coderabbit_ledger", ""))
        if txt is not None:
            write_text(ctx / "coderabbit-ledger.jsonl", txt)
    write_text(ctx / "rules-src.md", rules.strip())
    guides_base = known_base(repo_dir, pr) if is_git else None
    guides_found, guides_missing = build_guides(
        repo_dir, ctx, base=guides_base, replies=[t["reply"]["body"] for t in review_threads if t.get("reply")]
    )
    pr["guides_from"] = ("base commit " + guides_base[:12]) if guides_base else ("the checkout" if repo_dir else "")
    pr["guides_found"], pr["guides_missing"] = guides_found, guides_missing
    pr["rules_sources"] = guides_found + rules_src
    pr["repo_dir"] = repo_dir
    pr["checkout_note"] = ""
    if args.diff and is_git and not re.fullmatch(r"[0-9a-f]{40}", pr.get("head_sha") or ""):
        # A diff file says nothing about the checkout. It holds the change only if the diff applies in reverse.
        r = subprocess.run(
            ["git", "-C", repo_dir, "apply", "--check", "-R", "--whitespace=nowarn", str(Path(args.diff).resolve())],
            capture_output=True,
            text=True,
        )
        if r.returncode != 0:
            pr["checkout_note"] = "the checkout does not contain this diff (it does not apply in reverse there)"
    if repo_dir and re.fullmatch(r"[0-9a-f]{40}", pr.get("head_sha") or ""):
        r = subprocess.run(["git", "-C", repo_dir, "rev-parse", "HEAD"], capture_output=True, text=True)
        if r.returncode == 0 and r.stdout.strip() != pr["head_sha"]:
            pr["checkout_note"] = "the checkout is at {}, not at the pull request head {}".format(
                r.stdout.strip()[:10],
                pr["head_sha"][:10],
            )
    pr["skills_root"] = args.skills_root or str(Path(__file__).resolve().parents[2])
    if not pr.get("branch") and is_git and not pr.get("checkout_note"):
        r = subprocess.run(["git", "-C", repo_dir, "rev-parse", "--abbrev-ref", "HEAD"], capture_output=True, text=True)
        pr["branch"] = r.stdout.strip() if r.returncode == 0 and r.stdout.strip() != "HEAD" else ""
    pr["is_git"] = is_git
    pr["total_files"] = max(len(full_files), int(pr.get("changed_files_total") or 0))
    # Bere runs from the checkout it reviews. A PR that changes Bere would review itself with its own code.
    inside = bool(repo_dir) and Path(repo_dir).resolve() in Path(__file__).resolve().parents
    pr["self_review"] = inside and any(
        f["path"].startswith(".cursor/skills/becket-reviewer/")
        or (f.get("old_path") or "").startswith(".cursor/skills/becket-reviewer/")
        for f in full_files
    )
    write_json(
        ws / "files-all.json",
        [
            {
                "path": f["path"],
                "status": f["status"],
                "kind": f["kind"],
                "hunks": [{k: v for k, v in h.items() if k != "raw"} for h in f["hunks"]],
                **({} if f["hunks"] or f["filtered"] else {"hash": f["hash"], "seen": f["seen"]}),
            }
            for f in full_files
        ],
    )
    write_json(ws / "config.json", cfg)
    write_json(ws / "pr.json", pr)
    write_text(ws / "pr.diff", diff)
    write_json(ws / "files.json", out_files)
    write_json(ws / "hunks.json", hunks)
    write_json(
        ws / "state.json",
        {
            "steps": {},
            "tasks": {},
            "stage": 0,
            "log": [],
            "post": bool(cfg.get("post")),
            "prior": prior,
            "started": time.strftime("%Y-%m-%d %H:%M:%S"),
        },
    )
    facts = pr["facts"]
    print(
        "INTAKE  PR #{} {}  range {}{}".format(
            pr.get("number") or "-",
            pr.get("repo") or "(local diff)",
            pr["range"],
            "  (incremental)" if incremental else "",
        )
    )
    print(
        f"        {ntotal:d} files changed, {facts['files']:d} selected, {facts['changed_lines']:d} "
        f"changed lines · size {facts['size']} · profile {facts['profile']}"
    )
    if facts["risk_files"]:
        print("        risk files: " + ", ".join(facts["risk_files"][:6]))
    print(
        "        config: {} (rules that gate the review: {}) · checkout: {} · posting: {}".format(
            cfg["_source"],
            cfg.get("_safety_source", "defaults"),
            repo_dir or "none (verification is skipped)",
            "on" if cfg.get("post") else "off (dry run)",
        )
    )
    if not repo_dir:
        print("        guides: no checkout, so the review prompts carry no Becket guide sections")
    else:
        print(
            f"        guides: {len(guides_found)} files read by section from "
            f"{pr['guides_from']}{('; MISSING: ' + ', '.join(guides_missing[:4])) if guides_missing else ''}"
        )
    if pr["full_review_because"]:
        print("        FULL REVIEW: " + pr["full_review_because"])
    if pr["self_review"]:
        print(
            "        WARNING: this PR changes Bere, and this Bere runs from its checkout: the review runs "
            "the PR's own reviewer. "
            "Posting is refused. Review it with Bere from main (a git worktree of origin/main) instead."
        )
    if untrusted:
        print(
            "        NOTE: the reviewed checkout sets {}; ignored, taken from {} instead".format(
                ", ".join(untrusted), cfg["_safety_source"]
            )
        )
    if pr.get("checkout_note"):
        print(
            (
                "        WARNING: {}. Verification is skipped; check out the head (gh pr checkout) and run "
                "intake again."
            ).format(pr["checkout_note"])
        )
    for gate in filter(None, (pr.get("lockfile"), pr.get("workflows"))):
        print("        {}\n        {}".format(gate["status"], gate["text"]))
    if pr.get("skip_reason"):
        print("        SKIP: " + pr["skip_reason"])
    if pr["already_reviewed"]:
        print("        ALREADY REVIEWED: every change was already reviewed at {}".format(pr["already_reviewed"][:10]))
    if pr.get("mode") == "followup":
        print(
            f"        FOLLOW-UP ONLY: nothing new to review; {len(waiting)} earlier comments sit on changed code or"
            " have an answer from the author"
        )
    # In GitHub Actions the workflow starts the model only when intake left something for it to do.
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as out:
            # With every change reviewed and no thread waiting there is no model task, so the `next --finished` that
            # bere.yml also runs when `skip` is true goes through the whole follow-up, up to the status `send` posts.
            out.write(
                "skip={}\n".format(
                    "true" if pr.get("skip_reason") or (pr["already_reviewed"] and not waiting) else "false"
                )
            )
    print(f"NEXT    python3 -I {Path(__file__).resolve()} plan --ws {ws}")


# style-check keep: prompt text: moved into a function, a triple-quoted string would take on its indentation
TRIAGE_CRITERIA = """Triage each file as NEEDS_REVIEW or APPROVED:
- NEEDS_REVIEW: any modification to logic or functionality, even a minor one. This includes changes to control
  structures, function calls and variable assignments that could change behaviour.
- APPROVED: only very minor changes that do not affect logic: typos, formatting, renaming for clarity.
- Weigh the number of lines changed, the potential impact on the overall system, and the likelihood of new bugs
  or security vulnerabilities. When in doubt: NEEDS_REVIEW.
End each summary with exactly one line: [TRIAGE]: NEEDS_REVIEW   or   [TRIAGE]: APPROVED"""

# style-check keep: prompt text: moved into a function, a triple-quoted string would take on its indentation
REVIEW_ROLE = """## Role and focus

You are Bere, the reviewer of Becket UI: a public, product-agnostic React design system (`@becket-ui/react`,
`@becket-ui/tokens`, `@becket-ui/mcp`) on React 19, TypeScript 7, PandaCSS v2 and Storybook 10. Every app that
installs it inherits what you let through, so look for the substantive problems a consumer would hit:

- Accessibility at WCAG 2.2 AA, and APG behaviour for overlays and disclosure (Dialog, Drawer, Menu, Tabs, Tooltip,
  Switch): keyboard paths (Tab, Space/Enter, Escape, arrows), name/role/value, focus moved, kept and returned,
  state mirrored in ARIA, nothing focusable hidden, nothing interactive that is not a native control or fully wired.
- Public API: `forwardRef` to the rendered element, the `as` prop, intrinsic props of the base element passed
  through, props derived rather than restated, visual props from recipe variant types, optional props passed
  only when defined, `displayName`. A changed or removed export, prop or type is a breaking change for consumers.
- Rendering: correct under server rendering and React 19 (no `window`, `document` or storage read at module scope or
  during render; effects only to sync with the outside; stable keys; no state that should be derived).
- Styling: recipes and tokens, never literals; every length on a Becket scale; brand colors never used as status.
- Logic, error handling and performance where they reach users.
Do not comment on minor code style or on missing comments and documentation, unless a guide below asks for it.
Resolve significant concerns and deliberately disregard minor ones. When a finding rests on a Becket guide,
name the guide and section in the comment, like `becket.mdc § Component API rules`."""

# style-check keep: prompt text: moved into a function, a triple-quoted string would take on its indentation
TASK_RULES = """## Task rules

- The input is new hunks annotated with new-file line numbers, plus old hunks (the replaced code).
- Hunks are incomplete code fragments. Do not assume what you cannot see: use a VERIFY line instead.
- Review the new hunks for substantive issues, using the context given. Comment only where necessary.
- Comment only on lines a hunk marks as added or changed. Every other numbered line is context: read it to
  understand the change, do not review it. A problem in unchanged code is not this pull request's problem.
- No general feedback, no summaries, no explanations of the changes, no praise.
- Specific, objective insights only. No broad comments about impact on the system, no questioning of intent.
- Report a defect you can point to in the code shown. Do not report what would be wrong only if something you
  cannot see were different ("if this is not exported", "relies on", "may not exist", "assumes"). When a real
  concern depends on unseen code, give the finding a VERIFY line. It is posted only if the check finds the defect.
- Do not report what could go wrong only after a later change or a misuse by a future caller, and do not report
  behaviour that was already there before this pull request."""

# style-check keep: prompt text: moved into a function, a triple-quoted string would take on its indentation
OUTPUT_CONTRACT = """## Output contract

Write plain text in exactly this shape. A script parses it.

Start a section for every file under review with its header line, copied exactly:

## FILE: <path>

Then one entry per finding:

<start>-<end>: <type> | <severity> | <title of at most 12 words>
<explanation in markdown: what is wrong on these lines and why it matters>
```diff
-<the exact current line or lines to replace>
+<the replacement>
```
VERIFY: <one line: what to check in the repository to know whether this problem is real>
AGENT: <one paragraph: how a coding agent should fix it>
---

Rules:
- <start> and <end> are line numbers printed in the new hunk, both inside the same hunk. One line: 43-43.
- <type> is one of: bug, security, potential-issue, refactor, nitpick.
- <severity> is one of: critical, major, minor, trivial, info.
- The diff block, the VERIFY line and the AGENT line are optional. Give a diff block only for a fix you are sure
  of. Its `-` lines must be the current lines <start> to <end>, character for character, without line numbers.
- Add a VERIFY line whenever a finding depends on code you cannot see (callers, other files, package versions).
  A finding that depends on unseen code and has no VERIFY line is dropped.
- Never put line numbers inside code.
- End every entry with a line holding only ---
- A file with nothing to report gets the single line LGTM! under its header."""

# style-check keep: compiled once, matched against every line of every raw review
RE_ENTRY = re.compile(r"^(\d+)-(\d+):\s*(.*)$")
# style-check keep: compiled once, searched in the summary of every file
RE_TRIAGE = re.compile(r"\[TRIAGE\]:\s*(NEEDS_REVIEW|APPROVED)")


def files_by_id(ws):
    return {f["fid"]: f for f in ws.files()}


def active(ws):
    return [f for f in ws.files() if not f["skip"]]


# style-check keep: the first brief of a task and its retry must be laid out the same, so both write it here
def make_brief(ws, *, tid, skills, model, effort, task, inputs, outputs, done, constraints="", body=""):
    lines = [
        (
            f"ROLE: Do the step{'s' if len(skills) > 1 else ''} below exactly as the instructions say. Read "
            "the instructions first:"
        ),
        f"  - the rules every step shares — {Path(__file__).resolve().parents[1] / 'steps' / '00-shared-rules.md'}",
    ]
    for slug in skills:
        # The installed step skill, else the copy bundled with the orchestrator.
        name = f"becket-reviewer-{slug}"
        skill_file = Path(ws.pr.get("skills_root") or ".") / name / "SKILL.md"
        bundled = Path(__file__).resolve().parents[1] / "steps" / (slug + ".md")
        if skill_file.is_file():
            where = f"the skill `{name}` (load it, or read {skill_file})"
        elif bundled.is_file():
            where = str(bundled)
        else:
            where = f"the skill `{name}`"
        lines.append("  - step {} — {}".format(next((k for k, v in STEPS.items() if v[0] == slug), "?"), where))
    lines += [
        f"SETTING: You are running on {model} at {effort} effort. {EFFORT_LINE[effort]}",
        "         If the task is beyond this setting, return NEEDS_REVIEW and say why.",
        "TASK: " + task,
        "INPUTS (read only these):",
    ]
    lines += [f"  - {p} — {d}" for p, d in inputs]
    lines += ["OUTPUT:"] + [f"  - {p} — {d}" for p, d in outputs]
    if constraints:
        lines.append("CONSTRAINTS: " + constraints)
    lines += ["DONE WHEN:"] + ["  - " + d for d in done]
    lines += [
        "DO NOT: widen the scope, ask the user directly, guess a missing fact, post anything to the pull request,",
        "        or edit state.json. Write only the output files named above.",
        "TOOLS: read files, write the outputs above, and run only commands this brief names. Nothing else: no",
        "        scheduling, messages, reminders, browsers, connectors or other skills, even to test a tool.",
        "RETURN: only the return block of the skill.",
    ]
    if body:
        lines += ["", body]
    path = ws.f("briefs", tid + ".md")
    write_text(path, "\n".join(lines) + "\n")
    return str(path)


def new_task(ws, *, tid, step, skills, key, task, inputs, outputs, done, constraints="", body="", setting=None):
    model, effort = setting or ws.setting(key)
    brief = make_brief(
        ws,
        tid=tid,
        skills=skills,
        model=model,
        effort=effort,
        task=task,
        inputs=inputs,
        outputs=outputs,
        done=done,
        constraints=constraints,
        body=body,
    )
    t = {
        "id": tid,
        "step": step,
        "skills": ["becket-reviewer-" + s for s in skills],
        "key": key,
        "model": model,
        "effort": effort,
        "brief": brief,
        "outputs": [p for p, _ in outputs],
        "dispatched": 0,
        "fails": 0,
        "status": "pending",
        "args": {
            "task": task,
            "inputs": inputs,
            "outputs": outputs,
            "done": done,
            "constraints": constraints,
            "body": body,
            "skills": skills,
        },
    }
    ws.state["tasks"][tid] = t
    return t


def s_13_3(ws):
    b, files, big = ws.cfg["budgets"], ws.files(), []
    for f in files:
        if not f["skip"] and f["tokens"] > b["file_max_tokens"]:
            f["skip"] = f"diff too large (about {f['tokens']:d} tokens)"
            big.append(f["path"])
    write_json(ws.f("files.json"), files)
    write_json(
        ws.f("budget.json"),
        {
            "formula": "request budget = per-call cap - tokens reserved for the response - safety margin",
            "summary_call": b["summary_batch_tokens"] - b["reserve_tokens"] - b["margin_tokens"],
            "review_call": b["review_batch_tokens"] - b["reserve_tokens"] - b["margin_tokens"],
            "file_max_tokens": b["file_max_tokens"],
            "skipped_too_large": big,
            "estimate": "characters / 3.2, rounded up",
        },
    )
    return f"{len([f for f in files if not f['skip']])} files within budget, {len(big)} skipped as too large"


def s_13_4(ws):
    files, hunks, groups = ws.files(), ws.hunks(), {}
    # style-check keep: read once; inlined, the loop below would read the file for every file
    look_for = read_json(ws.f("context", "look-for.json"), []) or []
    for f in files:
        if f["skip"] or f["risk"]:
            continue
        # The "Look for" checks a file matches are part of its change: one with a check of its own is never skipped
        # as a copy of a file without it, so the check reaches its review call.
        sig = sorted(
            set(
                ["-" + t.strip() for h in hunks[f["fid"]] for k, t in h["old"] if k == "-" and t.strip()]
                + ["+" + t.strip() for h in hunks[f["fid"]] for _n, k, t in h["new"] if k == "+" and t.strip()]
            )
        ) + sorted("?" + x["glob"] + ":" + x["check"] for x in look_for if gmatch(x["glob"], f["path"]))
        if 0 < len(sig) <= 30:
            groups.setdefault(short_hash("\n".join(sig), 16), []).append(f["fid"])
    fm, skipped, reps = {f["fid"]: f for f in files}, [], {}
    for fids in groups.values():
        if len(fids) >= 3:  # only a clear repeat: three or more files with the identical change
            rep = fids[0]
            reps[rep] = [fm[x]["path"] for x in fids[1:]]
            for x in fids[1:]:
                fm[x]["skip"] = "similar to previous changes (same change as {})".format(fm[rep]["path"])
                skipped.append(fm[x]["path"])
    write_json(ws.f("files.json"), files)
    write_json(
        ws.f("similar.json"), {"representatives": {fm[k]["path"]: v for k, v in reps.items()}, "skipped": skipped}
    )
    return f"{len(skipped)} files skipped as similar to previous changes"


# style-check keep: it returns from inside three loops; inlined in s_13_2's chain of reasons, each return is a flag
def only_comments(hunks, mark):
    for h in hunks:
        # Whether each context line, and the end of the hunk, sits inside a block comment, on the old side and the new.
        inside = []
        for side in (h["old"], [(k, t) for _n, k, t in h["new"]]):
            in_block, seen, unclosed = False, [], False
            for kind, line in side:
                text = line.strip()
                if kind == " ":
                    seen.append(in_block)
                if (in_block and "/*" in text) or (
                    not in_block and mark == "//" and text.startswith("/*") and "/*" in text[2:]
                ):
                    # Rust, Swift and Kotlin nest block comments: a second "/*" keeps the block open past its "*/".
                    return False
                if in_block:
                    # Only a starred or blank line: a "/*" inside a multi-line string opens no comment, and code
                    # after it would otherwise pass for one.
                    is_comment = (not text or text.startswith("*")) and text.find("*/") in (-1, len(text) - 2)
                    in_block = "*/" not in text
                elif mark == "//" and text.startswith("/*"):
                    # From 2: the "*/" of "/*/" is still the opening mark.
                    is_comment = text.find("*/", 2) in (-1, len(text) - 2)
                    in_block = text.find("*/", 2) == -1
                elif mark == "//" and (text.startswith("*") or "*/" in text):
                    # The hunk may start inside a block comment it doesn't show, so nothing in it can be told apart
                    # from code: there, "// */ run();" runs.
                    return False
                else:
                    # JavaScript ends a "//" comment at these characters too.
                    is_comment = not text or (text.startswith(mark) and not re.search("[\r\u2028\u2029]", text))
                if kind != " " and not is_comment:
                    return False
                unclosed = in_block and (unclosed or kind != " ")
            if unclosed:
                # A changed line passes for a comment only in a block the hunk closes: a "/*" in a multi-line string
                # opens a presumed block whose starred lines, such as "  * c;", can be code.
                return False
            inside.append(seen + [in_block])
        # A comment mark added or removed around unchanged code turns that code off or on.
        if inside[0] != inside[1]:
            return False
    return True


def s_13_2(ws, phase):
    files, hunks = ws.files(), ws.hunks()
    if phase == "pre":
        n = 0
        for f in files:
            if f["skip"] or f["risk"] or ws.cfg.get("review_simple_changes"):
                continue
            rem = [t for h in hunks[f["fid"]] for k, t in h["old"] if k == "-"]
            add = [t for h in hunks[f["fid"]] for _n, k, t in h["new"] if k == "+"]
            path, mark = f["path"].lower(), None
            # style-check keep: read in both comprehensions below; inlined, every line would test the path again
            keeps_indent = path.endswith((".py", ".pyi", ".yml", ".yaml", ".mk", "makefile"))
            if path.endswith((".py", ".sh", ".rb", ".yml", ".yaml", ".toml", ".pl")):
                mark = "#"
            if path.endswith(
                (
                    ".js",
                    ".jsx",
                    ".ts",
                    ".tsx",
                    ".mjs",
                    ".cjs",
                    ".java",
                    ".c",
                    ".h",
                    ".cpp",
                    ".cs",
                    ".go",
                    ".rs",
                    ".kt",
                    ".swift",
                    ".php",
                    # Not .css: it has no "//" comment.
                    ".scss",
                )
            ):
                mark = "//"
            if not rem and not add:
                why = "Rename only, no content change."
            elif any(
                re.search(
                    r"`|\"\"\"|'''|<<[-~]?[ \t]*[\\'\"]?\w|[:-][ \t]*[|>][-+\d]*(?:[ \t]+#.*)?[ \t]*$|\\[ \t\r]*$", t
                )
                for h in hunks[f["fid"]]
                for t in [t for _k, t in h["old"]] + [t for _n, _k, t in h["new"]]
            ):
                # A multi-line string (template literal, triple quotes, heredoc, YAML block) may hold the change, and
                # there whitespace and comment marks are text. So may a line a backslash continues, whose next line's
                # indentation is part of a string, or part of a "//" comment in C. With no lexer, an opener anywhere in
                # the hunk is enough.
                continue
            elif all(
                [x.rstrip() if keeps_indent else x.strip() for _k, x in h["old"] if x.strip()]
                == [x.rstrip() if keeps_indent else x.strip() for _n, _k, x in h["new"] if x.strip()]
                for h in hunks[f["fid"]]
            ) and not re.search("[\r\u2028\u2029]", "".join(rem + add)):
                # Only indentation and line ends: a space inside a line can be inside a string, and in Python, YAML and
                # Makefiles indentation is code. A line break the diff keeps inside a line, such as a lone carriage
                # return, joins two lines of code when swapped for a space. Each hunk is compared whole, context
                # included, so a statement moved within a hunk or to another one, which runs in another order, differs.
                why = "Whitespace or formatting only, no change to the code itself."
            elif mark and only_comments(hunks[f["fid"]], mark):
                why = "Comments only, no change to executable code."
            else:
                continue
            write_text(ws.f("summaries", f["fid"] + ".md"), why + "\n[TRIAGE]: APPROVED\n")
            f["pretriaged"] = True
            n += 1
        write_json(ws.f("files.json"), files)
        return f"{n:d} files approved by rule (rename, formatting or comments only), no model call"
    tri = {}
    # style-check keep: the same for every file; inlined, the loop would read the file for each one
    look_globs = [x["glob"] for x in read_json(ws.f("context", "look-for.json"), []) or []]
    for f in files:
        if f["skip"]:
            continue
        p = ws.f("summaries", f["fid"] + ".md")
        txt = read_text(p)
        m = RE_TRIAGE.search(txt)
        verdict = m.group(1) if m else "NEEDS_REVIEW"  # doubt, or a missing line, means review
        # A file a "Look for" learning names is reviewed, so its check runs; one approved by rule (a rename,
        # formatting or comments only) changes no code a check could catch.
        if (
            f["risk"]
            or ws.cfg.get("review_simple_changes")
            or (not f.get("pretriaged") and any(gmatch(g, f["path"]) for g in look_globs))
        ):
            verdict = "NEEDS_REVIEW"
        tri[f["fid"]] = {
            "path": f["path"],
            "verdict": verdict,
            "by": "rule" if f.get("pretriaged") else "model",
            "line_found": bool(m),
        }
        write_text(p, RE_TRIAGE.sub("", txt).replace("[TRIAGE]:", "").strip() + "\n")
    write_json(ws.f("triage.json"), tri)
    nr = sum(1 for v in tri.values() if v["verdict"] == "NEEDS_REVIEW")
    return f"{nr:d} files need review, {len(tri) - nr:d} approved"


def t_13_1(ws):
    todo = [f for f in active(ws) if not f.get("pretriaged")]
    if not todo:
        return []
    cap = (
        ws.cfg["budgets"]["summary_batch_tokens"]
        - ws.cfg["budgets"]["reserve_tokens"]
        - ws.cfg["budgets"]["margin_tokens"]
    )
    batches, cur, tok = [], [], 0
    for f in todo:
        if cur and tok + f["tokens"] > cap:
            batches.append(cur)
            cur, tok = [], 0
        cur.append(f)
        tok += f["tokens"]
    if cur:
        batches.append(cur)
    out = []
    for i, b in enumerate(batches):
        body = "PR title: {}\nPR description (start): {}\n\n{}".format(
            ws.pr.get("title", ""),
            (ws.pr.get("body", "") or "").strip()[:600].replace("\n", " "),
            TRIAGE_CRITERIA,
        )
        out.append(
            new_task(
                ws,
                tid=f"13.1-{i + 1:02d}",
                step="13.1",
                skills=["13-1-file-summary"],
                key="13.1",
                task=(
                    "Summarise the diff of each file below in about 100 words and end each summary with its triage "
                    "line."
                ),
                inputs=[(str(ws.f("patches", f["fid"] + ".patch")), f["path"]) for f in b],
                outputs=[(str(ws.f("summaries", f["fid"] + ".md")), "summary of " + f["path"]) for f in b],
                done=[
                    "Every output file exists and holds one summary of at most 120 words.",
                    (
                        "Each summary names changes to exported signatures, global data and external behaviour, where "
                        "they apply."
                    ),
                    "Each summary ends with exactly one [TRIAGE] line.",
                ],
                body=body,
            )
        )
    return out


def v_13_1(ws, t):
    fails = []
    for p in t["outputs"]:
        txt = read_text(p)
        if not txt.strip():
            fails.append("missing or empty: " + p)
        elif words(txt) > 170:
            fails.append("over 120 words: " + p)
    return fails


def changeset_blocks(ws):
    blocks = []
    for blk in re.split(r"\n\s*---\s*\n", "\n" + read_text(ws.f("changesets.md")) + "\n"):
        ls = [line for line in blk.strip().split("\n") if line.strip()]
        if len(ls) >= 2:
            blocks.append((ls[0].strip(), " ".join(line.strip() for line in ls[1:])))
    return blocks


def t_13_5(ws):
    tri = read_json(ws.f("triage.json"), {})
    fm = files_by_id(ws)
    reps = read_json(ws.f("similar.json"), {}).get("representatives", {})
    for f in fm.values():  # a representative speaks for the files skipped as the same change
        if f["path"] in reps:
            f["path"] = ", ".join([f["path"]] + reps[f["path"]])
    if len(tri) <= 10:  # nothing to group: pass the file summaries through, no model call
        write_text(
            ws.f("changesets.md"),
            "\n---\n".join(
                "{}\n{}".format(fm[fid]["path"], read_text(ws.f("summaries", fid + ".md")).strip()) for fid in tri
            )
            + "\n",
        )
        ws.log(
            "13.5",
            executor="script",
            model="-",
            effort="-",
            tokens_in=0,
            tokens_out=0,
            result="DONE",
            note=f"passthrough: {len(tri)} files, no grouping needed",
        )
        return []
    write_text(
        ws.f("summaries-all.md"),
        "\n---\n".join(
            "{}\n{}".format(fm[fid]["path"], read_text(ws.f("summaries", fid + ".md")).strip()) for fid in tri
        )
        + "\n",
    )
    return [
        new_task(
            ws,
            tid="13.5-01",
            step="13.5",
            skills=["13-5-changeset-grouping"],
            key="13.5",
            task=(
                "Group the file summaries into changesets: deduplicate and merge files with related or similar changes."
            ),
            inputs=[(str(ws.f("summaries-all.md")), "one entry per file: path, then summary, separated by ---")],
            outputs=[(str(ws.f("changesets.md")), "the grouped changesets, same format")],
            done=[
                "Every input file path appears in exactly one changeset.",
                "Each changeset is: one line of comma-separated paths, then the summary, then a line holding only ---.",
            ],
            constraints="Work through the entries ten at a time, keeping a running result.",
        )
    ]


def v_13_5(ws, t):
    return [] if changeset_blocks(ws) else ["changesets.md is missing or not in the path / summary / --- format"]


def t_13_7(ws):
    blocks = changeset_blocks(ws)
    total = sum(words(s) for _p, s in blocks)
    if total <= 350:
        write_text(ws.f("short-summary.md"), "\n".join(f"- {p}: {s}" for p, s in blocks) + "\n")
        ws.log(
            "13.7",
            executor="script",
            model="-",
            effort="-",
            tokens_in=0,
            tokens_out=0,
            result="DONE",
            note=f"passthrough: summaries total {total:d} words",
        )
        return []
    return [
        new_task(
            ws,
            tid="13.7-01",
            step="13.7",
            skills=["13-7-short-summary"],
            key="13.7",
            task="Write the short summary of the whole pull request that every review call will read.",
            inputs=[(str(ws.f("changesets.md")), "the grouped changesets")],
            outputs=[(str(ws.f("short-summary.md")), "at most 500 words")],
            done=[
                "At most 500 words.",
                "Facts about the changes only: no review advice, no cautions, no claim about risk.",
            ],
        )
    ]


def v_13_7(ws, t):
    txt = read_text(ws.f("short-summary.md"))
    if not txt.strip():
        return ["short-summary.md is missing or empty"]
    return ["short-summary.md is over 500 words"] if words(txt) > 600 else []


def t_13_6(ws):
    cfg, facts, blocks = ws.cfg, ws.pr["facts"], changeset_blocks(ws)
    art = ws.f("artefacts")
    art.mkdir(exist_ok=True)
    if cfg.get("changed_files_summary"):
        rows = "\n".join(
            "| {} | {} |".format(", ".join(f"`{x.strip()}`" for x in p.split(",")), s.replace("|", "\\|"))
            for p, s in blocks
        )
        write_text(art / "changes-table.md", "| Files | Change summary |\n|---|---|\n" + rows + "\n")
    if cfg.get("estimate_code_review_effort"):
        changed = facts["changed_lines"]
        score = min(1 + (changed > 60) + (changed > 400) + (changed > 1500) + (1 if facts["risk_files"] else 0), 5)
        write_json(
            art / "effort.json",
            {
                "score": score,
                "label": ["", "Trivial", "Simple", "Moderate", "Complex", "Critical"][score],
                "minutes": max(5, int(round((changed / 12.0 + facts["files"] * 2) / 5.0)) * 5),
            },
        )
    want_diagram = bool(cfg.get("sequence_diagrams")) and facts["kinds"].get("code", 0) > 0
    want_labels = bool(cfg.get("suggested_labels"))
    if facts["files"] <= 2 and not want_diagram and not want_labels:
        short = read_text(ws.f("short-summary.md")).strip()
        write_text(art / "walkthrough.md", " ".join(short.split()[:80]) + "\n")
        write_text(art / "pr-summary.md", short + "\n")
        ws.log(
            "13.6",
            executor="script",
            model="-",
            effort="-",
            tokens_in=0,
            tokens_out=0,
            result="DONE",
            note=f"passthrough: {facts['files']:d} files",
        )
        return []
    outs = [(str(art / "walkthrough.md"), "a high-level summary of the overall change, at most 80 words")]
    done = ["walkthrough.md is at most 80 words and is about the overall change, not single files."]
    if cfg.get("high_level_summary"):
        outs.append((str(art / "pr-summary.md"), "release-note style bullets, 50 to 100 words"))
        done.append("pr-summary.md is a bullet list of 50 to 100 words, each bullet with a category.")
    if want_diagram:
        outs.append((str(art / "diagrams.md"), "one Mermaid sequence diagram of the main changed flow"))
        done.append("diagrams.md holds one ```mermaid sequenceDiagram block, or the single line NONE.")
    if want_labels:
        outs.append((str(art / "labels.json"), 'a JSON list of label names, for example ["bug"]'))
        done.append("labels.json is a JSON list of at most three labels.")
    cons = []
    if cfg.get("high_level_summary_instructions"):
        cons.append("Summary instructions from the team: " + cfg["high_level_summary_instructions"])
    if want_labels and cfg.get("labeling_instructions"):
        cons.append(
            "Only these labels may be suggested: "
            + "; ".join(
                "{} ({})".format(x.get("label"), x.get("instructions", "")) for x in cfg["labeling_instructions"]
            )
        )
    return [
        new_task(
            ws,
            tid="13.6-01",
            step="13.6",
            skills=["13-6-pr-artefacts"],
            key="13.6:diagrams" if want_diagram else "13.6",
            task="Write the PR-level texts a human reads: the walkthrough and the summary for the description.",
            inputs=[
                (str(ws.f("changesets.md")), "the grouped changesets"),
                (str(ws.f("short-summary.md")), "the short summary"),
            ],
            outputs=outs,
            done=done,
            constraints=" ".join(cons),
        )
    ]


def v_13_6(ws, t):
    fails = []
    for p in t["outputs"]:
        if not read_text(p).strip():
            fails.append("missing or empty: " + p)
    w = read_text(ws.f("artefacts", "walkthrough.md"))
    if w and words(w) > 110:
        fails.append("walkthrough.md is over 80 words")
    lab = ws.f("artefacts", "labels.json")
    if str(lab) in t["outputs"] and not isinstance(read_json(lab), list):
        fails.append("labels.json is not a JSON list")
    return fails


def s_14_1(ws):
    tri = read_json(ws.f("triage.json"), {})
    wl = [f["fid"] for f in active(ws) if tri.get(f["fid"], {}).get("verdict") == "NEEDS_REVIEW"]
    write_json(ws.f("worklist.json"), wl)
    return f"{len(wl)} files on the work list"


def fmt_hunk(h, lines=None):
    new = lines if lines is not None else h["new"]
    runs = []  # line numbers as runs, "3-5, 9": the added lines, then the lines changed since the last review
    for nums in ([n for n, k, _t in new if k == "+"], h.get("since") or []):
        spans = []
        for n in sorted(nums):
            if spans and n == spans[-1][1] + 1:
                spans[-1][1] = n
            else:
                spans.append([n, n])
        runs.append(", ".join(f"{a:d}-{b:d}" if a != b else str(a) for a, b in spans))
    out = [
        "---new_hunk---  (lines added or changed: {}){}".format(
            runs[0] or "none, lines were only removed",
            f"  (changed since the last review: {runs[1]})" if h.get("since") else "",
        )
    ]
    out += [f"{n:d}: {t}" for n, _k, t in new]
    old = [t for _k, t in h["old"]] if lines is None else []
    if old:
        out += ["", "---old_hunk---"] + old
    return "\n".join(out)


def s_14_4(ws):
    hunks, wl = ws.hunks(), read_json(ws.f("worklist.json"), [])
    cap = int((ws.cfg["budgets"]["review_batch_tokens"] - ws.cfg["budgets"]["reserve_tokens"]) * 0.6)
    out, n, split = {}, 0, 0
    for fid in wl:
        out[fid] = []
        for h in hunks[fid]:
            if not h["new"]:
                continue
            text = fmt_hunk(h)
            if estimate_tokens(text) <= cap:
                out[fid].append(
                    {
                        "idx": h["idx"],
                        "start": h["new"][0][0],
                        "end": h["new"][-1][0],
                        "text": text,
                        "tokens": estimate_tokens(text),
                    }
                )
                n += 1
            else:  # one hunk larger than a call: split it by lines so that nothing goes unreviewed
                step = max(40, int(len(h["new"]) * cap / estimate_tokens(text)))
                for i in range(0, len(h["new"]), step):
                    part = h["new"][i : i + step]
                    text_p = fmt_hunk(h, part)
                    out[fid].append(
                        {
                            "idx": h["idx"],
                            "start": part[0][0],
                            "end": part[-1][0],
                            "text": text_p,
                            "tokens": estimate_tokens(text_p),
                            "part": True,
                        }
                    )
                    n += 1
                    split += 1
    write_json(ws.f("formatted.json"), out)
    return (
        f"{n:d} hunks formatted with new-file line numbers{f', {split:d} parts from oversize hunks' if split else ''}"
    )


# The "system" parts are the prefix a Messages API call caches across calls and pull requests, so nothing in them
# may depend on the pull request or on a model's output.
# style-check keep: 14.3 budgets each call by the size of the exact text 14.2 sends; both read it here
def prefix_parts(ws):
    cfg, pr = ws.cfg, ws.pr
    parts = [("system", REVIEW_ROLE), ("system", TASK_RULES), ("system", OUTPUT_CONTRACT)]
    scripted = read_text(ws.f("context", "scripted-rules.md")).strip()
    if scripted and (read_json(ws.f("guides.json"), {}) or {}).get("status") == "ran":
        # Whether the checker ran depends on the pull request (it doesn't when the PR changes the checker).
        parts.append(
            (
                "user",
                "## Checked by a script, not by you\n\nThe becket-guides checker already ran on these lines and "
                "its findings are reported separately. Do not report these rules, even where you see a breach:\n\n"
                + scripted,
            )
        )
    if pr.get("incremental"):
        parts.append(
            (
                "user",
                "## Re-review\n\nThis pull request was reviewed before. A hunk that names lines changed since the "
                "last review was reviewed without that change: comment on what the change adds, removes or breaks, "
                "not on the rest. A line named there that is not an added one sits next to code removed since: "
                "compare the old hunk. A hunk that names none was not reviewed: review all of it.",
            )
        )
    tone = []
    if cfg.get("tone_instructions"):
        tone.append("Tone: " + cfg["tone_instructions"])
    if cfg.get("language") and cfg["language"] != "en-US":
        tone.append("Write the review in language `{}`.".format(cfg["language"]))
    if tone:
        parts.append(("system", "## Tone and language\n\n" + "\n".join(tone)))
    parts.append(
        (
            "user",
            "## Pull request\n\nTitle: {}\nBranch: {}\n\nDescription:\n{}".format(
                pr.get("title", ""), pr.get("branch") or "(unknown)", (pr.get("body") or "").strip()[:1500] or "(none)"
            ),
        )
    )
    parts.append(
        ("user", "## Summary of the whole change\n\n" + (read_text(ws.f("short-summary.md")).strip() or "(none)"))
    )
    # The digest when there is one, else the guideline files themselves if they are short enough.
    if ws.f("context", "rules.md").exists():
        rules = read_text(ws.f("context", "rules.md")).strip()
    else:
        rules = read_text(ws.f("context", "rules-src.md")).strip()
        rules = rules if estimate_tokens(rules) <= ws.cfg["budgets"]["rules_inline_tokens"] else ""
    # Team rules can be a model's digest, which differs from one review to the next.
    if rules:
        parts.append(("user", "## Team rules\n\n" + rules))
    return parts


# Each section once, in a fixed order, so the prompts of one review share a prefix that caches.
# style-check keep: 14.3 budgets each call by the size of the exact text 14.2 sends; both read it here
def guides_text(ws, groups):
    seen, out = set(), []
    for name, _pats, _src, _c in GUIDE_GROUPS:
        if name not in groups:
            continue
        for block in re.split(r"\n(?=### From `)", read_text(ws.f("context", "guides", name + ".md")).strip()):
            head = block.split("\n", 1)[0]
            if block and head not in seen:
                seen.add(head)
                out.append(block)
    return (
        (
            "## Becket guides for the files in this call\n\nQuoted from the guides in the checkout. Where "
            "a rule here and your "
            "own habits differ, the rule wins.\n\n" + "\n\n".join(out)
        )
        if out
        else ""
    )


def s_14_3(ws):
    fm, fmt, wl = files_by_id(ws), read_json(ws.f("formatted.json"), {}), read_json(ws.f("worklist.json"), [])
    b = ws.cfg["budgets"]
    threads = read_json(ws.f("context", "threads.json"), [])
    # style-check keep: read once; inlined, the loop below would read the file for every group
    look_for = read_json(ws.f("context", "look-for.json"), []) or []
    cap = (
        b["review_batch_tokens"]
        - b["reserve_tokens"]
        - b["margin_tokens"]
        - estimate_tokens("\n\n".join(t for _p, t in prefix_parts(ws)))
    )
    cap = max(cap, 2000)
    groups = {}
    for fid in wl:
        f = fm[fid]
        groups.setdefault(
            "14.5:risk"
            if f["risk"]
            else "14.5:docs"
            if f["kind"] in ("docs", "config", "style")
            else "14.5:" + f["kind"]
            if f["kind"] in ("test", "story", "recipe")
            else "14.5:code",
            [],
        ).append(fid)
    batches = []
    base_cap = cap
    for key in sorted(groups):
        # The guides for this group of files ride along in every call of it, so they come off the budget, and so do
        # the "Look for" checks any of its files match: step 14.2 gives a call all of its matching checks, uncut.
        cap = (
            base_cap
            - estimate_tokens(guides_text(ws, {fm[x]["guide_group"] for x in groups[key]}))
            - estimate_tokens(
                "\n".join(
                    f"- In `{x['glob']}`: {x['check']}"
                    for x in look_for
                    if any(gmatch(x["glob"], fm[f]["path"]) for f in groups[key])
                )
            )
        )
        # Hunks keep at least 2,000 tokens, so guides and checks past the budget make the calls bigger than it, and so
        # does a hunk bigger than the room left; step 14.2 measures each assembled prompt and says so.
        cap = max(cap, 2000)
        cur, tok = [], 0
        for fid in groups[key]:
            for h in fmt.get(fid, []):
                chains = [
                    t
                    for t in threads
                    if t.get("path") == fm[fid]["path"] and t.get("line") and h["start"] <= t["line"] <= h["end"]
                ]
                ctext = "\n".join("{}: {}".format(t["user"], t["body"][:400]) for t in chains)
                need = h["tokens"] + 30
                if cur and tok + need > cap:
                    batches.append((key, cur))
                    cur, tok = [], 0
                item = {"fid": fid, "idx": h["idx"], "start": h["start"], "end": h["end"], "chains": ""}
                tok += need
                if ctext and tok + estimate_tokens(ctext) <= cap:  # existing threads only if they still fit
                    item["chains"] = ctext
                    tok += estimate_tokens(ctext)
                cur.append(item)
        if cur:
            batches.append((key, cur))
    out = []
    for i, (key, items) in enumerate(batches):
        model, effort = ws.setting(key)
        out.append(
            {
                "bid": f"b{i + 1:02d}",
                "key": key,
                "model": model,
                "effort": effort,
                "items": items,
                "files": sorted({fm[it["fid"]]["path"] for it in items}),
            }
        )
    write_json(ws.f("batches.json"), out)
    # style-check keep: on Python 3.9 an f-string can't hold the quotes this join needs
    packed = ", ".join(
        f"{k.split(':')[1]}: {sum(1 for x in out if x['key'] == k)}" for k in sorted({x["key"] for x in out})
    )
    return f"{len(out)} review calls packed ({packed or 'none'})"


def s_14_2(ws):
    fm, fmt, batches = files_by_id(ws), read_json(ws.f("formatted.json"), {}), read_json(ws.f("batches.json"), [])
    # style-check keep: the same for every batch; inlined, the loop would rebuild it for each one
    prefix = prefix_parts(ws)
    learn = read_text(ws.f("context", "learnings.md")).strip()
    # style-check keep: the same for every batch; inlined, the loop would read the file for each one
    look_for = read_json(ws.f("context", "look-for.json"), []) or []
    checks = [
        c
        for c in read_json(ws.f("context", "checks.json"), [])
        if str(c.get("bucket", c.get("state", ""))).lower() in ("fail", "failure")
    ]
    for bt in batches:
        parts, cur = list(prefix), None
        g = guides_text(ws, {f["guide_group"] for f in fm.values() if f["path"] in bt["files"]})
        if g:
            parts.append(("system", g))
        pins = []
        for pi in ws.cfg.get("path_instructions", []):
            if any(gmatch(pi.get("path", ""), p) for p in bt["files"]):
                pins.append("- For `{}`: {}".format(pi.get("path"), str(pi.get("instructions", "")).strip()))
        if pins:
            parts.append(("user", "## Path instructions\n\n" + "\n".join(pins)))
        if learn:
            parts.append(("user", "## Learnings from earlier reviews\n\n" + learn[:3000]))
        # Only the checks whose glob matches a file in this call, so their cost grows with relevance (MAV-392).
        # style-check keep: tested, then listed
        look = [x for x in look_for if any(gmatch(x["glob"], p) for p in bt["files"])]
        if look:
            parts.append(
                (
                    "user",
                    "## Look for\n\nThe team asks for these checks on files that match their glob. A changed line "
                    "that breaks one is a finding.\n\n" + "\n".join(f"- In `{x['glob']}`: {x['check']}" for x in look),
                    # Never cut: step 13.2 sent the file to review for these checks, and step 14.3 made room.
                )
            )
        if checks:
            parts.append(
                ("user", "## Failing CI checks\n\n" + "\n".join("- " + str(c.get("name")) for c in checks[:10]))
            )
        body = ["## Changes to review"]
        for it in bt["items"]:
            path = fm[it["fid"]]["path"]
            if path != cur:
                body.append(f"\n## FILE: {path}")
                cur = path
            h = next(x for x in fmt[it["fid"]] if x["idx"] == it["idx"] and x["start"] == it["start"])
            body.append("\n" + h["text"])
            if it.get("chains"):
                body.append("\n---comment_chains---\n" + it["chains"])
            body.append("\n---end_change_section---")
        parts.append(("user", "\n".join(body)))
        text = "\n\n".join(t for _p, t in parts) + "\n"
        # The subagent reads the whole prompt as one file, as before. The split is for an API call: the system
        # part, the same for every batch of these guide groups and every pull request, is the cached prefix.
        write_text(ws.f("prompts", bt["bid"] + ".md"), text)
        for part in ("system", "user"):
            write_text(ws.f("prompts", f"{bt['bid']}.{part}.md"), "\n\n".join(t for p, t in parts if p == part) + "\n")
        bt["tokens"] = estimate_tokens(text)
        # Measured on the assembled prompt: the hunk floor of step 14.3, uncut checks or one big hunk can each take
        # a call past the budget the packing aimed at, and that is said, not hidden.
        bt["over_budget"] = max(
            0,
            bt["tokens"]
            - (
                ws.cfg["budgets"]["review_batch_tokens"]
                - ws.cfg["budgets"]["reserve_tokens"]
                - ws.cfg["budgets"]["margin_tokens"]
            ),
        )
    write_json(ws.f("batches.json"), batches)
    return (
        f"{len(batches)} review prompts written, each also split into a system part and a user part "
        + "({:d} tokens of fixed system text before the guides)".format(
            estimate_tokens("\n\n".join(t for p, t in prefix if p == "system"))
        )
        + "".join(
            f"; WARNING: {bt['bid']} runs {bt['over_budget']:d} tokens over the review budget"
            for bt in batches
            if bt["over_budget"]
        )
    )


def t_14_5(ws):
    out = []
    for bt in read_json(ws.f("batches.json"), []):
        out.append(
            new_task(
                ws,
                tid="14.5-" + bt["bid"],
                step="14.5",
                skills=["14-5-model-call"],
                key=bt["key"],
                task="Review the hunks in the prompt file and write your findings in the output contract it gives.",
                inputs=[
                    (
                        str(ws.f("prompts", bt["bid"] + ".md")),
                        "the complete review prompt: rules, context, contract, hunks",
                    )
                ],
                outputs=[(str(ws.f("raw", bt["bid"] + ".txt")), "the findings, in the output contract")],
                done=[
                    "Every file in the prompt has its `## FILE:` section.",
                    "Every entry has a line range inside one hunk, a valid type and a valid severity.",
                    "A finding that depends on unseen code carries a VERIFY line.",
                ],
                setting=(bt["model"], bt["effort"]),
            )
        )
    return out


def parse_raw(text):
    entries, problems, path, cur, fence, lgtm = [], [], None, None, False, set()
    for line in text.split("\n"):
        if line.startswith("```"):
            fence = not fence
        m = re.match(r"^## FILE:\s*(.+?)\s*$", line) if not fence else None
        if m:
            if cur:
                entries.append(cur)
                cur = None
            path = m.group(1).strip().strip("`")
            continue
        if path is None:
            continue
        e = RE_ENTRY.match(line) if (not fence and cur is None) else None
        if e:
            cur = {
                "path": path,
                "start": int(e.group(1)),
                "end": int(e.group(2)),
                "head": e.group(3).strip(),
                "body": [],
            }
            continue
        if not fence and line.strip() == "---":
            if cur:
                entries.append(cur)
                cur = None
            continue
        if cur is not None:
            cur["body"].append(line)
        elif line.strip().upper().startswith("LGTM"):
            lgtm.add(path)
        elif line.strip():
            problems.append(f"text outside an entry under {path}: {line.strip()[:60]}")
    if cur:
        entries.append(cur)
    return entries, problems, lgtm


def v_14_5(ws, t):
    bid = t["id"].split("-", 1)[1]
    bt = next(b for b in read_json(ws.f("batches.json"), []) if b["bid"] == bid)
    text = read_text(ws.f("raw", bid + ".txt"))
    if not text.strip():
        return [f"raw/{bid}.txt is missing or empty"]
    entries, problems, lgtm = parse_raw(text)
    fails = []
    seen = {e["path"] for e in entries} | lgtm
    for p in bt["files"]:
        if p not in seen:
            fails.append(f"no `## FILE: {p}` section with entries or LGTM!")
    for e in entries:
        parts = [p.strip() for p in e["head"].split("|")]
        ty, sev = (
            (parts[0].lower().replace(" ", "-").replace("_", "-"), parts[1].lower())
            if len(parts) >= 3
            else ("potential-issue", "minor")
        )
        if ty not in TYPES:
            fails.append(f"{e['path']} {e['start']:d}-{e['end']:d}: type `{ty}` is not one of {', '.join(TYPES)}")
        if sev not in SEVERITIES:
            fails.append(f"{e['path']} {e['start']:d}-{e['end']:d}: severity `{sev}` is not valid")
        if e["start"] > e["end"]:
            fails.append(f"{e['path']} {e['start']:d}-{e['end']:d}: start is after end")
    return fails[:8]


def s_14_6(ws):
    n = 0
    for bt in read_json(ws.f("batches.json"), []):
        entries, _p, _l = parse_raw(read_text(ws.f("raw", bt["bid"] + ".txt")))
        n += len(entries)
    return f"{n:d} entries follow the output contract"


def normalize_words(s):
    return set(re.findall(r"[a-z0-9]{3,}", s.lower()))


def line_map(hs):
    return {n: t for h in hs for n, _k, t in h["new"]}


# style-check keep: two callers (14.7, 20.1); inlined, 14.7 would pass 110 lines
def review_lines(hs):
    out = set()
    for h in hs:
        # A hunk that changed since the last review is reviewed whole. These add the lines next to one removed since,
        # which the hunk itself shows as mere context (MAV-528).
        out.update(h.get("since") or [])
        if h["added"]:
            out.update(h["added"])
        elif h.get("removed"):  # a hunk that only removes lines: all its lines count
            out.update(n for n, _k, _t in h["new"])
    return out


def s_14_7(ws):
    hunks = ws.hunks()
    by_path = {f["path"]: f for f in ws.files()}
    findings, remapped, outside = [], 0, 0
    for bt in read_json(ws.f("batches.json"), []):
        entries, _p, _l = parse_raw(read_text(ws.f("raw", bt["bid"] + ".txt")))
        for e in entries:
            f = by_path.get(e["path"])
            if not f:
                continue
            parts = [p.strip() for p in e["head"].split("|")]
            if len(parts) >= 3:
                ty, sev, title = (
                    parts[0].lower().replace(" ", "-").replace("_", "-"),
                    parts[1].lower(),
                    " | ".join(parts[2:]),
                )
            else:  # no `type | severity | title` head: a minor potential issue, titled by its first sentence
                ty, sev = "potential-issue", "minor"
                title = re.split(
                    r"(?<=[.!?])\s", e["head"] or next((x.strip() for x in e["body"] if x.strip()), "Finding")
                )[0][:90]
            ty = ty if ty in TYPES else "potential-issue"
            sev = sev if sev in SEVERITIES else "minor"
            body, fix, claim, agent, in_diff, diff_done, agent_on = [], None, "", "", False, False, False
            for line in e["body"]:
                if line.startswith("```diff") and not diff_done:
                    in_diff, fix = True, []
                    continue
                if in_diff:
                    if line.startswith("```"):
                        in_diff, diff_done = False, True
                    else:
                        fix.append(re.sub(r"^([+\- ])\s*\d+: ", r"\1", line))  # strip a leaked line-number prefix
                    continue
                if line.startswith("VERIFY:"):
                    claim, agent_on = line[7:].strip(), False
                elif line.startswith("AGENT:"):
                    agent, agent_on = line[6:].strip(), True
                elif agent_on and line.strip():
                    agent += " " + line.strip()
                else:
                    agent_on = False
                    body.append(line)
            comment = "\n".join(body).strip()
            if re.fullmatch(r"(?i)lgtm!?|looks good to me\.?", comment or title):
                continue
            start, end, note, anchored = e["start"], e["end"], "", False
            hs = hunks[f["fid"]]
            for h in hs:
                if h["new"] and h["new"][0][0] <= start and end <= h["new"][-1][0]:
                    anchored = True
                    break
            if not anchored:  # outside every hunk: move it to the hunk with the greatest line overlap
                best, bo = None, 0
                for h in hs:
                    if h["new"]:
                        o = min(end, h["new"][-1][0]) - max(start, h["new"][0][0]) + 1
                        if o > bo:
                            best, bo = h, o
                if best:
                    note = (
                        "This comment was outside the diff hunk. It was moved to the hunk with the greatest overlap. "
                        f"Original lines {start:d}-{end:d}."
                    )
                    start, end = max(start, best["new"][0][0]), min(end, best["new"][-1][0])
                    anchored, fix = True, None
                    remapped += 1
                else:
                    outside += 1
            lm = line_map(hs)
            tgt = review_lines(hs)
            on_changed = anchored and any(n in tgt for n in range(start - 1, end + 2))  # one line of tolerance
            code = "\n".join(lm.get(n, "") for n in range(start, end + 1))
            findings.append(
                {
                    "id": f"F{len(findings) + 1:03d}",
                    "bid": bt["bid"],
                    "fid": f["fid"],
                    "path": f["path"],
                    "start": start,
                    "end": end,
                    "anchored": anchored,
                    "type": ty,
                    "severity": sev,
                    "title": title.strip().rstrip("."),
                    "comment": comment,
                    "fix": {"lines": fix} if fix else None,
                    "verify_claim": claim,
                    "agent": agent,
                    "note": note,
                    "risk_file": bool(f["risk"]),
                    "on_changed": bool(on_changed),
                    "fingerprint": short_hash(
                        f["path"] + "|" + " ".join(sorted(normalize_words(title))) + "|" + re.sub(r"\s+", "", code)
                    ),
                }
            )
    write_json(ws.f("findings.json"), findings)
    return f"{len(findings)} findings parsed; {remapped:d} moved into a hunk, {outside:d} outside the diff"


def sev_rank(s):
    return SEVERITIES.index(s) if s in SEVERITIES else 9


def s_15_1(ws):
    fs, v = read_json(ws.f("findings.json"), []), ws.cfg["verify"]
    for f in fs:
        # Wording that marks a finding as resting on something the reviewer could not see.
        f["speculative"] = f.get("source") != "guides" and bool(
            re.search(
                r"\b(may|might|relies on|rely on|depends? on|rests on|assum(?:es|ed|ing|ption)|may not|might not|"
                r"must (?:exist|be a real|accept)|needs? to exist|cannot confirm|can ?not be confirmed|"
                r"unseen|unverified|not shown in (?:the|this) hunk|"
                r"if (?:it|that|this|either|the|a|an|any) [^.]{0,80}?"
                r"(?:does not|doesn't|is not|isn't|do not|are not|never))\b",
                f["title"] + ". " + f["comment"],
                re.I,
            )
        )
    write_json(ws.f("findings.json"), fs)
    plan = {"selected": [], "reason": ""}
    if not v.get("enabled"):
        plan["reason"] = "verification is switched off in the config"
    elif not ws.pr.get("repo_dir"):
        plan["reason"] = "no local checkout, so findings are posted unverified"
    elif ws.pr.get("checkout_note"):
        plan["reason"] = ws.pr["checkout_note"] + ", so findings are posted unverified"
    else:
        for f in fs:
            # A finding that can be decided from the hunk needs no check. The reviewer marks the others
            # with a VERIFY line. On a lite review only the serious ones are worth a check.
            if f.get("source") == "guides":  # decided by a script already
                continue
            claim = bool(f["verify_claim"]) or f["speculative"]
            pick = (claim or sev_rank(f["severity"]) <= sev_rank(v["min_severity"])) if v.get("min_severity") else claim
            if pick:
                plan["selected"].append(f["id"])
    write_json(ws.f("verify-plan.json"), plan)
    return f"{len(plan['selected'])} of {len(fs)} findings selected for verification" + (
        (" (" + plan["reason"] + ")") if plan["reason"] else ""
    )


def t_15_2(ws):
    plan, fs = (
        read_json(ws.f("verify-plan.json"), {"selected": []}),
        {f["id"]: f for f in read_json(ws.f("findings.json"), [])},
    )
    ids, n, out = plan["selected"], max(1, ws.cfg["verify"].get("batch", 6)), []
    me = f"python3 -I {Path(__file__).resolve()}"
    for i in range(0, len(ids), n):
        chunk = [fs[x] for x in ids[i : i + n]]
        hot = any(f["severity"] == "critical" or f["type"] == "security" or f["risk_file"] for f in chunk)
        body = ["FINDINGS TO VERIFY"]
        for f in chunk:
            body += [
                "",
                f"{f['id']}  {f['path']}:{f['start']:d}-{f['end']:d}  [{f['type']}, {f['severity']}]  {f['title']}",
                "  Comment: " + " ".join(f["comment"].split())[:500],
                "  Claim to check: "
                + (f["verify_claim"] or "(none given: check the finding itself against the repository)"),
            ]
        body += [
            "",
            "HOW TO RUN A CHECK (the only way to run anything):",
            "  1. Write the script to {}/<finding id>/script-<round>.sh".format(ws.f("verify")),
            f"  2. {me} run --ws {ws.p} 15.3 --finding <finding id> --script <that path>",
            "     It checks the script against the read-only allowlist, runs it in the checkout with a time",
            "     limit, and prints the output file path. It refuses when the rounds are used up.",
            f"  3. {me} run --ws {ws.p} 15.4 --finding <finding id>   prints the rounds left.",
            "     Allowed: grep, find, cat, sed -n 'N,Mp', head, tail, wc, ls, read-only git (log, show, grep, blame,",
            (
                "     diff, ls-files, rev-parse, cat-file, branch), jq, sort, uniq, cut, tr, echo, nl. Pipes "
                "with `|` only."
            ),
            "     No variables, no globs (the script is not run by a shell), no paths outside the repository.",
            "     A refused script does not use up a round.",
            "THE VERDICT IS ABOUT THE PROBLEM, NOT ABOUT WHAT YOU SEARCHED FOR",
            "  real         the check shows the defect the comment describes exists.",
            "  not_real     the check shows the thing the comment worried about is fine: the export exists, the rule",
            "               is there, the type allows it, the assumption holds. The finding is dropped. This is the",
            "               verdict whenever your search finds what the comment feared was missing. It is also",
            "               the verdict when the defect needs code that does not exist today (a future mode, a",
            "               second caller, a later change), or when the code does what its own comments say it",
            '               is meant to do. "Latent" and "by design" are not_real.',
            "  corrected    part of the comment is wrong: rewrite it so that only the real defect is left.",
            "  inconclusive the check does not settle it. The finding is then not posted.",
            "VERDICT FILE, one per finding: {}/<finding id>/verdict.json".format(ws.f("verify")),
            '  For real and corrected, add "defect": one sentence that says what is wrong in the code as it is today.',
            "  If you cannot write that sentence, the verdict is not_real.",
            '  {"finding": "F001", "verdict": "real|corrected|not_real|inconclusive", "defect": "what is wrong today",',
            '   "evidence": "at most 60 words", "comment": "the rewritten comment, only if corrected",',
            (
                '   "title": "a new title, only if corrected and the old one is now wrong", "severity": "only '
                'if it must change"}'
            ),
        ]
        out.append(
            new_task(
                ws,
                tid=f"15-{i // n + 1:02d}",
                step="15.2",
                skills=["15-2-script-generation", "15-5-verdict"],
                key="15:critical" if hot else "15",
                task=(
                    "Check each finding below against the repository with read-only scripts, then write a verdict "
                    "for each."
                ),
                inputs=[(str(ws.f("briefs", f"15-{i // n + 1:02d}.md")), "this brief: the findings and the commands")],
                outputs=[(str(ws.f("verify", f["id"], "verdict.json")), "verdict for " + f["id"]) for f in chunk],
                done=[
                    "Every finding has a verdict.json with a valid verdict and evidence.",
                    "Every verdict other than inconclusive rests on the output of a script that was run.",
                    (
                        "`real` is given only when the output shows the defect itself, not when it shows the code the "
                        "comment asked about."
                    ),
                    "No script writes, deletes, installs or reaches the network.",
                ],
                body="\n".join(body),
            )
        )
    return out


def v_15_2(ws, t):
    fails = []
    for p in t["outputs"]:
        verdict = read_json(p)
        if not isinstance(verdict, dict) or verdict.get("verdict") not in (
            "real",
            "not_real",
            "confirmed",
            "corrected",
            "refuted",
            "inconclusive",
        ):
            fails.append("missing or invalid verdict: " + p)
        elif verdict["verdict"] == "corrected" and not verdict.get("comment"):
            fails.append("a corrected verdict needs the rewritten comment: " + p)
        elif (
            verdict["verdict"] in ("real", "confirmed", "corrected")
            and len(str(verdict.get("defect") or "").split()) < 4
        ):
            fails.append(
                "a real or corrected verdict needs `defect`: one sentence on what is wrong in the code as it is today; "
                "if there is nothing wrong today, the verdict is not_real: " + p
            )
        elif verdict["verdict"] in ("real", "not_real", "confirmed", "corrected", "refuted") and not list(
            Path(p).parent.glob("output-*.txt")
        ):
            fails.append("verdict without a script that was run: " + p)
    return fails


# style-check keep: one caller (s_15_3), but inlined it would push that step past 290 lines
def shown(token):
    # A refusal names what it refused, but only a short printable start of it with keys and tokens blanked: the
    # model reads refusals, and they land in the transcript.
    return re.sub(
        r"sk-ant-[\w-]*|gh[opsu]_\w*|github_pat_\w*",
        "[redacted]",
        "".join(c if c.isprintable() else "?" for c in token[:40]),
    )


def off_limits(path):
    # The kernel's views of processes and devices (a process's environ holds its keys), and the runner's temp folder
    # (the workspace, the runner's own files): no verification script reads them, whatever its checkout.
    real = os.path.realpath(path)
    return any(
        real == top or real.startswith(top + "/")
        for top in ["/proc", "/sys", "/dev"]
        + ([os.path.realpath(os.environ["RUNNER_TEMP"])] if os.environ.get("RUNNER_TEMP") else [])
    )


def run_readonly(text, *, repo, timeout_s):
    # Never through a shell: every stage starts directly, so nothing in the script can expand, redirect or chain
    # beyond `|`.
    # style-check keep: read on every argument of every stage
    root = os.path.realpath(repo)
    if root == "/" or off_limits(root):
        return [f"`{shown(root)}` is not a checkout a script may run in"]

    # style-check keep: grep, tail, sort and git use it
    def has_long(args, *options):
        # GNU tools and git accept any unique prefix of a long option, so `--out` is `--output`.
        return any(
            len(k) > 2 and (k.startswith(o) or o.startswith(k))
            for k in (a.split("=", 1)[0] for a in args if a.startswith("--"))
            for o in options
        )

    bad, lines, stop_on_error = [], [], False
    for ln, raw in enumerate(text.split("\n"), 1):
        line = raw.strip()
        if line in ("set -e", "set -eu"):
            stop_on_error = True
            continue
        if not line or line.startswith("#") or line == "set -u":
            continue
        if any(x in line for x in ("`", "$(", "<(", ">(")) or line.endswith("\\"):
            bad.append(f"line {ln:d}: command substitution and line continuations are not allowed")
            continue
        try:
            lx = shlex.shlex(line.replace("2>/dev/null", " ").replace("2>&1", " "), posix=True, punctuation_chars=True)
            lx.whitespace_split = True
            toks = list(lx)
        except ValueError:
            bad.append(f"line {ln:d}: cannot be parsed")
            continue
        op = next((t for t in toks if set(t) <= set("();<>|&") and t != "|"), None)
        if op:
            bad.append(f"line {ln:d}: `{op}` is not allowed: only `|` joins commands, and nothing is redirected")
            continue
        # A trailing `$p` is sed's last-line address, not a variable.
        var = next((t for t in toks if re.search(r"\$[\w{?@*#!-]", t.removesuffix("$p"))), None)
        if var:
            bad.append(
                f"line {ln:d}: `{shown(var)}` is a variable, and nothing expands: the script is not run by a shell"
            )
            continue
        stages = [[]]
        for t in toks:
            if t == "|":
                stages.append([])
            else:
                stages[-1].append(t)
        if not all(stages):
            bad.append(f"line {ln:d}: a `|` needs a command on both sides")
            continue
        argvs = []
        for cmd, *args in stages:
            exe = shutil.which(cmd) or {"echo": "/bin/echo", "test": "/usr/bin/test", "true": "/usr/bin/true"}.get(cmd)
            # Short flags can be bundled (`-rnR`), so a forbidden letter counts anywhere in a bundle.
            letters = "".join(a[1:] for a in args if a.startswith("-") and not a.startswith("--"))
            sub, rest = (args[0], args[1:]) if args else ("", [])
            why = None
            if cmd not in {
                "grep",
                "find",
                "cat",
                "sed",
                "head",
                "tail",
                "wc",
                "ls",
                "git",
                "jq",
                "sort",
                "uniq",
                "cut",
                "tr",
                "echo",
                "test",
                "true",
                "basename",
                "dirname",
                "nl",
            }:
                why = f"command `{shown(cmd)}` is not on the read-only allowlist"
            elif not exe:
                why = f"`{shown(cmd)}` is not installed on this machine; use grep -rn, find, cat or sed -n"
            elif any(re.match(r"-[^-][^/~]*(~|/.)", a) for a in args):
                # `-L/dir` or `-f/abs/file`: the path check below only sees a value in its own argument.
                why = "a short option may not carry a path in the same argument: give the value as its own argument"
            elif "-files0-from" in args or has_long(args, "--files0-from"):
                why = "no command may read its list of files from a file or stdin (--files0-from)"
            elif cmd == "grep" and ("R" in letters or has_long(args, "--dereference-recursive", "--devices")):
                why = "grep may not follow symbolic links or read devices: use -r, not -R"
            elif cmd == "find" and {
                "-L",
                "-H",
                "-follow",
                "-exec",
                "-execdir",
                "-ok",
                "-okdir",
                "-delete",
                "-fprint",
                "-fprint0",
                "-fprintf",
                "-fls",
            } & set(args):
                why = "find may not follow links, run commands, delete or write files"
            elif cmd == "sed" and not (
                all(re.fullmatch(r"-[nEr]+", a) for a in args if a.startswith("-"))
                and re.fullmatch(
                    r"(\d+|\$)(,(\d+|\$))?p|/[^/]*/p|/[^/]*/,/[^/]*/p",
                    next((a for a in args if not a.startswith("-")), ""),
                )
            ):
                why = "sed takes only -n, -E or -r and one script that prints lines: 'N,Mp', '/re/p' or '/a/,/b/p'"
            elif cmd == "tail" and ("f" in letters or "F" in letters or has_long(args, "--follow")):
                why = "tail may not follow a file"
            elif cmd == "sort" and (
                "o" in letters
                or "T" in letters
                or has_long(args, "--output", "--temporary-directory", "--compress-program")
            ):
                why = "sort may not write files or run a compressor"
            elif (
                cmd == "uniq"
                and sum(
                    1
                    for i, a in enumerate(args)
                    if (a == "-" or not a.startswith("-")) and (i == 0 or args[i - 1] not in ("-f", "-s", "-w"))
                )
                > 1
            ):
                why = "uniq takes at most one file: a second one is where it writes"
            elif cmd == "git" and sub not in {
                "log",
                "show",
                "grep",
                "blame",
                "diff",
                "ls-files",
                "rev-parse",
                "cat-file",
                "branch",
            }:
                why = (
                    "only read-only git commands are allowed: log, show, grep, blame, diff, ls-files, rev-parse, "
                    "cat-file, branch"
                )
            elif cmd == "git" and (
                "-c" in rest
                or any(a.startswith("-O") for a in rest)
                or (sub == "grep" and "O" in letters)
                or has_long(rest, "--output", "--open-files-in-pager", "--ext-diff", "--textconv")
            ):
                why = "git may not write files, open a pager, or run an external diff or textconv"
            elif (
                cmd == "git"
                and sub == "branch"
                and (
                    set(letters) & set("dDmMCuf")
                    or has_long(
                        rest,
                        "--delete",
                        "--move",
                        "--copy",
                        "--force",
                        "--set-upstream-to",
                        "--unset-upstream",
                        "--edit-description",
                        "--track",
                        "--create-reflog",
                    )
                    or (any(not a.startswith("-") for a in rest) and not {"--list", "-l"} & set(rest))
                )
            ):
                why = "git branch may only list branches (add --list before a pattern or a commit)"
            elif cmd == "ls" and ("L" in letters or has_long(args, "--dereference")):
                why = "ls may not follow symbolic links"
            elif cmd == "jq" and ("L" in letters or has_long(args, "--library-path")):
                why = "jq may not load modules: their files are never checked"
            # Every argument a command may open: bare ones, `--opt=value`, and each tail of a short option, since
            # `-flink.txt` is `-f link.txt` to grep. Tails that name nothing in the checkout are harmless, and a lone
            # `/` tail is a delimiter (`cut -d/`), not a file.
            elif (
                outside := next(
                    (
                        x
                        for a in args
                        for x in (
                            a.split("=", 1)[1:]
                            if a.startswith("--")
                            else [a[i:] for i in range(2, len(a))]
                            if a.startswith("-")
                            else [a]
                        )
                        if x
                        and not (x == "/" and a != "/")
                        and (
                            x.startswith("~")
                            or (
                                os.path.lexists(os.path.join(repo, x))
                                and (
                                    os.path.commonpath([root, os.path.realpath(os.path.join(repo, x))]) != root
                                    or off_limits(os.path.join(repo, x))
                                )
                            )
                        )
                    ),
                    None,
                )
            ) is not None:
                why = (
                    f"`{shown(outside)}` is outside the repository (paths must resolve inside the checkout, links "
                    "included)"
                )
            if why:
                bad.append(f"line {ln:d}: {why}")
                break
            if cmd == "git":
                argvs.append(
                    [
                        exe,
                        "-c",
                        "core.pager=cat",
                        "-c",
                        "core.fsmonitor=false",
                        "-c",
                        "diff.external=",
                        "-c",
                        "core.hooksPath=/dev/null",
                        # A folder in the checkout that looks like a bare repository is not opened as one, so its
                        # config (gpg.program, say) never runs.
                        "-c",
                        "safe.bareRepository=explicit",
                        "--no-pager",
                        sub,
                    ]
                    + (["--no-ext-diff", "--no-textconv"] if sub in ("log", "show", "diff") else [])
                    + rest
                )
            else:
                argvs.append([exe] + args)
        else:
            lines.append(argvs)
    if bad:
        return bad
    home = tempfile.mkdtemp(prefix="bere-verify-")
    # style-check keep: built once, passed to every process of every line
    env = {
        "PATH": os.environ.get("PATH", ""),
        "LC_ALL": "C",
        "HOME": home,
        "GIT_CONFIG_NOSYSTEM": "1",
        "GIT_CONFIG_GLOBAL": os.devnull,
        "GIT_TERMINAL_PROMPT": "0",
        "GIT_PAGER": "cat",
        "PAGER": "cat",
    }
    deadline, out, code = time.monotonic() + timeout_s, [], 0
    try:
        # One file for the stderr of every stage: a pipe per stage could fill up and stall the pipeline.
        with tempfile.TemporaryFile(mode="w+", errors="replace") as err:
            for argvs in lines:
                procs = []
                for argv in argvs:
                    procs.append(
                        subprocess.Popen(
                            argv,
                            cwd=repo,
                            stdin=procs[-1].stdout if procs else subprocess.DEVNULL,
                            stdout=subprocess.PIPE,
                            stderr=err,
                            env=env,
                            text=True,
                            errors="replace",
                        )
                    )
                    if len(procs) > 1:
                        # The next stage holds it now; an early stage then stops when a later one exits.
                        procs[-2].stdout.close()
                try:
                    out.append(procs[-1].communicate(timeout=max(0, deadline - time.monotonic()))[0])
                    for p in procs[:-1]:
                        p.wait(timeout=max(0, deadline - time.monotonic()))
                except subprocess.TimeoutExpired:
                    for p in procs:
                        p.kill()
                        p.wait()
                    return f"[timed out after {timeout_s:d} seconds]", 124
                code = procs[-1].returncode
                if code and stop_on_error:
                    break
            err.seek(0)
            stderr = err.read()
    finally:
        shutil.rmtree(home, ignore_errors=True)
    return "".join(out) + (("\n[stderr]\n" + stderr) if stderr.strip() else ""), code


def rounds_used(ws, fid):
    return len(list(ws.f("verify", fid).glob("output-*.txt")))


def s_15_3(ws, finding=None, script=None):
    if not finding:
        n = sum(rounds_used(ws, d.name) for d in ws.f("verify").glob("F*")) if ws.f("verify").exists() else 0
        return f"{n:d} verification scripts were run in the checkout, read-only"
    # The finding names a folder in the workspace, so it may not climb out of it.
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,40}", finding):
        print("REFUSED: a finding id is letters, digits, `_` and `-`, such as F3.")
        return None
    v = ws.cfg["verify"]
    used = rounds_used(ws, finding)
    if used >= v["max_rounds"]:
        print(
            f"REFUSED: {finding} has used all {v['max_rounds']:d} rounds. Write the verdict now (inconclusive "
            "if the evidence is not enough)."
        )
        return None
    repo = ws.pr.get("repo_dir")
    if not repo or not Path(repo).is_dir():
        print("REFUSED: there is no local checkout to run in. Write an inconclusive verdict.")
        return None
    script = Path(script or "").expanduser().resolve()
    # Only a script the review wrote: a refusal quotes what it refused, so any other file could be read back through
    # it (/proc/self/environ, say).
    if not script.is_relative_to(ws.p):
        print(f"REFUSED: the script must be in the workspace, under {ws.f('verify')}/<finding id>/.")
        return None
    if not script.is_file():
        print(f"REFUSED: no script at {script}")
        return None
    ran = run_readonly(read_text(script), repo=repo, timeout_s=v["timeout_s"])
    if isinstance(ran, list):
        print("REFUSED: the script is not read-only.\n  " + "\n  ".join(ran[:6]))
        return None
    out, code = ran
    full = len(out)
    if full > v["max_output_bytes"]:
        out = out[: v["max_output_bytes"]] + f"\n[truncated: {v['max_output_bytes']:d} of {full:d} characters shown]"
    path = ws.f("verify", finding, f"output-{used + 1:d}.txt")
    write_text(path, f"exit code: {code:d}\nlength of output: {full:d}\n\n{out}")
    shutil.copy(script, ws.f("verify", finding, f"ran-{used + 1:d}.sh"))
    print(f"RAN round {used + 1:d} of {v['max_rounds']:d} · exit {code:d} · output {full:d} characters · {path}")
    return None


def s_15_4(ws, finding=None):
    mx = ws.cfg["verify"]["max_rounds"]
    if finding:
        used = rounds_used(ws, finding)
        print(f"{finding}: {used:d} of {mx:d} rounds used, {max(0, mx - used):d} left")
        return None
    d = ws.f("verify")
    used = [rounds_used(ws, x.name) for x in d.glob("F*")] if d.exists() else []
    return f"{len(used)} findings checked, {sum(used):d} rounds in total, at most {mx:d} per finding"


def s_15_5_apply(ws):
    fs, kept = read_json(ws.f("findings.json"), []), []
    c = {"real": 0, "corrected": 0, "not_real": 0, "inconclusive": 0}
    keep_open = bool(ws.cfg["verify"].get("post_inconclusive"))
    unchecked_dropped = 0
    for f in fs:
        d = ws.f("verify", f["id"])
        v = read_json(d / "verdict.json")
        serious = f["severity"] == "critical" or f["type"] == "security"
        # On a risk file (an APG widget, the public API, release) a major finding the check could not settle is
        # still worth a human look: it is posted as something to verify, not dropped.
        worth_a_look = serious or (f.get("risk_file") and f["severity"] == "major")
        if not isinstance(v, dict):
            f["verified"] = f.get("verified") or "not checked"
            if f.get("speculative") and not serious and not f.get("dropped"):
                # it hinges on code nobody looked at: not worth the author's time
                f["dropped"] = "depends on code that was not checked"
                unchecked_dropped += 1
            kept.append(f)
            continue
        verdict = {"confirmed": "real", "refuted": "not_real"}.get(v["verdict"], v["verdict"])
        c[verdict] = c.get(verdict, 0) + 1
        f["verified"] = {"real": "confirmed", "not_real": "refuted"}.get(verdict, verdict)
        f["evidence"] = (v.get("evidence") or "")[:500]
        chain = []
        for o in sorted(d.glob("output-*.txt")):
            n = o.stem.split("-")[1]
            chain.append({"script": read_text(d / f"ran-{n}.sh").strip()[:1200], "output": read_text(o)[:1500]})
        f["analysis"] = chain
        if verdict == "not_real":
            f["dropped"] = "the check found no problem: " + f["evidence"][:160]
        elif verdict == "corrected":
            f["comment"] = v["comment"].strip()
            if v.get("title"):
                f["title"] = str(v["title"]).strip().rstrip(".")
            f["fix"] = None
        elif verdict == "inconclusive":
            if worth_a_look or keep_open:  # still shown, as something to verify
                f["comment"] = "Please verify: this could not be confirmed against the repository.\n\n" + f["comment"]
            else:
                f["dropped"] = "could not be confirmed against the repository"
        if v.get("severity") in SEVERITIES:
            f["severity"] = v["severity"]
        kept.append(f)
    write_json(ws.f("findings.json"), kept)
    return (
        f"{c['real']:d} real, {c['corrected']:d} corrected, {c['not_real']:d}"
        f" not real (dropped), {c['inconclusive']:d} "
        "inconclusive (dropped unless critical, security or major on "
        f"a risk file); {sum(1 for f in kept if f.get('verified') == 'not checked'):d}"
        f" not checked, of which {unchecked_dropped:d} dropped as resting on unseen code"
    )


def s_15_6(ws):
    fs, hunks, ok, bad = read_json(ws.f("findings.json"), []), ws.hunks(), 0, 0
    for f in fs:
        if not f.get("fix") or f.get("dropped"):
            continue
        lm = line_map(hunks[f["fid"]])
        lines = f["fix"]["lines"]
        old = [line[1:] for line in lines if line[:1] in ("-", " ")]
        new = [line[1:] for line in lines if line[:1] in ("+", " ")]
        f["fix"]["suggestion"], f["fix"]["ok"] = None, False
        rng = range(f["start"], f["end"] + 1)
        if not all(n in lm for n in rng) or not f["anchored"]:
            f["fix"]["why"] = "the range is not fully inside the diff"
        elif not old:
            f["fix"]["why"] = "the fix names no current line to replace"
        else:
            cur = [lm[n].rstrip() for n in rng]
            want = [x.rstrip() for x in old]
            pos = next((i for i in range(len(cur) - len(want) + 1) if cur[i : i + len(want)] == want), None)
            if pos is None:
                f["fix"]["why"] = f"the `-` lines do not match the current lines {f['start']:d}-{f['end']:d}"
            else:
                f["start"], f["end"] = f["start"] + pos, f["start"] + pos + len(want) - 1
                f["fix"]["suggestion"], f["fix"]["ok"] = "\n".join(new), True
        ok += f["fix"]["ok"]
        bad += not f["fix"]["ok"]
    write_json(ws.f("findings.json"), fs)
    return (
        f"{ok:d} fixes apply exactly to their lines, {bad:d} stay as a diff to apply by hand; no build or tests are run"
    )


def s_16_1(ws):
    fs = read_json(ws.f("findings.json"), [])
    live = sorted(
        [f for f in fs if not f.get("dropped")], key=lambda f: (sev_rank(f["severity"]), f["path"], f["start"])
    )
    n = 0
    for i, a in enumerate(live):
        if a.get("dropped"):
            continue
        for b in live[i + 1 :]:
            if b.get("dropped"):
                continue
            same_spot = a["path"] == b["path"] and a["start"] <= b["end"] and b["start"] <= a["end"]
            words_a, words_b = normalize_words(a["title"]), normalize_words(b["title"])
            sim = len(words_a & words_b) / float(len(words_a | words_b)) if words_a and words_b else 0.0  # Jaccard
            if (same_spot and (a["type"] == b["type"] or sim >= 0.5)) or (sim >= 0.8 and a["type"] == b["type"]):
                b["dropped"] = "merged into {} (same issue)".format(a["id"])
                if not same_spot:
                    a.setdefault("also_in", []).append(f"{b['path']}:{b['start']:d}")
                n += 1
    write_json(ws.f("findings.json"), fs)
    return f"{n:d} findings merged as repeats within this run"


def s_16_2(ws):
    fs, threads, n = read_json(ws.f("findings.json"), []), read_json(ws.f("context", "threads.json"), []), 0
    own = [t for t in threads if t.get("fingerprint")]
    prints = {t["fingerprint"] for t in own} | set((ws.state.get("prior") or {}).get("fingerprints") or [])
    # CodeRabbit's top-level comments count too: when Bere asked it for a second opinion, the author already saw
    # the point once (MAV-312). Its own accounts, exactly, as intake matches its reviews (MAV-334); a reply in its
    # thread is not a new point.
    # style-check keep: read on every pass of the findings loop below
    raised = own + [
        t for t in threads if t.get("user") in ("coderabbitai[bot]", "coderabbitai") and not t.get("in_reply_to")
    ]
    for f in fs:
        if f.get("dropped"):
            continue
        dup = f["fingerprint"] in prints
        if not dup:
            for t in raised:
                if t.get("path") == f["path"] and t.get("line") and f["start"] - 3 <= t["line"] <= f["end"] + 3:
                    m = re.search(r"\*\*(.+?)\*\*", t.get("body", ""))
                    if not m:
                        continue
                    said, title = normalize_words(m.group(1)), normalize_words(f["title"])
                    if said and title and len(said & title) / float(len(said | title)) >= 0.6:  # Jaccard
                        dup = True
                        break
        if dup:
            f["duplicate"] = True
            n += 1
    write_json(ws.f("findings.json"), fs)
    return f"{n:d} findings were already raised on the pull request, by this reviewer or by CodeRabbit"


def t_16_3(ws):
    learn = read_text(ws.f("context", "learnings.md")).strip()
    fs = [f for f in read_json(ws.f("findings.json"), []) if not f.get("dropped")]
    if not learn or not fs:
        write_json(ws.f("learnings-suppress.json"), {"suppress": []})
        ws.log(
            "16.3",
            executor="script",
            model="-",
            effort="-",
            tokens_in=0,
            tokens_out=0,
            result="DONE",
            note="skipped: " + ("no learnings file" if not learn else "no findings"),
        )
        return []
    write_text(
        ws.f("findings-titles.md"),
        "\n".join("{} | {} | {} | {} | {}".format(f["id"], f["path"], f["type"], f["severity"], f["title"]) for f in fs)
        + "\n",
    )
    return [
        new_task(
            ws,
            tid="16.3-01",
            step="16.3",
            skills=["16-3-learnings-filter"],
            key="16.3",
            task="List the findings that contradict a stored learning, so they can be suppressed.",
            inputs=[
                (str(ws.f("context", "learnings.md")), "the team's stored learnings"),
                (str(ws.f("findings-titles.md")), "one finding per line: id | path | type | severity | title"),
            ],
            outputs=[
                (
                    str(ws.f("learnings-suppress.json")),
                    '{"suppress": [{"finding": "F003", "learning": "the learning, quoted", "why": "one line"}]}',
                )
            ],
            done=[
                "The file is valid JSON with a `suppress` list.",
                "Every suppressed finding quotes the learning it contradicts.",
                "No finding of severity critical is suppressed.",
            ],
        )
    ]


def v_16_3(ws, t):
    j = read_json(ws.f("learnings-suppress.json"))
    return (
        [] if isinstance(j, dict) and isinstance(j.get("suppress"), list) else ["learnings-suppress.json is not valid"]
    )


def s_16_4(ws):
    fs, cfg = read_json(ws.f("findings.json"), []), ws.cfg
    sup = {s.get("finding"): s for s in (read_json(ws.f("learnings-suppress.json"), {}) or {}).get("suppress", [])}
    n_sup = n_nit = 0
    for f in fs:
        if f.get("dropped"):
            continue
        if f["id"] in sup and f["severity"] != "critical":
            f["dropped"] = "suppressed by a learning: " + str(sup[f["id"]].get("learning", ""))[:120]
            n_sup += 1
        elif f["type"] == "nitpick" and cfg.get("profile", "chill") != "assertive":
            f["dropped"] = "nitpick, dropped under the chill profile"
            n_nit += 1
        f["header"] = f.get("header_override") or "_{}_ | _{}_".format(
            TYPE_LABEL[f["type"]], f["severity"].capitalize()
        )
    write_json(ws.f("findings.json"), fs)
    return f"profile {cfg.get('profile', 'chill')}: {n_nit:d} nitpicks dropped, {n_sup:d} suppressed by learnings"


def s_16_5(ws):
    fs, hunks, n, off = read_json(ws.f("findings.json"), []), ws.hunks(), 0, 0
    strict = ws.cfg.get("only_changed_lines", True)
    for f in fs:
        if f.get("dropped"):
            continue
        if strict and not f.get("on_changed", True):
            f["dropped"] = "not on a line changed " + (
                "since the last review" if ws.pr.get("incremental") else "by this pull request"
            )
            off += 1
            continue
        ok = False
        for h in hunks[f["fid"]]:
            nums = [x[0] for x in h["new"]]
            if nums and nums[0] <= f["start"] <= f["end"] <= nums[-1]:
                ok = True
                break
        f["inline_ok"] = ok and f["anchored"]
        n += not f["inline_ok"]
    write_json(ws.f("findings.json"), fs)
    return f"{off:d} findings dropped as not on a changed line, {n:d} sit outside the diff and go to the review body"


# Text from the PR or a model, as part of a comment (MAV-526). Given the finished Markdown of a part, before Bere's own
# HTML goes around it: a path's backticks decide whether GitHub reads a tag in it. Prose shows `&lt;` as `<`. Code
# shows it as `&lt;`, so there only the start of a Bere marker changes, which no text may hold wherever it stands:
# Bere's own regexes don't know what is code. Where it isn't plain that GitHub reads the same code as this, all of it
# counts as prose, which costs an `&lt;` in some code and never lets a tag through.
def escape_markup(text):
    parts = re.split(
        # A fence and its lines, up to its closing one. One inside a list, a quote or an indent ends where that ends,
        # so with one of those anywhere no fence counts.
        r"(?!)"
        if re.search(r"^[ \t>*+\d.)-]+(?:`{3}|~{3})", text, re.M)
        else r"(^(?:(?P<ticks>`{3,})(?=[^`\n]*$)[^\n]*(?:\n(?!(?P=ticks)`*[ \t]*$)[^\n]*)*"
        r"|(?P<tildes>~{3,})[^\n]*(?:\n(?!(?P=tildes)~*[ \t]*$)[^\n]*)*)(?:\n[^\n]*)?)",
        text,
        flags=re.M,
    )
    # A cell ends at its `|` even inside a code span.
    has_table = re.search(r"^(?=[^\n]*-)(?=[^\n]*\|)[-:| \t]+$", text, re.M)
    out = []
    # re.split gives prose, then a fence and its two groups, then prose again.
    for i in range(0, len(parts), 4):
        for block in re.split(r"(\n[ \t]*\n)", parts[i]):
            spans = r"\\[\\`]|(?P<run>`+)(?!`)(?P<code>.+?)(?<!`)(?P=run)(?!`)|`+"
            # GitHub pairs backticks across the lines of a paragraph but not across those of a list, so a span over
            # two lines leaves open which backticks after it pair up. So does one in an address or a link's title,
            # which GitHub reads as part of the link.
            unclear = any(
                m["link"] or (m["code"] and ("\n" in m["code"] or (has_table and re.search(r"(?<!\\)\|", m["code"]))))
                for m in re.finditer(
                    r"(?P<link>\]\(\s*(?:[^\s`]*`|\S*\s+[\"'(])|(?:://|www\.)[^\s`]*`)|" + spans, block, re.S
                )
            )
            out.append(
                re.sub(
                    r"\\[\\`]|\\?<" if unclear else spans + r"|\\?<",
                    lambda m: "&lt;" if m[0] in ("<", "\\<") else m[0],
                    block,
                    flags=re.S,
                )
            )
        out += parts[i + 1 : i + 2]
    return re.sub(r"<(?=!--\s*bere:)", "&lt;", "".join(out), flags=re.I)


# A fence longer than any run of backticks in the text, so nothing in it can close the fence and go on as Markdown.
def fenced(info, text):
    fence = "`" * max([3, *(len(run) + 1 for run in re.findall(r"`+", text))])
    return "{}{}\n{}\n{}".format(fence, info, re.sub(r"<(?=!--\s*bere:)", "&lt;", text, flags=re.I), fence)


def agent_prompt(f):
    base = f.get("agent") or ("{} {}".format(f["title"] + ".", " ".join(f["comment"].split())[:400]))
    return (
        f"Verify this finding against the current code and fix it only if it is still valid. In `{f['path']}` "
        f"around lines {f['start']:d}-{f['end']:d}: {base}"
    )


def s_16_6(ws):
    fs, s, d = read_json(ws.f("findings.json"), []), 0, 0
    for f in fs:
        if f.get("dropped"):
            continue
        fx = f.get("fix")
        # One click commits a suggestion, so it has to hold the exact code. Code with a Bere marker in it can't be
        # posted as it is, and goes in as a diff.
        if (
            fx
            and fx.get("ok")
            and f.get("inline_ok")
            and not re.search(r"<!--\s*bere:", fx["suggestion"], re.IGNORECASE)
        ):
            f["fix_block"] = fenced("suggestion", fx["suggestion"])
            s += 1
        elif fx:
            f["fix_block"] = fenced("diff", "\n".join(fx["lines"]))
            d += 1
        else:
            f["fix_block"] = ""
        f["agent_prompt"] = agent_prompt(f)
    write_json(ws.f("findings.json"), fs)
    return f"{s:d} committable suggestion blocks, {d:d} diff blocks"


def s_16_7(ws):
    fs, cfg = read_json(ws.f("findings.json"), []), ws.cfg
    cap = cfg.get("max_inline_comments", 25)
    if ws.profile() == "lite":
        cap = min(cap, 10)
    live = [f for f in fs if not f.get("dropped")]
    dup = [f for f in live if f.get("duplicate")]
    rest = [f for f in live if not f.get("duplicate")]
    outside = [f for f in rest if not f.get("inline_ok")]
    cand = sorted(
        [f for f in rest if f.get("inline_ok")], key=lambda f: (sev_rank(f["severity"]), f["path"], f["start"])
    )
    inline, extra = cand[:cap], cand[cap:]
    res = {
        "inline": [f["id"] for f in inline],
        "nitpicks": [f["id"] for f in inline if f["type"] == "nitpick"],
        "outside": [f["id"] for f in outside],
        "duplicates": [f["id"] for f in dup],
        "not_posted": [f["id"] for f in extra],
        "dropped": [{"id": f["id"], "title": f["title"], "reason": f["dropped"]} for f in fs if f.get("dropped")],
        "actionable": len([f for f in inline if f["type"] != "nitpick"]),
    }
    write_json(ws.f("filtered.json"), res)
    return (
        f"{len(inline)} inline ({res['actionable']:d} actionable), {len(outside)} outside the diff, "
        f"{len(dup)} duplicates, {len(extra)} not posted, {len(res['dropped'])} dropped"
    )


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:50] or "check"


def s_17_1(ws):
    pm = ws.cfg.get("pre_merge_checks", {})
    builtin = [k for k in ("title", "description", "issue_assessment") if (pm.get(k) or {}).get("mode", "off") != "off"]
    custom = [c for c in pm.get("custom_checks", []) if c.get("mode", "warning") != "off"]
    write_json(ws.f("checks-plan.json"), {"builtin": builtin, "custom": [c.get("name") for c in custom]})
    if not builtin and not custom:
        return "no model-run pre-merge check is on (the Becket checks are scripts, step 20.3)"
    return f"{len(builtin)} built-in and {len(custom)} custom checks scheduled for this run"


def s_17_3(ws):
    pm, good, bad = ws.cfg.get("pre_merge_checks", {}), [], []
    for c in pm.get("custom_checks", []):
        name, mode, ins = (
            str(c.get("name", "")).strip(),
            c.get("mode", "warning"),
            str(c.get("instructions", "")).strip(),
        )
        if mode == "off":
            continue
        why = (
            "no name"
            if not name
            else "name over 60 characters"
            if len(name) > 60
            else "mode must be warning or error"
            if mode not in ("warning", "error")
            else "no instructions"
            if not ins
            else ""
        )
        (bad if why else good).append(
            {"name": name, "slug": slug(name), "mode": mode, "instructions": ins, "problem": why}
        )
    write_json(ws.f("custom-checks.json"), {"valid": good, "invalid": bad})
    return f"{len(good)} custom checks loaded, {len(bad)} refused as invalid"


def t_17_2(ws):
    plan, pm = read_json(ws.f("checks-plan.json"), {"builtin": []}), ws.cfg.get("pre_merge_checks", {})
    out, cd = [], ws.f("checks")
    cd.mkdir(exist_ok=True)
    basic = [k for k in ("title", "description") if k in plan["builtin"]]
    if basic:
        out.append(
            new_task(
                ws,
                tid="17.2-basic",
                step="17.2",
                skills=["17-2-builtin-checks"],
                key="17.2",
                task="Check the pull request {} against what the change does.".format(" and ".join(basic)),
                inputs=[
                    (str(ws.f("pr.json")), "read only `title` and `body`"),
                    (str(ws.f("short-summary.md")), "what the change does"),
                ],
                outputs=[
                    (str(cd / (k + ".json")), "verdict for the {} check, mode {}".format(k, pm[k]["mode"]))
                    for k in basic
                ],
                done=[
                    (
                        "Each file is JSON with name, mode, verdict (pass, fail or inconclusive), "
                        "explanation and resolution."
                    ),
                    "A fail names what is missing or wrong, in one or two sentences.",
                ],
            )
        )
    if "issue_assessment" in plan["builtin"]:
        issues = read_json(ws.f("context", "issues.json"), [])
        if not issues:
            write_json(
                cd / "issue_assessment.json",
                {
                    "name": "Linked issue alignment",
                    "mode": pm["issue_assessment"]["mode"],
                    "verdict": "inconclusive",
                    "explanation": "No linked issue was found on the pull request.",
                    "resolution": "Link the issue this change closes.",
                },
            )
        else:
            out.append(
                new_task(
                    ws,
                    tid="17.2-issue",
                    step="17.2",
                    skills=["17-2-builtin-checks"],
                    key="17.2:issue",
                    task="Compare what the linked issue asks for with what the change does, objective by objective.",
                    inputs=[
                        (str(ws.f("context", "issues.json")), "the linked issues"),
                        (str(ws.f("changesets.md")), "what the change does"),
                    ],
                    outputs=[
                        (str(cd / "issue_assessment.json"), "verdict, mode {}".format(pm["issue_assessment"]["mode"])),
                        (str(ws.f("artefacts", "issue-assessment.md")), "a table: Objective | Addressed | Explanation"),
                    ],
                    done=[
                        "Every objective of the issue has a row.",
                        "The verdict is fail only if an objective is clearly not addressed.",
                    ],
                )
            )
    return out


def v_checks(ws, t):
    fails = []
    for p in t["outputs"]:
        if p.endswith(".json"):
            j = read_json(p)
            if (
                not isinstance(j, dict)
                or j.get("verdict") not in ("pass", "fail", "inconclusive")
                or not j.get("explanation")
            ):
                fails.append("missing or invalid check result: " + p)
        elif not read_text(p).strip():
            fails.append("missing or empty: " + p)
    return fails


def t_17_4(ws):
    cc = read_json(ws.f("custom-checks.json"), {"valid": []})["valid"]
    out, cd = [], ws.f("checks")
    cd.mkdir(exist_ok=True)
    for i in range(0, len(cc), 4):
        chunk = cc[i : i + 4]
        body = "\n\n".join(
            "CHECK `{}` (mode {}) -> {}\n{}".format(
                c["name"], c["mode"], cd / ("custom-{}.json".format(c["slug"])), c["instructions"]
            )
            for c in chunk
        )
        key = "17.4:error" if any(c["mode"] == "error" for c in chunk) else "17.4"
        out.append(
            new_task(
                ws,
                tid=f"17.4-{i // 4 + 1:02d}",
                step="17.4",
                skills=["17-4-check-evaluation"],
                key=key,
                task="Evaluate each custom check below against the pull request and write one verdict file per check.",
                inputs=[(str(ws.f("pr.diff")), "the diff"), (str(ws.f("short-summary.md")), "what the change does")],
                outputs=[
                    (str(cd / ("custom-{}.json".format(c["slug"]))), "verdict for `{}`".format(c["name"]))
                    for c in chunk
                ],
                done=[
                    (
                        "Each file is JSON with name, mode, verdict (pass, fail or inconclusive), "
                        "explanation and resolution."
                    ),
                    (
                        "A verdict rests on evidence in the diff or in files you read; "
                        "without it the verdict is inconclusive."
                    ),
                ],
                constraints="Read-only. Do not run the build or the tests, and do not post inline comments.",
                body=body,
            )
        )
    return out


def s_17_5(ws):
    plan, pm = read_json(ws.f("checks-plan.json"), {"builtin": [], "custom": []}), ws.cfg.get("pre_merge_checks", {})
    names = {"title": "PR title", "description": "PR description", "issue_assessment": "Linked issue alignment"}
    res = []
    for k in plan["builtin"]:
        j = read_json(ws.f("checks", k + ".json"), {})
        res.append(
            {
                "name": names[k],
                "mode": pm[k]["mode"],
                "kind": "built-in",
                "verdict": j.get("verdict") if j.get("verdict") in ("pass", "fail", "inconclusive") else "inconclusive",
                "explanation": j.get("explanation") or "The check was not evaluated.",
                "resolution": j.get("resolution", ""),
            }
        )
    for k in plan.get("becket", []):
        j = read_json(ws.f("checks", f"becket-{k}.json"), {})
        res.append(
            {
                "name": j.get("name") or k,
                "mode": j.get("mode", "warning"),
                "kind": "becket",
                "verdict": j.get("verdict") if j.get("verdict") in ("pass", "fail", "inconclusive") else "inconclusive",
                "explanation": j.get("explanation") or "The check was not evaluated.",
                "resolution": j.get("resolution", ""),
            }
        )
    for c in read_json(ws.f("custom-checks.json"), {"valid": []})["valid"]:
        j = read_json(ws.f("checks", "custom-{}.json".format(c["slug"])), {})
        res.append(
            {
                "name": c["name"],
                "mode": c["mode"],
                "kind": "custom",
                "verdict": j.get("verdict") if j.get("verdict") in ("pass", "fail", "inconclusive") else "inconclusive",
                "explanation": j.get("explanation") or "The check was not evaluated.",
                "resolution": j.get("resolution", ""),
            }
        )
    # No mode turns it off or down.
    if gate := ws.pr.get("lockfile"):
        res.append(
            {
                "name": "Lockfile",
                "mode": "error",
                "kind": "becket",
                "verdict": "fail" if gate["problems"] else "pass",
                "explanation": gate["text"],
                "resolution": "Run `pnpm install` on main's lockfile and commit what it writes."
                if gate["problems"]
                else "",
            }
        )
    if gate := ws.pr.get("workflows"):
        res.append(
            {
                "name": "Workflow change",
                "mode": "error",
                "kind": "becket",
                "verdict": "fail" if gate["problems"] else "pass",
                "explanation": gate["text"],
                "resolution": f"A maintainer reads the change, adds the label `{WORKFLOW_LABEL}` and runs Bere again."
                if gate["problems"]
                else "",
            }
        )
    write_json(ws.f("checks.json"), res)
    c = {v: sum(1 for r in res if r["verdict"] == v) for v in ("pass", "fail", "inconclusive")}
    return f"{c['pass']:d} passed, {c['fail']:d} failed, {c['inconclusive']:d} inconclusive"


def s_17_6(ws):
    res = read_json(ws.f("checks.json"), [])
    failed = [[r.get("kind"), r["name"]] for r in res if r["verdict"] == "fail" and r["mode"] == "error"] + [
        # A follow-up runs only the checks done by script: one it doesn't run keeps the failure the last run recorded,
        # so its status can't pass over it (MAV-523). Kind and name, as a custom check may share a scripted one's name.
        x
        for x in ((ws.state.get("prior") or {}).get("failed_checks") or [] if ws.pr.get("mode") == "followup" else [])
        if isinstance(x, list)
        and len(x) == 2
        and all([r.get("kind"), r["name"]] != x for r in res)
        # Intake ran the gates again: one that found nothing to check this time has no row, and its old failure is gone.
        and not (x[0] == "becket" and {"Lockfile": "lockfile", "Workflow change": "workflows"}.get(x[1]) in ws.pr)
    ]
    errs = [name for _kind, name in failed]
    warns = [r["name"] for r in res if r["verdict"] == "fail" and r["mode"] == "warning"]
    rcw = bool(ws.cfg.get("request_changes_workflow"))
    write_json(
        ws.f("enforcement.json"),
        {
            "error_failures": errs,
            "error_checks": failed,
            "warning_failures": warns,
            "blocking": bool(errs) and rcw,
            "note": "" if rcw or not errs else "error-mode failures do not block: request_changes_workflow is off",
        },
    )
    return f"{len(errs)} error-mode failures, {len(warns)} warnings; blocking: {'yes' if errs and rcw else 'no'}"


# style-check keep: compiled once, matched against every line the checker prints
RE_GUIDE_LINE = re.compile(r"^(\S.*?):(\d+)\s+\[(must|prefer|review)\]\s+(.*?)(?:\s+—\s+(.+))?$")


def s_20_1(ws):
    gc, pr = ws.cfg.get("guides_check") or {}, ws.pr
    res = {"status": "skipped", "reason": "", "base": "", "findings": [], "kept": [], "counts": {}}
    repo = pr.get("repo_dir") or ""
    script = Path(repo) / gc.get("script", "") if repo else None
    # The keyed CI job (bere.yml) sets this, and nothing in the workspace can: the checker loads the PR's own
    # dependencies, so it runs in the keyless prep job, and node never runs where the API key is. The prep job ran PR
    # code, so its result is only data: each finding is rebuilt from a checker line's fields, and scoped again below.
    # The switch is read first, so a config that turns the check off also turns off a prep result.
    if not gc.get("enabled", True):
        res["reason"] = "switched off in the config"
    elif "BERE_GUIDES_FROM" in os.environ:
        prep = read_json(os.environ["BERE_GUIDES_FROM"])
        if not isinstance(prep, dict):
            res["reason"] = "the keyless prep job left no checker result"
        elif prep.get("status") != "ran":
            res["reason"] = "not run in the keyless prep job: {}".format(str(prep.get("reason") or "no reason")[:300])
        else:
            res["status"], res["base"] = "ran", str(prep.get("base") or "")[:64]
            for section in ("findings", "kept"):
                for g in prep[section] if isinstance(prep.get(section), list) else []:
                    if not (
                        isinstance(g, dict)
                        and isinstance(g.get("file"), str)
                        and type(g.get("line")) is int
                        and g.get("level") in ("must", "prefer", "review")
                        and isinstance(g.get("message"), str)
                    ):
                        continue
                    res[section].append(
                        {
                            "file": g["file"],
                            "line": g["line"],
                            "level": g["level"],
                            "message": g["message"][:500],
                            "rule": str(g.get("rule") or "")[:200],
                        }
                        | ({"reason": str(g.get("reason") or "")[:300]} if section == "kept" else {})
                    )
    # Fails closed if the variable above is ever lost: the checker loads the PR's dependencies, which must never run
    # next to the API key or the subscription token (MAV-436).
    elif "ANTHROPIC_API_KEY" in os.environ or "CLAUDE_CODE_OAUTH_TOKEN" in os.environ:
        res["reason"] = "a Claude API key or token is in this environment, so the checker is not run here"
    elif not repo or not pr.get("is_git"):
        res["reason"] = "no git checkout to run it in"
    elif pr.get("checkout_note"):
        res["reason"] = pr["checkout_note"]
    elif not script.is_file():
        res["reason"] = "no checker at {}".format(gc.get("script"))
    elif not shutil.which("node"):
        res["reason"] = "node is not installed"
    else:
        base = known_base(pr.get("repo_dir"), pr)
        touched = None
        if base:
            # The checker runs from the working tree. If the PR changes it or what it loads (committed, staged,
            # unstaged or untracked), running it would run the PR's own code: skip, and leave that run to CI.
            r = subprocess.run(["git", "-C", repo, "merge-base", base, "HEAD"], capture_output=True, text=True)
            fork = r.stdout.strip() if r.returncode == 0 and r.stdout.strip() else base
            paths = [
                ".cursor/skills/becket-guides/",
                "packages/cli/",
                "becket.config.json",
                str(Path(gc.get("script", "")).parent),
                gc.get("script", ""),
                "package.json",
                "pnpm-lock.yaml",
                "pnpm-workspace.yaml",
                "packages/tokens/package.json",
                ".npmrc",
            ]
            paths = sorted({x for x in paths if x and x != "."})
            touched = subprocess.run(
                ["git", "-C", repo, "diff", "--quiet", fork, "--"] + paths, capture_output=True
            ).returncode != 0 or bool(
                subprocess.run(
                    ["git", "-C", repo, "ls-files", "--others", "--exclude-standard", "--"] + paths,
                    capture_output=True,
                    text=True,
                ).stdout.strip()
            )
        if not base:
            res["reason"] = f"the base commit is not in the checkout (git fetch origin {pr.get('base') or 'main'})"
        elif touched:
            res["reason"] = "the PR changes the guides checker or its dependencies, so it is not run here (CI runs it)"
        # Node looks for the checker's TypeScript in every node_modules up the tree, and `git add -f` gets a committed
        # one past .gitignore: only a copy pnpm installed may load.
        elif subprocess.run(
            ["git", "-C", repo, "ls-files", "--", ":(glob)**/node_modules", ":(glob)**/node_modules/**"],
            capture_output=True,
            text=True,
        ).stdout.strip():
            res["reason"] = "the checkout tracks files under node_modules, so the checker is not run"
        # style-check keep: resolved once, read twice (whether it is there, and where it really is)
        elif (
            not (typescript := (Path(repo) / "node_modules/@typescript/typescript6").resolve()).is_dir()
            or (Path(repo) / "node_modules/.pnpm").resolve() not in typescript.parents
        ):
            # Installing a fork's checkout runs the code its author wrote, so that message never suggests it (MAV-520).
            res["reason"] = (
                "fork: do not install this checkout; the guides check is not run"
                if pr.get("fork")
                else "dependencies are not installed by pnpm (run pnpm install on a trusted checkout), so the checker "
                "is not run"
            )
        else:
            env = {"PATH": os.environ.get("PATH", ""), "HOME": os.environ.get("HOME", ""), "LC_ALL": "C"}  # no tokens
            try:
                r = subprocess.run(
                    ["node", str(script), "--base", base],
                    cwd=repo,
                    capture_output=True,
                    text=True,
                    timeout=gc.get("timeout_s", 120),
                    env=env,
                )
            except subprocess.TimeoutExpired:
                r = None
            # Node also exits 1 on a crash: findings count only when the checker printed its own report line.
            clean = r is not None and (
                r.returncode == 0 or (r.returncode == 1 and "Becket guides check:" in (r.stdout or ""))
            )
            if not clean:
                res["status"], res["reason"] = (
                    "failed",
                    ("timed out" if r is None else ((r.stderr or r.stdout).strip()[-300:] or f"exit {r.returncode:d}")),
                )
            else:
                res["status"], res["base"] = "ran", base
                section, last = "findings", None
                for line in (r.stdout or "").split("\n"):
                    if line.startswith("Kept on purpose:"):
                        section = "kept"
                        continue
                    if line.startswith("Becket guides check:"):
                        section = "findings"
                        continue
                    if section == "kept" and line.strip().startswith("kept:") and last:
                        last["reason"] = line.strip()[5:].strip()
                        continue
                    m = RE_GUIDE_LINE.match(line.strip())
                    if m:
                        last = {
                            "file": m.group(1),
                            "line": int(m.group(2)),
                            "level": m.group(3),
                            "message": m.group(4).strip(),
                            "rule": (m.group(5) or "").strip(),
                        }
                        res[section].append(last)
    by_path = {f["path"]: f for f in active(ws)}
    hunks = ws.hunks()
    for g in res["findings"]:
        f = by_path.get(g["file"])
        # Only lines this review covers: the PR's own changes, and on a re-review those in a hunk that changed since.
        g["in_scope"] = bool(f) and g["line"] in review_lines(hunks[f["fid"]])
    scoped = [g for g in res["findings"] if g["in_scope"]]
    res["counts"] = {lv: sum(1 for g in scoped if g["level"] == lv) for lv in ("must", "prefer", "review")}
    write_json(ws.f("guides.json"), res)
    if res["status"] != "ran":
        return "becket-guides check not run ({}): the review prompts check those rules instead".format(res["reason"])
    return (
        f"becket-guides check against {res['base'][:12]}: {res['counts']['must']:d} must, {res['counts']['prefer']:d} "
        f"prefer, {res['counts']['review']:d} review on reviewed lines; {len(res['kept'])} kept on purpose"
    )


def s_20_2(ws):
    res, gc = read_json(ws.f("guides.json"), {}) or {}, ws.cfg.get("guides_check") or {}
    levels = set(gc.get("inline", ["must"]))
    fs, by_path = read_json(ws.f("findings.json"), []), {f["path"]: f for f in active(ws)}
    n = 0
    for g in res.get("findings", []):
        if not g.get("in_scope") or g["level"] not in levels:
            continue
        f = by_path[g["file"]]
        title = re.split(r"(?<=[.!?])\s", g["message"])[0].rstrip(".")[:100]
        comment = (
            "{}\n\nRule: {}. Fix it, or, if the guide accepts a reason (for a name: it's used three or more times, a "
            "function calls itself, it's part of a public API, or inlining would change what the code does: work "
            "repeated on every pass of a loop or callback, evaluation order, or TypeScript's narrowing), keep it with "
            "`// style-check keep: <reason>` on the line above.".format(g["message"], g["rule"] or "Becket guides")
        )
        n += 1
        fs.append(
            {
                "id": f"G{n:03d}",
                "bid": "guides",
                "fid": f["fid"],
                "path": f["path"],
                "start": g["line"],
                "end": g["line"],
                "anchored": True,
                "type": "refactor",
                "severity": "minor" if g["level"] == "must" else "trivial",
                "title": title,
                "comment": comment,
                "fix": None,
                "verify_claim": "",
                "agent": "Apply the Becket guide rule: " + g["message"],
                "note": "",
                "risk_file": bool(f["risk"]),
                "on_changed": True,
                "source": "guides",
                "verified": "decided by the becket-guides checker",
                "header_override": "_Becket guides_ | _{}_".format(g["level"]),
                # Without "(line N)" in the message, so a moved line is still the same finding; with the code on
                # the line, so two identical messages in one file stay two findings.
                "fingerprint": short_hash(
                    "|".join(
                        [
                            f["path"],
                            g["rule"] or "",
                            re.sub(r"\(?\blines? \d+\)?", "", g["message"]),
                            re.sub(r"\s+", "", line_map(ws.hunks()[f["fid"]]).get(g["line"], "")),
                        ]
                    )
                ),
            }
        )
    write_json(ws.f("findings.json"), fs)
    if res.get("status") != "ran":
        return "no checker findings to add (the check did not run)"
    rest = sum((res.get("counts") or {}).values()) - n
    return (
        f"{n:d} checker findings ({', '.join(sorted(levels))}) added as inline candidates; {rest:d} "
        "more are counted in the walkthrough only"
    )


def export_names(text, loose=False):
    # One pass for both kinds: a `//` inside a block comment (a URL in a JSDoc) must not eat its closing `*/`.
    text = re.sub(r"/\*.*?\*/|//[^\n]*", "", text or "", flags=re.S)
    names = set()
    for m in re.finditer(r"export\s+(?:type\s+)?\{([^}]*)\}", text or "", re.S):
        for part in m.group(1).split(","):
            part = re.sub(r"^\s*type\s+", "", part.strip())
            if part:
                names.add(re.split(r"\s+as\s+", part)[-1].strip())
    names.update(
        re.findall(
            r"export\s+(?:declare\s+)?(?:default\s+)?(?:abstract\s+)?(?:async\s+)?(?:const\s+enum|const|let|var|"
            r"function\*?|class|type|interface|enum|namespace)\s+([A-Za-z_$][\w$]*)",
            text or "",
        )
    )
    names.update(
        (a or "* from " + b)
        for a, b in re.findall(r"export\s+\*\s+(?:as\s+(\w+)\s+)?from\s+['\"]([^'\"]+)['\"]", text or "")
    )
    # Loose reads a diff, which shows only the changed lines of a broken-up `export { … }` block: a bare name on
    # one of them counts.
    if loose:
        for line in (text or "").split("\n"):
            m = re.match(r"^\s*(?:type\s+)?([A-Za-z_$][\w$]*)(?:\s+as\s+([A-Za-z_$][\w$]*))?\s*,?\s*$", line)
            if m:
                names.add(m.group(2) or m.group(1))
    return names


def added_text(hs):
    return [(n, t) for h in hs for n, k, t in h["new"] if k == "+"]


# style-check keep: one caller (20.3), but inlined it would push that step past 360 lines
def becket_checks(ws):
    cfg = ws.cfg.get("becket_checks") or {}
    pr = ws.pr
    repo = "" if pr.get("checkout_note") else (pr.get("repo_dir") or "")  # files on disk must be the reviewed ones
    files = read_json(ws.f("files-all.json"), None)
    if files is None:  # a workspace from before files-all.json: the reviewed files are the best there is
        files = [dict(f, hunks=ws.hunks().get(f["fid"], [])) for f in ws.files()]
    out = {}

    def record_check(key, *, name, verdict, explanation, resolution=""):
        out[key] = {
            "name": name,
            "mode": (cfg.get(key) or {}).get("mode", "warning"),
            "verdict": verdict,
            "explanation": explanation,
            "resolution": resolution,
        }

    # branch name: .cursor-config/git-branch-naming.mdc
    br = pr.get("branch") or ""
    if not br:
        record_check(
            "branch_name",
            name="Branch name",
            verdict="inconclusive",
            explanation="The head branch is not known (give --branch with a diff file).",
        )
    elif br == "changeset-release/" + (pr.get("base") or "main") or br in ("main", "master"):
        record_check(
            "branch_name",
            name="Branch name",
            verdict="pass",
            explanation=f"`{br}` is a release or base branch: the naming rule does not apply.",
        )
    elif re.match(
        r"^(feat|fix|refactor|docs|test|chore|build|ci)/[a-z0-9]+(?:-[a-z0-9]+)*/[a-z0-9]+(?:-[a-z0-9]+)*$", br
    ):
        record_check(
            "branch_name",
            name="Branch name",
            verdict="pass",
            explanation=f"`{br}` follows `<type>/<scope>/<short-description>`.",
        )
    else:
        record_check(
            "branch_name",
            name="Branch name",
            verdict="fail",
            explanation=f"`{br}` does not follow `<type>/<scope>/<short-description>` with an allowed type "
            "(feat, fix, refactor, docs, test, chore, build, ci), lowercase and hyphens (git-branch-naming.mdc).",
            resolution=(
                "Rename the branch: `git branch -m <type>/<scope>/<what-it-does>`, "
                "for example `feat/react/removable-chip`."
            ),
        )

    # changeset: CONTRIBUTING.md "Versions"
    # Exports and package.json files are compared where the PR branched off: main may have changed since.
    base = known_base(repo, pr) if repo else None
    if base:
        r = subprocess.run(["git", "-C", repo, "merge-base", base, "HEAD"], capture_output=True, text=True)
        base = r.stdout.strip() if r.returncode == 0 and r.stdout.strip() else None
    # A package.json edit limited to `scripts` and `devDependencies` (MAV-410) changes nothing a consumer installs,
    # except the lifecycle hooks: install hooks run in the consumer's project, and pack and publish hooks decide what
    # goes into the tarball. Without a checkout to compare, the file counts as consumer-facing.
    dev_only = set()
    for f in files:
        if not (base and re.fullmatch(r"packages/(react|tokens|mcp)/package\.json", f["path"])):
            continue
        r = subprocess.run(["git", "-C", repo, "show", "{}:{}".format(base, f["path"])], capture_output=True, text=True)
        try:
            old_pkg = json.loads(r.stdout)
            new_pkg = json.loads((Path(repo) / f["path"]).read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
        for pkg in (old_pkg, new_pkg):
            pkg.pop("devDependencies", None)
            pkg["scripts"] = {
                k: v
                for k, v in pkg.get("scripts", {}).items()
                if k
                in (
                    "preinstall",
                    "install",
                    "postinstall",
                    "prepare",
                    "prepack",
                    "postpack",
                    "prepublish",
                    "prepublishOnly",
                    "publish",
                    "postpublish",
                )
            }
        if old_pkg == new_pkg:
            dev_only.add(f["path"])
    cons = [
        f["path"]
        for f in files
        if re.match(r"^packages/(react|tokens|mcp)/", f["path"])
        and f["path"] not in dev_only
        and not re.search(
            r"/(?:__markup__|__snapshots__|dist|test|tests|scripts|guides)/|\.(?:test|spec|stories|examples|visual)\.|\.md$|/vitest\.",
            f["path"],
        )
        and (f["kind"] in ("code", "recipe", "style") or f["path"].endswith("/package.json"))
    ]
    sets = [
        f
        for f in files
        if re.fullmatch(r"\.changeset/[^/]+\.md", f["path"])
        and not f["path"].endswith("README.md")
        and f["status"] != "removed"
    ]
    bumps, bodies = {}, []
    for f in sets:
        text = "\n".join(t for _n, t in added_text(f["hunks"]))
        bodies.append(text)
        for m in re.finditer(r"""^["']?(@becket-ui/[a-z0-9-]+)["']?\s*:\s*(major|minor|patch)\s*$""", text, re.M):
            bumps[m.group(1)] = m.group(2)
    removed_exports = []
    for f in files:
        if f["path"] not in (
            "packages/react/src/index.ts",
            "packages/tokens/recipes/index.ts",
            "packages/tokens/index.d.ts",
            "packages/tokens/index.mjs",
            "packages/mcp/src/index.ts",
        ):
            continue
        old_txt = new_txt = None
        if base:
            r = subprocess.run(
                ["git", "-C", repo, "show", "{}:{}".format(base, f["path"])], capture_output=True, text=True
            )
            old_txt = r.stdout if r.returncode == 0 else ""
            hp = Path(repo) / f["path"]
            new_txt = hp.read_text(encoding="utf-8", errors="replace") if hp.is_file() else ""
        if old_txt is not None:
            gone = sorted(export_names(old_txt) - export_names(new_txt))
        else:  # no checkout: names on removed lines that no added line brings back
            removed = "\n".join(t for h in f["hunks"] for k, t in h["old"] if k == "-")
            added = "\n".join(t for _n, t in added_text(f["hunks"]))
            gone = sorted(export_names(removed, loose=True) - export_names(added, loose=True))
        removed_exports += ["{}: `{}`".format(f["path"], n) for n in gone]
    version = ""
    vp = Path(repo) / "packages/react/package.json" if repo else None
    if vp and vp.is_file():
        try:
            version = json.loads(vp.read_text(encoding="utf-8")).get("version", "")
        except ValueError:
            version = ""
    below_one = version.startswith("0.") if version else None
    order = {"patch": 0, "minor": 1, "major": 2}
    top = max(bumps.values(), key=lambda b: order[b]) if bumps else ""
    if pr.get("branch") == "changeset-release/" + (pr.get("base") or "main"):
        record_check(
            "changeset",
            name="Changeset",
            verdict="pass",
            explanation="A Changesets release PR: it consumes the pending changesets, so none is expected.",
        )
    elif cons and not sets:
        record_check(
            "changeset",
            name="Changeset",
            verdict="fail",
            explanation="Consumer-facing files changed ({}{}) but no `.changeset/*.md` was added.".format(
                ", ".join(f"`{x}`" for x in cons[:3]), f" and {len(cons) - 3:d} more" if len(cons) > 3 else ""
            ),
            resolution=(
                'Run `pnpm changeset` and pick the bump from CONTRIBUTING.md "Versions" (fixed group: react, '
                "tokens and mcp ship together)."
            ),
        )
    elif sets and not cons:
        record_check(
            "changeset",
            name="Changeset",
            verdict="fail",
            explanation="A changeset was added, but nothing consumer-facing changed: docs, test and CI-only "
            'changes get no changeset (CONTRIBUTING.md "Versions").',
            resolution="Remove {}.".format(", ".join("`{}`".format(f["path"]) for f in sets)),
        )
    elif sets and not bumps:
        record_check(
            "changeset",
            name="Changeset",
            verdict="fail",
            explanation="The changeset names no `@becket-ui/*` package with a bump.",
            resolution='Add a front-matter line such as `"@becket-ui/react": patch`.',
        )
    elif top == "major" and below_one:
        record_check(
            "changeset",
            name="Changeset",
            verdict="fail",
            explanation=f"A `major` bump while Becket is below 1.0 ({version}): breaking changes ship as `minor` "
            "below 1.0, with what to migrate in the changeset text.",
            resolution="Change the bump to `minor` and say what to migrate.",
        )
    elif removed_exports and top == "patch":
        record_check(
            "changeset",
            name="Changeset",
            verdict="fail",
            explanation="Exports were removed or changed ({}) under a `patch` bump.".format(
                "; ".join(removed_exports[:3])
            ),
            resolution=f"Use `{'major' if below_one is False else 'minor'}` and say what to migrate.",
        )
    elif removed_exports and not any(re.search(r"migrat|replace|rename|instead", b, re.I) for b in bodies):
        record_check(
            "changeset",
            name="Changeset",
            verdict="fail",
            explanation="Exports were removed or changed ({}), and the changeset does not say what to migrate.".format(
                "; ".join(removed_exports[:3])
            ),
            resolution="Add one sentence: what consumers replace and with what.",
        )
    elif not cons:
        record_check(
            "changeset",
            name="Changeset",
            verdict="pass",
            explanation="No consumer-facing change, and no changeset: as CONTRIBUTING.md asks.",
        )
    else:
        record_check(
            "changeset",
            name="Changeset",
            verdict="pass",
            explanation="Consumer-facing change with a changeset ({}).".format(
                ", ".join("{} {}".format(*kv) for kv in sorted(bumps.items()))
            ),
        )

    # PR size: CodeRabbit reviews at most 100 changed files per PR (CLAUDE.md)
    mx = int((cfg.get("pr_size") or {}).get("max_files", 100))
    total = int(pr.get("total_files") or len(files))
    if total > mx:
        record_check(
            "pr_size",
            name="PR size",
            verdict="fail",
            explanation=f"{total:d} changed files, over the limit of {mx:d}.",
            resolution=(
                "Split the work into several PRs, stacked or independent, that each build and pass on their own."
            ),
        )
    else:
        record_check(
            "pr_size",
            name="PR size",
            verdict="pass",
            explanation=f"{total:d} changed files, within the limit of {mx:d}.",
        )

    # tree hygiene: .cursor-config/remotes.mdc
    bad = [
        f["path"]
        for f in files
        if f["status"] == "added" and re.fullmatch(r"docs/(?:BACKLOG|PUBLISH|ABOUT[^/]*)\.md", f["path"])
    ]
    terms = [t for t in ((cfg.get("tree_hygiene") or {}).get("forbidden_terms") or []) if t]
    rx = re.compile(
        r"\bMAV-\d+\b|\bSWM-\d+\b|atlassian\.net|\bJira\b|\bConfluence\b" + "".join("|" + re.escape(t) for t in terms),
        re.I,
    )
    for f in files:
        if f["path"] == "README.md" or re.fullmatch(
            r"packages/[^/]+/README\.md|packages/react/guides/[^/]+\.md", f["path"]
        ):
            for n, t in added_text(f["hunks"]):
                m = rx.search(t)
                if m:
                    bad.append(f"{f['path']}:{n:d} `{m.group(0)}`")
    if bad:
        record_check(
            "tree_hygiene",
            name="Tree hygiene",
            verdict="fail",
            explanation="Internal material in the public tree: {}.".format(", ".join(bad[:5])),
            resolution=(
                "Keep backlog, runbooks, Jira keys and first-party names in Confluence space BU; READMEs stay "
                "in consumer voice (remotes.mdc)."
            ),
        )
    else:
        record_check(
            "tree_hygiene",
            name="Tree hygiene",
            verdict="pass",
            explanation="No internal wiki files, Jira keys or first-party names added to READMEs or shipped guides.",
        )

    # a11y tests: becket.mdc "Accessibility tests (mandatory)"
    miss, unknown = [], []
    for f in files:
        p = f["path"]
        if (
            f["status"] == "removed"
            or not re.match(r"packages/react/src/components/.+\.tsx$", p)
            or f["kind"] != "code"
            or re.search(r"\.(?:examples|stories|test)\.", p)
        ):
            continue
        src = Path(repo) / p if repo else None
        body = (
            src.read_text(encoding="utf-8", errors="replace")
            if src and src.is_file()
            else "\n".join(t for _n, t in added_text(f["hunks"]))
        )
        if not re.search(
            r"<(?:button|input|select|textarea|a\s)|\bon(?:Click|KeyDown|KeyUp|PointerDown)=|\brole=|\btabIndex=|"
            r"aria-(?:expanded|pressed|checked|selected)",
            body,
        ):
            continue
        name = Path(p).stem
        if not repo:
            unknown.append(p)
            continue
        tests = [
            Path(repo) / Path(p).parent / d / (name + ext) for d in ("", name) for ext in (".test.tsx", ".test.ts")
        ]
        t = next((x for x in tests if x.is_file()), None)
        if not t:
            miss.append(f"`{p}` has no `{name}.test.tsx`")
            continue
        tt = t.read_text(encoding="utf-8", errors="replace")
        if "@becket-ui/a11y" not in tt:
            miss.append(f"`{t.relative_to(repo)}` runs no axe check through `@becket-ui/a11y`")
        if (
            any(
                name.startswith(x)
                for x in (
                    "Dialog",
                    "Drawer",
                    "Menu",
                    "Tabs",
                    "Tooltip",
                    "Switch",
                    "Popover",
                    "Combobox",
                    "Listbox",
                    "Accordion",
                    "Disclosure",
                )
            )
            and "user-event" not in tt
        ):
            miss.append(f"`{t.relative_to(repo)}` has no keyboard test with user-event (APG widget)")
    if miss:
        record_check(
            "a11y_tests",
            name="Accessibility tests",
            verdict="fail",
            explanation="Interactive components without the tests becket.mdc requires: {}.".format("; ".join(miss[:4])),
            resolution=(
                "Add a Vitest test with axe through `@becket-ui/a11y`, and keyboard tests with user-event for "
                "APG widgets."
            ),
        )
    elif unknown:
        record_check(
            "a11y_tests",
            name="Accessibility tests",
            verdict="inconclusive",
            explanation="No checkout to look for the tests of {}.".format(", ".join(unknown[:3])),
        )
    else:
        record_check(
            "a11y_tests",
            name="Accessibility tests",
            verdict="pass",
            explanation="Every changed interactive component has an axe test (and keyboard tests where APG applies).",
        )

    # Bere's version: its tests, evals, the learnings people add and the CodeRabbit ledger `lessons --coderabbit`
    # appends to are data, not the reviewer. The VERSION value has to go up: the same or a lower one, in either quote
    # style, is no bump.
    versions = {
        sign: [
            tuple(int(n) for n in m.group(1).split("."))
            for f in files
            if f["path"] == ".cursor/skills/becket-reviewer/scripts/bere.py"
            for h in f["hunks"]
            for line in [x[1:] for x in h["new"]] + h["old"]
            if line[0] == sign
            for m in [re.match(r"""VERSION = ["'](\d+\.\d+\.\d+)["']""", line[1])]
            if m
        ]
        for sign in "+-"
    }
    if not any(
        f["path"].startswith(".cursor/skills/becket-reviewer/")
        and not re.search(r"/(tests|evals)/|/learnings\.md$|/references/coderabbit-ledger\.jsonl$", f["path"])
        for f in files
    ):
        record_check("bere_version", name="Bere version", verdict="pass", explanation="Bere is unchanged.")
    elif versions["+"] and (not versions["-"] or max(versions["+"]) > max(versions["-"])):
        record_check(
            "bere_version", name="Bere version", verdict="pass", explanation="Bere changes and its VERSION goes up."
        )
    else:
        record_check(
            "bere_version",
            name="Bere version",
            verdict="fail",
            explanation="Bere's code or step pages change, but its VERSION doesn't go up.",
            resolution=(
                "Bump `VERSION` in `.cursor/skills/becket-reviewer/scripts/bere.py`: the minor for a change to what "
                "Bere posts or reads, the patch for a fix that changes neither."
            ),
        )
    return out


def s_20_3(ws):
    cfg = ws.cfg.get("becket_checks") or {}
    on = [k for k, v in cfg.items() if isinstance(v, dict) and v.get("mode", "warning") != "off"]
    cd = ws.f("checks")
    cd.mkdir(exist_ok=True)
    res = becket_checks(ws) if on else {}
    for k in on:
        write_json(cd / f"becket-{k}.json", res[k])
    plan = read_json(ws.f("checks-plan.json"), {"builtin": [], "custom": []})
    plan["becket"] = on
    write_json(ws.f("checks-plan.json"), plan)
    if not on:
        return "every Becket check is off"
    return "Becket checks by script: " + ", ".join(
        "{} {}".format(res[k]["name"].lower(), res[k]["verdict"]) for k in on
    )


def thread_title(body):
    m = re.search(r"\*\*(.+?)\*\*", body)
    return m.group(1) if m else "Earlier comment"


def s_19_1(ws):
    fu = ws.cfg.get("follow_up") or {}
    threads = [
        t for t in read_json(ws.f("context", "review-threads.json"), []) if not t["resolved"] and not t.get("answered")
    ]
    res = {"open": len(threads), "candidates": [], "unchanged": []}
    if not threads or not fu.get("enabled", True):
        write_json(ws.f("followup", "candidates.json"), res)
        return "follow-up is switched off" if threads else "this reviewer has no open comment on the pull request"
    files, hunks = {f["path"]: f for f in ws.files()}, ws.hunks()
    inc = bool(ws.pr.get("incremental"))
    repo = "" if ws.pr.get("checkout_note") else (ws.pr.get("repo_dir") or "")
    # style-check keep: listed once; inlined, git would run again for every file name in every reply.
    tracked = (
        subprocess.run(["git", "-C", repo, "ls-files"], capture_output=True, text=True).stdout.split("\n")
        if repo
        else []
    )
    parts = []
    for t in threads:
        # Code under a comment has changed when GitHub marks the thread outdated, or when the file is among
        # those changed since the last review. A comment on unchanged code that nobody answered stays open with no
        # model call; an answer such as "Invalid: …" changes no code and still needs a verdict. A thread whose
        # replies couldn't be read to the start gets no verdict either: an addressed or justified one would settle
        # it without what the unread page holds (MAV-523).
        if not t.get("history_read", True) or not (
            t["outdated"] or t.get("reply") or t["path"] in (ws.pr.get("changed_since") or {})
        ):
            res["unchanged"].append({"thread_id": t["thread_id"], "path": t["path"], "title": thread_title(t["body"])})
            continue
        tid = f"T{len(res['candidates']) + 1:02d}"
        hdr = re.search(r"_([^_]+)_ \| _([^_]+)_", t["body"])
        hot = bool(hdr and (hdr.group(2).lower() == "critical" or "security" in hdr.group(1).lower())) or bool(
            (files.get(t["path"]) or {}).get("risk")
        )
        ln = t.get("line") or t.get("original_line")
        res["candidates"].append(
            {
                "id": tid,
                "thread_id": t["thread_id"],
                "comment_id": t["comment_id"],
                "path": t["path"],
                "line": ln,
                "title": thread_title(t["body"]),
                "hot": hot,
                "reply_id": (t.get("reply") or {}).get("comment_id"),
                # The author's newest reply, even one Bere already answered and so left out of `reply`: the next
                # intake checks Bere's record of a settled thread against it (MAV-522).
                "settle_id": (t.get("reply_ids") or [0])[-1] or 0,
            }
        )
        sec = [
            "## {}  `{}` line {}".format(tid, t["path"], t.get("original_line") or ln or "?"),
            "",
            "Earlier comment: **{}**".format(thread_title(t["body"])),
            "",
            " ".join(
                re.split(
                    r"<details>|```|<!--", t["body"].split("**", 2)[-1] if t["body"].count("**") >= 2 else t["body"]
                )[0].split()
            )[:700],
            "",
        ]
        if t.get("reply"):
            sec += ["The author's last reply:", "", "> " + " ".join(t["reply"]["body"].split())[:1000], ""]
            # An "Invalid" that rests on a guide can't be weighed without it: with no section to check, the verdict
            # is `unclear` and the thread stays silent and open. Quote only what the reply names, from the text
            # intake wrote (base commit when it had one), so a thread that cites nothing costs nothing.
            # Whitespace folded once, as the quote above is, so a name wrapped across a line still matches.
            reply = " ".join(t["reply"]["body"].split()).lower()
            by_file = {}
            for guide_file in sorted((ws.p / "context" / "guides").glob("*.md")):
                for block in re.split(r"\n(?=### From `)", read_text(guide_file).strip()):
                    head = re.match(r"### From `([^`]+)`(?: § (.+))?", block)
                    if head:
                        by_file.setdefault(head.group(1), {})[block.split("\n", 1)[0]] = (head.group(2), block)
            cited = {}
            for guide, blocks in by_file.items():
                # A section counts when the reply writes `§` before its heading (prose like "versions" is not a
                # citation), or names the file a path-valued heading points at. Naming only the file quotes it whole.
                named = {
                    head: block
                    for head, (section, block) in blocks.items()
                    if section
                    and (
                        section.rsplit("/", 1)[-1].lower() in reply
                        if "/" in section
                        else re.search(
                            r"§\s*[\"'`“*]*(?:\d+\.\s*)?[\"'`“*]*"
                            + re.escape(re.sub(r"^\d+\.\s*", "", section.lower())),
                            reply,
                        )
                    )
                }
                if named or guide.rsplit("/", 1)[-1].lower() in reply:
                    cited |= named or {head: block for head, (_, block) in blocks.items()}
            if cited:
                sec += [
                    "The guide sections the reply cites, from {}:".format(ws.pr.get("guides_from") or "the checkout"),
                    "",
                    *cited.values(),
                    "",
                ]
        # A reply often rests on another file: the fix landed in a guide, or the proof is a pair in a contrast
        # table (MAV-378). Each other repository file that the reply or the comment names is quoted once, however
        # often it is named: first the lines they point to (every `path:12-20`, up to 60 lines, then up to four
        # places a backticked name sits in the file, within 80 lines in all), then the file's changes. A bare
        # name counts when exactly one file has it, the changed files first. Only files of the diff or the
        # checkout match, and a tracked symlink that resolves outside the checkout is not read, so a path outside
        # it adds nothing. The comment counts with no reply too. The reply comes first and the comment stops at
        # its details, so the reply's files win the one cap the quotes share per thread.
        # style-check keep: read for every file name in it; inlined, the two texts would be joined each time.
        named_in = (t.get("reply") or {}).get("body", "") + "\n" + t["body"].split("<details>")[0]
        spans = {}
        # Six digits at most, and a longer run is no span at all rather than a cut one: the reply is data, and
        # int() refuses a run past 4,300 digits if intake's cap on a reply (1,500 characters) ever grows.
        for token in re.findall(r"[\w.@-]+(?:/[\w.@-]+)*\.\w+(?::\d{1,6}(?:-\d{1,6})?(?!\d))?", named_in):
            name, _, span = token.partition(":")
            matches = [p for p in files if p == name or p.endswith("/" + name)] or [
                p for p in tracked if p == name or p.endswith("/" + name)
            ]
            if len(matches) == 1 and matches[0] != t["path"]:
                spans.setdefault(matches[0], []).append(span)
        room = 6000
        for path, file_spans in spans.items():
            text = repo_file(repo, base=None, rel=path) if room > 0 else None
            if text is not None:
                source_lines = text.split("\n")
                pointed = set()
                for span in file_spans:
                    start, _, end = span.partition("-")
                    # A span past the file's end points at nothing, and lines an earlier span showed count once,
                    # so neither takes any of the 60 lines.
                    if start and int(start) <= len(source_lines):
                        pointed |= set(
                            sorted(set(range(int(start), min(int(end or start), int(start) + 59) + 1)) - pointed)[
                                : 60 - len(pointed)
                            ]
                        )
                around = sorted(
                    {
                        n
                        for ident in re.findall(r"`([^`\s][^`\n]{1,78})`", named_in)
                        for hit in [i for i, x in enumerate(source_lines, 1) if ident in x][:4]
                        for n in range(hit - 3, hit + 4)
                    }
                    - pointed
                )
                body = "\n".join(
                    f"{n:d}: {source_lines[n - 1]}"
                    for n in sorted(pointed | set(around[: 80 - len(pointed)]))
                    if 1 <= n <= len(source_lines)
                )
                if body:
                    sec += [f"Lines of `{path}` the thread points to:", "", "```", body[:room], "```", ""]
                    room -= len(body)
            if path in files and room > 0:
                body = "\n\n".join(fmt_hunk(h) for h in hunks.get(files[path]["fid"], []))
                sec += [
                    "Changes to `{}` {}:".format(path, "since that review" if inc else "in this pull request"),
                    "",
                    "```",
                    body[:room],
                    "```",
                    "",
                ]
                room -= len(body)
        f = files.get(t["path"])
        if inc and f:
            txt = "\n\n".join(fmt_hunk(h) for h in hunks.get(f["fid"], []))
            sec += ["Changes to this file since that review:", "", "```", txt[:6000], "```", ""]
        p = (Path(repo) / t["path"]) if repo else None
        if p is not None and p.is_file() and ln:
            source_lines = p.read_text(encoding="utf-8", errors="replace").split("\n")
            a, b = max(1, ln - 20), min(len(source_lines), ln + 20)
            sec += (
                [f"Current code, lines {a:d}-{b:d}:", "", "```"]
                + [f"{n:d}: {source_lines[n - 1]}" for n in range(a, b + 1)]
                + ["```", ""]
            )
        elif p is not None and not p.is_file():
            sec += ["The file no longer exists at the pull request head.", ""]
        parts.append("\n".join(sec))
    write_json(ws.f("followup", "candidates.json"), res)
    write_text(ws.f("followup", "input.md"), "\n".join(parts))
    return (
        f"{len(threads)} open comments of this reviewer: {len(res['candidates'])} sit on changed code "
        f"and are checked, {len(res['unchanged'])} sit on unchanged code and stay open"
    )


def t_19_2(ws):
    c = (read_json(ws.f("followup", "candidates.json"), {}) or {}).get("candidates", [])
    n = max(1, (ws.cfg.get("follow_up") or {}).get("batch", 8))
    out = []
    for i in range(0, len(c), n):
        chunk, k = c[i : i + n], i // n + 1
        out.append(
            new_task(
                ws,
                tid=f"19.2-{k:02d}",
                step="19.2",
                skills=["19-2-follow-up-verdict"],
                key="19.2:critical" if any(x["hot"] for x in chunk) else "19.2",
                task="Decide for each earlier comment whether the new code has addressed it: {}.".format(
                    ", ".join(x["id"] for x in chunk)
                ),
                inputs=[
                    (
                        str(ws.f("followup", "input.md")),
                        "one section per earlier comment: the comment, the changes since, the current code",
                    )
                ],
                outputs=[
                    (
                        str(ws.f("followup", f"verdicts-{k:02d}.json")),
                        (
                            '{"threads": [{"id": "T01", "verdict": "addressed|justified|not_addressed|unclear", '
                            '"evidence": "at most 40 words", "confidence": "certain|likely", '
                            '"follow_up": "optional: what an addressed fix still misses, at most 30 words"}]}'
                        ),
                    )
                ],
                done=[
                    "Every id named in the task has exactly one verdict.",
                    (
                        "`addressed` is given only when the current code clearly removes "
                        "the problem the comment describes."
                    ),
                    "Each verdict has evidence that names what changed, or what is still there.",
                    (
                        "`confidence` is `certain` only when the code shown proves the point; a doubt, or a point "
                        "about code that is not in the input, is `likely`."
                    ),
                    (
                        "`justified` is given only when the author's reply gives a reason the comment doesn't apply, "
                        "and the code shown bears it out."
                    ),
                ],
            )
        )
    return out


def v_19_2(ws, t):
    want = set(re.findall(r"T\d\d", t["args"]["task"]))
    verdicts = read_json(t["outputs"][0])
    if not isinstance(verdicts, dict) or not isinstance(verdicts.get("threads"), list):
        return ["the verdict file is missing or is not valid JSON with a `threads` list"]
    got = {x.get("id"): x for x in verdicts["threads"] if isinstance(x, dict)}
    fails = ["no verdict for " + i for i in sorted(want - set(got))]
    fails += [
        f"{i}: the verdict must be addressed, justified, not_addressed or unclear"
        for i, x in got.items()
        if x.get("verdict") not in ("addressed", "justified", "not_addressed", "unclear")
    ]
    fails += [
        f"{i}: confidence must be certain or likely"
        for i, x in got.items()
        if x.get("verdict") in ("addressed", "not_addressed") and x.get("confidence") not in ("certain", "likely")
    ]
    return fails[:6]


def repo_api_path(ws, tail=""):
    return "repos/{}{}".format(ws.pr.get("repo") or "<owner>/<repo>", tail)


def emit(ws, name, *, method, path, payload, why):
    write_json(ws.f("out", name + ".json"), {"method": method, "path": path, "payload": payload})
    plan = ws.f("out", "POSTING-PLAN.md")
    live = ws.posting() and not ws.state.get("aborted")
    if live:
        require_poster(ws)
    with open(plan, "a", encoding="utf-8") as fh:
        fh.write(
            "- {} `{} {}` — {} — payload: `out/{}.json`\n".format(
                "SENT" if live else "DRY RUN", method, path, why, name
            )
        )
    if not live:
        return None
    resp = gh_api(method, path, payload=payload, ok_fail=True)
    write_json(ws.f("out", name + ".response.json"), resp if resp is not None else {"error": "the call failed"})
    return resp if resp is not None else False


def mode_word(ws):
    return "sent" if ws.posting() and not ws.state.get("aborted") else "written to out/ (dry run)"


def s_18_22(ws, phase):
    pr, cfg = ws.pr, ws.cfg
    if phase == "gate":
        ws.f("out").mkdir(exist_ok=True)
        write_text(
            ws.f("out", "POSTING-PLAN.md"),
            "# Posting plan\n\nEvery write to the pull request, in order. DRY RUN lines were not sent.\n\n",
        )
        why = pr.get("skip_reason")
        if not why:
            return "no skip rule applies"
        ws.state["skip"] = why
        # With nothing to review but what a gate read, the gates' results are the review (MAV-546), a failed one first.
        # Code a path filter leaves out is named next to them, and fails the status when they all passed (MAV-533).
        is_code_left_out = why.startswith("`path_filters` leaves code unreviewed")
        gates = sorted(
            filter(
                None,
                (pr.get("lockfile"), pr.get("workflows")) if why == NOTHING_TO_REVIEW or is_code_left_out else (),
            ),
            key=lambda gate: not gate["problems"],
        )
        body = (
            f"{MARK_WALK}\n{WALK_HEADER}\n\n> "
            + "\n>\n> ".join(
                [f"**{gate['status'].partition('.')[0]}.** {gate['text']}" for gate in gates]
                + ([] if gates and not is_code_left_out else [f"**Review skipped:** {escape_markup(why)}."])
            )
            + "\n"
            + "".join(
                f"\n**Not reviewed, so the merge stays blocked:** `{x['path']}`: {x['why']}.\n"
                for x in pr.get("not_reviewed") or []
            )
        )
        write_text(ws.f("out", "skip.md"), body)
        if cfg.get("review_status") and pr.get("number") and "no new commits" not in why:
            if not pr.get("walkthrough_comment_id"):
                emit(
                    ws,
                    "skip-comment",
                    method="POST",
                    path=repo_api_path(ws, "/issues/{}/comments".format(pr["number"])),
                    payload={"body": body},
                    why="say why the review was skipped",
                )
            # An earlier skip or gate result is replaced, so it never contradicts the status. A comment with a state
            # block anywhere holds a review, which stays, since the next run reads that state (MAV-546). Not RE_STATE,
            # which takes only the block at the end: a review edited after it would be overwritten and its state lost,
            # while a stale skip result left in place costs only its text (MAV-525).
            elif not re.search(
                r"<!-- bere:state:[A-Za-z0-9+/=]+ -->", read_text(ws.f("context", "walkthrough-body.md"))
            ):
                emit(
                    ws,
                    "walkthrough",
                    method="PATCH",
                    path=repo_api_path(ws, "/issues/comments/{}".format(pr["walkthrough_comment_id"])),
                    payload={"body": body},
                    why="replace the result of an earlier skipped run",
                )
        # `bere` is a required check: a run that is not an opt-out still has to put it on the head commit, or the PR
        # stays blocked (MAV-338). A draft, an ignore and "no new commits" keep posting nothing. Code a path filter
        # leaves out fails it, which also replaces an earlier run's success on the same head: no status would keep it.
        if (why == NOTHING_TO_REVIEW or is_code_left_out) and cfg.get("commit_status") and pr.get("head_sha"):
            emit(
                ws,
                "status-final",
                method="POST",
                path=repo_api_path(ws, "/statuses/{}".format(pr["head_sha"])),
                payload={
                    # A file that couldn't be read blocks whatever the gates say (MAV-534).
                    "state": "success"
                    if why == NOTHING_TO_REVIEW and not pr.get("not_reviewed") and not (gates and gates[0]["problems"])
                    else "failure",
                    "context": cfg["status_context"],
                    "description": (
                        "Not reviewed: {}".format(", ".join(x["path"] for x in pr["not_reviewed"]))
                        if pr.get("not_reviewed")
                        else gates[0]["status"]
                        if gates and (gates[0]["problems"] or not is_code_left_out)
                        else "Review skipped: " + why
                    )[:140],
                },
                why="commit status: failure (a file could not be read)"
                if pr.get("not_reviewed")
                else "commit status: the gates"
                if gates and (gates[0]["problems"] or not is_code_left_out)
                else "commit status: success (nothing to review)"
                if why == NOTHING_TO_REVIEW
                else "commit status: failure (code left unreviewed)",
            )
        return "review skipped: " + why
    if ws.posting() and cfg.get("abort_on_close"):
        out = gh(
            ["pr", "view", str(pr["number"]), "--repo", pr["repo"], "--json", "state", "--jq", ".state"], ok_fail=True
        )
        if out and out.strip().upper() in ("CLOSED", "MERGED"):
            ws.state["aborted"] = f"the pull request was {out.strip().lower()} during the review"
            return "aborted: {}; nothing more is posted".format(ws.state["aborted"])
    return "the pull request is still open" if ws.posting() else "not checked (dry run)"


def s_18_1(ws):
    if not ws.cfg.get("commit_status"):
        return "commit status is switched off"
    if not ws.pr.get("head_sha"):
        return "no head SHA known, so no status can be set"
    emit(
        ws,
        "status-pending",
        method="POST",
        path=repo_api_path(ws, "/statuses/{}".format(ws.pr["head_sha"])),
        payload={"state": "pending", "context": ws.cfg["status_context"], "description": "Bere is reviewing"},
        why="commit status: pending",
    )
    return f"pending status {mode_word(ws)}"


def s_18_2(ws):
    pr, facts = ws.pr, ws.pr["facts"]
    if pr.get("walkthrough_comment_id"):
        ws.state["walk_id"] = pr["walkthrough_comment_id"]
        return "the walkthrough comment already exists (id {}): it is kept until the new one is ready".format(
            pr["walkthrough_comment_id"]
        )
    body = (
        f"{MARK_WALK}\n{WALK_HEADER}\n\n> **Review in progress.** Bere is reading the change; come back "
        f"in a few minutes.\n\nCommit range: `{pr['range']}` · files selected: {facts['files']:d} · "
        f"changed lines: {facts['changed_lines']:d}\n"
    )
    write_text(ws.f("out", "placeholder.md"), body)
    resp = emit(
        ws,
        "placeholder-comment",
        method="POST",
        path=repo_api_path(ws, f"/issues/{pr.get('number') or '<n>'}/comments"),
        payload={"body": body},
        why="in-progress comment",
    )
    if isinstance(resp, dict) and resp.get("id"):
        ws.state["walk_id"] = resp["id"]
    return f"in-progress comment {mode_word(ws)}"


def s_18_5(ws):
    if not ws.cfg.get("high_level_summary"):
        write_text(ws.f("out", "summary-block.md"), "")
        return "the summary in the description is switched off"
    txt = read_text(ws.f("artefacts", "pr-summary.md")).strip()
    write_text(ws.f("out", "summary-block.md"), ("## Summary\n\n" + escape_markup(txt) + "\n") if txt else "")
    return f"summary block of {words(txt)} words" + (
        ", also shown in the walkthrough" if ws.cfg.get("high_level_summary_in_walkthrough") else ""
    )


def s_18_4(ws):
    block = read_text(ws.f("out", "summary-block.md")).strip()
    if not block:
        write_text(ws.f("out", "summary-wrapped.md"), "")
        return "no summary block to wrap"
    write_text(ws.f("out", "summary-wrapped.md"), f"{MARK_SUM_A}\n{block}\n{MARK_SUM_B}")
    return "summary wrapped in hidden markers, so a later run replaces only this block"


def s_18_3(ws):
    wrapped, body = read_text(ws.f("out", "summary-wrapped.md")), ws.pr.get("body") or ""
    if not wrapped:
        return "nothing to place"
    ph = ws.cfg.get("high_level_summary_placeholder") or ""
    # Only the block between the markers is Bere's: the author's own text stays as it is.
    if MARK_SUM_A in body and MARK_SUM_B in body:
        new = body[: body.index(MARK_SUM_A)] + wrapped + body[body.index(MARK_SUM_B) + len(MARK_SUM_B) :]
        how = "replaced the existing block"
    elif ph and ph in body:
        new, how = body.replace(ph, wrapped, 1), f"replaced the placeholder `{ph}`"
    else:
        new, how = (body.rstrip() + "\n\n" + wrapped + "\n").lstrip(), "appended to the description"
    write_text(ws.f("out", "description.md"), new)
    if new.strip() == body.strip():
        return "the description already holds this summary: no write"
    emit(
        ws,
        "description",
        method="PATCH",
        path=repo_api_path(ws, f"/pulls/{ws.pr.get('number') or '<n>'}"),
        payload={"body": new},
        why="summary in the PR description",
    )
    return f"{how}; {mode_word(ws)}"


def t_18_6(ws):
    ph, title = ws.cfg.get("auto_title_placeholder") or "", ws.pr.get("title") or ""
    if not ph or ph not in title:
        return []
    cons = (
        ("Instructions from the team: " + ws.cfg["auto_title_instructions"])
        if ws.cfg.get("auto_title_instructions")
        else ""
    )
    return [
        new_task(
            ws,
            tid="18.6-01",
            step="18.6",
            skills=["18-6-auto-title"],
            key="18.6",
            task="Write a title for the pull request.",
            inputs=[(str(ws.f("short-summary.md")), "what the change does")],
            outputs=[(str(ws.f("artefacts", "title.txt")), "one line, at most 72 characters")],
            done=["One line, at most 72 characters, no trailing full stop, no placeholder text."],
            constraints=cons,
        )
    ]


def v_18_6(ws, t):
    s = read_text(ws.f("artefacts", "title.txt")).strip()
    return [] if s and "\n" not in s and len(s) <= 80 else ["title.txt must be one line of at most 72 characters"]


def s_18_6_apply(ws):
    t = read_text(ws.f("artefacts", "title.txt")).strip()
    if not t:
        return "the title holds no placeholder: nothing to generate"
    emit(
        ws,
        "title",
        method="PATCH",
        path=repo_api_path(ws, f"/pulls/{ws.pr.get('number') or '<n>'}"),
        payload={"title": t},
        why="generated title",
    )
    return f"title `{t}` {mode_word(ws)}"


def guides_line(ws):
    g = read_json(ws.f("guides.json"), {}) or {}
    if g.get("status") != "ran":
        return f"not run ({g.get('reason') or 'no result'})" if g else ""
    c = g.get("counts") or {}
    inline = sum(
        1
        for f in read_json(ws.f("findings.json"), [])
        if f.get("source") == "guides" and f["id"] in set(read_json(ws.f("filtered.json"), {}).get("inline", []))
    )
    return (
        f"{c.get('must', 0):d} must · {c.get('prefer', 0):d} prefer · {c.get('review', 0):d} review "
        f"on the reviewed lines; {inline:d} posted inline, the rest are CI annotations; {len(g.get('kept') or [])} "
        "kept on purpose"
    )


def s_18_8(ws):
    cfg, art, out, on = ws.cfg, ws.f("artefacts"), [WALK_HEADER], []
    if ws.pr.get("full_review_because"):
        out.append("> **Full review:** {}.".format(escape_markup(ws.pr["full_review_because"])))
    walk = escape_markup(read_text(art / "walkthrough.md").strip() or read_text(ws.f("short-summary.md")).strip())
    if cfg.get("collapse_walkthrough"):
        out.append(f"<details>\n<summary>Walkthrough</summary>\n\n{walk}\n\n</details>")
    else:
        out.append("## Walkthrough\n\n" + walk)
    on.append("walkthrough")
    if cfg.get("high_level_summary_in_walkthrough") and read_text(art / "pr-summary.md").strip():
        out.append("## Summary\n\n" + escape_markup(read_text(art / "pr-summary.md").strip()))
        on.append("summary")
    if cfg.get("changed_files_summary") and read_text(art / "changes-table.md").strip():
        out.append("## Changes\n\n" + escape_markup(read_text(art / "changes-table.md").strip()))
        on.append("changes")
    dia = read_text(art / "diagrams.md").strip()
    if cfg.get("sequence_diagrams") and dia and dia != "NONE":
        out.append("## Sequence diagram\n\n" + escape_markup(dia))
        on.append("diagram")
    gl = guides_line(ws)
    if gl:
        out.append(f"## Becket guides check\n\n{escape_markup(gl)}. Run `pnpm lint:style` locally for the full list.")
        on.append("guides")
    eff = read_json(art / "effort.json")
    if cfg.get("estimate_code_review_effort") and eff:
        out.append(
            f"## Estimated review effort\n\n**{eff['score']:d} ({eff['label']})** · about {eff['minutes']:d} minutes"
        )
        on.append("effort")
    ia = read_text(art / "issue-assessment.md").strip()
    if cfg.get("assess_linked_issues") and ia:
        out.append("## Linked issue assessment\n\n" + escape_markup(ia))
        on.append("linked issues")
    labels = read_json(art / "labels.json")
    if cfg.get("suggested_labels") and isinstance(labels, list) and labels:
        out.append("## Suggested labels\n\n" + escape_markup(", ".join(f"`{label}`" for label in labels)))
        on.append("labels")
    revs = []
    if cfg.get("suggested_reviewers") and ws.pr.get("source") == "gh" and shutil.which("gh"):
        count = {}
        for f in active(ws)[:5]:
            cs = gh_api("GET", repo_api_path(ws, "/commits?path={}&per_page=10".format(f["path"])), ok_fail=True) or []
            for c in cs if isinstance(cs, list) else []:
                lg = (c.get("author") or {}).get("login")
                if lg and lg != ws.pr.get("author") and not lg.endswith("[bot]"):
                    count[lg] = count.get(lg, 0) + 1
        revs = [k for k, _v in sorted(count.items(), key=lambda x: -x[1])[:2]]
    write_json(ws.f("out", "reviewers.json"), revs)
    if revs:
        out.append("## Suggested reviewers\n\n" + ", ".join("@" + r for r in revs))
        on.append("reviewers")
    write_text(ws.f("out", "walkthrough-sections.md"), "\n\n".join(out) + "\n")
    return "sections: " + ", ".join(on)


def s_18_9(ws):
    res = read_json(ws.f("checks.json"), [])
    if not res:
        write_text(ws.f("out", "walkthrough-checks.md"), "")
        return "no pre-merge check ran: no section"

    def cell(s):
        return escape_markup(str(s).replace("|", "\\|").replace("\n", " "))

    bad = [r for r in res if r["verdict"] != "pass"]
    good = [r for r in res if r["verdict"] == "pass"]
    out = ["## Pre-merge checks", ""]
    if bad:
        ne, nw = (
            sum(1 for r in bad if r["verdict"] == "fail" and r["mode"] == "error"),
            sum(1 for r in bad if r["verdict"] == "fail" and r["mode"] == "warning"),
        )
        out.append(
            f"**Failed or inconclusive** ({ne:d} error, {nw:d} warning, "
            f"{sum(1 for r in bad if r['verdict'] == 'inconclusive')} inconclusive)\n"
        )
        out.append("| Check | Mode | Status | Explanation | Resolution |\n|---|---|---|---|---|")
        out += [
            "| {} | {} | {} | {} | {} |".format(
                cell(r["name"]),
                r["mode"],
                "Failed" if r["verdict"] == "fail" else "Inconclusive",
                cell(r["explanation"]),
                cell(r.get("resolution", "")),
            )
            for r in bad
        ]
    if good:
        out.append(
            (
                "\n<details>\n<summary>Passed checks ({})</summary>\n\n"
                "| Check | Explanation |\n|---|---|\n{}\n\n</details>"
            ).format(len(good), "\n".join("| {} | {} |".format(cell(r["name"]), cell(r["explanation"])) for r in good))
        )
    write_text(ws.f("out", "walkthrough-checks.md"), "\n".join(out) + "\n")
    return f"{len(res)} checks shown: {len(bad)} failed or inconclusive, {len(good)} passed"


def s_18_10(ws):
    ft, lines = ws.cfg.get("finishing_touches", {}), []
    if (ft.get("unit_tests") or {}).get("enabled"):
        lines.append("- [ ] <!-- bere:action:unit_tests --> Generate unit tests for this pull request")
    write_text(
        ws.f("out", "walkthrough-actions.md"),
        ("## Finishing touches\n\nTick a box, then run the review again.\n\n" + "\n".join(lines) + "\n")
        if lines
        else "",
    )
    req = ws.pr.get("requested_actions") or []
    return f"{len(lines)} action checkboxes{('; ticked on the pull request: ' + ', '.join(req)) if req else ''}"


def s_18_11(ws):
    prior, fs = ws.state.get("prior") or {}, read_json(ws.f("findings.json"), [])
    flt = read_json(ws.f("filtered.json"), {"inline": []})
    posted = set(flt.get("inline", [])) | set(flt.get("outside", []))
    prints = sorted(set((prior.get("fingerprints") or []) + [f["fingerprint"] for f in fs if f["id"] in posted]))[-400:]
    # Bere's record of the threads it found fixed or justified, each with the author's newest reply when it did (0
    # for a fix pushed with no reply). A later run takes it as settling the thread until the author writes again, so
    # Bere's own resolve, or its reaction on a laptop, is told apart from the author's (MAV-522, MAV-524). This run's
    # verdicts replace the earlier ones.
    settled = dict(prior.get("settled") if isinstance(prior.get("settled"), dict) else {})
    for t in (read_json(ws.f("followup", "summary.json"), {}) or {}).get("threads", []):
        settled.pop(t.get("thread_id"), None)
        if t.get("verdict") in ("addressed", "justified"):
            settled[t["thread_id"]] = t.get("settle_id") or 0
    triage, hunks = read_json(ws.f("triage.json"), {}), ws.hunks()
    # The review calls each hunk went into, and whether each one came back and passed its checks.
    calls = {}
    for bt in read_json(ws.f("batches.json"), []):
        for item in bt["items"]:
            calls.setdefault((item["fid"], item["idx"]), []).append(
                (ws.state.get("tasks", {}).get("14.5-" + bt["bid"]) or {}).get("status") == "done"
            )
    # style-check keep: built once, not for every hunk below
    split = {
        (fid, part["idx"])
        for fid, parts in read_json(ws.f("formatted.json"), {}).items()
        for part in parts
        if part.get("part")
    }
    # Covered is what step 13.2 approved, and what step 14.5 read whole. Work it was meant for isn't enough: step 14.4
    # leaves out a hunk with no line on the new side (a deleted file), and sends one it splits without its removed
    # lines. A skipped file (too large, or a repeat of another) stays out too, and a follow-up reads nothing. What is
    # left out here, the next review takes up again (MAV-528).
    covered = {
        (f["path"], h.get("hash"))
        for f in ws.files()
        if f["fid"] in triage and not f["skip"]
        for h in hunks[f["fid"]]
        if h.get("hash")
        and (
            triage[f["fid"]].get("verdict") == "APPROVED"
            or (
                all(calls.get((f["fid"], h["idx"])) or [False]) and not (h["removed"] and (f["fid"], h["idx"]) in split)
            )
        )
    }
    st = {
        "v": 1,
        # Which files a review reads: intake re-reads the whole PR after a review that chose them another way.
        "selection": "MAV-533",
        "head_sha": ws.pr.get("head_sha", ""),
        "merge_base": ws.pr.get("merge_base", ""),
        # The commit the review rules were read at. A follow-up applies none, so the last review's stands.
        "rules_base": prior.get("rules_base") if ws.pr.get("mode") == "followup" else ws.pr.get("rules_base", ""),
        "reviewed": ((prior.get("reviewed") or []) + [ws.pr.get("head_sha", "")])[-50:],
        "fingerprints": prints,
        "settled": settled,
        # What a follow-up can't weigh again, since it runs no model check and reviews no code: the failed error-mode
        # checks, and the findings meant to go inline, so a follow-up can tell one whose comment never posted (MAV-523).
        # A follow-up on a record that doesn't name its failed checks can't name them either. One on a walkthrough with
        # no record, which a skipped run left, has none to miss. A record anywhere in it counts, even one set aside.
        **(
            {}
            if ws.pr.get("mode") == "followup"
            and "failed_checks" not in prior
            and (
                not ws.pr.get("walkthrough_comment_id")
                or "<!-- bere:state:" in read_text(ws.f("context", "walkthrough-body.md"))
            )
            else {"failed_checks": read_json(ws.f("enforcement.json"), {}).get("error_checks") or []}
        ),
        "inline": prior.get("inline") or []
        if ws.pr.get("mode") == "followup"
        else [
            {
                "fingerprint": f["fingerprint"],
                "title": f.get("title", ""),
                "path": f.get("path", ""),
                "severity": f["severity"],
                "security": f.get("type") == "security",
                "risk": bool(f.get("risk_file")),
            }
            for f in fs
            if f["id"] in flt.get("inline", []) and f.get("source") != "guides" and f.get("severity") in SEVERITIES
        ],
        # The commit where a review last read something. A run that passes on it names it, not itself.
        "read_at": ws.pr.get("already_reviewed")
        or (prior.get("read_at") if ws.pr.get("mode") == "followup" else "")
        or ws.pr.get("head_sha", ""),
        # A file is listed only when every hunk of it was covered, by this review or one before: one left out here is
        # reviewed whole next time. One with no hunk has nothing to read, and is listed so that a later run can tell it
        # from a new one.
        "ledger": {
            f["path"]: [unit["hash"] for unit in f["hunks"] or [f]]
            for f in read_json(ws.f("files-all.json"), [])
            if all(
                unit.get("seen")
                or (f["path"], unit.get("hash")) in covered
                or (not f["hunks"] and unit.get("hash") and ws.pr.get("mode") != "followup")
                for unit in f["hunks"] or [f]
            )
        },
        "at": time.strftime("%Y-%m-%dT%H:%M:%S"),
        # Tells this run's record from another workspace's with the same contents: send settles by the record its
        # own replaced only when the published one is this run's.
        "run": os.urandom(8).hex(),
    }
    write_text(
        ws.f("out", "walkthrough-state.md"),
        "<!-- bere:state:{} -->".format(base64.b64encode(json.dumps(st).encode("utf-8")).decode("ascii")),
    )
    write_json(ws.f("last-run.json"), st)
    return (
        f"state block written: head {(st['head_sha'] or '?')[:10]}, {len(st['reviewed'])} reviewed commits, "
        f"{len(prints)} finding fingerprints, {len(st['ledger'])} files covered whole"
    )


# style-check keep: two callers (18.7, 18.7:state) that have to give the ledger up by the same rule
def fit_state(ws, body):
    # GitHub refuses a comment over 65,536 characters, and with it the whole state. Bytes, which are never fewer. A
    # ledger cut short would read as complete, so it goes as a whole, and the next review is a full one (MAV-528).
    if len(body.encode("utf-8")) <= 65536 or not RE_STATE.search(body):
        return body
    write_json(ws.f("last-run.json"), dict(read_json(ws.f("last-run.json"), {}), ledger=None))
    write_text(
        ws.f("out", "walkthrough-state.md"),
        "<!-- bere:state:{} -->".format(
            base64.b64encode(json.dumps(read_json(ws.f("last-run.json"))).encode("utf-8")).decode("ascii")
        ),
    )
    return RE_STATE.sub(lambda m: read_text(ws.f("out", "walkthrough-state.md")) + "\n", body)


def inline_list(ws):
    flt, fs = read_json(ws.f("filtered.json"), {}), {f["id"]: f for f in read_json(ws.f("findings.json"), [])}
    return flt, fs, [fs[i] for i in flt.get("inline", [])]


def s_18_13(ws):
    _flt, _fs, inline = inline_list(ws)
    anchors = {}
    for f in inline:
        a = {"path": f["path"], "line": f["end"], "side": "RIGHT"}
        if f["start"] < f["end"]:
            a["start_line"], a["start_side"] = f["start"], "RIGHT"
        anchors[f["id"]] = a
    write_json(ws.f("out", "anchors.json"), {"commit_id": ws.pr.get("head_sha", ""), "anchors": anchors})
    return (
        f"{len(anchors)} comments anchored to new-file lines on the RIGHT "
        f"side, {sum(1 for a in anchors.values() if 'start_line' in a):d}"
        " of them multi-line"
    )


def s_18_14(ws):
    _flt, fs, inline = inline_list(ws)
    for f in fs.values():
        if f.get("dropped"):
            continue
        out = [
            f.get("header") or "_{}_ | _{}_".format(TYPE_LABEL[f["type"]], f["severity"].capitalize()),
            "",
            "**{}**".format(f["title"]),
            "",
            f["comment"],
        ]
        if f.get("note"):
            out += ["", "> " + f["note"]]
        if f.get("also_in"):
            out += ["", "The same issue also appears at: " + ", ".join(f"`{x}`" for x in f["also_in"][:8]) + "."]
        out = [escape_markup("\n".join(out))]
        if f.get("analysis"):
            ch = ["<details>", "<summary>Analysis chain</summary>", ""]
            for i, a in enumerate(f["analysis"], 1):
                ch += [
                    f"Script executed (round {i:d}):",
                    "",
                    fenced("shell", a["script"]),
                    "",
                    fenced("text", a["output"]),
                    "",
                ]
            if f.get("evidence"):
                ch += [escape_markup("Verdict: {}. {}".format(f.get("verified", ""), f["evidence"])), ""]
            out += [""] + ch + ["</details>"]
        if f.get("fix_block"):
            out += ["", f["fix_block"]]
        out += [
            "",
            "<details>",
            "<summary>Prompt for coding agents</summary>",
            "",
            escape_markup(f.get("agent_prompt") or agent_prompt(f)),
            "",
            "</details>",
            "",
            MARK_FIND % f["fingerprint"],
            MARK_VERSION % VERSION,
        ]
        write_text(ws.f("out", "comments", f["id"] + ".md"), "\n".join(out) + "\n")
    return (
        f"{len(inline)} inline comment bodies laid out: header, title, explanation, analysis chain, "
        "fix, agent prompt, marker"
    )


def s_18_15(ws):
    flt, fs, inline = inline_list(ws)
    out = [f"**Actionable comments posted: {flt.get('actionable', 0):d}**"]

    def block(title, ids, *, full=False):
        if not ids:
            return
        out.append(f"\n<details>\n<summary>{title} ({len(ids)})</summary>\n")
        for i in ids:
            f = fs[i]
            if full:
                out.append(
                    escape_markup(
                        f"**`{f['path']}` lines {f['start']:d}-{f['end']:d} — {f['title']}** "
                        f"({TYPE_LABEL[f['type']]}, {f['severity']})\n\n{f['comment']}\n"
                    )
                )
            else:
                out.append(escape_markup(f"- `{f['path']}:{f['start']:d}` {f['title']} ({f['severity']})"))
        out.append("\n</details>")

    block("Nitpick comments", flt.get("nitpicks", []))
    block("Outside diff range comments", flt.get("outside", []), full=True)
    block("Duplicate comments", flt.get("duplicates", []))
    block("Additional comments not posted", flt.get("not_posted", []))
    todo = inline + [fs[i] for i in flt.get("outside", [])]
    if todo:
        out.append(
            "\n<details>\n<summary>Prompt for all review comments, for a coding agent</summary>\n\n"
            "Verify each finding against the current code and fix only those that are still valid.\n\n"
            + "\n".join(
                escape_markup(f"{n:d}. {f.get('agent_prompt') or agent_prompt(f)}") for n, f in enumerate(todo, 1)
            )
            + "\n\n</details>"
        )
    write_text(ws.f("out", "review-body.md"), "\n".join(out) + "\n")
    return (
        f"review body: {flt.get('actionable', 0):d} actionable; lists for {len(flt.get('nitpicks', []))} "
        f"nitpicks, {len(flt.get('outside', []))} outside the diff, {len(flt.get('duplicates', []))} "
        f"duplicates, {len(flt.get('not_posted', []))} not posted"
    )


# Safe to run twice: a reply or a resolve that went through is recorded and never sent again.
# style-check keep: two callers (19.3, send); inlined, send would pass 130 lines
def do_followup(ws, *, answered=(), unread=(), moved=()):
    acts = (read_json(ws.f("out", "followup.json"), {}) or {}).get("actions", [])
    if acts:
        require_poster(ws)
    done = read_json(ws.f("out", "followup.response.json"), {}) or {}
    ok = bad = 0
    for a in acts:
        st = done.get(a["thread_id"], {})
        if (
            st.get("replied")
            and (st.get("resolved") or not a.get("resolve"))
            and (st.get("reacted") or not a.get("reaction"))
        ):
            continue  # already done by an earlier send
        if a["thread_id"] in moved:
            # The author wrote again after the reply this verdict weighed: neither a reply nor a resolve may answer
            # what nobody assessed, so the thread waits for the next review.
            print(
                f"NOTE    thread {a['thread_id']} changed since intake or couldn't be read again, so it waits for the "
                "next review"
            )
            continue
        if not st.get("replied") and a["thread_id"] in answered:
            # Another run answered this thread after this review's intake, or may have where its replies couldn't be
            # read: a second reply would repeat it.
            print(f"NOTE    thread {a['thread_id']} may have been answered since intake, so it gets no second reply")
            continue
        if not st.get("replied") and a.get("body"):
            r = gh_api(
                "POST",
                "repos/{}/pulls/{}/comments/{}/replies".format(ws.pr["repo"], ws.pr["number"], a["comment_id"]),
                payload={"body": a["body"]},
                ok_fail=True,
            )
            st["replied"] = r is not None
        elif not a.get("body"):
            st["replied"] = True  # a reaction alone: there is no reply to send
        # A retry after a failed reaction waits for a complete read too: the author may have written on the unread
        # page.
        if a.get("reaction") and st.get("replied") and not st.get("reacted") and a["thread_id"] not in unread:
            st["reacted"] = (
                gh_api(
                    "POST",
                    "repos/{}/pulls/comments/{}/reactions".format(ws.pr["repo"], a["reaction_to"]),
                    payload={"content": a["reaction"]},
                    ok_fail=True,
                )
                is not None
            )
        if a.get("resolve") and st.get("replied") and not st.get("resolved") and a["thread_id"] in unread:
            # A retry after a failed resolve, on a thread whose replies can't be read to the start: the author may
            # have written again on the unread page, so the thread stays open for a person (MAV-523).
            print(f"NOTE    thread {a['thread_id']}'s replies couldn't all be read, so it is left open for a person")
        elif a.get("resolve") and st.get("replied") and not st.get("resolved"):
            out = gh(
                [
                    "api",
                    "graphql",
                    "-f",
                    "query=mutation($id:ID!){resolveReviewThread(input:{threadId:$id}){thread{isResolved}}}",
                    "-f",
                    "id={}".format(a["thread_id"]),
                ],
                ok_fail=True,
            )
            try:
                r = json.loads(out) if out else None
            except Exception:
                r = None
            st["resolved"] = bool(r) and not r.get("errors")
        done[a["thread_id"]] = st
        # The reply answers the thread even when resolving fails: GitHub lets the Actions token reply but not
        # resolve without write access to the contents, which send doesn't get. A person resolves it then.
        if st.get("replied") and a.get("resolve") and not st.get("resolved") and a["thread_id"] not in unread:
            print(f"NOTE    replied to thread {a['thread_id']} but could not resolve it; it stays open for a person")
        good = bool(st.get("replied")) and (bool(st.get("reacted")) or not a.get("reaction"))
        ok += good
        bad += not good
    write_json(ws.f("out", "followup.response.json"), done)
    return ok, bad


def s_19_3(ws):
    fu = ws.cfg.get("follow_up") or {}
    res = read_json(ws.f("followup", "candidates.json"), {}) or {}
    verdicts = {}
    for p in sorted(ws.f("followup").glob("verdicts-*.json")) if ws.f("followup").exists() else []:
        for x in (read_json(p) or {}).get("threads", []):
            if isinstance(x, dict):
                verdicts[x.get("id")] = x
    acts, lessons, n = [], [], {"addressed": 0, "justified": 0, "not_addressed": 0, "unclear": 0}
    for c in res.get("candidates", []):
        v = verdicts.get(c["id"]) or {}
        vd = v.get("verdict") if v.get("verdict") in n else "unclear"  # no verdict, no action
        n[vd] += 1
        # The blind-spot check below reads the whole text: a qualification in its last words must not be cut first.
        evidence_full = " ".join(str(v.get("evidence") or "").split())
        more_full = " ".join(str(v.get("follow_up") or "").split()) if vd == "addressed" else ""
        c["verdict"], c["evidence"] = vd, evidence_full[:300]
        more = more_full[:240]
        # Only a point the code shown proves is said on the thread. A doubt, or a note that something is not in the
        # input (Bere's own blind spot, not a defect), is kept for the team to review as a lesson.
        blind_spot = re.search(
            r"not (?:in|shown in|part of) (?:this|my|the) (?:input|diff|hunk)"
            r"|\b(?:I|Bere) (?:can ?not|can't|could not|couldn't) (?:see|verify)"
            r"|\bunverified (?:here|from this input)"
            r"|\b(?:is|are|stays|remains?|left|was|were) (?:unverified|unseen)\b",
            more_full + " " + evidence_full,
            re.I,
        )
        sure = v.get("confidence") == "certain" and not blind_spot
        held = {"addressed": more, "not_addressed": c["evidence"] if c.get("reply_id") else ""}.get(vd, "")
        held = "" if sure else held
        if held:
            lessons.append(
                {
                    "thread": c["thread_id"],
                    "comment_id": c["comment_id"],
                    "path": c["path"],
                    "title": c["title"],
                    "held_back": held,
                    "verdict": vd,
                }
            )
            more = ""
        # The author already said what they changed, so agreeing is a reaction, not a reply that retells it. A reply
        # only says what the author hasn't: what a fix still misses, or why an argument doesn't hold. Silence on an
        # open thread nobody answered, as GitHub shows it open.
        body, reaction = {
            "addressed": (f"🐝 One more thing: {more}", "+1") if more else (None, "rocket"),
            "justified": (None, "+1"),
            "not_addressed": (f"🐝 This still applies: {c['evidence']}", None)
            if c.get("reply_id") and sure
            else (None, None),
        }.get(vd, (None, None))
        # An author who answered always gets an answer (MAV-361): a reasoned "Invalid" that Bere can neither confirm
        # nor counter used to leave the thread silent and the PR blocked with nobody told why. The reply says what
        # Bere couldn't check, and its open marker lets the author's next reply be weighed.
        if c.get("reply_id") and not body and not reaction:
            body = "🐝 I can't settle this from what I can see: {} A maintainer can decide and resolve it.".format(
                c["evidence"] or "the code shown doesn't decide it either way."
            )
        # Sometimes (a third of the threads, picked by the thread id so a rerun picks the same) a confirmed thread
        # the author answered gets a short friendly reply too. GitHub reactions have no 🫰 💛 🧡, so the emoji go in the
        # text.
        # `resolve` below reads `body` before this, so a thanks never keeps a thread open.
        resolves = bool(fu.get("resolve", False)) and vd in ("addressed", "justified") and bool(c.get("reply_id"))
        nice = ""
        pick = zlib.crc32(str(c["thread_id"]).encode())
        # Never on not_addressed: the thanks carries the final marker, which would end the thread's follow-up
        # and drop the finding from the merge gate while the code still has it.
        if fu.get("thanks", True) and not body and c.get("reply_id") and vd != "not_addressed" and pick % 3 == 0:
            says = (
                ("🫰 Thanks, noted.", "👀 Noted, I'll keep an eye on it.")
                if held
                else ("💛 Fair point, thanks for explaining.", "👍 Makes sense, thanks.")
                if vd == "justified"
                else ("🚀 Nice, that fixes it.", "🧡 Thanks, that does it.", "🎉 Looks good now.")
                if vd == "addressed"
                else ()
            )
            nice = says[pick // 3 % len(says)] if says else ""
        if (body or reaction or nice) and c.get("comment_id"):
            acts.append(
                {
                    "thread_id": c["thread_id"],
                    "comment_id": c["comment_id"],
                    "path": c["path"],
                    "title": c["title"],
                    # Resolved only when Bere confirms with nothing left to say and the author replied: a fix pushed
                    # with no word, or a thread still carrying a reply of Bere's, stays open.
                    "resolve": resolves and not body,
                    # The author's newest reply this verdict weighed: send acts only while it is still the newest.
                    "settle_id": c.get("settle_id") or 0,
                }
                # A reply isn't the last word: the open marker names the reply it answered, so the author's next one
                # is weighed.
                | (
                    {"body": f"{escape_markup(body)}\n\n<!-- bere:followup-open:{c.get('reply_id') or 0} -->"}
                    if body
                    else {}
                )
                | ({"body": f"{nice}\n\n<!-- bere:followup -->"} if nice else {})
                # With no reply from the author, the reaction goes on Bere's own comment.
                | ({"reaction": reaction, "reaction_to": c.get("reply_id") or c["comment_id"]} if reaction else {})
            )
    write_json(ws.f("followup", "lessons.json"), lessons)
    write_json(ws.f("out", "followup.json"), {"actions": acts})
    live = ws.posting() and not ws.state.get("aborted")
    if acts:
        with open(ws.f("out", "POSTING-PLAN.md"), "a", encoding="utf-8") as fh:
            for a in acts:
                fh.write(
                    "- {} {} on the earlier comment on `{}` ({}){} — payload: `out/followup.json`\n".format(
                        "SENT" if live else "DRY RUN",
                        " and ".join(
                            ([f"react {a['reaction']}"] if a.get("reaction") else [])
                            + (["reply"] if a.get("body") else [])
                        ),
                        a["path"],
                        a["title"],
                        " and resolve its thread" if a["resolve"] else "",
                    )
                )
        if live:
            # The author may have written while the verdicts were weighed: the direct post checks the threads as they
            # stand, as send does. A thread missing from the list, or a list that can't be read, waits.
            # style-check keep: read on every pass of the comment loop below, built once
            logins = set(ws.cfg.get("post_as") or []) | set(ws.cfg.get("ci_post_as") or [])
            # Bere's record as published now, read as send reads it: another run may have settled a thread since
            # intake (MAV-524). This run's own record isn't published until 18.7. Unreadable comments leave no thread
            # to check, so every action waits.
            # style-check keep: read once; None (unreadable) and [] (no comment) mean different things
            comments = gh_api(
                "GET",
                "repos/{}/issues/{}/comments".format(ws.pr["repo"], ws.pr["number"]),
                ok_fail=True,
                paginate=True,
            )
            published = ws.state.get("prior") or {}
            for x in comments or []:
                m = (
                    RE_STATE.search(x.get("body") or "")
                    if (x.get("user") or {}).get("login") in logins and MARK_WALK in (x.get("body") or "")
                    else None
                )
                if m:
                    try:
                        published = json.loads(base64.b64decode(m.group(1)).decode("utf-8"))
                    except Exception:
                        published = {}
            # style-check keep: read three times below
            now = (
                fetch_threads(
                    ws.pr["repo"],
                    ws.pr["number"],
                    logins=logins,
                    pr_author=ws.pr.get("author", ""),
                    trusted=set(fu.get("trusted_associations") or []),
                    settled={
                        k: v
                        for k, v in (
                            published["settled"]
                            if isinstance(published, dict) and isinstance(published.get("settled"), dict)
                            else {}
                        ).items()
                        if type(v) is int
                    },
                )
                if comments is not None
                else None
            ) or []
            # style-check keep: read once per action in the set below; built once instead of a scan of every thread
            newest = {t["thread_id"]: (t.get("reply_ids") or [0])[-1] or 0 for t in now}
            # style-check keep: read by do_followup and on every pass of the candidate loop below
            moved = {a["thread_id"] for a in acts if newest.get(a["thread_id"]) != a["settle_id"]}
            # style-check keep: read by do_followup and on every pass of the candidate loop below
            unread = {t["thread_id"] for t in now if not t["history_read"]}
            do_followup(
                ws,
                answered={t["thread_id"] for t in now if t["answered"] or not t["history_read"]},
                unread=unread,
                moved=moved,
            )
            # Nobody weighed the author's newer reply on a thread that waits, or the replies of one that can no longer
            # be read to the start: the hidden state and the merge gate read it as unclear, so its block stands until
            # the next review instead of passing on the older verdict.
            for c in res.get("candidates", []):
                if (c["thread_id"] in moved or c["thread_id"] in unread) and c["verdict"] in ("addressed", "justified"):
                    n[c["verdict"]] -= 1
                    n["unclear"] += 1
                    c["verdict"] = "unclear"
    # Written after the direct post, which can turn a verdict into unclear.
    write_json(
        ws.f("followup", "summary.json"),
        {
            "open_before": res.get("open", 0),
            "addressed": n["addressed"],
            "justified": n["justified"],
            "not_addressed": n["not_addressed"],
            "unclear": n["unclear"],
            "unchanged": len(res.get("unchanged", [])),
            "threads": res.get("candidates", []),
        },
    )
    if not res.get("open"):
        return "no earlier comment to follow up"
    return (
        f"{n['addressed']:d} earlier comments addressed{' (and resolved)' if fu.get('resolve', False) else ''}, "
        f"{n['justified']:d} justified by the author, "
        f"{n['not_addressed']:d} not addressed, {n['unclear']:d} unclear, {len(res.get('unchanged', []))} "
        f"on unchanged code{('; ' + mode_word(ws)) if acts else ''}"
    )


def followup_line(ws):
    s = read_json(ws.f("followup", "summary.json"))
    if not s or not s.get("open_before"):
        return ""
    return (
        f"{s['addressed']:d} addressed"
        f"{' and resolved' if (ws.cfg.get('follow_up') or {}).get('resolve', False) else ''}"
        f" · {s.get('justified', 0):d} justified · {s['not_addressed']:d} not addressed · {s['unclear']:d} unclear"
        f" · {s['unchanged']:d} on unchanged code, still open"
    )


def usage_totals(ws):
    tiers, tin, tout = {}, 0, 0
    for r in ws.state.get("log", []):
        if r["executor"] == "model":
            k = "{} {}".format(r["model"], r["effort"])
            tiers[k] = tiers.get(k, 0) + 1
            tin += r["in"]
            tout += r["out"]
    return tiers, tin, tout


def s_18_16(ws):
    if not ws.cfg.get("review_status"):
        write_text(ws.f("out", "review-details.md"), "")
        return "review details are switched off"
    files, pr, cfg = ws.files(), ws.pr, ws.cfg

    def grp(pred):
        return [f["path"] for f in files if pred(f)]

    sel = grp(lambda f: not f["skip"])
    ign = grp(lambda f: f["skip"] and "filter" in f["skip"] or f["skip"] and "included paths" in f["skip"])
    nor = grp(lambda f: f["skip"] in ("no reviewable changes", "binary file"))
    sim = grp(lambda f: f["skip"] and f["skip"].startswith("similar"))
    big = grp(lambda f: f["skip"] and f["skip"].startswith("diff too large"))
    tri = read_json(ws.f("triage.json"), {})
    appr = [v["path"] for v in tri.values() if v["verdict"] == "APPROVED"]
    vp = read_json(ws.f("verify-plan.json"), {"selected": [], "reason": ""})
    tiers, tin, tout = usage_totals(ws)

    def lst(title, xs):
        return "\n**{} ({})**\n\n{}\n".format(title, len(xs), "\n".join(f"- `{x}`" for x in xs[:60])) if xs else ""

    out = [
        f"- Reviewer: Bere {VERSION} (becket-reviewer, from crkit 1.6.0)",
        ("- Becket guides check: " + guides_line(ws)) if guides_line(ws) else "",
        "- Configuration: {} · review profile: {} · routing profile: {} (size {})".format(
            cfg.get("_source"), cfg.get("profile"), ws.profile(), pr["facts"]["size"]
        ),
        "- Commit range: `{}`{}".format(pr["range"], " (incremental)" if pr.get("incremental") else ""),
        "- Context used: {} · learnings: {}".format(
            ", ".join(pr.get("rules_sources") or []) or "no guideline files",
            "yes" if read_text(ws.f("context", "learnings.md")).strip() else "none",
        ),
        (
            f"- Verification: {len(vp['selected'])} findings checked against "
            f"the repository{(' (' + vp['reason'] + ')') if vp.get('reason') else ''}"
        ),
        ("- Earlier comments of this reviewer: " + followup_line(ws)) if followup_line(ws) else "",
        (
            f"- Model calls: {', '.join(f'{n:d} × {k}' for k, n in sorted(tiers.items())) or 'none'} · "
            f"about {tin:d} tokens in, {tout:d} out (estimated from file sizes)"
        ),
        lst("Files selected for processing", sel),
        lst("Files ignored due to path filters", ign),
        lst("Files with no reviewable changes", nor),
        lst("Files approved at triage, not reviewed in depth", appr),
        lst("Files skipped as similar to previous changes", sim),
        lst("Files skipped because the diff is too large", big),
    ]
    write_text(
        ws.f("out", "review-details.md"),
        "<details>\n<summary>Review details</summary>\n\n{}\n</details>\n".format(
            escape_markup(re.sub(r"\n{3,}", "\n\n", "\n".join(out)))
        ),
    )
    return (
        f"audit section: {len(sel)} selected, {len(ign)} ignored, {len(appr)} approved at triage, {len(sim)} "
        f"similar, {len(big)} too large"
    )


def s_18_17(ws):
    flt, enf, pr, cfg = read_json(ws.f("filtered.json"), {}), read_json(ws.f("enforcement.json"), {}), ws.pr, ws.cfg
    at = cfg.get("request_changes_at") if cfg.get("request_changes_at") in SEVERITIES else "major"
    fs = {f["id"]: f for f in read_json(ws.f("findings.json"), [])}
    # style-check keep: built once, not for every thread in the list below
    done = {
        t.get("thread_id")
        for t in (read_json(ws.f("followup", "summary.json"), {}) or {}).get("threads", [])
        if t.get("verdict") in ("addressed", "justified")
    }
    # What is open: this review's findings, and Bere's earlier threads that are not resolved, not answered for
    # good, and not judged fixed or justified in this run. The merge risk reads all of it; only what a thread can
    # settle blocks, so not findings outside the diff. The guides checker's levels aren't severities.
    # An earlier thread can sit on a file this run narrowed away, so risk comes from the whole PR. A file the filters
    # skipped counts too: a risk path says what the file is, not whether Bere reviewed it.
    # style-check keep: read once, then tested and scanned; a workspace from before files-all.json has only files.json
    whole_pr = read_json(ws.f("files-all.json"), None)
    risky = (
        {f["path"] for f in ws.files() if f.get("risk")}
        if whole_pr is None
        else {f["path"] for f in whole_pr if risk_of(f, cfg)}
    )
    open_items = [
        {
            "title": fs[i].get("title", ""),
            "path": fs[i].get("path", ""),
            "severity": fs[i].get("severity", "none"),
            "security": fs[i].get("type") == "security",
            "risk": bool(fs[i].get("risk_file")),
            "url": "",
            "blocks": i in flt.get("inline", []),
        }
        for i in flt.get("inline", []) + flt.get("outside", [])
        if i in fs and fs[i].get("source") != "guides" and fs[i].get("severity", "none") in SEVERITIES
    ] + [
        {
            "title": thread_title(t["body"]),
            "path": t.get("path", ""),
            "severity": m.group(2).lower(),
            "security": m.group(1).lower() == "security",
            "risk": t.get("path") in risky,
            "url": "https://github.com/{}/pull/{}#discussion_r{}".format(
                pr.get("repo"), pr.get("number"), t.get("comment_id")
            ),
            "blocks": True,
            "thread_id": t.get("thread_id"),
            # Why a thread that looks done on GitHub still counts (MAV-522, MAV-523).
            "note": "resolved by `{}`{}, which doesn't settle it".format(
                t["resolved_by"], ", the pull request's author" if t["resolved_by"] == pr.get("author") else ""
            )
            if t.get("resolved_by")
            else "resolved by an account GitHub doesn't name, which doesn't settle it"
            if t.get("resolved_by") == ""
            else "its replies couldn't be read to the start, so whether it was answered can't be told"
            if not t.get("history_read", True)
            else "",
        }
        for t in read_json(ws.f("context", "review-threads.json"), [])
        if not t["resolved"] and not t.get("answered") and t.get("thread_id") not in done
        for m in [re.search(r"_([^_]+)_ \| _([A-Za-z]+)_", t.get("body") or "")]
        if m and m.group(2).lower() in SEVERITIES
    ]
    # A finding the last review recorded that no comment of Bere's carries: its review and the fallback failed. A
    # follow-up reviews no code, so it stays open as found (MAV-523).
    # style-check keep: built once, not for every recorded finding below
    published = {c.get("fingerprint") for c in read_json(ws.f("context", "threads.json"), [])}
    open_items += [
        dict(x, url="", blocks=True)
        for x in ((ws.state.get("prior") or {}).get("inline") or [] if pr.get("mode") == "followup" else [])
        if isinstance(x, dict) and x.get("severity") in SEVERITIES and x.get("fingerprint") not in published
    ]
    # Whatever rates the merge risk High blocks at any threshold: a security finding, or a major one in a risk file.
    blocking = [
        x
        for x in open_items
        if x["blocks"]
        and (
            x["security"]
            or (x["risk"] and x["severity"] == "major")
            or SEVERITIES.index(x["severity"]) <= SEVERITIES.index(at)
        )
    ]
    # Merge risk, from facts alone: High for a critical or security finding, or a major one in a risk file;
    # Moderate for any other major one or a failed error check; Low otherwise. It rates only what can block, so a
    # High always blocks: findings outside the diff have no thread to track a fix, so they're named, not rated.
    drivers = [
        x
        for x in open_items
        if x["blocks"] and (SEVERITIES.index(x["severity"]) <= SEVERITIES.index("major") or x["security"])
    ]
    # style-check keep: tested for emptiness, then listed; inlined, the scan would run twice
    unrated = [
        x
        for x in open_items
        if not x["blocks"] and (SEVERITIES.index(x["severity"]) <= SEVERITIES.index("major") or x["security"])
    ]
    errs = enf.get("error_failures") or []
    # style-check keep: three uses in one sentence below; the unrated ones are named on their own line
    lesser = len(open_items) - len(unrated)
    level = (
        "🔴 High"
        if any(x["severity"] == "critical" or x["security"] or x["risk"] for x in drivers)
        else "🟡 Moderate"
        if drivers or errs or pr.get("not_reviewed")
        else "🟢 Low"
    )
    # Each file group the PR touches, and whether a file of it is CI, scripts or Python tooling: the buckets the
    # second-opinion yield is counted in, as `lessons --coderabbit` records them in the ledger.
    groups = {}
    for f in ws.files() if whole_pr is None else whole_pr:
        groups[file_group(f["path"])] = groups.get(file_group(f["path"]), False) or any(
            gmatch(pat, f["path"]) for pat in cfg.get("second_opinion_paths", DEFAULTS["second_opinion_paths"]) or []
        )
    yc = dict(DEFAULTS["second_opinion_yield"], **(cfg.get("second_opinion_yield") or {}))
    # A second opinion where Bere's own can't settle it: CodeRabbit reviews only when asked (MAV-287).
    # style-check keep: tested, then weighed by the yield below
    due = [
        key
        for key, holds in (
            ("high", level == "🔴 High"),
            (
                "inconclusive_major",
                any(
                    fs[i].get("verified") == "inconclusive"
                    and SEVERITIES.index(fs[i].get("severity", "none")) <= SEVERITIES.index("major")
                    for i in flt.get("inline", []) + flt.get("outside", [])
                    if i in fs and fs[i].get("severity", "none") in SEVERITIES
                ),
            ),
            (
                "unclear_blocking",
                {
                    t.get("thread_id")
                    for t in (read_json(ws.f("followup", "summary.json"), {}) or {}).get("threads", [])
                    if t.get("verdict") == "unclear"
                }
                & {x.get("thread_id") for x in blocking if x.get("thread_id")},
            ),
            ("tooling", any(groups.values())),
            # D2 (MAV-392): these ask on their own, even when no other reason holds, and the yield never skips them.
            # An open security finding outside the diff leaves the merge risk below High, so `high` misses it.
            ("security", any(x["security"] for x in open_items)),
            (
                "always_path",
                any(
                    gmatch(pat, f["path"])
                    for f in (ws.files() if whole_pr is None else whole_pr)
                    for pat in yc.get("always_paths") or []
                ),
            ),
        )
        # A local diff has no PR to comment on, and without a head SHA the ask can't be marked to send once.
        if key in (cfg.get("second_opinion", DEFAULTS["second_opinion"]) or [])
        and holds
        and pr.get("number")
        and re.fullmatch(r"[0-9a-f]{40}", pr.get("head_sha") or "")
    ]
    # The yield (MAV-392): CodeRabbit's quota goes where it still finds what Bere misses. For each reason due and
    # each file group it covers (`tooling` covers only the groups with tooling files), the ledger's last `window`
    # reviews asked for that reason there are counted, with the valid CodeRabbit findings in that group that no
    # Bere finding overlapped. A reason is skipped only when every group it covers has a full window and nothing
    # missed, and even then a PR number divisible by `sample` asks, to notice drift. High risk, a security finding
    # and a file under `always_paths` always ask. The ledger holds numbers and titles only, and no title is read.
    window, sample = int(yc.get("window") or 0), int(yc.get("sample") or 0)
    ledger = []
    for line in read_text(ws.f("context", "coderabbit-ledger.jsonl")).splitlines():
        try:
            rec = json.loads(line)
        except ValueError:
            continue
        if isinstance(rec, dict):
            ledger.append(rec)
    always = (
        "the merge risk is High"
        if level == "🔴 High"
        else "a security finding is open"
        if any(x["security"] for x in open_items)
        else next(
            (
                f"`{pat}` is never skipped"
                for pat in yc.get("always_paths") or []
                if any(gmatch(pat, f["path"]) for f in (ws.files() if whole_pr is None else whole_pr))
            ),
            "",
        )
    )
    second, yields = [], []
    for key in due:
        counts = []
        for g in sorted(gr for gr, tooling in groups.items() if key != "tooling" or tooling):
            asked = sorted(
                (
                    r
                    for r in ledger
                    if r.get("kind") == "review"
                    and r.get("asked")
                    and key in (r.get("reasons") or [])
                    and g in (r.get("groups") or {})
                    and (key != "tooling" or r["groups"][g])
                ),
                # The latest reviews by when CodeRabbit reviewed (a row from before `reviewed_at` existed falls back to
                # its merge time); the PR number only breaks ties.
                key=lambda r: (str(r.get("reviewed_at") or r.get("merged_at") or ""), r.get("pr") or 0),
            )[-window:]
            # style-check keep: built once, not for every ledger line in the count below
            prs = {r.get("pr") for r in asked}
            counts.append(
                {
                    "group": g,
                    "reviews": len(asked),
                    "missed": sum(
                        1
                        for x in ledger
                        if x.get("kind") == "finding"
                        and x.get("pr") in prs
                        and x.get("group") == g
                        and str(x.get("outcome", "")).startswith("valid")
                        and not x.get("bere_overlap")
                    ),
                }
            )
        # The yield weighs new asks only: an ask already made on this head stays pending until CodeRabbit answers,
        # with no second ask, no label taken off and no skip recorded.
        if pr.get("head_sha") in (pr.get("second_opinion_asked") or []):
            decision, why = "ask", "already asked on this head; the yield weighs only new asks"
        elif always or key == "high" or window <= 0 or not counts:
            decision, why = "ask", f"always asked: {always or 'no yield rule applies'}"
        elif any(c["reviews"] < window or c["missed"] for c in counts):
            decision, why = (
                "ask",
                "; ".join(
                    f"only {c['reviews']:d} of the {window:d} reviews needed for `{c['group']}` files are recorded"
                    if c["reviews"] < window
                    else f"CodeRabbit found {c['missed']:d} that Bere missed in the last {window:d} such reviews of "
                    f"`{c['group']}` files (yield {c['missed'] / window:.1f})"
                    for c in counts
                    if c["reviews"] < window or c["missed"]
                ),
            )
        elif sample > 0 and int(pr["number"]) % sample == 0:
            decision, why = (
                "sample",
                f"nothing missed in the last {window:d} such reviews of "
                + ", ".join(f"`{c['group']}`" for c in counts)
                + f" files, but 1 PR in {sample:d} asks anyway, to notice drift",
            )
        else:
            decision, why = (
                "skip",
                f"CodeRabbit found nothing Bere missed in the last {window:d} such reviews of "
                + ", ".join(f"`{c['group']}`" for c in counts)
                + " files (yield 0.0)",
            )
        if decision != "skip":
            second.append(SECOND_OPINION_WHY[key])
        yields.append({"reason": key, "decision": decision, "why": why, "groups": counts})
    # CodeRabbit ignores commands posted by bots, so Bere adds a label that `.coderabbit.yaml` lists instead (MAV-334).
    # Adding a label that is already on starts nothing, so an old one comes off first. The one rule: the label stays
    # only while Bere waits on a review for this head, and goes once CodeRabbit has reviewed after the latest ask
    # or no second opinion is due, so later pushes don't start more reviews.
    label = cfg.get("second_opinion_label", DEFAULTS["second_opinion_label"])
    if (
        pr.get("number")
        and label in (pr.get("labels") or [])
        and not (
            second
            and pr.get("head_sha") in (pr.get("second_opinion_asked") or [])
            and not (pr.get("second_opinion_at") and pr.get("coderabbit_review_at", "") > pr["second_opinion_at"])
        )
    ):
        emit(
            ws,
            "second-opinion-unlabel",
            method="DELETE",
            path=repo_api_path(ws, "/issues/{}/labels/{}".format(pr.get("number"), urllib.parse.quote(label, safe=""))),
            payload=None,
            why="take the second-opinion label off the pull request",
        )
    # The note is a comment nobody edits, so once a later head needs no second opinion it says what is no longer
    # true; a line in front says which commit it covers and sends the reader to the walkthrough, which is current.
    note = pr.get("second_opinion_note")
    if (
        note
        and not second
        and pr.get("head_sha")
        and note["head"] != pr["head_sha"]
        and not note["body"].startswith("Outdated:")
    ):
        emit(
            ws,
            "second-opinion-outdated",
            method="PATCH",
            path=repo_api_path(ws, "/issues/comments/{}".format(note["id"])),
            payload={
                "body": "Outdated: covers `{}`. The latest review of `{}` is in the walkthrough.\n\n{}".format(
                    note["head"][:10], pr["head_sha"][:10], note["body"]
                )
            },
            why="mark the earlier second-opinion note outdated",
        )
    # The note marks the head as asked, and a later intake never asks that head again, so it goes out only once the
    # label is on: a failed label write leaves no note (emit returns False only for a live write that failed).
    if (
        second
        and pr.get("head_sha") not in (pr.get("second_opinion_asked") or [])
        and emit(
            ws,
            "second-opinion-label",
            method="POST",
            path=repo_api_path(ws, "/issues/{}/labels".format(pr.get("number"))),
            payload={"labels": [label]},
            why="ask CodeRabbit for a second opinion",
        )
        is not False
    ):
        emit(
            ws,
            "second-opinion",
            method="POST",
            path=repo_api_path(ws, "/issues/{}/comments".format(pr.get("number"))),
            payload={
                "body": "🐝 Bere asked CodeRabbit for a second opinion on `{}`: {}.\n\n"
                "<!-- bere:second-opinion:{} -->".format(pr["head_sha"][:10], "; ".join(second), pr["head_sha"])
            },
            why="note the second-opinion ask for this commit",
        )
    write_json(
        ws.f("out", "merge-risk.json"),
        {
            "level": level,
            "covers": pr.get("head_sha", ""),
            "drivers": drivers,
            "failed_checks": errs,
            "not_reviewed": pr.get("not_reviewed") or [],
            "second_opinion": second,
            "second_opinion_yield": yields,
        },
    )
    write_text(
        ws.f("out", "merge-risk.md"),
        # Everything between the markers, so a follow-up run replaces all of it for the new head.
        "<!-- bere:risk -->\n**Merge risk:** {} · covers `{}`\n\n{}{}{}{}{}{}{}\n<!-- bere:risk-end -->\n".format(
            level,
            (pr.get("head_sha") or "head")[:10],
            "Open: {}. Fixing or justifying these lowers it.".format(
                escape_markup(
                    "; ".join(
                        [
                            "{} (`{}`, {})".format(
                                f"[{x['title']}]({x['url']})" if x["url"] else x["title"], x["path"], x["severity"]
                            )
                            for x in drivers
                        ]
                        + [f"the {e} check failed" for e in errs]
                    )
                )
            )
            if drivers or errs
            else "Nothing at major or above is open, and no error check failed."
            + (f" {lesser:d} lesser finding{'s stay' if lesser != 1 else ' stays'} open." if lesser else ""),
            # Here, and not only in the list of files: a follow-up run rewrites this block alone.
            "".join(
                f"\n\n**Not reviewed, so the merge stays blocked:** `{x['path']}`: {x['why']}."
                for x in pr.get("not_reviewed") or []
            ),
            "".join(
                "\n\nStill open: [{}]({}): {}.".format(x["title"], x["url"], x["note"])
                for x in open_items
                if x.get("note")
            ),
            "\n\nOutside the diff, unrated: {}.".format(
                escape_markup("; ".join("{} (`{}`, {})".format(x["title"], x["path"], x["severity"]) for x in unrated))
            )
            if unrated
            else "",
            "\n\n🐝 Asked CodeRabbit for a second opinion by labelling the PR `{}`: {}.".format(
                label,
                escape_markup(
                    "; ".join(
                        "{} ({})".format(SECOND_OPINION_WHY[y["reason"]], y["why"])
                        for y in yields
                        if y["decision"] != "skip"
                    )
                ),
            )
            if second
            else "",
            # The hidden marks let `lessons --coderabbit` count the reviews the yield saved.
            "".join(
                "\n\n🐝 No second opinion for: {}. {}.{}".format(
                    SECOND_OPINION_WHY[y["reason"]],
                    escape_markup(y["why"][0].upper() + y["why"][1:]),
                    "".join(f"<!-- bere:second-opinion-skip:{y['reason']}:{c['group']} -->" for c in y["groups"]),
                )
                for y in yields
                if y["decision"] == "skip"
            ),
            # A review saved on an earlier head stays saved: the marks the walkthrough already holds are kept,
            # hidden, so `lessons --coderabbit` still counts them after this run replaces the visible block.
            "".join(
                sorted(
                    set(
                        re.findall(
                            r"<!-- bere:second-opinion-skip:[a-z_]+:[a-z]+ -->",
                            read_text(ws.f("context", "walkthrough-body.md")),
                        )
                    )
                    - {
                        f"<!-- bere:second-opinion-skip:{y['reason']}:{c['group']} -->"
                        for y in yields
                        if y["decision"] == "skip"
                        for c in y["groups"]
                    }
                )
            ),
        ),
    )
    rcw = bool(cfg.get("request_changes_workflow"))
    # Threads that couldn't all be read can't show that a block is gone, and unread reviews can't show none stands.
    unread = not pr.get("threads_complete", True) or not pr.get("reviews_complete", True)
    standing = read_json(ws.f("context", "bere-blocks.json"), [])
    event, why = "COMMENT", "default: a plain comment review"
    if rcw and (blocking or enf.get("blocking") or pr.get("not_reviewed")):
        event, why = (
            "REQUEST_CHANGES",
            f"{len(blocking):d} findings at {at} or above are open, an error check failed, or a file was not reviewed",
        )
    elif rcw:
        why = f"nothing at {at} or above is open" + ("; Bere's earlier threads couldn't all be read" if unread else "")
    if event == "REQUEST_CHANGES" and pr.get("viewer") and pr.get("viewer") == pr.get("author"):
        event, why = "COMMENT", "GitHub does not let an author request changes on their own pull request"
    write_json(
        ws.f("out", "review-event.json"),
        {
            "event": event,
            "why": why,
            "at": at,
            "blocking": blocking,
            "unread": unread and (bool(standing) or not pr.get("reviews_complete", True)),
        },
    )
    # A plain comment doesn't replace a "changes requested", so once nothing blocks Bere dismisses its own, one per
    # login, rather than approving with comments still open. Only staged here: step 18.21 sends it, after the
    # walkthrough that records the verdicts it rests on, as send does.
    if rcw and not blocking and not enf.get("blocking") and not pr.get("not_reviewed") and not unread:
        for r in standing:
            write_json(
                ws.f("out", f"dismissal-{r['id']}.json"),
                {
                    "method": "PUT",
                    "path": repo_api_path(ws, "/pulls/{}/reviews/{}/dismissals".format(pr.get("number"), r["id"])),
                    "payload": {
                        "message": f"🐝 Nothing at {at} or above is left open, so this no longer blocks.",
                        "event": "DISMISS",
                    },
                },
            )
        if standing:
            why += f"; {len(standing):d} earlier changes-requested reviews are dismissed at step 18.21"
    return f"{event} — {why}"


def s_18_18(ws):
    pr, res = (
        ws.pr,
        {
            "reviews_block_merge": "unknown",
            "status_is_required": "unknown",
            "threads_must_be_resolved": "unknown",
            "note": "branch protection and rulesets were not read",
        },
    )
    if pr.get("source") == "gh" and shutil.which("gh") and pr.get("base"):
        # Rulesets are readable without admin rights, unlike classic branch protection; a repo can use either.
        rules = gh_api("GET", repo_api_path(ws, "/rules/branches/{}".format(pr["base"])), ok_fail=True)
        bp = gh_api("GET", repo_api_path(ws, "/branches/{}/protection".format(pr["base"])), ok_fail=True)
        # Every ruleset that applies returns its own rules, so a type can come back more than once: each counts.
        rule_list = [r for r in (rules if isinstance(rules, list) else []) if isinstance(r, dict)]
        if isinstance(rules, list) or bp is not None:
            # A pull-request rule makes a changes-requested review block until its author approves, whatever the
            # number of approvals it requires.
            found = {
                "reviews_block_merge": any(r.get("type") == "pull_request" for r in rule_list)
                or bool((bp or {}).get("required_pull_request_reviews")),
                "status_is_required": ws.cfg["status_context"]
                in [
                    c.get("context")
                    for r in rule_list
                    if r.get("type") == "required_status_checks"
                    for c in (r.get("parameters") or {}).get("required_status_checks", [])
                ]
                + (((bp or {}).get("required_status_checks") or {}).get("contexts") or []),
                "threads_must_be_resolved": any(
                    (r.get("parameters") or {}).get("required_review_thread_resolution")
                    for r in rule_list
                    if r.get("type") == "pull_request"
                )
                or bool(((bp or {}).get("required_conversation_resolution") or {}).get("enabled")),
            }
            # Classic protection needs admin rights to read: unread, it may still require what the rulesets don't.
            res.update({k: v if v or bp is not None else "unknown" for k, v in found.items()})
            res["note"] = "read from the rulesets{} of `{}`".format(
                " and branch protection" if bp is not None else " (branch protection unreadable)", pr["base"]
            )
        else:
            res["note"] = "no ruleset or readable branch protection for `{}`".format(pr["base"])
    write_json(ws.f("out", "merge-effect.json"), res)
    return (
        "a changes-requested review blocks merging: {} · the `{}` status is a required check: {} · threads must be "
        "resolved: {}"
    ).format(
        res["reviews_block_merge"], ws.cfg["status_context"], res["status_is_required"], res["threads_must_be_resolved"]
    )


def s_18_7(ws):
    parts = [MARK_WALK, *filter(None, [read_text(ws.f("out", "merge-risk.md")).strip()])]
    for n in ("walkthrough-sections.md", "walkthrough-checks.md"):
        t = read_text(ws.f("out", n)).strip()
        if t:
            parts.append(t)
    flt = read_json(ws.f("filtered.json"), {})
    # No review will be posted, so the audit trail goes here. Duplicates alone are not worth a new review: they were
    # raised before.
    if (
        not (flt.get("inline") or flt.get("outside") or flt.get("not_posted"))
        and read_json(ws.f("out", "review-event.json"), {"event": "COMMENT"})["event"] == "COMMENT"
    ):
        parts.append("No issues were found in the reviewed changes.")
        d = read_text(ws.f("out", "review-details.md")).strip()
        if d:
            parts.append(d)
    ev = read_json(ws.f("out", "review-event.json"), {}) or {}
    if ws.cfg.get("request_changes_workflow") and ev.get("blocking"):
        parts.append(
            "<!-- bere:block -->\n🐝 **Blocks the merge until fixed or justified** ({} or above): {}\n"
            "<!-- bere:block-end -->".format(
                ev.get("at"),
                escape_markup("; ".join("{} (`{}`)".format(b["title"], b["path"]) for b in ev["blocking"][:6])),
            )
        )
    # Last before the footer and the state, after every line that copies PR text: intake reads ticked boxes only
    # from here (MAV-525).
    parts.extend(filter(None, [read_text(ws.f("out", "walkthrough-actions.md")).strip()]))
    parts.append(
        f"<sub>Bere {VERSION} \u00b7 becket-reviewer. Disagree with a comment? Reply on it, or add a line to "
        "`.cursor/skills/becket-reviewer/learnings.md` so the next review knows.</sub>"
    )
    parts.append(read_text(ws.f("out", "walkthrough-state.md")).strip())
    body = fit_state(ws, "\n\n".join(parts) + "\n")
    write_text(ws.f("out", "walkthrough.md"), body)
    wid = ws.state.get("walk_id")
    if wid:
        emit(
            ws,
            "walkthrough",
            method="PATCH",
            path=repo_api_path(ws, f"/issues/comments/{wid}"),
            payload={"body": body},
            why="walkthrough comment, edited in place",
        )
        return f"the existing comment {wid} is overwritten in place; {mode_word(ws)}"
    emit(
        ws,
        "walkthrough",
        method="POST",
        path=repo_api_path(ws, f"/issues/{ws.pr.get('number') or '<n>'}/comments"),
        payload={"body": body},
        why="walkthrough comment",
    )
    return f"walkthrough comment {mode_word(ws)}"


def s_18_7_state(ws):
    body, new_state = (
        read_text(ws.f("context", "walkthrough-body.md")),
        read_text(ws.f("out", "walkthrough-state.md")).strip(),
    )
    wid = ws.state.get("walk_id") or ws.pr.get("walkthrough_comment_id")
    if new_state and not wid:
        # The next run settles threads by this record, and the status passed on its verdicts waits for it, so a
        # follow-up with no walkthrough to update publishes one.
        emit(
            ws,
            "walkthrough",
            method="POST",
            path=repo_api_path(ws, "/issues/{}/comments".format(ws.pr["number"])),
            payload={"body": f"{MARK_WALK}\n\n🐝 Bere followed up on its earlier review threads.\n\n{new_state}\n"},
            why="walkthrough comment: none to update, so the record goes in a new one",
        )
        return "no walkthrough to update: a new one records the follow-up; " + mode_word(ws)
    if not body or not wid or not new_state:
        return "no walkthrough comment to update"
    # Only the block at the end: a state block higher up is PR text the walkthrough copied (MAV-525).
    nb = (
        RE_STATE.sub(lambda m: new_state + "\n", body)
        if RE_STATE.search(body)
        else body.rstrip() + "\n\n" + new_state + "\n"
    )
    # An earlier run's workflow gate result is where Bere puts it, right after the first marker: the same marker lower
    # down is text a walkthrough from before 0.47.0 copied from the PR.
    nb = re.sub(
        rf"\A{MARK_WALK}\s*<!-- bere:workflows -->.*?<!-- bere:workflows-end -->", MARK_WALK, nb, count=1, flags=re.S
    )
    # The merge risk is recomputed for this head: one left from an older commit would no longer be true.
    risk = read_text(ws.f("out", "merge-risk.md")).strip()
    # A walkthrough from before 0.4.0 has no risk markers: the risk goes in where 18.7 would have put it.
    if risk and "<!-- bere:risk -->" in nb:
        nb = re.sub(r"<!-- bere:risk -->.*?<!-- bere:risk-end -->", lambda m: risk, nb, flags=re.S)
    elif risk:
        nb = nb.replace(MARK_WALK, f"{MARK_WALK}\n\n{risk}", 1)
    # The checks table stays as the last review left it, so this head's gate result goes above it.
    if gate := ws.pr.get("workflows"):
        nb = nb.replace(
            MARK_WALK,
            f"{MARK_WALK}\n\n<!-- bere:workflows -->\n**{gate['status'].partition('.')[0]}.** {gate['text']}\n"
            "<!-- bere:workflows-end -->",
            1,
        )
    # The walkthrough keeps the text of the review that read the code, so it says that this head added nothing to it.
    if ws.pr.get("already_reviewed"):
        nb = re.sub(r"\n*<!-- bere:already -->.*?<!-- bere:already-end -->", "", nb, flags=re.S).replace(
            WALK_HEADER,
            "{}\n\n<!-- bere:already -->\n> **Already reviewed:** every change at `{}` was already reviewed at `{}`.\n"
            "<!-- bere:already-end -->".format(WALK_HEADER, ws.pr["head_sha"][:10], ws.pr["already_reviewed"][:10]),
            1,
        )
    # A follow-up can clear the last blocker: the notice from the earlier run would then be false.
    if not (read_json(ws.f("out", "review-event.json"), {}) or {}).get("blocking"):
        nb = re.sub(r"\n*<!-- bere:block -->.*?<!-- bere:block-end -->", "", nb, flags=re.S)
    nb = fit_state(ws, nb)
    emit(
        ws,
        "walkthrough",
        method="PATCH",
        path=repo_api_path(ws, f"/issues/comments/{wid}"),
        payload={"body": nb},
        why="walkthrough comment: reviewed commit updated",
    )
    return "the walkthrough keeps its text and now records the new head as reviewed; " + mode_word(ws)


def s_18_12(ws):
    flt, _fs, inline = inline_list(ws)
    event = read_json(ws.f("out", "review-event.json"), {"event": "COMMENT"})["event"]
    # Duplicates alone are not worth a new review: they were raised before.
    if not (flt.get("inline") or flt.get("outside") or flt.get("not_posted")) and event == "COMMENT":
        return "nothing to say inline: no review is created, the walkthrough carries the result"
    anchors = read_json(ws.f("out", "anchors.json"), {"anchors": {}})
    body = read_text(ws.f("out", "review-body.md")).strip()
    det = read_text(ws.f("out", "review-details.md")).strip()
    payload = {
        "commit_id": ws.pr.get("head_sha", ""),
        "event": event,
        "body": (body + ("\n\n" + det if det else "")).strip(),
        "comments": [
            dict(anchors["anchors"][f["id"]], body=read_text(ws.f("out", "comments", f["id"] + ".md"))) for f in inline
        ],
    }
    resp = emit(
        ws,
        "review",
        method="POST",
        path=repo_api_path(ws, f"/pulls/{ws.pr.get('number') or '<n>'}/reviews"),
        payload=payload,
        why="one review with every inline comment",
    )
    if resp is False:
        ws.state["review_failed"] = True
        return "the single review call was rejected: the fallback posts the comments one by one"
    return f"one review with {len(payload['comments'])} inline comments, event {payload['event']}; {mode_word(ws)}"


def s_18_19(ws):
    if not ws.state.get("review_failed"):
        return "not needed: the single review call was accepted" if ws.posting() else "not needed in a dry run"
    review = read_json(ws.f("out", "review.json"))["payload"]
    ok = bad = 0
    for i, c in enumerate(review["comments"]):
        r = emit(
            ws,
            f"fallback-comment-{i + 1:02d}",
            method="POST",
            path=repo_api_path(ws, "/pulls/{}/comments".format(ws.pr["number"])),
            payload=dict(c, commit_id=review["commit_id"]),
            why="fallback: one inline comment",
        )
        ok += r is not False
        bad += r is False
    emit(
        ws,
        "fallback-review-body",
        method="POST",
        path=repo_api_path(ws, "/pulls/{}/reviews".format(ws.pr["number"])),
        payload={"commit_id": review["commit_id"], "event": "COMMENT", "body": review["body"]},
        why="fallback: the review body on its own",
    )
    return f"fallback used: {ok:d} comments posted one by one, {bad:d} rejected and skipped"


def s_18_20(ws):
    cfg, done = ws.cfg, []
    labels = read_json(ws.f("artefacts", "labels.json"))
    if cfg.get("auto_apply_labels") and isinstance(labels, list) and labels:
        allowed = [x.get("label") for x in cfg.get("labeling_instructions", [])]
        # GitHub label names ignore case. A model that suggests the label that lifts the workflow gate never adds it.
        labels = [
            label for label in labels if (not allowed or label in allowed) and str(label).lower() != WORKFLOW_LABEL
        ]
        if labels:
            emit(
                ws,
                "apply-labels",
                method="POST",
                path=repo_api_path(ws, f"/issues/{ws.pr.get('number') or '<n>'}/labels"),
                payload={"labels": labels},
                why="apply suggested labels",
            )
            done.append("labels " + ", ".join(labels))
    revs = read_json(ws.f("out", "reviewers.json"), [])
    if cfg.get("auto_assign_reviewers") and revs:
        emit(
            ws,
            "request-reviewers",
            method="POST",
            path=repo_api_path(ws, f"/pulls/{ws.pr.get('number') or '<n>'}/requested_reviewers"),
            payload={"reviewers": revs},
            why="request suggested reviewers",
        )
        done.append("reviewers " + ", ".join(revs))
    return (
        ("; ".join(done) + "; " + mode_word(ws))
        if done
        else "auto-apply of labels and reviewers is off: nothing applied"
    )


def s_18_21(ws):
    # Posting directly, a thread Bere's record credited at intake, or one this run's verdict settled, is read again, as
    # send does: one whose replies no longer read to the start, or that the author wrote on since 19.3 read it, was
    # weighed by nobody (MAV-522, MAV-523).
    # style-check keep: built once, for every read of the threads below
    rests = (ws.pr.get("credited") or {}) | {
        t["thread_id"]: t.get("settle_id") or 0
        for t in (read_json(ws.f("followup", "summary.json"), {}) or {}).get("threads", [])
        if t.get("verdict") in ("addressed", "justified")
    }

    # style-check keep: the threads are read again before each write below, so a reply posted while Bere writes holds
    # the next one. Statuses have no compare-and-swap: this narrows the window and can't close it.
    def is_stale():
        return (
            ws.posting()
            and not ws.state.get("aborted")
            and bool(rests)
            and not rests.items()
            <= {
                (t["thread_id"], (t.get("reply_ids") or [0])[-1] or 0)
                for t in fetch_threads(
                    ws.pr["repo"],
                    ws.pr["number"],
                    logins=set(ws.cfg.get("post_as") or []) | set(ws.cfg.get("ci_post_as") or []),
                    pr_author=ws.pr.get("author", ""),
                    trusted=set((ws.cfg.get("follow_up") or {}).get("trusted_associations") or []),
                    # Only the reply ids and whether they read to the start count here, not what settles a thread.
                    settled={},
                )
                or []
                if t["history_read"]
            }
        )

    # Once a read finds a thread changed, later writes hold too: a held dismissal leaves a block the status can't pass.
    held, stale = [], False
    # Step 18.17 staged these. A dismissal lifts a block on this run's verdicts: it waits for the walkthrough that
    # records them, and for every credited thread to stand as credited. Held, a later run lifts the block.
    for p in sorted(ws.f("out").glob("dismissal-*.json")):
        if p.stem.endswith(".response"):
            continue
        stale = stale or is_stale()
        if stale or "error" in (read_json(ws.f("out", "walkthrough.response.json"), {}) or {}):
            held.append(p.stem)
            continue
        emit(ws, p.stem, **read_json(p), why="lift Bere's changes-requested review, once the walkthrough is out")
    if not ws.cfg.get("commit_status") or not ws.pr.get("head_sha"):
        return "commit status is switched off or no head SHA is known" + ("; held: " + ", ".join(held) if held else "")
    flt, enf = read_json(ws.f("filtered.json"), {}), read_json(ws.f("enforcement.json"), {})
    state, desc = (
        "success",
        "Every change was already reviewed at {}".format(ws.pr["already_reviewed"][:10])
        if ws.pr.get("already_reviewed")
        else f"Review completed: {flt.get('actionable', 0):d} actionable comments",
    )
    ev = read_json(ws.f("out", "review-event.json"), {}) or {}
    if ws.pr.get("not_reviewed"):
        state, desc = "failure", "Not reviewed: " + ", ".join(x["path"] for x in ws.pr["not_reviewed"])
    elif enf.get("blocking") or (enf.get("error_failures") and ws.cfg.get("fail_status_on_error_checks")):
        state, desc = "failure", "Pre-merge check failed: " + ", ".join(enf.get("error_failures", []))[:100]
    elif ws.cfg.get("request_changes_workflow") and ev.get("unread"):
        state, desc = "failure", "Bere's earlier threads or reviews couldn't be read, so a block may stand"
    elif ws.cfg.get("request_changes_workflow") and ev.get("blocking"):
        state, desc = (
            "failure",
            "{:d} finding{} at {} or above still open".format(
                len(ev["blocking"]), "" if len(ev["blocking"]) == 1 else "s", ev.get("at")
            ),
        )
    elif ws.state.get("review_failed") and ws.cfg.get("fail_commit_status"):
        state, desc = "failure", "The review could not be posted"
    elif ws.state.get("aborted"):
        state, desc = "success", "Review aborted: " + ws.state["aborted"][:80]
    elif "error" in (read_json(ws.f("out", "walkthrough.response.json"), {}) or {}):
        # The walkthrough carries the record that lets the next run see what this one settled: without it a pass on
        # this run's verdicts would be undone by the next run.
        state, desc = "failure", "The walkthrough could not be posted, so this review isn't recorded: run Bere again"
    elif stale or is_stale():
        state, desc = "failure", "A thread changed since Bere read it, so its verdict no longer stands: run Bere again"
    # Whatever else the review says, a failed gate fails the status, and a passed one is named in it.
    # A failed one last, so nothing is added to its reason.
    for gate in sorted(
        filter(None, (ws.pr.get("lockfile"), ws.pr.get("workflows"))), key=lambda gate: bool(gate["problems"])
    ):
        state, desc = ("failure", gate["status"]) if gate["problems"] else (state, f"{desc}. {gate['status']}")
    emit(
        ws,
        "status-final",
        method="POST",
        path=repo_api_path(ws, "/statuses/{}".format(ws.pr["head_sha"])),
        payload={"state": state, "context": ws.cfg["status_context"], "description": desc[:140]},
        why="commit status: " + state,
    )
    return f"final status {state} ({desc}); {mode_word(ws)}" + ("; held: " + ", ".join(held) if held else "")


def s_18_23(ws):
    flt, fs, inline = inline_list(ws)
    todo = inline + [fs[i] for i in flt.get("outside", [])]
    lines = [
        json.dumps(
            {
                "type": "finding",
                "id": f["id"],
                "fileName": f["path"],
                "startLine": f["start"],
                "endLine": f["end"],
                "issueType": f["type"],
                "severity": f["severity"],
                "title": f["title"],
                "comment": f["comment"],
                "suggestions": [f["fix"]["suggestion"]] if f.get("fix") and f["fix"].get("ok") else [],
                "codegenInstructions": f.get("agent_prompt", ""),
                "verified": f.get("verified", "not checked"),
            }
        )
        for f in todo
    ]
    lines.append(json.dumps({"type": "complete", "status": "review_completed", "finding_count": len(todo)}))
    write_text(ws.f("out", "findings.ndjson"), "\n".join(lines) + "\n")
    return (
        f"out/findings.ndjson written for the CLI and automation: {len(todo)} findings and a completion "
        "event; GitHub is the only platform posted to"
    )


def t_rules(ws):
    src = read_text(ws.f("context", "rules-src.md")).strip()
    if not src or estimate_tokens(src) <= ws.cfg["budgets"]["rules_inline_tokens"]:
        return []
    cache = HOME_DIR / "cache" / ("rules-{}.md".format(short_hash(read_text(ws.f("context", "rules-src.md")), 16)))
    if cache.exists():
        shutil.copy(cache, ws.f("context", "rules.md"))
        ws.log(
            "rules-digest",
            executor="script",
            model="-",
            effort="-",
            tokens_in=0,
            tokens_out=0,
            result="DONE",
            note="digest reused from the cache: guideline files unchanged",
        )
        return []
    model, effort = ws.setting("rules-digest")
    brief = (
        "\n".join(
            [
                "ROLE: Condense the team's guideline files into a rules digest for code review. No skill is needed.",
                f"SETTING: You are running on {model} at {effort} effort. {EFFORT_LINE[effort]}",
                "TASK: Rewrite the input as one line per rule. Keep every Must, Never, Prefer and Avoid rule that a",
                "      reviewer can check on a diff. Drop explanations, examples, history and anything about process.",
                "INPUTS (read only these):",
                "  - {} — the guideline files, concatenated".format(ws.f("context", "rules-src.md")),
                "OUTPUT:",
                "  - {} — at most 60 lines, each `- <rule> (<source file>)`".format(ws.f("context", "rules.md")),
                "DONE WHEN:",
                "  - At most 60 lines and 800 words.",
                "  - Every line is a rule a reviewer can check on a diff.",
                "TOOLS: read the input and write the output. Nothing else.",
                "RETURN: STATUS, OUTPUTS and a SUMMARY of 20 words or less.",
            ]
        )
        + "\n"
    )
    write_text(ws.f("briefs", "rules-digest.md"), brief)
    t = {
        "id": "rules-digest",
        "step": "rules-digest",
        "skills": [],
        "key": "rules-digest",
        "model": model,
        "effort": effort,
        "brief": str(ws.f("briefs", "rules-digest.md")),
        "outputs": [str(ws.f("context", "rules.md"))],
        "dispatched": 0,
        "fails": 0,
        "status": "pending",
        "args": None,
    }
    ws.state["tasks"]["rules-digest"] = t
    return [t]


def v_rules(ws, t):
    s = read_text(ws.f("context", "rules.md"))
    if not s.strip():
        return ["context/rules.md is missing or empty"]
    if words(s) > 950:
        return ["the digest is over 800 words"]
    c = HOME_DIR / "cache" / ("rules-{}.md".format(short_hash(read_text(ws.f("context", "rules-src.md")), 16)))
    c.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy(ws.f("context", "rules.md"), c)
    return []


def run_17_7(ws, args):
    if not args.name or not args.instructions:
        sys.exit("17.7 needs --name and --instructions (and optionally --mode warning|error).")
    sl = slug(args.name)
    t = new_task(
        ws,
        tid="17.7-" + sl,
        step="17.7",
        skills=["17-7-check-dry-run"],
        key="17.7",
        task="Dry run: evaluate one unsaved custom check against the pull request and report its verdict.",
        inputs=[
            (str(ws.f("pr.diff")), "the diff"),
            (str(ws.f("short-summary.md")), "what the change does, if it exists"),
        ],
        outputs=[(str(ws.f("checks", f"dryrun-{sl}.json")), "the verdict")],
        done=[
            "The file is JSON with name, mode, verdict (pass, fail or inconclusive), explanation and resolution.",
            "Nothing is saved to the config and nothing is posted.",
        ],
        constraints="Read-only. Do not run the build or the tests.",
        body="CHECK `{}` (mode {})\n{}".format(args.name, args.mode or "warning", args.instructions),
    )
    ws.save()
    print(
        json.dumps(
            {
                "state": "tasks",
                "tasks": [
                    {
                        "id": t["id"],
                        "skills": t["skills"],
                        "model": t["model"],
                        "effort": t["effort"],
                        "brief": t["brief"],
                    }
                ],
            },
            indent=1,
        )
    )


# The s_, t_ and v_ names (script, task builder, validator) carry the step id of steps/ and references/pipeline.md,
# so a reader can jump between the code and the step it implements.
SCRIPTS = {
    "18.22:gate": lambda ws: s_18_22(ws, "gate"),
    "18.22:abort": lambda ws: s_18_22(ws, "abort"),
    "18.1": s_18_1,
    "18.2": s_18_2,
    "13.3": s_13_3,
    "13.4": s_13_4,
    "13.2:pre": lambda ws: s_13_2(ws, "pre"),
    "13.2:parse": lambda ws: s_13_2(ws, "parse"),
    "14.1": s_14_1,
    "14.4": s_14_4,
    "14.3": s_14_3,
    "14.2": s_14_2,
    "17.1": s_17_1,
    "17.3": s_17_3,
    "14.6": s_14_6,
    "14.7": s_14_7,
    "15.1": s_15_1,
    "15.5:apply": s_15_5_apply,
    "15.6": s_15_6,
    "16.1": s_16_1,
    "16.2": s_16_2,
    "16.4": s_16_4,
    "16.5": s_16_5,
    "16.6": s_16_6,
    "16.7": s_16_7,
    "17.5": s_17_5,
    "17.6": s_17_6,
    "18.5": s_18_5,
    "18.4": s_18_4,
    "18.3": s_18_3,
    "18.6:apply": s_18_6_apply,
    "18.8": s_18_8,
    "18.9": s_18_9,
    "18.10": s_18_10,
    "18.11": s_18_11,
    "18.13": s_18_13,
    "18.14": s_18_14,
    "18.15": s_18_15,
    "18.16": s_18_16,
    "18.17": s_18_17,
    "18.18": s_18_18,
    "18.7": s_18_7,
    "18.12": s_18_12,
    "18.19": s_18_19,
    "18.20": s_18_20,
    "18.21": s_18_21,
    "18.23": s_18_23,
    "15.3": s_15_3,
    "15.4": s_15_4,
    "19.1": s_19_1,
    "19.3": s_19_3,
    "18.7:state": s_18_7_state,
    "20.1": s_20_1,
    "20.2": s_20_2,
    "20.3": s_20_3,
}
BUILDERS = {
    "13.1": t_13_1,
    "13.5": t_13_5,
    "13.7": t_13_7,
    "rules-digest": t_rules,
    "13.6": t_13_6,
    "14.5": t_14_5,
    "17.2": t_17_2,
    "17.4": t_17_4,
    "18.6": t_18_6,
    "15.2": t_15_2,
    "16.3": t_16_3,
    "19.2": t_19_2,
}
# style-check keep: one table per kind of step function, like SCRIPTS and BUILDERS
VALID = {
    "13.1": v_13_1,
    "13.5": v_13_5,
    "13.7": v_13_7,
    "rules-digest": v_rules,
    "13.6": v_13_6,
    "14.5": v_14_5,
    "17.2": v_checks,
    "17.4": v_checks,
    "17.7": v_checks,
    "18.6": v_18_6,
    "15.2": v_15_2,
    "16.3": v_16_3,
    "19.2": v_19_2,
}


# style-check keep: one caller (cmd_next), but inlined it would push the driver past 140 lines
def task_tokens(t):
    tin = estimate_tokens(read_text(t["brief"]))
    for p, _d in (t.get("args") or {}).get("inputs") or []:
        if Path(p).is_file() and str(p) != t["brief"]:
            tin += estimate_tokens(read_text(p))
    return tin, sum(estimate_tokens(read_text(p)) for p in t["outputs"])


# style-check keep: plan and every next write the same 00_STATE.md and usage log, so both write them here
def write_logs(ws):
    rows = [
        "# Usage log",
        "",
        "Token counts are estimates from file sizes (about 3.2 characters per token).",
        "",
        "| Step | Runs as | Model | Effort | Input | Output | Result | Note |",
        "|---|---|---|---|---|---|---|---|",
    ]
    for r in ws.state.get("log", []):
        rows.append(
            "| {} | {} | {} | {} | {} | {} | {} | {} |".format(
                r["step"],
                r["executor"],
                r["model"],
                r["effort"],
                r["in"] or "-",
                r["out"] or "-",
                r["result"],
                str(r["note"]).replace("|", "/")[:150],
            )
        )
    write_text(ws.f("usage-log.md"), "\n".join(rows) + "\n")
    pr, facts = ws.pr, ws.pr.get("facts", {})
    stg = ws.state["stage"]
    pend = [t for t in ws.state["tasks"].values() if t["status"] == "pending" and t["dispatched"]]
    st = (
        [
            "# Bere — state",
            "",
            "PR: #{} {} · range {} · size {} · routing profile {}".format(
                pr.get("number") or "-",
                pr.get("repo") or "(local diff)",
                pr.get("range"),
                facts.get("size"),
                facts.get("profile"),
            ),
            "Mode: {} · checkout: {}".format("posting" if ws.posting() else "dry run", pr.get("repo_dir") or "none"),
            f"Stage: {stages(ws)[stg]['name'] if stg < len(stages(ws)) else 'finished'}",
            (
                f"Steps done: {sum(ws.state['steps'].get(s, {}).get('status') in ('done', 'skipped') for s in STEPS)}"
                f" of {len(STEPS)}"
            ),
            "",
            "## Waiting on",
            "",
        ]
        + (["- {} ({}, {}) → {}".format(t["id"], t["model"], t["effort"], t["brief"]) for t in pend] or ["- nothing"])
        + ["", "## Next action", "", f"python3 -I {Path(__file__).resolve()} next --ws {ws.p}"]
    )
    write_text(ws.f("00_STATE.md"), "\n".join(st) + "\n")


# style-check keep: one caller (cmd_next), but inlined it would push the driver past 160 lines
def rewrite_retry(ws, t, *, fails):
    note = "RETRY: the last attempt failed these checks. Fix only them; keep everything else.\n" + "\n".join(
        "  - " + x for x in fails
    )
    if t.get("args"):
        a = t["args"]
        make_brief(
            ws,
            tid=t["id"],
            skills=a["skills"],
            model=t["model"],
            effort=t["effort"],
            task=a["task"],
            inputs=a["inputs"],
            outputs=a["outputs"],
            done=a["done"],
            constraints=a["constraints"],
            body=(a["body"] + "\n\n" if a["body"] else "") + note,
        )
    else:
        base = read_text(t["brief"]).split("\nRETRY:")[0].rstrip()
        base = re.sub(
            r"SETTING: You are running on \w+ at \w+ effort\. [^\n]*",
            "SETTING: You are running on {} at {} effort. {}".format(t["model"], t["effort"], EFFORT_LINE[t["effort"]]),
            base,
        )
        write_text(t["brief"], base + "\n" + note + "\n")


def finish(ws, state, *, extra=None, finished=False):
    write_logs(ws)
    ws.save()
    out = {"state": state}
    out.update(extra or {})
    print(json.dumps(out, indent=1))
    # CI's finish check (`next --finished`): the model can end its run with tasks still pending, and send must not
    # post half a review.
    if finished and state not in ("done", "skipped"):
        sys.exit(f"The model stopped before the review finished: next says {state}.")


# Kept outside the workspace, which the next run wipes: every finding, posted or dropped, with the reason, the
# verification verdict and the reviewer version.
# style-check keep: two callers (next, send), each of which inlined would pass 160 lines
def write_archive(ws):
    pr = ws.pr
    if not pr:
        return None
    flt = read_json(ws.f("filtered.json"), {}) or {}
    bucket = {i: k for k in ("inline", "outside", "duplicates", "not_posted") for i in flt.get(k, [])}
    fs = []
    for f in read_json(ws.f("findings.json"), []) or []:
        fs.append(
            {
                "id": f["id"],
                "path": f["path"],
                "start": f["start"],
                "end": f["end"],
                "type": f["type"],
                "severity": f["severity"],
                "title": f["title"],
                "comment": f["comment"][:1500],
                "fingerprint": f["fingerprint"],
                "bucket": "dropped" if f.get("dropped") else bucket.get(f["id"], "dropped"),
                "dropped_reason": f.get("dropped", ""),
                "verified": f.get("verified", "not checked"),
                "evidence": (f.get("evidence") or "")[:300],
                "speculative": bool(f.get("speculative")),
                "had_claim": bool(f.get("verify_claim")),
                "on_changed": f.get("on_changed"),
            }
        )
    fu = read_json(ws.f("followup", "summary.json"), {}) or {}
    tiers, tin, tout = usage_totals(ws)
    facts = pr.get("facts", {})
    rec = {
        "schema": 1,
        "version": VERSION,
        "repo": pr.get("repo") or "",
        "pr": pr.get("number") or 0,
        "head_sha": pr.get("head_sha") or "",
        "range": pr.get("range"),
        "incremental": bool(pr.get("incremental")),
        "mode": pr.get("mode") or "review",
        "size": facts.get("size"),
        "profile": facts.get("profile"),
        "files": facts.get("files"),
        "changed_lines": facts.get("changed_lines"),
        "finished_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "posted": bool(ws.state.get("sent")) or ws.posting(),
        "findings": fs,
        "followup": {k: fu.get(k) for k in ("open_before", "addressed", "not_addressed", "unclear", "unchanged")},
        "lessons": read_json(ws.f("followup", "lessons.json"), []) or [],
        "followup_threads": [
            {"title": t.get("title"), "path": t.get("path"), "verdict": t.get("verdict"), "evidence": t.get("evidence")}
            for t in fu.get("threads", [])
        ],
        "checks": read_json(ws.f("checks.json"), []) or [],
        "model_calls": tiers,
        "tokens_in": tin,
        "tokens_out": tout,
    }
    home = HOME_DIR / "archive"
    path = ws.state.get("archive") or str(
        home
        / (rec["repo"] or "local").replace("/", "-")
        / ("pr-{}".format(rec["pr"]))
        / ("{}-{}.json".format(time.strftime("%Y%m%dT%H%M%SZ", time.gmtime()), (rec["head_sha"] or "nosha")[:10]))
    )
    try:
        write_json(path, rec)
        ws.state["archive"] = path
    except OSError as e:  # the archive is a record, never a reason to fail a review
        ws.state["archive_error"] = str(e)[:200]
        return None
    return path


def cmd_next(args):
    ws = Workspace(args.ws)
    if not ws.pr:
        sys.exit(f"No intake found in {args.ws}. Run `intake` first.")
    if args.post:
        ws.state["post"] = True
    if ws.state.get("post"):
        require_poster(ws)  # fail before any step runs, not halfway through posting
    ran, prog = [], ws.state.setdefault("prog", {})
    while ws.state["stage"] < len(stages(ws)):
        stg = stages(ws)[ws.state["stage"]]
        key = stg["name"]
        if not prog.get(key + ":scripts"):
            for s in stg["scripts"]:
                msg = SCRIPTS[s](ws)
                ws.mark(s.split(":")[0], status="done", note=msg)
                ws.log(s, executor="script", model="-", effort="-", tokens_in=0, tokens_out=0, result="DONE", note=msg)
                ran.append(f"{s}  {msg}")
                if ws.state.get("skip"):
                    break
            prog[key + ":scripts"] = True
            if ws.state.get("skip"):
                for s in STEPS:
                    ws.state["steps"].setdefault(s, {"status": "skipped", "note": "review skipped"})
                ws.state["stage"] = len(stages(ws))
                return finish(ws, "skipped", extra={"reason": ws.state["skip"], "ran": ran}, finished=args.finished)
        if (key + ":tasks") not in prog:
            ids = []
            for m in stg["models"]:
                ts = BUILDERS[m](ws)
                ids += [t["id"] for t in ts]
                if not ts and m in STEPS:
                    ws.mark(m, status="done", note="no model call needed on this run")
            prog[key + ":tasks"] = ids
        pending, blocked = [], []
        for tid in prog[key + ":tasks"]:
            t = ws.state["tasks"][tid]
            if t["status"] == "done":
                continue
            if t["dispatched"] > 0:
                fails = VALID[t["step"]](ws, t)
                tin, tout = task_tokens(t)
                if not fails:
                    t["status"] = "done"
                    ws.log(
                        t["id"],
                        executor="model",
                        model=t["model"],
                        effort=t["effort"],
                        tokens_in=tin,
                        tokens_out=tout,
                        result="DONE",
                        note="passed its checks" + (f" after {t['fails']:d} retries" if t["fails"] else ""),
                    )
                    continue
                t["fails"] += 1
                ws.log(
                    t["id"],
                    executor="model",
                    model=t["model"],
                    effort=t["effort"],
                    tokens_in=tin,
                    tokens_out=tout,
                    result="FAILED CHECK",
                    note="; ".join(fails)[:140],
                )
                if t["fails"] >= 2:  # second failure on the same checks: one step up the ladder
                    i = LADDER.index((t["model"], t["effort"])) if (t["model"], t["effort"]) in LADDER else 0
                    if i + 1 >= len(LADDER):
                        t["status"] = "blocked"
                        blocked.append({"id": t["id"], "failed_checks": fails})
                        continue
                    t["escalated_from"] = "{} {}".format(t["model"], t["effort"])
                    t["model"], t["effort"] = LADDER[i + 1]
                rewrite_retry(ws, t, fails=fails)
            pending.append(t)
        if blocked:
            return finish(
                ws,
                "blocked",
                extra={
                    "stage": key,
                    "blocked": blocked,
                    "say": (
                        "These tasks failed their checks twice at opus high. Ask the user to add context, split the "
                        "task, or approve a higher model."
                    ),
                },
                finished=args.finished,
            )
        if pending:
            for t in pending:
                t["dispatched"] += 1
            return finish(
                ws,
                "tasks",
                # Every later turn of the orchestrator re-sends this, so it holds only what a dispatch needs. The
                # brief carries the rest: its step, and the failed checks of a retry. The usage log and
                # 00_STATE.md keep what the scripts did.
                extra={
                    "tasks": [
                        {"id": t["id"], "model": t["model"], "effort": t["effort"], "brief": t["brief"]}
                        | ({"escalated_from": t["escalated_from"]} if t.get("escalated_from") else {})
                        for t in pending
                    ],
                },
                finished=args.finished,
            )
        for m in stg["models"]:
            if m in STEPS and ws.state["steps"].get(m, {}).get("status") != "done":
                n = sum(1 for tid in prog[key + ":tasks"] if ws.state["tasks"][tid]["step"] == m)
                ws.mark(m, status="done", note=f"{n:d} model task{'' if n == 1 else 's'} passed")
        if key == "verify":
            had = any(ws.state["tasks"][tid]["step"] == "15.2" for tid in prog[key + ":tasks"])
            for s in ("15.3", "15.4"):
                ws.mark(s, status="done", note=SCRIPTS[s](ws))
            ws.mark(
                "15.5",
                status="done",
                note="verdicts written by the verification tasks" if had else "no finding needed verification",
            )
        ws.state["stage"] += 1
    for s in ("13.2", "17.7", "18.22"):
        ws.state["steps"].setdefault(s, {"status": "done", "note": "on demand only" if s == "17.7" else ""})
    if ws.pr.get("mode") == "followup":
        for s in STEPS:
            ws.state["steps"].setdefault(s, {"status": "skipped", "note": "follow-up only: nothing new to review"})
    write_archive(ws)
    return finish(ws, "done", extra={"ran": ran, "report": report_text(ws)}, finished=args.finished)


# style-check keep: one caller (cmd_plan), but inlined it would push plan past 150 lines
def plan_rows(ws):
    cfg, pr, facts = ws.cfg, ws.pr, ws.pr["facts"]
    act = active(ws)
    b = cfg["budgets"]
    cap_summary = b["summary_batch_tokens"] - b["reserve_tokens"] - b["margin_tokens"]
    cap_review = max(2000, b["review_batch_tokens"] - b["reserve_tokens"] - b["margin_tokens"] - 2500)

    def calls(toks, cap):
        return 0 if not toks else max(1, -(-sum(toks) // cap))

    pm = cfg.get("pre_merge_checks", {})
    builtin = [k for k in ("title", "description", "issue_assessment") if (pm.get(k) or {}).get("mode", "off") != "off"]
    custom = [c for c in pm.get("custom_checks", []) if c.get("mode", "warning") != "off"]

    def ms(key):
        return "{} · {}".format(*ws.setting(key))

    model = {}
    n131 = calls([f["tokens"] for f in act], cap_summary)
    model["13.1"] = (f"{n131:d} call{'' if n131 == 1 else 's'}", ms("13.1"), "files approved by rule get no call")
    model["13.5"] = (
        ("1 call", ms("13.5"), "")
        if len(act) > 10
        else ("no call", "script", "10 files or fewer: summaries pass through")
    )
    model["13.7"] = ("at most 1 call", ms("13.7"), "no call when the summaries total 350 words or fewer")
    dia = bool(cfg.get("sequence_diagrams")) and facts["kinds"].get("code", 0) > 0
    if facts["files"] <= 2 and not dia and not cfg.get("suggested_labels"):
        model["13.6"] = ("no call", "script", "1 or 2 files: texts come from the short summary")
    else:
        model["13.6"] = ("1 call", ms("13.6:diagrams" if dia else "13.6"), "table and effort estimate are scripted")
    keys = {}
    for f in act:
        keys.setdefault(
            "14.5:risk"
            if f["risk"]
            else "14.5:docs"
            if f["kind"] in ("docs", "config", "style")
            else "14.5:" + f["kind"]
            if f["kind"] in ("test", "story", "recipe")
            else "14.5:code",
            [],
        ).append(f["tokens"])
    parts = [f"{calls(v, cap_review):d} × {ms(k)} ({k.split(':')[1]})" for k, v in sorted(keys.items())]
    model["14.5"] = (
        f"up to {sum(calls(v, cap_review) for v in keys.values()):d} calls",
        "; ".join(parts) or "-",
        "files approved at triage drop out",
    )
    if not cfg["verify"].get("enabled") or not pr.get("repo_dir"):
        model["15.2"] = model["15.5"] = (
            "no call",
            "-",
            "no local checkout" if not pr.get("repo_dir") else "switched off",
        )
    else:
        model["15.2"] = model["15.5"] = (
            "only for findings that need it",
            "{}; {} if critical, security or a risk file".format(ms("15"), ms("15:critical")),
            f"one task covers 15.2 to 15.5 for up to {cfg['verify']['batch']:d} findings",
        )
    model["16.3"] = (
        ("1 call if there are findings", ms("16.3"), "")
        if read_text(ws.f("context", "learnings.md")).strip()
        else ("no call", "script", "no learnings file")
    )
    b2 = []
    if set(builtin) & {"title", "description"}:
        b2.append("1 × " + ms("17.2"))
    if "issue_assessment" in builtin:
        b2.append("1 × " + ms("17.2:issue"))
    model["17.2"] = (
        (f"{len(b2)} call{'' if len(b2) == 1 else 's'}", "; ".join(b2) or "script", "")
        if builtin
        else ("no call", "-", "no built-in check is on")
    )
    n174 = -(-len(custom) // 4)
    model["17.4"] = (
        (
            f"{n174:d} call{'' if n174 == 1 else 's'}",
            ms("17.4:error" if any(c.get("mode") == "error" for c in custom) else "17.4"),
            "up to four checks per call",
        )
        if custom
        else ("no call", "-", "no custom check is on")
    )
    model["17.7"] = ("on demand", ms("17.7"), "not part of a normal run")
    ph = cfg.get("auto_title_placeholder") or ""
    model["18.6"] = (
        ("1 call", ms("18.6"), "")
        if ph and ph in (pr.get("title") or "")
        else ("no call", "script", "the title holds no placeholder")
    )
    model["19.2"] = (
        "only when earlier comments sit on changed code",
        "{}; {} if critical, security or a risk file".format(ms("19.2"), ms("19.2:critical")),
        f"up to {(cfg.get('follow_up') or {}).get('batch', 8):d} comments per task",
    )
    rows = []
    for sid, (_slug, title, _executor) in STEPS.items():
        if sid in model:
            n, setting, note = model[sid]
            rows.append((sid, title, n, setting, note))
        else:
            rows.append((sid, title, "script", "no model", ""))
    return rows


def cmd_plan(args):
    ws = Workspace(args.ws)
    if not ws.pr:
        sys.exit(f"No intake found in {args.ws}. Run `intake` first.")
    pr, facts = ws.pr, ws.pr["facts"]
    rows = plan_rows(ws)
    out = [
        (
            f"PLAN  PR #{pr.get('number') or '-'} {pr.get('repo') or '(local diff)'} · {facts['files']:d} "
            f"files, {facts['changed_lines']:d} changed lines · size {facts['size']}"
            f" · routing profile {facts['profile']}"
            f"{(' · risk: ' + ', '.join(facts['risk_files'][:3])) if facts['risk_files'] else ''}"
        )
    ]
    if pr.get("skip_reason"):
        out.append("SKIP  {}. Only 18.22 runs.".format(pr["skip_reason"]))
    if pr.get("mode") == "followup":
        out.append(
            "MODE  follow-up only: nothing new to review. Only pass 19 runs, then the reviewed commit is recorded."
        )
    out += ["", "| Step | What | Runs | Model · effort | Note |", "|---|---|---|---|---|"]
    out += ["| {} | {} | {} | {} | {} |".format(*r) for r in rows if r[2] != "script"]
    nscript = sum(1 for r in rows if r[2] == "script")
    out += [
        "",
        (
            f"The other {nscript:d} steps are scripts and cost no model tokens: "
            f"{', '.join(r[0] for r in rows if r[2] == 'script')}."
        ),
        "",
        "Order: "
        + " → ".join("{}".format(s["name"]) for s in stages(ws))
        + ". Model tasks of one stage run in parallel.",
        "Posting: %s."
        % (
            "ON: writes go to the pull request"
            if ws.state.get("post")
            else "off (dry run): payloads are written to out/, nothing is sent"
        ),
        "Raise a setting only after a failed check: one fix at the same setting, then one step up the ladder.",
        f"NEXT  python3 -I {Path(__file__).resolve()} next --ws {ws.p}",
    ]
    write_json(
        ws.f("plan.json"), [{"step": r[0], "what": r[1], "runs": r[2], "setting": r[3], "note": r[4]} for r in rows]
    )
    write_logs(ws)
    print("\n".join(out))


# style-check keep: two callers (next, report); inlined, next would pass 170 lines
def report_text(ws):
    flt = read_json(ws.f("filtered.json"), {})
    tiers, tin, tout = usage_totals(ws)
    esc = [t["id"] + " from " + t["escalated_from"] for t in ws.state["tasks"].values() if t.get("escalated_from")]
    nscript = sum(1 for r in ws.state.get("log", []) if r["executor"] == "script")
    res = read_json(ws.f("checks.json"), [])
    lines = [
        "Bere — PR #{} {} — {}".format(
            ws.pr.get("number") or "-", ws.pr.get("repo") or "(local diff)", ws.pr.get("range")
        ),
        (
            f"Result: {len(flt.get('inline', []))} inline comments ({flt.get('actionable', 0):d} actionable) "
            f"· {len(flt.get('outside', []))} outside the diff · {len(flt.get('duplicates', []))} duplicates "
            f"· {len(flt.get('not_posted', []))} not posted · {len(flt.get('dropped', []))} dropped"
        ),
        f"Checks: {', '.join('{}: {}'.format(r['name'], r['verdict']) for r in res) or 'none ran'}",
        f"Guides check: {guides_line(ws) or 'not run'}",
        f"Follow-up: {followup_line(ws) or 'no earlier comment to follow up'}",
        "Posting: {}{}".format(
            f"sent as {ws.state.get('posted_as') or 'the signed-in account'}"
            if ws.posting()
            else "dry run, see out/POSTING-PLAN.md",
            (" · ABORTED: " + ws.state["aborted"]) if ws.state.get("aborted") else "",
        ),
        (
            f"Model use: {', '.join(f'{n:d} × {k}' for k, n in sorted(tiers.items())) or 'no model calls'} "
            f"· about {tin:d} tokens in, {tout:d} out · {nscript:d} script steps at no model cost"
        ),
        f"Escalations: {', '.join(esc) or 'none'}",
        "Files: {}".format(ws.f("out")),
        "Archive: "
        + (ws.state.get("archive") or ("not written: " + ws.state.get("archive_error", "no finished review yet"))),
    ]
    return "\n".join(lines)


def cmd_report(args):
    print(report_text(Workspace(args.ws)))


def cmd_run(args):
    ws = Workspace(args.ws)
    step = args.step
    if step == "15.3":
        s_15_3(ws, args.finding, args.script)
        return
    if step == "15.4":
        if args.finding:
            s_15_4(ws, args.finding)
        else:
            print(s_15_4(ws))
        return
    if step == "17.7":
        run_17_7(ws, args)
        return
    key = step + (":" + args.phase if args.phase else "")
    if key not in SCRIPTS and step == "13.2":
        key = "13.2:parse"
    if key not in SCRIPTS and step == "18.22":
        key = "18.22:gate"
    if key not in SCRIPTS and step == "18.6":
        key = "18.6:apply"
    if key not in SCRIPTS and step == "15.5":
        key = "15.5:apply"
    if args.post:
        ws.state["post"] = True
    if ws.posting():
        require_poster(ws)
    if key in SCRIPTS:
        msg = SCRIPTS[key](ws)
        ws.mark(step, status="done", note=msg)
        ws.log(key, executor="script", model="-", effort="-", tokens_in=0, tokens_out=0, result="DONE", note=msg)
        ws.save()
        print(f"{key}  {msg}")
    elif step in BUILDERS:
        ts = BUILDERS[step](ws)
        ws.save()
        print(
            json.dumps(
                {
                    "state": "tasks" if ts else "no model call needed",
                    "tasks": [
                        {
                            "id": t["id"],
                            "skills": t["skills"],
                            "model": t["model"],
                            "effort": t["effort"],
                            "brief": t["brief"],
                        }
                        for t in ts
                    ],
                },
                indent=1,
            )
        )
    else:
        sys.exit("Unknown step {}. Steps: {}".format(step, ", ".join(STEPS)))


def cmd_check(args):
    ws = Workspace(args.ws)
    t = ws.state["tasks"].get(args.task)
    if not t:
        sys.exit(f"Unknown task {args.task}")
    fails = VALID[t["step"]](ws, t)
    print("PASS" if not fails else "FAIL\n  " + "\n  ".join(fails))


# A script sends the payloads of a finished dry run, so the model-driven part of a review can run with no network.
def cmd_send(args):
    ws = Workspace(args.ws)
    out, pr = ws.f("out"), ws.pr
    if not pr.get("repo") or not pr.get("number"):
        sys.exit("This workspace has no pull request number or repository, so there is nowhere to send to.")
    # In CI the model wrote this workspace and could have edited any file in it, the target and the settings
    # included. So the target comes from the triggering event, the settings from the base branch, and every
    # write is checked against both before the first one is sent.
    if os.environ.get("GITHUB_ACTIONS") == "true" and not (args.repo and args.pr and args.head_sha and args.repo_dir):
        sys.exit(
            "In GitHub Actions, send needs --repo, --pr and --head-sha from the event and --repo-dir with the "
            "base branch's Bere. Nothing was sent."
        )
    wrong = [
        k
        for k, v in (("repo", args.repo), ("number", args.pr), ("head_sha", args.head_sha))
        if v and str(pr.get(k) or "") != str(v)
    ]
    if wrong:
        sys.exit(
            "This workspace names a different {} than the one given. Nothing was sent.".format(" and ".join(wrong))
        )
    if args.repo_dir:
        ws.cfg = load_config(None, args.repo_dir)
    if ws.state.get("stage", 0) < len(stages(ws)):
        sys.exit("The review in this workspace is not finished. Run `next` until it says done, then send.")
    login = require_poster(ws)
    print(f"POSTING AS  {login}")
    live = gh(["pr", "view", str(pr["number"]), "--repo", pr["repo"], "--json", "state,headRefOid,title"], ok_fail=True)
    if live is None:
        sys.exit("Could not read the pull request with gh. Nothing was sent.")
    live_pr = json.loads(live)
    if live_pr.get("state", "OPEN").upper() in ("CLOSED", "MERGED") and ws.cfg.get("abort_on_close"):
        sys.exit("The pull request is {}. Nothing was sent.".format(live_pr["state"].lower()))
    if pr.get("head_sha") and live_pr.get("headRefOid") and live_pr["headRefOid"] != pr["head_sha"] and not args.force:
        sys.exit(
            (
                "New commits were pushed since this review ({}, reviewed {}). Nothing was sent: review again, "
                "or add --force."
            ).format(live_pr["headRefOid"][:10], pr["head_sha"][:10])
        )
    cfg, issue, pull = (
        ws.cfg,
        "repos/{}/issues/{}".format(pr["repo"], pr["number"]),
        "repos/{}/pulls/{}".format(pr["repo"], pr["number"]),
    )
    # style-check keep: built once, not on every pass of the loop below. The one call each name may make, as
    # (method, path, payload keys); a name missing here, or switched off in the trusted config, sends nothing.
    shapes = {"review": ("POST", pull + "/reviews", {"commit_id", "event", "body", "comments"})}
    if cfg.get("review_status"):
        shapes["skip-comment"] = ("POST", issue + "/comments", {"body"})
    if cfg.get("high_level_summary"):
        shapes["description"] = ("PATCH", pull, {"body"})
    # The title is rewritten only while it still holds the placeholder the author typed.
    if cfg.get("auto_title_placeholder") and cfg["auto_title_placeholder"] in str(live_pr.get("title")):
        shapes["title"] = ("PATCH", pull, {"title"})
    if cfg.get("commit_status"):
        shapes["status-final"] = (
            "POST",
            "repos/{}/statuses/{}".format(pr["repo"], pr.get("head_sha")),
            {"state", "context", "description"},
        )
    label = cfg.get("second_opinion_label", DEFAULTS["second_opinion_label"])
    # The label may come off whatever the config says, so one left from an earlier head doesn't linger.
    shapes["second-opinion-unlabel"] = ("DELETE", issue + "/labels/" + urllib.parse.quote(label, safe=""), set())
    if cfg.get("second_opinion", DEFAULTS["second_opinion"]):
        shapes["second-opinion-label"] = ("POST", issue + "/labels", {"labels"})
        shapes["second-opinion"] = ("POST", issue + "/comments", {"body"})
    if cfg.get("auto_apply_labels"):
        shapes["apply-labels"] = ("POST", issue + "/labels", {"labels"})
    if cfg.get("auto_assign_reviewers"):
        shapes["request-reviewers"] = ("POST", pull + "/requested_reviewers", {"reviewers"})
    # Read again, with this job's own token, before any write the workspace stages is read: the model could have
    # edited the status, left it out, marked it as sent, or staged a write that is refused or can't be read (MAV-546).
    # A failed gate is sent first, so nothing the workspace holds keeps it from the required status.
    # style-check keep: read once, before the first write, for the log and for the status below
    gates = (
        [lockfile_gate(pr["repo"], pr["head_sha"]), workflow_gate(pr["repo"], pr["number"], head=pr["head_sha"])]
        if "status-final" in shapes and pr.get("head_sha")
        else []
    )
    sent = already = failed = 0
    for gate in filter(None, gates):
        print(f"{gate['status']}\n  {gate['text']}")
    gate = next((gate for gate in gates if gate and gate["problems"]), None)
    if gate:
        resp = gh_api(
            "POST",
            shapes["status-final"][1],
            payload={"state": "failure", "context": cfg["status_context"], "description": gate["status"][:140]},
            ok_fail=True,
        )
        print(("sent   " if resp is not None else "FAILED ") + " status-final: the failed gate")
        sent += resp is not None
        failed += resp is None
    calls, refused = [], []
    for name in (
        "skip-comment",
        "description",
        "title",
        "walkthrough",
        "review",
        *sorted(p.stem for p in out.glob("dismissal-*.json") if not p.stem.endswith(".response")),
        "second-opinion-unlabel",
        "second-opinion-label",
        "second-opinion",
        "second-opinion-outdated",
        "apply-labels",
        "request-reviewers",
        "status-final",
    ):
        f, r = out / (name + ".json"), out / (name + ".response.json")
        if not f.exists():
            continue
        if r.exists() and "error" not in (read_json(r) or {}) and not args.force:
            calls.append((name, r, None))
            continue
        request = read_json(f)
        if not isinstance(request, dict) or "method" not in request:
            continue
        method, path, keys = shapes.get(name, (None, None, set()))
        payload, why = request.get("payload"), ""
        if name == "walkthrough" and request.get("method") == "PATCH":
            # Bere edits its own walkthrough in place: the comment must be on this PR and written by this login.
            c = (
                gh_api("GET", str(request.get("path")), ok_fail=True)
                if re.fullmatch(r"repos/{}/issues/comments/\d+".format(re.escape(pr["repo"])), str(request.get("path")))
                else None
            )
            method, path, keys = "PATCH", request.get("path"), {"body"}
            if (
                not c
                or not str(c.get("issue_url", "")).endswith("/" + issue)
                or (c.get("user") or {}).get("login") != login
            ):
                # Another login's walkthrough, such as one posted from a laptop: a new comment instead.
                print(
                    "NOTE    {} is not {}'s comment on this PR, so the walkthrough goes out as a new comment".format(
                        request.get("path"), login
                    )
                )
                request = dict(request, method="POST", path=issue + "/comments")
                method, path = "POST", issue + "/comments"
        elif name == "walkthrough":
            method, path, keys = "POST", issue + "/comments", {"body"}
        elif name == "second-opinion-outdated":
            # Only Bere's own second-opinion note on this PR, changed by one line put in front of what it said.
            c = (
                gh_api("GET", str(request.get("path")), ok_fail=True)
                if re.fullmatch(r"repos/{}/issues/comments/\d+".format(re.escape(pr["repo"])), str(request.get("path")))
                else None
            )
            method, path, keys = "PATCH", request.get("path"), {"body"}
            marker = re.search(r"<!-- bere:second-opinion:([0-9a-f]{40}) -->", (c or {}).get("body") or "")
            if (
                not c
                or not marker
                or marker.group(1) == pr.get("head_sha")
                or not str(c.get("issue_url", "")).endswith("/" + issue)
                or (c.get("user") or {}).get("login")
                not in set(cfg.get("post_as") or []) | set(cfg.get("ci_post_as") or [])
                or not isinstance(payload, dict)
                or payload.get("body")
                != "Outdated: covers `{}`. The latest review of `{}` is in the walkthrough.\n\n{}".format(
                    marker.group(1)[:10], str(pr.get("head_sha"))[:10], c["body"]
                )
            ):
                why = "only Bere's own second-opinion note on this PR may be marked outdated, with one line in front"
        elif name.startswith("dismissal-") and cfg.get("request_changes_workflow"):
            # Only Bere's own "changes requested" on this PR may be dismissed.
            m = re.fullmatch(rf"{re.escape(pull)}/reviews/(\d+)/dismissals", str(request.get("path")))
            rv = gh_api("GET", f"{pull}/reviews/{m.group(1)}", ok_fail=True) if m else None
            method, path, keys = "PUT", request.get("path"), {"message", "event"}
            if (
                not rv
                or (rv.get("user") or {}).get("login")
                not in set(cfg.get("post_as") or []) | set(cfg.get("ci_post_as") or [])
                or rv.get("state") != "CHANGES_REQUESTED"
                or not isinstance(payload, dict)
                or payload.get("event") != "DISMISS"
            ):
                why = "only Bere's own changes-requested review on this PR may be dismissed"
        if not why and not method:
            why = f"{name} is not a call this review may make"
        if not why and (request.get("method"), request.get("path")) != (method, path):
            why = "{} {} is not {} {}".format(request.get("method"), request.get("path"), method, path)
        if not why and name == "second-opinion-unlabel":
            if payload is not None:
                why = "removing the label takes no payload"
        elif not why and (not isinstance(payload, dict) or not set(payload) <= keys):
            why = "the payload is not an object with only {}".format(", ".join(sorted(keys)))
        if not why and name == "review":
            events = {"COMMENT"} | ({"REQUEST_CHANGES"} if cfg.get("request_changes_workflow") else set())
            inline = payload.get("comments") or []
            if payload.get("commit_id") != pr.get("head_sha"):
                why = "the review is for commit {}, not {}".format(
                    str(payload.get("commit_id"))[:10],
                    str(pr.get("head_sha"))[:10],
                )
            elif payload.get("event") not in events:
                why = "the review event {} is not one of {}".format(payload.get("event"), ", ".join(sorted(events)))
            elif not isinstance(inline, list) or any(
                not isinstance(c, dict) or not set(c) <= {"path", "line", "side", "start_line", "start_side", "body"}
                for c in inline
            ):
                why = "an inline comment has keys other than path, line, side, start_line, start_side and body"
        # Only the one label, and a note with no command in it, for this head: nothing else reaches CodeRabbit.
        if not why and name == "second-opinion-label" and payload != {"labels": [label]}:
            why = f"the labels are not exactly {label}"
        if (
            not why
            and name == "second-opinion"
            and not re.fullmatch(
                r"🐝 Bere asked CodeRabbit for a second opinion on `{}`: [^\n<@`]*\.\n\n"
                r"<!-- bere:second-opinion:{} -->".format(
                    re.escape(str(pr.get("head_sha"))[:10]), re.escape(str(pr.get("head_sha")))
                ),
                str(payload.get("body")),
            )
        ):
            why = "the comment is not the second-opinion note for {}".format(str(pr.get("head_sha"))[:10])
        if not why and name == "status-final":
            if payload.get("context") != cfg.get("status_context"):
                why = "the status context is {}, not {}".format(payload.get("context"), cfg.get("status_context"))
            elif payload.get("state") not in ("pending", "success", "failure", "error"):
                why = "the status state {} is not pending, success, failure or error".format(payload.get("state"))
        if not why and name in ("apply-labels", "request-reviewers"):
            names = payload.get("labels" if name == "apply-labels" else "reviewers")
            known = [x.get("label") for x in cfg.get("labeling_instructions", [])] if name == "apply-labels" else []
            if not isinstance(names, list) or not all(isinstance(x, str) for x in names):
                why = "the {} are not a list of names".format("labels" if name == "apply-labels" else "reviewers")
            elif name == "apply-labels" and label.lower() in [x.lower() for x in names]:
                # The same path as the ask, with none of its once-per-head checks, so it can't carry that label.
                # GitHub label names ignore case, so `Coderabbit-Review` is the same label.
                why = f"{label} is added only by the second-opinion ask"
            elif name == "apply-labels" and WORKFLOW_LABEL in [x.lower() for x in names]:
                why = f"{WORKFLOW_LABEL} is added only by a maintainer"
            elif known and not set(names) <= set(known):
                why = "a label is not in labeling_instructions"
        if why:
            refused.append(f"{name}: {why}")
        calls.append((name, r, request))
    acts = (read_json(out / "followup.json", {}) or {}).get("actions") or []
    if acts:
        # Only Bere's own threads on this PR, each answered at its first comment, resolved only when the trusted
        # config says so.
        # Any Bere login's thread: one posted from a laptop is followed up by the Actions bot.
        # An unreadable thread list leaves no thread to answer, so every follow-up is refused below.
        # style-check keep: read on every pass of the comment loop below, built once
        logins = set(cfg.get("post_as") or []) | set(cfg.get("ci_post_as") or [])
        # Bere's record as published now, read as intake reads it: another run may have settled a thread since
        # intake, and its reaction alone no longer says so (MAV-524). Without it no thread is known to be unanswered,
        # and the walkthrough this send publishes could replace a newer record unseen, so send stops before its
        # first write and a rerun finds nothing half sent.
        # style-check keep: read once; None (unreadable) and [] (no comment) mean different things
        comments = gh_api("GET", issue + "/comments", ok_fail=True, paginate=True)
        if comments is None:
            sys.exit(
                "Could not read the pull request's comments, so a thread's follow-up can't be checked. "
                "Nothing else was sent."
            )
        published = {}
        for c in comments:
            m = (
                RE_STATE.search(c.get("body") or "")
                if (c.get("user") or {}).get("login") in logins and MARK_WALK in (c.get("body") or "")
                else None
            )
            if m:
                try:
                    published = json.loads(base64.b64decode(m.group(1)).decode("utf-8"))
                except Exception:
                    published = {}
        # This workspace's own record, published by an earlier send, says nothing about another run: settle by the
        # record it replaced, so a reply that failed after it was published is retried.
        if published == read_json(ws.f("last-run.json"), {}):
            published = ws.state.get("prior") or {}
        live = (
            fetch_threads(
                pr["repo"],
                pr["number"],
                logins=logins,
                pr_author=pr.get("author", ""),
                trusted=set((cfg.get("follow_up") or {}).get("trusted_associations") or []),
                # Only whole comment ids, as at intake: a malformed record settles nothing.
                settled={
                    k: v
                    for k, v in (
                        published["settled"]
                        if isinstance(published, dict) and isinstance(published.get("settled"), dict)
                        else {}
                    ).items()
                    if type(v) is int
                },
            )
            or []
        )
        own = {t["thread_id"]: t["comment_id"] for t in live}
        # style-check keep: read once per action in the loop below; built once instead of a scan of every thread
        replies = {t["thread_id"]: t.get("reply_ids") or [] for t in live}
        resolve = (cfg.get("follow_up") or {}).get("resolve", False)
        for x in acts:
            if not isinstance(x, dict) or not isinstance(x.get("thread_id"), str):
                refused.append(f"follow-up: {x!r} is not an action on a thread")
            elif x["thread_id"] not in own or own[x["thread_id"]] != x.get("comment_id"):
                refused.append(f"follow-up: thread {x['thread_id']} is not one of Bere's threads on this PR")
            elif not isinstance(x.get("body"), str) and not (x.get("body") is None and x.get("reaction")):
                refused.append(f"follow-up: the reply on thread {x['thread_id']} has no text")
            elif x.get("reaction") and x["reaction"] not in (
                "+1",
                "-1",
                "laugh",
                "confused",
                "heart",
                "hooray",
                "rocket",
                "eyes",
            ):
                refused.append(f"follow-up: {x['reaction']!r} on thread {x['thread_id']} is not a GitHub reaction")
            # A target that isn't a comment id is refused: a thread whose first comment came back with no id can't
            # vouch for one.
            elif x.get("reaction") and (
                type(x.get("reaction_to")) is not int
                or x["reaction_to"] not in (replies.get(x["thread_id"]) or []) + [own.get(x["thread_id"])]
            ):
                refused.append(f"follow-up: comment {x.get('reaction_to')} is not a reply on thread {x['thread_id']}")
            elif x.get("resolve") and not resolve:
                refused.append(f"follow-up: thread {x['thread_id']} may not be resolved: follow_up.resolve is off")
            elif type(x.get("settle_id")) is not int:
                # Staged by a Bere older than 0.40.0, with no record of the reply its verdict weighed: whether the
                # author wrote since can't be told, so a fresh review decides.
                refused.append(f"follow-up: thread {x['thread_id']} was staged by an older Bere; review the PR again")
    if refused:
        sys.exit(
            "REFUSED TO SEND: the workspace asks for writes this review may not make. Nothing else was sent.\n  "
            + "\n  ".join(refused)
        )
    if gate:
        # Sent above: the workspace's own status must not follow it.
        calls = [call for call in calls if call[0] != "status-final"]
    # The author wrote after the reply a verdict weighed, or a thread's replies can't be read to the start: nothing
    # weighed what is there now, so the thread waits for the next review, and a pass or a dismissal staged on that
    # verdict waits too (MAV-523, MAV-524).
    # style-check keep: read by the hold and by the follow-up below
    moved = {a["thread_id"] for a in acts if ((replies.get(a["thread_id"]) or [0])[-1] or 0) != a["settle_id"]}
    # style-check keep: read by the hold and by the follow-up below
    unread = {t["thread_id"] for t in live if not t["history_read"]} if acts else set()
    # A pass or a dismissal resting on a verdict waits unless each thread it rests on, credited at intake or acted on
    # above, still reads to the start and the author's newest reply is still the one weighed (MAV-522, MAV-523). The
    # threads are read again before each such write, so a reply posted while send writes holds the next one, and once
    # one is held the rest hold too. Statuses have no compare-and-swap: this narrows the window and can't close it.
    label_failed = walk_failed = stale = False

    # style-check keep: called before each gated write and once more before the follow-up
    def read_newest():
        # Only the reply ids and whether they read to the start count here, not what settles a thread. A thread that
        # can't be read to the start maps to None; a read that fails, or a thread that's gone, is left out, so it reads
        # as changed.
        return {
            t["thread_id"]: ((t.get("reply_ids") or [0])[-1] or 0) if t["history_read"] else None
            for t in fetch_threads(
                pr["repo"],
                pr["number"],
                logins=set(cfg.get("post_as") or []) | set(cfg.get("ci_post_as") or []),
                pr_author=pr.get("author", ""),
                trusted=set((cfg.get("follow_up") or {}).get("trusted_associations") or []),
                settled={},
            )
            or []
        }

    for name, r, request in calls:
        if request is None:
            already += 1
            continue
        # The note marks the head as asked for good, so it waits for the label: a later send retries both.
        if name == "second-opinion" and label_failed:
            print("HELD    second-opinion: the label call failed, so the ask isn't marked as made")
            failed += 1
            continue
        # style-check keep: read by the three holds below
        gated = name.startswith("dismissal-") or (
            name == "status-final" and request["payload"].get("state") == "success"
        )
        # The walkthrough carries the record that lets the next run see what this one settled: a pass or a lifted
        # block resting on this run's verdicts waits for it, and a later send retries both. A failure rests on no
        # verdict, so it goes out: held, it would leave an earlier pass on the head.
        if walk_failed and gated:
            print(f"HELD    {name}: the walkthrough failed, so this run's verdicts aren't recorded for the next run")
            failed += 1
            continue
        if gated and not stale and (pr.get("credited") or acts):
            # style-check keep: read by the three lines below, built once
            newest = read_newest()
            # A thread seen changed or unreadable here stays so: the follow-up below treats it the same way, even if a
            # later read differs.
            moved |= {a["thread_id"] for a in acts if newest.get(a["thread_id"], -1) not in (None, a["settle_id"])}
            unread |= {k for k, v in newest.items() if v is None}
            stale = not (pr.get("credited") or {}).items() <= newest.items()
        if gated and (stale or any(a["thread_id"] in moved or a["thread_id"] in unread for a in acts)):
            print(f"HELD    {name}: a thread changed since intake, so its verdict no longer stands; review again")
            failed += 1
            continue
        resp = gh_api(request["method"], request["path"], payload=request["payload"], ok_fail=True)
        label_failed = label_failed or (name == "second-opinion-label" and resp is None)
        walk_failed = walk_failed or (name == "walkthrough" and resp is None)
        if resp is None and name == "review" and request["payload"].get("comments"):
            ok = bad = 0  # the single review call was rejected: post the comments one by one (step 18.19)
            for c in request["payload"]["comments"]:
                one = gh_api(
                    "POST", pull + "/comments", payload=dict(c, commit_id=request["payload"]["commit_id"]), ok_fail=True
                )
                ok += one is not None
                bad += one is None
            gh_api(
                "POST",
                request["path"],
                payload={
                    "commit_id": request["payload"]["commit_id"],
                    "event": "COMMENT",
                    "body": request["payload"]["body"],
                },
                ok_fail=True,
            )
            write_json(r, {"fallback": True, "posted": ok, "rejected": bad})
            print(f"sent    review, by fallback: {ok:d} comments posted one by one, {bad:d} rejected")
            sent += 1
        elif resp is None:
            write_json(r, {"error": "the call failed"})
            print("FAILED  {}  {} {}".format(name, request["method"], request["path"]))
            failed += 1
        else:
            write_json(r, resp)
            print("sent    {}  {} {}".format(name, request["method"], request["path"]))
            sent += 1
    if acts:
        # The writes above took time: read the threads once more, so a reply posted meanwhile gets no verdict reply,
        # reaction or resolve weighed on the older one. A read that fails gets none of them either, and a thread that no
        # longer reads to the start is handled as unread. What an earlier read saw stays seen (MAV-523).
        # style-check keep: read on every pass of the two sets below; one read, not one per action
        newest = read_newest()
        moved |= {a["thread_id"] for a in acts if newest.get(a["thread_id"], -1) not in (None, a["settle_id"])}
        unread |= {k for k, v in newest.items() if v is None}
        # A thread whose replies can't be read to the start now counts as unanswered, even when another run's reply
        # since intake is in sight: it gets no reply either, since a duplicate is worse than none, and no resolve
        # (MAV-523).
        ok, bad = do_followup(
            ws,
            answered={t["thread_id"] for t in live if t["answered"] or not t["history_read"]} | unread,
            unread=unread,
            moved=moved,
        )
        print(
            f"{'sent   ' if not bad else 'FAILED '} follow-up: {ok:d} earlier "
            f"comments answered{' and resolved' if (ws.cfg.get('follow_up') or {}).get('resolve', False) else ''}"
            ", "
            f"{bad:d} failed"
        )
        sent += ok
        failed += bad
    ws.state["sent"] = time.strftime("%Y-%m-%d %H:%M:%S")
    write_archive(ws)  # the same record, now marked as posted
    ws.save()
    print(
        f"SEND    {sent:d} sent, {already:d} already sent before, {failed:d} failed · PR #{pr['number']} {pr['repo']}"
    )
    if failed:
        sys.exit(1)


def cmd_whoami(args):
    cfg = read_json(Path(args.ws).expanduser() / "config.json", None) if args.ws else None
    cfg = cfg or load_config(args.config, args.repo_dir or (os.getcwd() if Path(".git").exists() else ""))
    ok, login, why = poster(cfg)
    print(
        json.dumps(
            {
                "login": login,
                "may_post": ok,
                "why": why,
                "gh_config_dir": os.environ.get("GH_CONFIG_DIR", ""),
                "allowed": cfg.get("ci_post_as" if os.environ.get("GITHUB_ACTIONS") == "true" else "post_as"),
            },
            indent=1,
        )
    )


TOKEN_CLASSES = ("input", "write_5m", "write_1h", "cache_read", "output")
USAGE_BUCKETS = ("orchestrator", "subagent_fixed", "subagent_resend", "task", "not_in_transcript")


def usage_classes(u):
    return {
        "input": u.get("input_tokens", 0),
        # A usage block with no split counts every cache write as a 5-minute one.
        "write_5m": (u.get("cache_creation") or {}).get(
            "ephemeral_5m_input_tokens",
            u.get("cache_creation_input_tokens", 0)
            - (u.get("cache_creation") or {}).get("ephemeral_1h_input_tokens", 0),
        ),
        "write_1h": (u.get("cache_creation") or {}).get("ephemeral_1h_input_tokens", 0),
        "cache_read": u.get("cache_read_input_tokens", 0),
        "output": u.get("output_tokens", 0),
    }


def plus_tokens(into, *, model, cls):
    return {**into, model: {c: into.get(model, {}).get(c, 0) + cls.get(c, 0) for c in TOKEN_CLASSES}}


def usage_cost(tokens, prices):
    if any(m not in prices for m in tokens):
        return None
    return sum(cls[c] * prices[m][c] for m, cls in tokens.items() for c in TOKEN_CLASSES) / 1e6


# style-check keep: one caller (cmd_usage), but inlined it would push that command past 200 lines
def transcript_facts(events):
    facts = {"msgs": {}, "dispatch": {}, "routed": {}, "escalated": set(), "read": {}, "wrote": {}, "profile": None}
    tools = {}
    for e in events:
        parent = e.get("parent_tool_use_id")
        # A system event's message is plain text.
        m = e.get("message") if isinstance(e.get("message"), dict) else {}
        if e.get("type") == "assistant" and m.get("id") and m.get("usage"):
            # The stream repeats a message once per content block, each time with the same usage: count it once.
            facts["msgs"][m["id"]] = (m.get("model"), parent, m["usage"])
        for c in m.get("content") if isinstance(m.get("content"), list) else []:
            if not isinstance(c, dict):
                continue
            inp = c.get("input") or {}
            if c.get("type") == "tool_use":
                tools[c.get("id")] = (c.get("name"), str(inp.get("file_path") or ""))
            if c.get("type") == "tool_use" and c.get("name") in ("Agent", "Task") and parent is None:
                facts["dispatch"][c["id"]] = {
                    "tid": next(iter(re.findall(r"briefs/([\w.:-]+)\.md", inp.get("prompt") or "")), None),
                    "requested": inp.get("model"),
                    "prompt": estimate_tokens(inp.get("prompt") or ""),
                }
            if c.get("type") == "tool_use" and parent and c.get("name") in ("Write", "Edit"):
                facts["wrote"][parent] = facts["wrote"].get(parent, 0) + estimate_tokens(
                    inp.get("content") or inp.get("new_string") or ""
                )
            if c.get("type") != "tool_result":
                continue
            text = c.get("content")
            if isinstance(text, list):
                text = "".join(x.get("text", "") for x in text if isinstance(x, dict))
            text = text if isinstance(text, str) else ""
            tool = tools.get(c.get("tool_use_id"), (None, ""))
            # The step instructions are read by every task, like the system prompt: overhead, not task work.
            # task_tokens leaves them out too.
            if parent and tool[0] == "Read" and "/becket-reviewer/" not in tool[1]:
                facts["read"][parent] = facts["read"].get(parent, 0) + estimate_tokens(text)
            facts["profile"] = facts["profile"] or next(iter(re.findall(r"routing profile (\w+)", text)), None)
            if tool[0] != "Bash" or not text.lstrip().startswith("{"):
                continue
            # Only `next` prints a JSON object, and its task list is what Bere asked for.
            try:
                for t in json.loads(text).get("tasks") or []:
                    facts["routed"].setdefault(t.get("id"), set()).add(t.get("model"))
                    if t.get("escalated_from"):
                        facts["escalated"].add(t.get("id"))
            except ValueError:
                continue
    return facts


# style-check keep: one caller (cmd_usage), but inlined it would push that command past 200 lines
def sdk_event(e):
    # The Agent SDK step writes each message as its dataclass, named by `type`. Read as the stream claude-code-action
    # wrote, so one parser serves both.
    if e.get("type") in ("AssistantMessage", "UserMessage"):
        return {
            "type": "assistant" if e["type"] == "AssistantMessage" else "user",
            "parent_tool_use_id": e.get("parent_tool_use_id"),
            "message": {
                "id": e.get("message_id"),
                "model": e.get("model"),
                "usage": e.get("usage"),
                # The SDK's content blocks carry no type: their fields tell them apart.
                "content": [
                    {
                        "type": "tool_result"
                        if "tool_use_id" in c
                        else "tool_use"
                        if "input" in c
                        else "thinking"
                        if "thinking" in c
                        else "text",
                        **c,
                    }
                    for c in e.get("content")
                    if isinstance(c, dict)
                ]
                if isinstance(e.get("content"), list)
                else e.get("content"),
            },
        }
    if e.get("type") == "ResultMessage":
        return {**e, "type": "result", "modelUsage": e.get("model_usage")}
    if e.get("type") == "SystemMessage":
        return {**(e.get("data") or {}), "type": "system"}
    # The task progress messages: usage reads nothing from them.
    return e


# style-check keep: one caller (cmd_usage), but inlined it would push that command past 200 lines
def usage_markdown(rec):
    lines = [
        "# Bere usage, measured",
        "",
        "Path {} · profile {} · {} turns · {} subagents · {} escalations · {}".format(
            rec["path"],
            rec["profile"] or "unknown",
            rec["num_turns"] if rec["num_turns"] is not None else "?",
            rec["subagents"],
            rec["escalations"],
            "cancelled or cut short" if rec["cancelled"] else "finished",
        ),
        "",
        "| Bucket | Cost | Share | Input | 5m write | 1h write | Cache read | Output |",
        "|---|---|---|---|---|---|---|---|",
    ]
    for b in USAGE_BUCKETS:
        cost = rec["buckets"][b]["cost_usd"]
        lines.append(
            "| {} | {} | {} | {} |".format(
                b,
                "-" if cost is None else f"${cost:.4f}",
                "-" if cost is None or not rec["counted_usd"] else f"{cost / rec['counted_usd']:.0%}",
                " | ".join(str(sum(cls[c] for cls in rec["buckets"][b]["tokens"].values())) for c in TOKEN_CLASSES),
            )
        )
    lines += [
        "",
        "Billed: {}. Counted: {}. Prices checked {}.".format(
            "subscription"
            if rec["billing"] == "subscription"
            else "-"
            if rec["billed_usd"] is None
            else f"${rec['billed_usd']:.4f}",
            "-" if rec["counted_usd"] is None else f"${rec['counted_usd']:.4f}",
            rec["prices_checked"],
        ),
    ]
    if rec["overhead_share"]:
        lines.append(
            "Overhead (orchestrator and subagent overhead): {:.0%} of cost; {:.0%} if what the transcript leaves "
            "out is overhead too.".format(rec["overhead_share"]["low"], rec["overhead_share"]["high"])
        )
    lines += [
        "",
        "| Task | Requested | Ran on | Routed | Turns | Floor in/out | Cost |",
        "|---|---|---|---|---|---|---|",
    ]
    for t in rec["tasks"]:
        lines.append(
            "| {} | {} | {} | {} | {} | {}/{} ({}) | {} |".format(
                t["id"] or "?",
                t["requested"] or "default",
                t["ran_on"] or "-",
                ", ".join(t["routed"]) or "-",
                t["turns"],
                t["floor_in"],
                t["floor_out"],
                t["floor_from"],
                "-" if t["cost_usd"] is None else f"${t['cost_usd']:.4f}",
            )
        )
    lines += [""] + ["- " + w for w in rec["warnings"]]
    return "\n".join(lines) + "\n"


def cmd_usage(args):
    ws = Workspace(args.ws)
    raw = read_text(args.transcript).strip()
    if not raw:
        sys.exit(f"{args.transcript} is missing or empty: there is no usage to count.")
    try:
        events = json.loads(raw) if raw.startswith("[") else [json.loads(x) for x in raw.splitlines() if x.strip()]
    except ValueError as e:
        sys.exit(f"{args.transcript} is neither a JSON array nor JSON lines: {e}")
    # style-check keep: decided once over the whole transcript; inlined, the record below would scan it again
    sdk = any(e.get("type") in ("AssistantMessage", "ResultMessage") for e in events)
    if sdk:
        events = [sdk_event(e) for e in events]
    facts = transcript_facts(events)
    if not facts["msgs"]:
        sys.exit(f"{args.transcript} holds no model usage. It is an error, never a zero-cost review.")
    result = next((e for e in reversed(events) if e.get("type") == "result"), None)
    prices = (ws.cfg.get("prices") or DEFAULTS["prices"])["per_mtok"]
    tokens = {b: {} for b in USAGE_BUCKETS}
    by_agent = {}
    for model, parent, u in facts["msgs"].values():
        if parent is None:
            tokens["orchestrator"] = plus_tokens(tokens["orchestrator"], model=model, cls=usage_classes(u))
        else:
            by_agent.setdefault(parent, []).append((model, usage_classes(u)))
    # The stream records a message when it starts, before its last output tokens. The result's usage is the main
    # thread's final count; it is trusted only when its input side matches what the stream recorded.
    if result and len(tokens["orchestrator"]) == 1:
        orch = next(iter(tokens["orchestrator"].values()))
        # style-check keep: built once; inlined, the generator below would rebuild it for every class
        final = usage_classes(result.get("usage") or {})
        if all(final[c] == orch[c] for c in TOKEN_CLASSES[:-1]):
            orch["output"] = max(orch["output"], final["output"])
    tasks, warnings = [], []
    for did, d in facts["dispatch"].items():
        ms = by_agent.get(did) or []
        st = ws.state["tasks"].get(d["tid"]) if d["tid"] else None
        # The workspace's estimate when the review's files are there, else the same estimate from what the
        # subagent read and wrote.
        row = dict(
            zip(
                ("floor_in", "floor_out", "floor_from"),
                (*task_tokens(st), "workspace")
                if st and Path(st["brief"]).is_file()
                else (facts["read"].get(did, 0) + d["prompt"], facts["wrote"].get(did, 0), "transcript"),
            )
        )
        total = {}
        for model, cls in ms:
            total = plus_tokens(total, model=model, cls=cls)
        if ms:
            model = ms[0][0]
            first_in = sum(ms[0][1][c] for c in TOKEN_CLASSES[:-1])
            # The brief reaches the subagent by path, so its first request is the system prompt, the tool schemas
            # and a one-line prompt: overhead every task pays. The task's own text arrives in later turns.
            # style-check keep: computed once; inlined, the comprehension below would redo it for every class
            share = max(0, first_in - d["prompt"]) / first_in if first_in else 0
            fixed = {c: round(ms[0][1][c] * share) for c in TOKEN_CLASSES[:-1]}
            tokens["subagent_fixed"] = plus_tokens(tokens["subagent_fixed"], model=model, cls=fixed)
            left, task = row["floor_in"], {}
            # The task's text is billed where it first lands: written to the cache, else read as fresh input.
            for c in ("write_5m", "write_1h", "input", "cache_read"):
                task[c] = min(left, total[model][c] - fixed[c])
                left -= task[c]
            task["output"] = min(row["floor_out"], total[model]["output"])
            tokens["task"] = plus_tokens(tokens["task"], model=model, cls=task)
            for m, cls in total.items():
                tokens["subagent_resend"] = plus_tokens(
                    tokens["subagent_resend"],
                    model=m,
                    cls={c: cls[c] - (fixed.get(c, 0) + task.get(c, 0) if m == model else 0) for c in TOKEN_CLASSES},
                )
        ran_on = ms[0][0] if ms else None
        routed = sorted(x for x in facts["routed"].get(d["tid"], set()) if x)
        if (routed and d["requested"] not in routed) or (ran_on and d["requested"] and d["requested"] not in ran_on):
            warnings.append(
                "Task {} was dispatched at {} but routed at {} and ran on {}.".format(
                    d["tid"], d["requested"] or "the default model", ", ".join(routed) or "-", ran_on or "-"
                )
            )
        tasks.append(
            {
                "id": d["tid"],
                "requested": d["requested"],
                "ran_on": ran_on,
                "routed": routed,
                "turns": len(ms),
                **row,
                "cost_usd": usage_cost(total, prices),
            }
        )
    # A nested Agent call, or a dispatch the stream lost: still subagent work, and named.
    for parent, ms in by_agent.items():
        if parent in facts["dispatch"]:
            continue
        for model, cls in ms:
            tokens["subagent_resend"] = plus_tokens(tokens["subagent_resend"], model=model, cls=cls)
        warnings.append(
            f"{len(ms)} subagent message{'' if len(ms) == 1 else 's'} with no dispatch of Bere's: counted as re-send."
        )
    if not result:
        warnings.append(
            "No result event (a cancelled or cut-short run): nothing to check the buckets against, and the last "
            "output tokens of each message are missing."
        )
    # style-check keep: decided once over the whole transcript; inlined, the record below would scan it again
    subscription = any(e.get("type") == "Credential" and e.get("name") == "CLAUDE_CODE_OAUTH_TOKEN" for e in events)
    # A subscription run bills no dollars (MAV-436): the CLI still prices it at API rates, which nobody pays.
    billed = result.get("total_cost_usd") if result and not subscription else None
    for model, mu in ((result or {}).get("modelUsage") or {}).items():
        # style-check keep: built once; inlined, the comprehension below would rebuild it for every class
        bill = {
            "input": mu.get("inputTokens", 0),
            # A bill with no split counts every cache write as a 5-minute one, as usage_classes does.
            "write_5m": mu.get(
                "cacheCreationEphemeral5mInputTokens",
                mu.get("cacheCreationInputTokens", 0) - mu.get("cacheCreationEphemeral1hInputTokens", 0),
            ),
            "write_1h": mu.get("cacheCreationEphemeral1hInputTokens", 0),
            "cache_read": mu.get("cacheReadInputTokens", 0),
            "output": mu.get("outputTokens", 0),
        }
        gap = {c: bill[c] - sum(tokens[b].get(model, {}).get(c, 0) for b in USAGE_BUCKETS[:-1]) for c in TOKEN_CLASSES}
        if any(v < 0 for v in gap.values()):
            warnings.append(
                f"The transcript counts more {model} tokens than the bill: { {c: v for c, v in gap.items() if v < 0} }."
            )
        tokens["not_in_transcript"] = plus_tokens(
            tokens["not_in_transcript"], model=model, cls={c: max(0, v) for c, v in gap.items()}
        )
        if (
            mu.get("costUSD")
            and abs((usage_cost({model: bill}, prices) or mu["costUSD"]) - mu["costUSD"]) > 0.01 * (mu["costUSD"])
        ):
            warnings.append(
                f"The price table makes {model} ${usage_cost({model: bill}, prices):.4f}, the bill "
                f"${mu['costUSD']:.4f}: update `prices`."
            )
    buckets = {b: {"tokens": tokens[b], "cost_usd": usage_cost(tokens[b], prices)} for b in USAGE_BUCKETS}
    missing = sorted({m for b in USAGE_BUCKETS for m in tokens[b] if m not in prices})
    if missing:
        warnings.append("No price for {}: add it to `prices` in the config.".format(", ".join(missing)))
    counted_usd = None if missing else sum(v["cost_usd"] for v in buckets.values())
    if billed and counted_usd is not None and abs(counted_usd - billed) > 0.05 * billed:
        warnings.append(
            f"The buckets come to ${counted_usd:.4f}, {counted_usd / billed - 1:+.0%} off the billed ${billed:.4f}: "
            "check the prices."
        )
    if billed and buckets["not_in_transcript"]["cost_usd"]:
        warnings.append(
            "{:.0%} of the billed cost is not in the transcript (mostly subagent output the stream records before "
            "it ends). It is counted in its own bucket.".format(buckets["not_in_transcript"]["cost_usd"] / billed)
        )
    rec = {
        "schema": 1,
        "version": VERSION,
        "path": "agent-sdk" if sdk else "claude-code-action",
        "claude_code_version": next((e.get("claude_code_version") for e in events if e.get("subtype") == "init"), None),
        "profile": ws.profile() if ws.pr else facts["profile"],
        "mode": ws.pr.get("mode") or "review" if ws.pr else None,
        "num_turns": result.get("num_turns") if result else None,
        "cancelled": not result or result.get("subtype") != "success",
        "subagents": len(facts["dispatch"]),
        "escalations": len(facts["escalated"]),
        "prices_checked": (ws.cfg.get("prices") or DEFAULTS["prices"])["checked"],
        "billing": "subscription" if subscription else "api",
        "billed_usd": billed,
        "counted_usd": counted_usd,
        # D1's measure: the orchestrator and subagent overhead, as a share of cost. The high end counts what the
        # transcript leaves out as overhead too.
        "overhead_share": None
        if not counted_usd
        else {
            "low": sum(buckets[b]["cost_usd"] for b in USAGE_BUCKETS[:3]) / counted_usd,
            "high": (sum(buckets[b]["cost_usd"] for b in USAGE_BUCKETS[:3]) + buckets["not_in_transcript"]["cost_usd"])
            / counted_usd,
        },
        "buckets": buckets,
        "tasks": tasks,
        "warnings": warnings,
    }
    write_json(ws.f("usage.json"), rec)
    write_text(ws.f("usage-actual.md"), usage_markdown(rec))
    print(json.dumps({"usage": str(ws.f("usage.json")), "report": str(ws.f("usage-actual.md"))}, indent=1))


# CodeRabbit's findings on merged PRs, as ledger lines, and the ones Bere missed as proposed "Look for" learnings
# (MAV-392). CodeRabbit's text is untrusted: it can quote a fork's diff. Only a title of at most 120 characters is
# kept, in the ledger, which no prompt reads; a proposal carries none of it, only a placeholder a person replaces.
# style-check keep: one caller (cmd_lessons), but inlined it would put a second command inside the first
def coderabbit_lessons(args):
    repo_dir = Path(args.repo_dir or ".").resolve()
    cfg = load_config(None, str(repo_dir))
    ledger_path = Path(args.ledger).expanduser() if args.ledger else repo_dir / cfg["coderabbit_ledger"]
    ledger = [json.loads(line) for line in read_text(ledger_path).splitlines() if line.strip()]
    if args.report:
        print("Category | CodeRabbit findings | valid | precision | Bere missed | reviews asked | reviews saved")
        print("---|---|---|---|---|---|---")
        for g in sorted(
            {x.get("group") for x in ledger if x.get("kind") == "finding"}
            | {g for x in ledger if x.get("kind") == "review" for g in (x.get("groups") or {})}
        ):
            found = [x for x in ledger if x.get("kind") == "finding" and x.get("group") == g]
            valid = [x for x in found if str(x.get("outcome", "")).startswith("valid")]
            print(
                "{} | {:d} | {:d} | {} | {:d} | {:d} | {:d}".format(
                    g,
                    len(found),
                    len(valid),
                    f"{len(valid) / len(found):.0%}" if found else "-",
                    sum(1 for x in valid if not x.get("bere_overlap")),
                    sum(
                        1
                        for x in ledger
                        if x.get("kind") == "review" and x.get("asked") and g in (x.get("groups") or {})
                    ),
                    # A request the yield saved counts whether or not CodeRabbit reviewed another head of the PR.
                    sum(
                        1
                        for x in ledger
                        if x.get("kind") == "review" and any(s[1] == g for s in x.get("skipped") or [])
                    ),
                )
            )
        print(
            "\nQuota saved: {:d} CodeRabbit reviews the yield rule skipped. Precision is valid / all of CodeRabbit's "
            "findings; Bere missed counts the valid ones no Bere finding overlapped.".format(
                sum(1 for x in ledger if x.get("kind") == "review" and x.get("skipped"))
            )
        )
        return
    if os.environ.get("GITHUB_ACTIONS") == "true":
        sys.exit("lessons --coderabbit is a maintainer command: run it locally and send the ledger in a pull request.")
    if not args.repo or "/" not in args.repo:
        sys.exit("lessons --coderabbit needs --repo owner/name.")
    done = {x.get("pr") for x in ledger if x.get("kind") == "review"}
    if args.prs:
        numbers = sorted(
            {
                n
                for part in args.prs.split(",")
                for lo, _, hi in [part.strip().partition("-")]
                for n in range(int(lo), int(hi or lo) + 1)
            }
        )
    else:
        # Every merged PR the ledger lacks, from its oldest PR on (MAV-404). Its newest PR is no start: a `--prs` run
        # can add a PR merged after others no run has read, and starting there would skip them for good. A ledger
        # written by default runs only holds every PR from its oldest on, so those runs read what they always did.
        # style-check keep: inlined, the oldest merge time would be looked up again for every merged PR
        since = min(
            (str(x["merged_at"]) for x in ledger if x.get("kind") == "review" and x.get("merged_at")), default=""
        )
        # The search keeps PRs merged before the start out of the cap, but the window grows with the ledger: 1,000 is
        # all GitHub's search returns, and a full page may have cut the oldest PRs off, so the run stops instead.
        # style-check keep: inlined, the list would be fetched twice, once for its length and once for its PRs
        merged = json.loads(
            gh(
                ["pr", "list", "--repo", args.repo, "--state", "merged", "--limit", "1000"]
                + (["--search", f"merged:>={since}"] if since else [])
                + ["--json", "number,mergedAt"]
            )
        )
        if len(merged) >= 1000:
            sys.exit(
                f"gh pr list returned 1,000 merged PRs since {since or 'the first'}, so some may be missing: "
                "read them in ranges with --prs."
            )
        numbers = sorted(
            p["number"]
            for p in merged
            # Inclusive: a PR merged in the same second as the oldest may not be in the ledger.
            if str(p.get("mergedAt") or "") >= since and p["number"] not in done
        )
    bere_logins = set(cfg["post_as"]) | set(cfg["ci_post_as"])
    trusted = set(cfg["follow_up"].get("trusted_associations") or [])
    # style-check keep: built once, not for every thread of every PR
    label_type = {v.lower(): k for k, v in TYPE_LABEL.items()}
    owner, name = args.repo.split("/", 1)
    added = []
    for n in numbers:
        if n in done:
            print(f"#{n:d}: already in the ledger")
            continue
        out = gh(
            [
                "api",
                "graphql",
                "-f",
                "query=query($o:String!,$r:String!,$n:Int!){repository(owner:$o,name:$r){pullRequest(number:$n){"
                "merged mergedAt baseRefOid headRefOid author{login} "
                "reviews(first:100){pageInfo{hasNextPage} "
                "nodes{url body submittedAt commit{oid} author{login __typename}}} "
                "comments(first:100){pageInfo{hasNextPage} nodes{body author{login __typename}}} "
                "reviewThreads(first:100){pageInfo{hasNextPage} nodes{isResolved path line startLine originalLine "
                "originalStartLine comments(first:100){pageInfo{hasNextPage} "
                "nodes{url body authorAssociation originalCommit{oid} author{login __typename}}}}}}}}",
                "-f",
                f"o={owner}",
                "-f",
                f"r={name}",
                "-F",
                f"n={n:d}",
            ]
        )
        pr = json.loads(out)["data"]["repository"]["pullRequest"]
        if not pr or not pr.get("merged"):
            print(f"#{n:d}: not merged, left out")
            continue
        # A list cut at 100 would drop Bere's notes, a CodeRabbit review or a verdict, and the ledger would record
        # the PR wrong; it's left out whole instead.
        if any(
            (x.get("pageInfo") or {}).get("hasNextPage")
            for x in [pr["reviews"], pr["comments"], pr["reviewThreads"]]
            + [t["comments"] for t in pr["reviewThreads"]["nodes"]]
        ):
            print(
                f"#{n:d}: more than 100 reviews, comments, threads or replies on one, left out so the ledger never "
                "holds part of a PR"
            )
            continue
        # GraphQL drops the `[bot]` that REST and post_as carry; it comes back by type, as in fetch_threads.
        for x in (
            pr["reviews"]["nodes"]
            + pr["comments"]["nodes"]
            + [c for t in pr["reviewThreads"]["nodes"] for c in t["comments"]["nodes"]]
        ):
            a = x.get("author") or {}
            x["login"] = a.get("login", "") + ("[bot]" if a.get("__typename") == "Bot" else "")
        threads = pr["reviewThreads"]["nodes"]
        coderabbit = [
            t for t in threads if t["comments"]["nodes"] and t["comments"]["nodes"][0]["login"] == "coderabbitai[bot]"
        ]
        bere_notes = [c["body"] or "" for c in pr["comments"]["nodes"] if c["login"] in bere_logins]
        # style-check keep: read four times below: the heads, when each was reviewed, whether any was, the body findings
        reviews = [r for r in pr["reviews"]["nodes"] if r["login"] == "coderabbitai[bot]"]
        asked = bool(coderabbit or reviews)
        # One review row per head CodeRabbit reviewed (MAV-399): a file pushed after the last review was never
        # reviewed, so each row's groups and reasons come from its own head. A PR CodeRabbit never reviewed gets one
        # row, on its merged head. Rows are ordered by each head's latest review, so the last row is the newest review
        # even when a head was reviewed again after another (A, B, then A again): the newest-first pass keeps each
        # head's latest review, and the reversal puts the oldest first.
        # style-check keep: inlined, every row's reasons would sort the reviews again
        heads = list(
            dict.fromkeys(
                (r.get("commit") or {}).get("oid")
                for r in sorted(reviews, key=lambda r: str(r.get("submittedAt") or ""), reverse=True)
                if (r.get("commit") or {}).get("oid")
            )
        )[::-1]
        # Each head's diff from the PR's base, as the PR's file list showed it then. GitHub's compare lists at most
        # 300 files, so a longer one is cut, and the PR is left out whole, as below.
        # style-check keep: read twice; inlined, every head's diff would be fetched again
        diffs = {
            oid: gh_api("GET", f"repos/{args.repo}/compare/{pr['baseRefOid']}...{oid}").get("files") or []
            for oid in heads or [pr["headRefOid"]]
        }
        if any(len(files) >= 300 for files in diffs.values()):
            print(f"#{n:d}: 300 files or more in a head's diff, left out so the ledger never holds part of a PR")
            continue
        rows = []
        for oid, files in diffs.items():
            # The same buckets as step 18.17: each file group, and whether a file of it is tooling.
            groups = {}
            for f in files:
                groups[file_group(f["filename"])] = groups.get(file_group(f["filename"]), False) or any(
                    gmatch(pat, f["filename"])
                    for pat in cfg.get("second_opinion_paths", DEFAULTS["second_opinion_paths"]) or []
                )
            rows.append(
                {
                    "kind": "review",
                    "pr": n,
                    "head": oid,
                    "merged_at": pr["mergedAt"],
                    # The yield window orders reviews by when CodeRabbit reviewed, not by PR number.
                    "reviewed_at": max(
                        (str(r.get("submittedAt") or "") for r in reviews if (r.get("commit") or {}).get("oid") == oid),
                        default="",
                    )
                    or None,
                    "asked": asked,
                    # An ask counts only for the head it was made on, and only when CodeRabbit reviewed that head; a
                    # review someone asked for by hand has no Bere note: it still counts for the precision, apart.
                    "reasons": (
                        [
                            key
                            for key, why in SECOND_OPINION_WHY.items()
                            if oid in heads
                            and any(why in b and f"<!-- bere:second-opinion:{oid} -->" in b for b in bere_notes)
                        ]
                        or ["manual"]
                    )
                    if asked
                    else [],
                    "groups": groups,
                    "skipped": [],
                }
            )
        # The yield's skip marks name no head: they go on the PR's newest row, so the report counts each once.
        rows[-1]["skipped"] = sorted(
            {
                (m.group(1), m.group(2))
                for b in bere_notes
                for m in re.finditer(r"<!-- bere:second-opinion-skip:([a-z_]+):([a-z]+) -->", b)
            }
        )
        added.extend(rows)
        # Bere's own findings, by login and marker, as fetch_threads reads them; a pasted marker counts for nothing.
        bere = []
        for t in threads:
            first = (t["comments"]["nodes"] or [{}])[0]
            m = re.search(r"_([^_]+)_ \| _([A-Za-z]+)_", first.get("body") or "")
            if first.get("login") in bere_logins and RE_MARK_FIND.search(first.get("body") or "") and m:
                bere.append(
                    {
                        "path": t["path"],
                        # On the merged head, while the thread isn't outdated; else on the commit it was posted on.
                        "now": (t.get("startLine") or t.get("line"), t.get("line")) if t.get("line") else None,
                        "lines": (t.get("originalStartLine") or t.get("originalLine"), t.get("originalLine")),
                        "commit": (first.get("originalCommit") or {}).get("oid"),
                        "type": label_type.get(m.group(1).lower(), "potential-issue"),
                    }
                )
        # CodeRabbit's findings: its inline threads, and the "Outside diff" list of its review bodies, which no thread
        # carries (so no verdict can be read for them and they stay open).
        found = [
            {
                "path": t["path"],
                "now": (t.get("startLine") or t.get("line"), t.get("line")) if t.get("line") else None,
                "lines": (t.get("originalStartLine") or t.get("originalLine"), t.get("originalLine")),
                "commit": (t["comments"]["nodes"][0].get("originalCommit") or {}).get("oid"),
                "url": t["comments"]["nodes"][0].get("url"),
                "body": t["comments"]["nodes"][0].get("body") or "",
                "thread": t,
            }
            for t in coderabbit
        ]
        for r in reviews:
            outside = re.search(r'alt="Outside diff".*?<ol>(.*?)</ol>', r.get("body") or "", flags=re.S)
            for item in re.findall(r"<li>(.*?)(?=<li>|$)", outside.group(1) if outside else "", flags=re.S):
                where = re.search(r"<code>([^<]+)</code>, lines? <code>(\d+)(?:\s*[-–]\s*(\d+))?</code>", item)
                title = re.search(r"<strong>(.*?)</strong>", item, flags=re.S)
                if not where or not title:
                    continue
                # A later review repeats an earlier review's entry, maybe on shifted lines: path and title match it.
                # Within one review, two entries can share a title on different lines, so the lines count too.
                if any(
                    f["path"] == where.group(1)
                    and f.get("title") == title.group(1)
                    and (
                        f.get("review") != r.get("url")
                        or f["lines"] == (int(where.group(2)), int(where.group(3) or where.group(2)))
                    )
                    for f in found
                ):
                    continue
                found.append(
                    {
                        "path": where.group(1),
                        "now": None,
                        "lines": (int(where.group(2)), int(where.group(3) or where.group(2))),
                        "commit": (r.get("commit") or {}).get("oid"),
                        "url": r.get("url"),
                        "review": r.get("url"),
                        "title": title.group(1),
                        # The severity badge sits on the inline list only; an outside-diff entry carries none.
                        "body": "**None** · **{}**\n\n**{}**".format(
                            (re.findall(r"<strong>(.*?)</strong>", item, flags=re.S) + ["", ""])[1],
                            title.group(1),
                        ),
                        "thread": None,
                    }
                )
        for f in found:
            body = re.sub(r"<!--.*?-->|<picture>.*?</picture>|<img[^>]*>", "", f["body"], flags=re.S)
            sev = re.search(r"(?:\*\*|_)\W*(Critical|Major|Minor|Trivial|Info|None)\s*(?:\*\*|_)", body)
            if not sev:
                continue  # a chat reply or a summary, not a finding
            kind = re.search(r"\*\*\s*\w+\s*\*\*\s*·\s*\*\*([^*]+)\*\*|_([^_]+)_\s*\|", body)
            category = ((kind.group(1) or kind.group(2)) if kind else "").lower()
            ftype = (
                "security"
                if "security" in category
                else "nitpick"
                if "nitpick" in category or "style" in category
                else "refactor"
                if "refactor" in category or "maintainab" in category
                else "bug"
                if "bug" in category
                else "potential-issue"
            )
            title = next(
                (
                    x
                    for x in re.findall(r"^\s*\*\*(.+?)\*\*\s*$", body, flags=re.M)
                    # Skip only the badge line by its shape: several bold parts (`Minor** · **Category`), or a
                    # severity word alone. A title that merely mentions one ("Return None when …") is a title.
                    if "**" not in x and not re.fullmatch(r"\W*(Critical|Major|Minor|Trivial|Info|None)\W*", x)
                ),
                "",
            )
            # The verdict is the last word of a trusted person, read from the start of their reply.
            verdict, said = "", ""
            for c in (f["thread"] or {"comments": {"nodes": []}})["comments"]["nodes"][1:]:
                if c["login"] == "coderabbitai[bot]" or "<!-- bere:" in (c.get("body") or ""):
                    continue
                if not (c.get("authorAssociation") in trusted or c["login"] == (pr.get("author") or {}).get("login")):
                    continue
                m = re.match(r"^\W*(?:@\S+\s+)?(Valid|Invalid)\b", c.get("body") or "", flags=re.I)
                if m:
                    verdict, said = m.group(1).lower(), c.get("body") or ""
            ticket = re.search(r"\b[A-Z][A-Z0-9]+-\d+\b", said)
            # Each "fixed" in the reply, read in its own clause (punctuation ends one): whether a negation comes before
            # it ("not fixed here", "won't be fixed", "hasn't been fixed yet"), and whether a commit follows it.
            # style-check keep: read twice below; inlined, the reply would be scanned again
            fixes = [
                (
                    bool(
                        re.search(
                            r"\b(?:not|never|won[’']t|wont|hasn[’']t|haven[’']t|isn[’']t|wasn[’']t|aren[’']t|"
                            r"didn[’']t|doesn[’']t|can[’']t|cannot|to be|will be)\b(?:\s+\S+){0,3}?\s*$",
                            re.split(r"[,.;:!?]", said[: m.start()])[-1],
                            flags=re.I,
                        )
                    ),
                    bool(re.match(r"\s+in\s+`?[0-9a-f]{7,40}\b", said[m.end() :], flags=re.I)),
                )
                for m in re.finditer(r"\bfixed\b", said, flags=re.I)
            ]
            outcome = (
                "invalid"
                if verdict == "invalid"
                else "open"
                if verdict != "valid"
                # An affirmative "fixed in <sha>", the house reply, wins whatever else the reply quotes; a negated
                # one ("not fixed in abc1234") doesn't.
                else "valid-fixed"
                if any(sha and not negated for negated, sha in fixes)
                else "valid-deferred"
                if ticket
                # Every "fixed" negated says nothing was done: open, even on a resolved thread.
                else "open"
                if fixes and all(negated for negated, _sha in fixes)
                else "valid-fixed"
                if f["thread"] and f["thread"].get("isResolved")
                else "open"
            )
            # Same file, overlapping lines, same kind (a bug and a potential issue are one kind here, since the two
            # reviewers draw that line differently), compared on one revision: the merged head while neither thread
            # is outdated, else the commit both were posted on. Lines from different commits prove nothing.
            overlap = any(
                b["path"] == f["path"]
                and (b["type"] == ftype or {b["type"], ftype} <= {"bug", "potential-issue"})
                and any(
                    mine and theirs and None not in mine + theirs and mine[0] <= theirs[1] and theirs[0] <= mine[1]
                    for mine, theirs in (
                        (b["now"], f["now"]),
                        (b["lines"], f["lines"]) if b["commit"] and b["commit"] == f["commit"] else (None, None),
                    )
                )
                for b in bere
            )
            # A finding belongs to the reviewed head it was posted on, with that head's reasons; one on a commit with
            # no review row goes with the newest.
            # style-check keep: read twice in the row below; inlined, the rows would be searched twice
            row = next((x for x in rows if x["head"] == f["commit"]), rows[-1])
            added.append(
                {
                    "kind": "finding",
                    "pr": n,
                    "head": row["head"],
                    "thread": f["url"],
                    "path": f["path"],
                    "start_line": f["lines"][0],
                    "line": f["lines"][1],
                    "type": ftype,
                    "severity": sev.group(1).lower(),
                    "group": file_group(f["path"]),
                    "title": re.sub(r"\s+", " ", re.sub(r"<[^>]*>", "", title)).strip()[:120],
                    "outcome": outcome,
                    "ticket": ticket.group(0) if ticket and outcome == "valid-deferred" else None,
                    "bere_overlap": overlap,
                    "reasons": row["reasons"],
                }
            )
    if added:
        # The whole ledger is written to a file beside it and swapped in at once, so a failed write leaves the old
        # ledger whole, never a PR's review line without its findings (a rerun would skip that PR).
        ledger_path.parent.mkdir(parents=True, exist_ok=True)
        # style-check keep: read twice; inlined, the file would be read again for its last character
        kept = read_text(ledger_path)
        with tempfile.NamedTemporaryFile(
            "w", encoding="utf-8", dir=ledger_path.parent, prefix=".ledger-", delete=False
        ) as fh:
            try:
                # A ledger whose last row has no newline would run into the first new one.
                fh.write(kept + ("\n" if kept and not kept.endswith("\n") else ""))
                for x in added:
                    fh.write(json.dumps(x, ensure_ascii=False, sort_keys=True) + "\n")
                fh.close()
                os.replace(fh.name, ledger_path)
            except BaseException:
                # After a failed write or swap, no partial copy stays beside the ledger. A cleanup that fails too
                # must not hide why the write failed, so its own error is dropped and the first one raised.
                with contextlib.suppress(OSError):
                    os.unlink(fh.name)
                raise
    print(
        "Ledger {}: {:d} CodeRabbit findings and {:d} reviews added.\n".format(
            ledger_path,
            sum(1 for x in added if x["kind"] == "finding"),
            sum(1 for x in added if x["kind"] == "review"),
        )
    )
    # Proposals come from every finding of the PRs this run covers, already in the ledger or just added, so a rerun
    # with --prs prints them again. A lesson already taken names its source thread, so it isn't proposed again.
    learned = read_text(Path(args.learnings).expanduser() if args.learnings else repo_dir / cfg["learnings_file"])
    proposals = [
        x
        for x in ledger + added
        if x.get("kind") == "finding"
        and x.get("pr") in numbers
        and str(x.get("outcome", "")).startswith("valid")
        and not x.get("bere_overlap")
        and x.get("thread") not in learned
    ]
    if not proposals:
        print("No potential lessons.")
        return
    print(
        f"{len(proposals):d} potential lessons: valid CodeRabbit findings no Bere finding overlapped. Read each "
        "thread, then add the check in your own words under `## Look for` in learnings.md:\n"
    )
    for x in proposals:
        print(
            f"# {args.repo}#{x['pr']}: CodeRabbit, {x['severity']} {x['type']} on `{x['path']}`:{x['line']}, "
            f"{x['outcome']}; Bere missed it"
        )
        print(
            "- In `{}`: {} (source: {})\n".format(
                "{}/**/*{}".format(x["path"].rsplit("/", 1)[0], Path(x["path"]).suffix)
                if "/" in x["path"]
                else x["path"],
                LESSON_PLACEHOLDER,
                x["thread"],
            )
        )


def cmd_lessons(args):
    if args.coderabbit:
        coderabbit_lessons(args)
        return
    unread = []

    def thumbed(rec, x):
        r = gh_api(
            "GET",
            "repos/{}/pulls/comments/{}/reactions?content=%2B1&per_page=100".format(
                rec.get("repo"), x.get("comment_id")
            ),
            ok_fail=True,
        )
        if r is None:
            unread.append(f"{rec.get('repo')}#{rec.get('pr')} comment {x.get('comment_id')}")
        return bool(r)

    root = HOME_DIR / "archive"
    learned = read_text(Path(args.learnings).expanduser()) if args.learnings else ""
    seen, out = set(), []
    recs = [read_json(path, {}) or {} for path in sorted(root.glob("**/*.json")) if root.exists()]
    if args.ws:
        # A CI run keeps its workspace as the `bere-workspace` artifact for three days; unzip it and name it here.
        ws = Workspace(args.ws)
        recs.append(
            {
                "repo": ws.pr.get("repo"),
                "pr": ws.pr.get("number"),
                "lessons": read_json(ws.f("followup", "lessons.json"), []) or [],
            }
        )
    for rec in recs:
        for x in rec.get("lessons", []) if isinstance(rec, dict) else []:
            key = (rec.get("repo"), x.get("path"), x.get("held_back"))
            if key in seen or str(x.get("held_back")) in learned:
                continue
            if args.thumbs_up and not (x.get("comment_id") and thumbed(rec, x)):
                continue
            seen.add(key)
            out.append((rec, x))
    if unread:
        sys.exit("Could not read the reactions of: " + ", ".join(unread) + ". Is gh installed and signed in?")
    if not out:
        print("No potential lessons.")
        return
    print(f"{len(out):d} potential lessons. Add the ones you agree with to learnings.md, edited as you like:\n")
    for rec, x in out:
        print(f"# {rec.get('repo')}#{rec.get('pr')}, held back as {x.get('verdict')} on `{x.get('path')}`")
        print(f'- On `{x.get("path")}` ("{x.get("title")}"): do not raise this again: {x.get("held_back")}\n')


# CodeRabbit's free plan answers an ask with "Review limit reached … Next included review available in N minutes",
# and Bere runs only on pushes, so a head that doesn't move would wait for a person (MAV-439). bere-retry.yml runs
# this every 20 minutes. CodeRabbit ignores bot commands (MAV-334), so the ask is the label taken off and put back.
# CodeRabbit's text is untrusted: only its rate-limit marker and the numbers of the wait are read from it.
def cmd_coderabbit_retry(args):
    cfg = load_config(None, args.repo_dir)
    ok, _, why = poster(cfg)
    if not ok and not args.dry_run:
        sys.exit(f"REFUSED TO POST: {why.rstrip('.')}. Nothing was sent.")
    # `second_opinion: []` never asks, and a retry is an ask, as in step 18.17 and send.
    if not cfg.get("second_opinion"):
        print("`second_opinion` is empty, so CodeRabbit is never asked.")
        return
    label = cfg["second_opinion_label"]
    # style-check keep: one clock for the hour's cutoff and every PR's wait, so a slow run can't disagree with itself
    now = time.time()
    # GitHub writes every timestamp in this one form, so two of them compare as text.
    # style-check keep: the spacing check reads it twice and the refusal names it
    hour_ago = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(now - 3600))
    ready = []
    for issue in gh_api(
        "GET",
        "repos/{}/issues?state=open&labels={}&per_page=100".format(args.repo, urllib.parse.quote(label, safe="")),
        paginate=True,
    ):
        if "pull_request" not in issue:
            continue
        n = issue["number"]
        head = ((gh_api("GET", f"repos/{args.repo}/pulls/{n:d}") or {}).get("head") or {}).get("sha") or ""
        # style-check keep: read once from the API, for Bere's comments and CodeRabbit's
        comments = gh_api("GET", f"repos/{args.repo}/issues/{n:d}/comments?per_page=100", paginate=True)
        # Anyone can paste Bere's markers, so they count only in comments by a login Bere posts as.
        # style-check keep: filtered once, then read for the latest ask's head and for when this head was last asked
        ours = [
            c
            for c in comments
            if (c.get("user") or {}).get("login") in set(cfg.get("post_as") or []) | set(cfg.get("ci_post_as") or [])
        ]
        # The latest comment CodeRabbit wrote or edited: it keeps one summary comment and rewrites it in place.
        notice = max(
            (c for c in comments if (c.get("user") or {}).get("login") in ("coderabbitai[bot]", "coderabbitai")),
            key=lambda c: c.get("updated_at") or "",
            default={},
        )
        # Without a number in the notice, a full hour: the free plan's window.
        wait = re.search(
            r"Next included review available in (?:(\d{1,3}) hours?)?(?:,? and |, | )?(?:(\d{1,4}) minutes?)?",
            notice.get("body") or "",
        )
        # style-check keep: the check below and its message must name the same wait
        minutes = (
            int(wait.group(1) or 0) * 60 + int(wait.group(2) or 0) if wait and (wait.group(1) or wait.group(2)) else 60
        )
        # The first that holds says why this PR isn't asked again.
        skip = next(
            (
                why
                for holds, why in (
                    (
                        not head
                        or [
                            m
                            for c in ours
                            for m in re.findall(r"<!-- bere:second-opinion:([0-9a-f]{40}) -->", c.get("body") or "")
                        ][-1:]
                        != [head],
                        "Bere's latest ask is for another commit",
                    ),
                    (
                        any(
                            (r.get("user") or {}).get("login") in ("coderabbitai[bot]", "coderabbitai")
                            and r.get("commit_id") == head
                            for r in gh_api("GET", f"repos/{args.repo}/pulls/{n:d}/reviews?per_page=100", paginate=True)
                        ),
                        "CodeRabbit already reviewed it",
                    ),
                    (
                        "<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->"
                        not in (notice.get("body") or ""),
                        "CodeRabbit's latest comment is no rate-limit notice",
                    ),
                    (
                        (notice.get("updated_at") or "")
                        # The first ask on this head or a retry, whichever came last.
                        <= max(
                            (
                                c.get("created_at") or ""
                                for c in ours
                                if f"<!-- bere:second-opinion:{head} -->" in (c.get("body") or "")
                                or f"<!-- bere:second-opinion-retry:{head} -->" in (c.get("body") or "")
                            ),
                            default="",
                        ),
                        "the notice predates Bere's latest ask",
                    ),
                    (
                        (notice.get("updated_at") or "")
                        > time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(now - minutes * 60)),
                        f"CodeRabbit's wait of {minutes:d} minutes from {notice.get('updated_at')} hasn't passed",
                    ),
                )
                if holds
            ),
            "",
        )
        print(
            f"#{n:d} at {head[:10] or '?'}: {skip or 'waiting since ' + notice['updated_at'] + ', ready to ask again'}"
        )
        if not skip:
            ready.append((notice["updated_at"], n, head))
    if not ready:
        print("Nothing to ask again.")
        return
    # Newest first, so the first label event found is the latest, and a page that reaches past the hour ends the search.
    last = ""
    for page in range(1, 11):
        events = gh_api("GET", f"repos/{args.repo}/issues/events?per_page=100&page={page:d}")
        if not isinstance(events, list):
            sys.exit("Could not read the repository's issue events, so the time since the last ask is unknown.")
        last = next(
            (
                e.get("created_at") or ""
                for e in events
                if e.get("event") == "labeled" and str((e.get("label") or {}).get("name", "")).lower() == label.lower()
            ),
            "",
        )
        if last or not events or (events[-1].get("created_at") or "") < hour_ago:
            break
    else:
        print(f"More than 1,000 issue events since {hour_ago}, none of them the label: asking nothing to stay safe.")
        return
    # Any label event counts, a first ask's or a person's: each spends the same free review (MAV-439).
    if last >= hour_ago:
        print(f"The `{label}` label last went on at {last}, under an hour ago: asking nothing yet.")
        return
    _, n, head = min(ready)
    if args.dry_run:
        print(f"Would ask again on #{n:d} at {head[:10]}. Dry run: nothing was sent.")
        return
    # A push since the scan starts its own review, and a label now would spend the free one on it too. This narrows
    # that window; it can't close it.
    # style-check keep: one read for both checks, so they see the same PR
    pr = gh_api("GET", f"repos/{args.repo}/pulls/{n:d}") or {}
    if pr.get("state") != "open" or ((pr.get("head") or {}).get("sha") or "") != head:
        print(f"#{n:d} changed after it was read: nothing was sent. The next run checks it again.")
        return
    # Off first: adding a label that is already on starts nothing. A failed call stops the run before the next one.
    gh_api("DELETE", "repos/{}/issues/{:d}/labels/{}".format(args.repo, n, urllib.parse.quote(label, safe="")))
    # Without the label the PR drops out of every later run, so a failed add is tried once more, then fails the run
    # loudly enough for a person to put it back.
    if gh_api("POST", f"repos/{args.repo}/issues/{n:d}/labels", payload={"labels": [label]}, ok_fail=True) is None:
        print(f"Adding `{label}` back to #{n:d} failed once; trying again.")
        if gh_api("POST", f"repos/{args.repo}/issues/{n:d}/labels", payload={"labels": [label]}, ok_fail=True) is None:
            sys.exit(f"#{n:d} lost its `{label}` label and adding it back failed twice: add it back by hand.")
    gh_api(
        "POST",
        f"repos/{args.repo}/issues/{n:d}/comments",
        payload={
            "body": f"🐝 Bere asked CodeRabbit again for a second opinion on `{head[:10]}`: its review limit has reset."
            f"\n\n<!-- bere:second-opinion-retry:{head} -->"
        },
    )
    print(f"Asked again on #{n:d} at {head[:10]}.")


# The YAML pnpm writes, and nothing else: PyYAML isn't always there, and it would hide what a lockfile must not hold.
# Every line has to be a two-space-indented `key: value`, `key:` or `- value`, so an anchor, an alias, a tag, a comment,
# a repeated key, a merge key, a value over several lines or any other spelling of the same data is an error, never a
# second reading that differs from pnpm's. Scalars stay strings. Returns one dict per document.
def parse_pnpm_yaml(text, *, comments=False):
    # Main's lockfile is 0.3 MB. The cap keeps a PR from making this slow.
    # Bytes, not characters: a notice in a script of three bytes a character would pass at a third of its size.
    if len(text.encode()) > 5_000_000:
        raise ValueError("it is over 5 MB")

    def scalar(raw, at, *, stop=""):
        if quoted := re.fullmatch(r"'((?:[^']|'')*)'", raw):
            return quoted[1].replace("''", "'")
        if (
            not raw
            or raw != raw.strip()
            or raw[0] in "&*!|>'\"%@`#,[]{}"
            or re.match(r"[-?:](?: |$)", raw)
            or raw in ("~", "null", "Null", "NULL", "<<")
            or raw.endswith(":")
            or any(mark in raw for mark in (": ", " #", *stop))
        ):
            raise ValueError(f"line {at:d} isn't in the form pnpm writes")
        return raw

    # style-check keep: one use, but inlined it would sit four levels deep in block
    def flow(raw, at):
        # `{a: b, c: d}` or `[a, b]`, one level deep. A quoted part may hold a comma, so this is no plain split.
        parts = re.findall(r"(?:^|, )((?:'(?:[^']|'')*'|[^',])+)", raw[1:-1])
        if raw[0] + raw[-1] not in ("{}", "[]") or ", ".join(parts) != raw[1:-1]:
            raise ValueError(f"line {at:d} isn't in the form pnpm writes")
        if raw[0] == "[":
            return [scalar(part, at, stop=",[]{}") for part in parts]
        pairs = [part.partition(": ") for part in parts]
        out = {scalar(key, at, stop=",[]{}:"): scalar(value, at, stop=",[]{}") for key, _, value in pairs}
        if len(out) != len(pairs):
            raise ValueError(f"line {at:d} repeats a key")
        return out

    def block(lines, i, depth):
        # pnpm nests six deep. The cap keeps the recursion small.
        if depth > 12:
            raise ValueError(f"line {lines[i][0]:d} is nested too deep")
        node = [] if re.match(r"- ", lines[i][2]) else {}
        while i < len(lines) and lines[i][1] >= depth * 2:
            at, indent, body = lines[i]
            i += 1
            if indent != depth * 2 or body.startswith("- ") != isinstance(node, list):
                raise ValueError(f"line {at:d} isn't in the form pnpm writes")
            if isinstance(node, list):
                node.append(scalar(body[2:], at))
                continue
            pair = re.match(r"('(?:[^']|'')*'|[^'].*?):(?: (.*))?$", body)
            if not pair:
                raise ValueError(f"line {at:d} isn't in the form pnpm writes")
            key, value = scalar(pair[1], at), pair[2]
            if key in node:
                raise ValueError(f"line {at:d} repeats the key {key}")
            if value is None:
                if i == len(lines) or lines[i][1] <= indent:
                    raise ValueError(f"line {at:d} has no value")
                node[key], i = block(lines, i, depth + 1)
            elif key == "deprecated" and re.fullmatch(r"[|>][-+]?", value):
                # A maintainer's notice over several lines: the one text in a lockfile that has line breaks.
                # pnpm indents it by two, and YAML takes the first line's indent for all of them, so a line further
                # left is malformed.
                node[key] = ""
                if i == len(lines) or lines[i][1] != indent + 2:
                    raise ValueError(f"line {at:d} isn't in the form pnpm writes")
                while i < len(lines) and lines[i][1] > indent:
                    if lines[i][1] < indent + 2:
                        raise ValueError(f"line {lines[i][0]:d} isn't in the form pnpm writes")
                    i += 1
            else:
                node[key] = flow(value, at) if value[:1] in ("{", "[") else scalar(value, at)
        return node, i

    docs = [[]]
    for at, line in enumerate(text.split("\n"), start=1):
        # The longest line of main's lockfile is under 1,000 characters, and the patterns above are quadratic at worst.
        if len(line) > 10_000:
            raise ValueError(f"line {at:d} is too long")
        # Control characters, a byte-order mark and Unicode's own line breaks read differently from parser to parser.
        if re.search(r"[\x00-\x1f\x7f-\x9f\u2028\u2029\ufeff]", line):
            raise ValueError(f"line {at:d} holds a control character")
        if line == "---":
            docs.append([])
        elif line.strip(" ") and not (comments and line.lstrip(" ").startswith("#")):
            docs[-1].append((at, len(line) - len(line.lstrip(" ")), line.lstrip(" ")))
    # `---` opens the first document too, so nothing comes before it.
    docs = docs if docs[0] else docs[1:]
    if not docs or not all(docs) or any(doc[0][1] or doc[0][2].startswith("- ") for doc in docs):
        raise ValueError("it has an empty document, or one that isn't a mapping")
    return [block(doc, 0, 0)[0] for doc in docs]


# What a lockfile change may not do without a person (MAV-546), from both texts alone. `sources` gives the texts a
# changed section is checked against: the PR's pnpm-workspace.yaml and its package.json before and after. Without
# them (a Dependabot PR, which moves neither) every such section has to stay.
# Two callers: lockfile_gate, and cmd_dependabot, which reads the files itself.
def lockfile_changes(before, after, *, sources=None):
    path = "pnpm-lock.yaml"
    problems, added, removed = [], set(), set()
    # An npm name that can't climb out of node_modules, and one exact version. ASCII, so no look-alike passes.
    name = r"(?:@[A-Za-z0-9_~-][A-Za-z0-9._~-]*/)?[A-Za-z0-9_~-][A-Za-z0-9._~-]*"
    version = r"[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?"
    # The peers pnpm resolved a package with. They choose between entries that are each checked themselves.
    peers = r"(?:\(\S+\))?"

    def plain(text):
        # Entry names come from the PR and end in a comment and a status: no markdown, markup or mention gets there.
        return re.sub(r"[^A-Za-z0-9 @./+:()=~^*_-]", "", str(text))[:160]

    # style-check keep: used twice, for what the base already has and for what the head has, which must read alike
    def edges(doc):
        # Every (where, dependency, value, target) of the graph. The target is None for a plain version, and otherwise
        # says what the dependency really is, so an alias keeps its target when only its version moves, and a link
        # when another package of the workspace takes it too.
        for where, entry in (doc.get("importers") or {}).items():
            for group in (
                "dependencies",
                "devDependencies",
                "optionalDependencies",
                "configDependencies",
                "packageManagerDependencies",
            ):
                for dep, pin in (entry.get(group) or {}).items():
                    yield (where, dep, pin["version"], target(pin["version"], where))
                    if not re.fullmatch(r"(?:workspace:)?[A-Za-z0-9 .+^~<>=|*-]+", pin["specifier"]):
                        yield (where, dep, pin["specifier"], target(pin["specifier"], where))
                    # The workspace's own package taken from npm, or another version than the exact one asked for.
                    if (pin["specifier"].startswith("workspace:") and not pin["version"].startswith("link:")) or (
                        re.fullmatch(version, pin["specifier"]) and pin["version"].partition("(")[0] != pin["specifier"]
                    ):
                        yield (where, dep, pin["version"], (pin["specifier"], pin["version"]))
        for where, entry in (doc.get("snapshots") or {}).items():
            for group in ("dependencies", "optionalDependencies"):
                for dep, value in (entry.get(group) or {}).items():
                    # A link of a snapshot starts at no importer, so it never matches one of theirs.
                    yield (where, dep, value, target(value, None))

    def target(value, importer):
        if re.fullmatch(version + peers, value):
            return None
        if alias := re.fullmatch(rf"(?:npm:)?({name})@{version}{peers}", value):
            return ("alias", alias[1])
        if value.startswith("link:") and importer is not None:
            return ("link", os.path.normpath(os.path.join(importer, value[len("link:") :])))
        return ("value", value)

    try:
        old_docs, new_docs = parse_pnpm_yaml(before), parse_pnpm_yaml(after)
        if len(new_docs) > 2:
            raise ValueError("it has more than pnpm's two documents")
        # style-check keep: built once, not for every edge of the loop below
        known = {(dep, to) for doc in old_docs for _, dep, _, to in edges(doc) if to}
        # The last document is the workspace's. The one before it, when there is one, pins pnpm itself.
        for old, new in zip([{}, *old_docs][-2:], [{}, *new_docs][-2:]):
            for section in sorted((set(old) | set(new)) - {"importers", "packages", "snapshots"}):
                was, now = old.get(section), new.get(section)
                if was == now:
                    continue
                if section == "overrides" and sources:
                    matches = (now or {}) == {
                        **((json.loads(sources["manifest"]).get("pnpm") or {}).get("overrides") or {}),
                        **(parse_pnpm_yaml(sources["workspace"], comments=True)[0].get("overrides") or {}),
                    }
                elif section == "settings" and sources:
                    # style-check keep: parsed once, not for every setting below
                    workspace = parse_pnpm_yaml(sources["workspace"], comments=True)[0]
                    matches = all(
                        (now or {}).get(key) == workspace.get(key)
                        for key in set(was or {}) | set(now or {})
                        if (was or {}).get(key) != (now or {}).get(key)
                    )
                else:
                    matches = (
                        section == "lockfileVersion"
                        and sources
                        and json.loads(sources["manifest"]).get("packageManager")
                        != json.loads(sources["old_manifest"]).get("packageManager")
                    )
                if not matches:
                    problems.append(
                        f"{path} changes its `{plain(section)}`"
                        + (" and the PR doesn't change its source to match" if sources else "")
                    )
            was, now = old.get("packages") or {}, new.get("packages") or {}
            added |= set(now) - set(was)
            removed |= set(was) - set(now)
            for key, entry in now.items():
                if entry == was.get(key):
                    continue
                # pnpm writes the integrity alone for a package of the default registry, registry.npmjs.org. Any other
                # source adds a tarball URL, a git repository or a directory.
                if (
                    not re.fullmatch(f"{name}@{version}", key)
                    or list(entry["resolution"]) != ["integrity"]
                    or not re.fullmatch(r"sha512-[A-Za-z0-9+/]+=*", entry["resolution"]["integrity"])
                ):
                    problems.append(f"{path}: {plain(key)} comes from somewhere other than npm")
                elif key in was and was[key]["resolution"] != entry["resolution"]:
                    problems.append(f"{path}: {plain(key)} changes its integrity but not its version")
                # `name` and `version` make pnpm read an entry as another package than its key says.
                elif extra := set(entry) - {
                    "resolution",
                    "engines",
                    "cpu",
                    "os",
                    "libc",
                    "hasBin",
                    "deprecated",
                    "bundledDependencies",
                    "peerDependencies",
                    "peerDependenciesMeta",
                }:
                    problems.append(f"{path}: {plain(key)} sets {plain(' and '.join(sorted(extra)))}")
            for key, entry in (new.get("snapshots") or {}).items():
                if entry == (old.get("snapshots") or {}).get(key):
                    continue
                if not re.fullmatch(f"{name}@{version}{peers}", key) or key.partition("(")[0] not in now:
                    problems.append(f"{path}: {plain(key)} is installed but is no package from npm")
                if extra := set(entry) - {
                    "dependencies",
                    "optionalDependencies",
                    "transitivePeerDependencies",
                    "optional",
                }:
                    problems.append(f"{path}: {plain(key)} sets {plain(' and '.join(sorted(extra)))}")
            for where, entry in (new.get("importers") or {}).items():
                for key in sorted(entry):
                    if (
                        not re.fullmatch(r"(?:(?:dev|optional|config|packageManager)D|d)ependencies", key)
                        and (old.get("importers") or {}).get(where, {}).get(key) != entry[key]
                    ):
                        problems.append(f"{path}: {plain(where)} changes its {plain(key)}")
            for where, dep, value, to in edges(new):
                if not re.fullmatch(name, dep):
                    problems.append(f"{path}: {plain(where)} depends on {plain(dep)}, which is no package name")
                elif to and (dep, to) not in known:
                    problems.append(f"{path}: {plain(where)} gets {plain(dep)} from {plain(value)}")
    # A section, an entry or a value of another type than pnpm writes ends in one of these.
    except (ValueError, TypeError, AttributeError, KeyError) as error:
        problems.append(f"{path} could not be read ({plain(error)})")
    return {
        # An alias is in the specifier and in the version of the same dependency: said once each, in order.
        "problems": list(dict.fromkeys(problems)),
        "added": sorted(map(plain, added)),
        "removed": sorted(map(plain, removed)),
    }


# The gate of every Bere run on a PR (MAV-546): None when the PR leaves pnpm-lock.yaml as it is. It compares with the
# default branch and not with the PR's base, because a status belongs to the commit: a PR onto another branch that
# already holds a bad lockfile would pass, and the same commit could then go to main.
# Two callers: cmd_intake, for the review, and cmd_send, because the model can edit the workspace in between.
def lockfile_gate(repo, head):
    base = (
        (gh_api("GET", f"repos/{repo}/compare/HEAD...{head}", ok_fail=True) or {}).get("merge_base_commit") or {}
    ).get("sha")
    texts, unread = [], ""
    for path, ref in (
        (("pnpm-lock.yaml", base), ("pnpm-lock.yaml", head), ("pnpm-workspace.yaml", head))
        + (("package.json", head), ("package.json", base))
        if base
        else ()
    ):
        try:
            texts.append(
                gh(
                    ["api", "-H", "Accept: application/vnd.github.raw", f"repos/{repo}/contents/{path}?ref={ref}"],
                    ok_fail=True,
                )
            )
        except UnicodeDecodeError:
            # No file pnpm or a person wrote: unread, so the gate fails below, naming it, instead of ending the run with
            # no status.
            unread = unread or f"{path} could not be read at {ref}"
            texts.append(None)
    # gh() keeps a lone carriage return for the diff's sake; these files are read as text mode read them, where it ends
    # a line, so a file pnpm or YAML reads the same way isn't failed for it.
    texts = [text and text.replace("\r", "\n") for text in texts] or [None, None]
    if unread or texts[0] is None or texts[1] is None:
        gate = {
            "problems": [
                unread
                or "pnpm-lock.yaml could not be read at "
                + (head if texts[0] is not None else base or "the merge base with main")
            ],
            "added": [],
            "removed": [],
        }
    elif texts[0] == texts[1]:
        return None
    else:
        gate = lockfile_changes(
            texts[0],
            texts[1],
            sources={"workspace": texts[2] or "", "manifest": texts[3] or "", "old_manifest": texts[4] or ""},
        )
    # One line for the status, and the whole result for the walkthrough and the log.
    return dict(
        gate,
        status=f"Lockfile gate failed. {gate['problems'][0]}"
        if gate["problems"]
        else f"Lockfile gate passed. pnpm-lock.yaml: {len(gate['added']):d} added, {len(gate['removed']):d} removed",
        text=". ".join(
            [
                "; ".join(gate["problems"][:20]) or "Every new entry comes from npm, with no new alias or link",
                # A comment holds 65,536 characters; the run's log has every pair.
                *(
                    f"{word}: "
                    + ", ".join(f"`{pair}`" for pair in gate[word.lower()][:150])
                    + (f" and {len(gate[word.lower()]) - 150:d} more" if len(gate[word.lower()]) > 150 else "")
                    for word in ("Added", "Removed")
                    if gate[word.lower()]
                ),
            ]
        )
        + ".",
    )


# An outside PR runs its own copy of the workflows, so its `check` and `a11y-browser` can be jobs it wrote. This fails
# `bere` on one that changes a workflow or an action until a maintainer has read it (MAV-512). None when the gate has
# nothing to say: the PR is no outsider's, or leaves those folders as they are.
# Two callers, cmd_intake and cmd_send, for the reason lockfile_gate has.
def workflow_gate(repo, number, *, head):
    pr = gh_api("GET", f"repos/{repo}/pulls/{number}", ok_fail=True) or {}
    source = pr.get("head") or {}
    # A branch of this repository took write access to push. GitHub shows a member whose membership is private as a
    # CONTRIBUTOR, so the association alone would stop some maintainers' own PRs. Anyone can open a PR from someone
    # else's fork, whose owner still pushes to it, so an insider's fork has to be the insider's own.
    if (source.get("repo") or {}).get("full_name") == repo or (
        pr.get("author_association") in ("OWNER", "MEMBER", "COLLABORATOR")
        and (pr.get("user") or {}).get("login")
        and pr["user"]["login"] == ((source.get("repo") or {}).get("owner") or {}).get("login")
    ):
        return None
    # Both whole trees and not the PR's file list, which is cut at 3,000 files and compares with the PR's base: a
    # status belongs to the commit, and the same commit could go to main from another PR. The default branch it is.
    # A rename shows as its old path and its new one.
    folders = []
    for ref in (
        ((gh_api("GET", f"repos/{repo}/compare/HEAD...{head}", ok_fail=True) or {}).get("merge_base_commit") or {}).get(
            "sha"
        ),
        head,
    ):
        tree = (gh_api("GET", f"repos/{repo}/git/trees/{ref}?recursive=1", ok_fail=True) if ref else None) or {}
        # GitHub cuts a very large tree short and says so: what it left out could be a workflow.
        folders.append(
            {
                entry["path"]: (entry["mode"], entry["sha"])
                for entry in tree["tree"]
                if entry["type"] != "tree" and re.match(r"\.github(?:/(?:workflows|actions)(?:/|\Z)|\Z)", entry["path"])
            }
            if tree.get("truncated") is False and isinstance(tree.get("tree"), list)
            else None
        )
    if None in folders:
        why, changed = "The PR's workflow files could not be read", []
    else:
        changed = sorted(path for path in {**folders[0], **folders[1]} if folders[0].get(path) != folders[1].get(path))
        if not changed:
            return None
        why = "" if pr else "The PR's author and labels could not be read"
    # Who put the label on, and when, from GitHub's own record of both: a commit's date is whatever its author typed.
    # Only the last time it went on counts, since that is what the label on the PR now stands for.
    if not why and not any(
        str(label.get("name")).lower() == WORKFLOW_LABEL for label in pr.get("labels") or [] if label
    ):
        why = f"No maintainer has added `{WORKFLOW_LABEL}`"
    if not why:
        events = gh_api("GET", f"repos/{repo}/issues/{number}/events?per_page=100", ok_fail=True, paginate=True)
        added = max(
            (
                event
                for event in (events if isinstance(events, list) else [])
                if event.get("event") == "labeled"
                and str((event.get("label") or {}).get("name")).lower() == WORKFLOW_LABEL
            ),
            key=lambda event: (event["created_at"], event["id"]),
            default={},
        )
        # The newest push to the PR's branch, from the fork's activity log. It has to be the push of this head.
        pushes = gh_api(
            "GET",
            "repos/{}/activity?per_page=1&direction=desc&ref={}".format(
                (source.get("repo") or {}).get("full_name"),
                urllib.parse.quote(f"refs/heads/{source.get('ref')}", safe=""),
            ),
            ok_fail=True,
        )
        push = pushes[0] if isinstance(pushes, list) and pushes else {}
        actor = added.get("actor") or {}
        if not added:
            why = f"Who added `{WORKFLOW_LABEL}` could not be read"
        elif source.get("sha") != head or push.get("after") != head or not push.get("timestamp"):
            why = f"When {head[:10]} was pushed could not be read"
        # Both in GitHub's one format, to the second. A label from the same second could have come first.
        elif added["created_at"] <= push["timestamp"]:
            why = f"`{WORKFLOW_LABEL}` went on before the latest push"
        # A bot adds labels too, and so does the triage role, whose permission here reads as "read".
        elif actor.get("type") != "User" or (
            gh_api("GET", f"repos/{repo}/collaborators/{actor.get('login')}/permission", ok_fail=True) or {}
        ).get("permission") not in ("admin", "write"):
            why = f"`{WORKFLOW_LABEL}` was added by someone without write access"
    # Paths come from the PR and end in a comment and a status: no markdown, markup or mention gets there.
    paths = [re.sub(r"[^A-Za-z0-9 ./+()=~_-]", "", path)[:160] for path in changed]
    return {
        "problems": [why] if why else [],
        "status": (
            f"Workflow gate failed. {why.replace('`', '')}" + (f", and this PR changes {paths[0]}" if paths else "")
            if why
            else f"Workflow gate passed. A maintainer added {WORKFLOW_LABEL}"
        ),
        "text": (
            f"An outside PR needs `{WORKFLOW_LABEL}` from a maintainer to change "
            + ", ".join(f"`{path}`" for path in paths[:50])
            + (f" and {len(paths) - 50:d} more" if len(paths) > 50 else "")
            + ". "
            if paths
            else ""
        )
        + (
            f"{why}." + (" A new push needs the label again." if paths else "")
            if why
            else f"`{actor['login']}` added `{WORKFLOW_LABEL}` after its latest push."
        ),
    }


def cmd_dependabot(args):
    cfg = load_config(None, args.repo_dir)
    ok, _, why = poster(cfg)
    if not ok and not args.dry_run:
        sys.exit(f"REFUSED TO POST: {why.rstrip('.')}. Nothing was sent.")
    # style-check keep: one read for the author, the branch, the head and the base, so they describe the same PR
    pr = gh_api("GET", f"repos/{args.repo}/pulls/{args.pr:d}") or {}
    # The event that started the run comes from a workflow file the PR can edit, so who opened the PR, and from where,
    # is read again here. Anyone with write access can push a dependabot/ branch; Dependabot's are never in a fork.
    if (
        (pr.get("user") or {}).get("login") != "dependabot[bot]"
        or not str((pr.get("head") or {}).get("ref") or "").startswith("dependabot/")
        or ((pr.get("head") or {}).get("repo") or {}).get("full_name") != args.repo
    ):
        print(f"#{args.pr:d} is no Dependabot PR from a dependabot/ branch of {args.repo}: nothing was sent.")
        return
    if pr.get("state") != "open" or pr["head"].get("sha") != args.head_sha:
        sys.exit(
            f"#{args.pr:d} is closed or moved past {args.head_sha}: nothing was sent. Its new head gets its own run."
        )
    # The PR's files are its changes since the merge base, so the text before them is read there, not at main's tip.
    # style-check keep: read once, not once per file in the loop below
    base = (
        (gh_api("GET", f"repos/{args.repo}/compare/{pr['base']['sha']}...{args.head_sha}") or {}).get(
            "merge_base_commit"
        )
        or {}
    ).get("sha")
    if not base:
        sys.exit(f"Could not read the merge base of #{args.pr:d}: nothing was sent.")
    problems, bumps = [], []
    for f in gh_api("GET", f"repos/{args.repo}/pulls/{args.pr:d}/files?per_page=100", paginate=True):
        path = f.get("filename") or ""
        kind = next(
            (
                name
                for name, pattern in (
                    ("workflow", r"\.github/workflows/[\w.-]+\.yml"),
                    ("pnpm-lock", r"pnpm-lock\.yaml"),
                    ("npm-lock", r"apps/(?:next-example|site)/package-lock\.json"),
                    ("manifest", r"(?:[\w.-]+/)*package\.json"),
                    ("ruff-pin", r"\.github/ruff-requirements\.txt"),
                )
                if re.fullmatch(pattern, path) and "node_modules/" not in path
            ),
            "",
        )
        if not kind:
            problems.append(f"{path} is no manifest, lockfile or workflow")
            continue
        if f.get("status") != "modified":
            problems.append(f"{path} is {f.get('status')}, where a bump only modifies files")
            continue
        if kind == "workflow":
            # Dependabot moves an action's SHA pin and its version comment, never the action or any other line. A
            # missing patch (too large to show) counts as another line.
            pins = [
                re.fullmatch(r"([-+])\s*(?:-\s+)?uses:\s+([\w.-]+/[\w./-]+)@[0-9a-f]{40}(?:\s+#\s+(\S+))?\s*", line)
                for line in (f.get("patch") or "+no patch").split("\n")
                if line.startswith(("+", "-"))
            ]
            if not all(pins) or sorted(m[2] for m in pins if m[1] == "+") != sorted(m[2] for m in pins if m[1] == "-"):
                problems.append(f"{path} changes more than the SHA pins of its actions")
                continue
            bumps += [
                (action, old, new)
                for action in sorted({m[2] for m in pins})
                for old, new in zip(*([m[3] for m in pins if m[2] == action and m[1] == sign] for sign in "-+"))
            ]
            continue
        # The whole file on both sides: a patch shows lines, not which section or package they belong to. A read that
        # fails is a problem like any other, so the status still says why instead of never arriving.
        before, after = (
            gh(
                [
                    "api",
                    "-H",
                    "Accept: application/vnd.github.raw",
                    f"repos/{args.repo}/contents/{urllib.parse.quote(path)}?ref={ref}",
                ],
                ok_fail=True,
            )
            for ref in (base, args.head_sha)
        )
        if before is None or after is None:
            problems.append(f"{path} could not be read at {base if before is None else args.head_sha}")
            continue
        try:
            if kind == "manifest":
                old, new = json.loads(before), json.loads(after)
                # style-check keep: the keys that may change and the keys whose packages are checked must be one list
                fields = ("dependencies", "devDependencies", "optionalDependencies", "peerDependencies")
                # Scripts, the `pnpm` field (overrides, allowBuilds) and every other key stay as they are.
                problems += [
                    f"{path} changes `{key}`"
                    for key in sorted(set(old) | set(new))
                    if key not in fields and old.get(key) != new.get(key)
                ]
                for field in fields:
                    was, now = old.get(field) or {}, new.get(field) or {}
                    if set(was) != set(now):
                        problems.append(f"{path} adds or removes a package in `{field}`")
                    for name in sorted(set(was) & set(now)):
                        if was[name] == now[name]:
                            continue
                        # A version or range from the registry, as a string: SemVer with its prerelease and build
                        # (as scripts/check-pins.test.mjs reads it), comparators, hyphen ranges and `||`. No `npm:`
                        # alias, URL, git, file or workspace link, no dist-tag and no JSON number. Each `||` set has
                        # its whitespace collapsed and an operator joined to its version, then every comparator is
                        # matched on its own: one pattern repeating around optional spaces backtracks exponentially
                        # on a long run of spaced digits, and a push to the branch reaches this before the commits do.
                        # style-check keep: one version, matched in a comparator and at both ends of a hyphen range
                        version = r"v?(?:\d+|[xX*])(?:\.(?:\d+|[xX*])){0,2}(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?"
                        if not isinstance(now[name], str) or not all(
                            all(re.fullmatch(r"(?:[\^~]|[<>]=?|=)?" + version, token) for token in tokens)
                            or (
                                len(tokens) == 3
                                and tokens[1] == "-"
                                and all(re.fullmatch(version, token) for token in tokens[::2])
                            )
                            for tokens in (
                                re.sub(r"([\^~]|[<>]=?|=) (?=[v\dxX*])", r"\1", " ".join(part.split())).split(" ")
                                for part in now[name].split("||")
                            )
                        ):
                            problems.append(f"{path} moves {name} to {now[name]}, which isn't a registry version")
                        bumps.append((name, was[name], now[name]))
            elif kind == "npm-lock":
                old, new = json.loads(before), json.loads(after)
                if {**old, "packages": None} != {**new, "packages": None}:
                    problems.append(f"{path} changes more than its packages")
                for key, entry in (new.get("packages") or {}).items():
                    was = (old.get("packages") or {}).get(key) or {}
                    # "" is the app itself, whose dependencies package.json holds.
                    if not key or entry == was:
                        continue
                    if (
                        entry.get("link")
                        or not entry.get("integrity")
                        or not str(entry.get("resolved") or "").startswith("https://registry.npmjs.org/")
                    ):
                        problems.append(f"{path}: {key} comes from {entry.get('resolved') or 'a link'}, not npm")
                    # `npm ci` runs a dependency's install script; npm has no allow list like pnpm's allowBuilds.
                    if entry.get("hasInstallScript") and not was.get("hasInstallScript"):
                        problems.append(f"{path}: {key} brings an install script")
            elif kind == "ruff-pin":
                # The whole file, so no second requirement, URL, index option or marker fits in. The version has no
                # leading zero, which PyPI would read as another spelling of a version it has.
                old, new = (
                    re.fullmatch(
                        r"((?:#[^\n]*\n)*)ruff==((?:0|[1-9][0-9]{0,8})(?:\.(?:0|[1-9][0-9]{0,8})){2})"
                        r"((?: \\\n {4}--hash=sha256:[0-9a-f]{64})+)\n",
                        text,
                    )
                    for text in (before, after)
                )
                if not old or not new or old[1] != new[1]:
                    problems.append(f"{path} changes more than the version and the sha256 hashes of its one ruff pin")
                    continue
                bumps.append(("ruff", old[2], new[2]))
                if [int(n) for n in new[2].split(".")] <= [int(n) for n in old[2].split(".")]:
                    problems.append(f"{path} moves ruff from {old[2]} to {new[2]}, which is no newer version")
                    continue
                hashes = re.findall(r"[0-9a-f]{64}", new[3])
                if len(set(hashes)) != len(hashes):
                    problems.append(f"{path} lists a hash twice")
                # `pip install --require-hashes` takes any file that matches a line here, so each line has to be a file
                # PyPI has for this version. An answer that can't be read vouches for none of them.
                try:
                    with urllib.request.urlopen(f"https://pypi.org/pypi/ruff/{new[2]}/json", timeout=30) as response:
                        if response.status != 200:
                            raise ValueError(f"HTTP status {response.status:d}")
                        release = json.load(response)
                    if (release["info"]["name"], release["info"]["version"]) != ("ruff", new[2]):
                        raise ValueError("it describes another release")
                    if any(f["yanked"] is not False for f in release["urls"]):
                        problems.append(f"{path}: PyPI has yanked ruff {new[2]}")
                    problems += [
                        f"{path}: sha256:{digest[:12]}... is no file PyPI has for ruff {new[2]}"
                        for digest in hashes
                        if not any(f["digests"]["sha256"] == digest for f in release["urls"])
                    ]
                except (OSError, http.client.HTTPException, ValueError, TypeError, KeyError) as error:
                    problems.append(f"{path}: PyPI's answer for ruff {new[2]} could not be read ({error!r})")
            else:
                # The same gate as any other PR's, with no source a section could have changed with.
                # style-check keep: one comparison for the problems and the pairs
                gate = lockfile_changes(before, after)
                problems += gate["problems"]
                for word in ("added", "removed"):
                    print(f"  {path} {word}: {', '.join(gate[word]) or 'nothing'}")
        except (ValueError, TypeError, AttributeError) as error:
            problems.append(f"{path} could not be read ({error})")
    # A person can push to Dependabot's branch too, and only Dependabot's own commits, signed by GitHub, pass without a
    # review. "Update branch" adds a merge commit, so Dependabot rebases instead. After the files: the status names the
    # first problem, and a file says more than a commit.
    problems += [
        f"commit {str(c.get('sha'))[:10]} isn't Dependabot's own signed commit: comment `@dependabot rebase`"
        for c in gh_api("GET", f"repos/{args.repo}/pulls/{args.pr:d}/commits?per_page=100", paginate=True)
        if not (
            (c.get("author") or {}).get("login") == "dependabot[bot]"
            and (c.get("committer") or {}).get("login") == "web-flow"
            and ((c.get("commit") or {}).get("verification") or {}).get("verified") is True
            and len(c.get("parents") or []) == 1
        )
    ]
    # A major moves the first number, or the second below 1.0, where semver allows a breaking minor. Package and action
    # names come from the PR, so only plain characters reach the note. A grouped bump moves an action once per pin.
    majors = sorted(
        {
            re.sub(r"[^\w@./+~^<>=| →-]", "", f"{name} {old} → {new}")
            for name, old, new in bumps
            if len(
                {
                    (m[1], m[1] == "0" and m[2]) if m else None
                    for m in (re.search(r"(\d+)(?:\.(\d+))?", str(v or "")) for v in (old, new))
                }
            )
            == 2
        }
    )
    # style-check keep: printed, then posted, and its first line read again for the reason
    description = (
        f"Not a plain Dependabot bump: {problems[0]}"
        if problems
        else "Dependabot bump of manifests, npm lockfile entries, action pins or the ruff pin, so no review."
        + (" Major: read the release notes." if majors else "")
    )
    print(f"#{args.pr:d} at {args.head_sha[:10]}: {'failure' if problems else 'success'}. {description}")
    for line in problems:
        print(f"  - {line}")
    for line in majors:
        print(f"  major: {line}")
    if args.dry_run:
        print("Dry run: nothing was sent.")
        return
    # Every read above must see the head the status goes on and the merge base the files were read against: a push or
    # a new base mid-run (the file list follows a retarget, the old text doesn't) sends nothing, and the next run
    # decides.
    # style-check keep: one read for the head, the base and the labels a major's ask checks below
    latest = gh_api("GET", f"repos/{args.repo}/pulls/{args.pr:d}") or {}
    if (
        (latest.get("head") or {}).get("sha") != args.head_sha
        or (latest.get("base") or {}).get("ref") != pr["base"].get("ref")
        or (
            (
                gh_api(
                    "GET",
                    f"repos/{args.repo}/compare/{(latest.get('base') or {}).get('sha')}...{args.head_sha}",
                    ok_fail=True,
                )
                or {}
            ).get("merge_base_commit")
            or {}
        ).get("sha")
        != base
    ):
        sys.exit(f"#{args.pr:d} changed its head or its base during the check: nothing was sent.")
    gh_api(
        "POST",
        f"repos/{args.repo}/statuses/{args.head_sha}",
        payload={
            "state": "failure" if problems else "success",
            "context": "bere",
            # GitHub refuses a description over 140 characters. ASCII dots, so bytes and characters agree.
            "description": description if len(description) <= 140 else description[:137] + "...",
            **(
                {
                    "target_url": "{}/{}/actions/runs/{}".format(
                        os.environ.get("GITHUB_SERVER_URL", "https://github.com"),
                        args.repo,
                        os.environ["GITHUB_RUN_ID"],
                    )
                }
                if os.environ.get("GITHUB_RUN_ID")
                else {}
            ),
        },
    )
    if problems:
        sys.exit(f"#{args.pr:d} fails `bere`: {len(problems):d} problem(s), listed above.")
    if not majors:
        return
    # One ask per head: a re-run of a head already asked changes nothing, its label included.
    if any(
        (c.get("user") or {}).get("login") in set(cfg.get("post_as") or []) | set(cfg.get("ci_post_as") or [])
        and f"<!-- bere:dependabot-major:{args.head_sha} -->" in (c.get("body") or "")
        for c in gh_api("GET", f"repos/{args.repo}/issues/{args.pr:d}/comments?per_page=100", paginate=True)
    ):
        print(f"#{args.pr:d} at {args.head_sha[:10]} was already asked about its major bump.")
        return
    # The label asks CodeRabbit, as Bere's second opinion does. One an earlier head left on starts nothing when added
    # again, so it comes off first. A failed call stops the run here, so the note and its marker, which bere-retry.yml
    # reads as an ask made, go out only after the label went on.
    if cfg.get("second_opinion"):
        if any(
            str(label.get("name") or "").lower() == cfg["second_opinion_label"].lower()
            for label in latest.get("labels") or []
        ):
            gh_api(
                "DELETE",
                "repos/{}/issues/{:d}/labels/{}".format(
                    args.repo, args.pr, urllib.parse.quote(cfg["second_opinion_label"], safe="")
                ),
            )
        gh_api(
            "POST", f"repos/{args.repo}/issues/{args.pr:d}/labels", payload={"labels": [cfg["second_opinion_label"]]}
        )
    gh_api(
        "POST",
        f"repos/{args.repo}/issues/{args.pr:d}/comments",
        payload={
            "body": "🐝 This Dependabot PR moves a major version, so whoever merges it reads the release notes of each "
            "first"
            + (", and CodeRabbit is asked for a second opinion" if cfg.get("second_opinion") else "")
            + ":\n\n"
            + "".join(f"- `{line}`\n" for line in majors)
            + f"\n<!-- bere:dependabot-major:{args.head_sha} -->"
            + (f"\n<!-- bere:second-opinion:{args.head_sha} -->" if cfg.get("second_opinion") else "")
        },
    )
    print(f"Asked for the release notes on #{args.pr:d}" + (" and labelled it." if cfg.get("second_opinion") else "."))


def main():
    # No abbreviated options: `--p` would otherwise mean `--post`, and CI's hook judges the words it sees.
    ap = argparse.ArgumentParser(
        prog="bere.py", description="Deterministic toolkit of Bere, the Becket UI reviewer.", allow_abbrev=False
    )
    sub = ap.add_subparsers(
        dest="cmd", required=True, parser_class=lambda **kw: argparse.ArgumentParser(allow_abbrev=False, **kw)
    )
    p = sub.add_parser("intake", help="fetch or read the pull request and prepare the workspace")
    p.add_argument("--ws", required=True)
    p.add_argument("--pr")
    p.add_argument("--repo")
    p.add_argument("--diff")
    p.add_argument("--title")
    p.add_argument("--body-file")
    p.add_argument("--base")
    p.add_argument("--head")
    p.add_argument("--author")
    p.add_argument("--config")
    p.add_argument("--repo-dir")
    p.add_argument("--skills-root")
    p.add_argument("--branch", help="head branch name, for the branch-name check (read from git when omitted)")
    p.add_argument("--full", action="store_true", help="review everything again, not only the new commits")
    p.set_defaults(fn=cmd_intake)
    for name, fn in (("plan", cmd_plan), ("report", cmd_report)):
        p = sub.add_parser(name)
        p.add_argument("--ws", required=True)
        p.set_defaults(fn=fn)
    p = sub.add_parser("next", help="run script steps until model tasks are pending, or the review is done")
    p.add_argument("--ws", required=True)
    p.add_argument("--post", action="store_true", help="send the writes to the pull request")
    p.add_argument(
        "--finished",
        action="store_true",
        help="exit with an error unless the review is done or skipped: CI's check that the model didn't stop early",
    )
    p.set_defaults(fn=cmd_next)
    p = sub.add_parser("run", help="run one step on its own")
    p.add_argument("step")
    p.add_argument("--ws", required=True)
    p.add_argument("--phase")
    p.add_argument("--finding")
    p.add_argument("--script")
    p.add_argument("--name")
    p.add_argument("--instructions")
    p.add_argument("--mode")
    p.add_argument("--post", action="store_true")
    p.set_defaults(fn=cmd_run)
    p = sub.add_parser("check", help="validate the outputs of one model task")
    p.add_argument("task")
    p.add_argument("--ws", required=True)
    p.set_defaults(fn=cmd_check)
    p = sub.add_parser("send", help="send the payloads of a finished dry run to the pull request")
    p.add_argument("--ws", required=True)
    p.add_argument("--force", action="store_true", help="send again, or send although new commits were pushed")
    p.add_argument("--repo", help="the repository the review must be for; required in GitHub Actions, from the event")
    p.add_argument("--pr", help="the pull request number the review must be for; required in GitHub Actions")
    p.add_argument("--head-sha", help="the head commit the review must be for; required in GitHub Actions")
    p.add_argument(
        "--repo-dir",
        help="a trusted checkout whose config send uses instead of the workspace's; required in GitHub Actions",
    )
    p.set_defaults(fn=cmd_send)
    p = sub.add_parser("whoami", help="the GitHub login posting would use, and whether Bere may post as it")
    p.add_argument("--config")
    p.add_argument("--repo-dir")
    p.add_argument("--ws", help="use the config of this review")
    p.set_defaults(fn=cmd_whoami)
    p = sub.add_parser(
        "usage",
        help="count what a review really cost from its transcript (Agent SDK or claude-code-action), offline; writes "
        "usage.json and usage-actual.md",
    )
    p.add_argument(
        "--transcript", required=True, help="the review's transcript (bere-transcript), a JSON array or JSON lines"
    )
    p.add_argument("--ws", required=True)
    p.set_defaults(fn=cmd_usage)
    p = sub.add_parser(
        "lessons", help="list the points Bere held back as not certain, from past reviews, as lines for learnings.md"
    )
    p.add_argument("--learnings", help="learnings.md: lessons whose text is already in it are left out")
    p.add_argument(
        "--ws", help="also read the lessons of this workspace, such as an unzipped CI `bere-workspace` artifact"
    )
    p.add_argument(
        "--thumbs-up", action="store_true", help="only the lessons whose thread comment has a 👍, read from GitHub"
    )
    p.add_argument(
        "--coderabbit",
        action="store_true",
        help="read CodeRabbit's threads on merged PRs with gh, append them to the ledger, and list the valid ones "
        "Bere missed as proposed 'Look for' learnings; a maintainer command, never run in CI",
    )
    p.add_argument(
        "--report", action="store_true", help="with --coderabbit: CodeRabbit's yield per file group, offline"
    )
    p.add_argument("--repo", help="with --coderabbit: owner/name")
    p.add_argument(
        "--prs",
        help="with --coderabbit: PR numbers, as 256-266 or 256,260 "
        "(default: the merged PRs the ledger lacks, from its oldest on)",
    )
    p.add_argument("--ledger", help="with --coderabbit: the ledger file (default: coderabbit_ledger in the checkout)")
    p.add_argument("--repo-dir", help="with --coderabbit: the checkout whose config and ledger are used (default: .)")
    p.set_defaults(fn=cmd_lessons)
    p = sub.add_parser(
        "coderabbit-retry",
        help="label one open PR again for CodeRabbit once its review limit has reset, at most once an hour "
        "(bere-retry.yml)",
    )
    p.add_argument("--repo", required=True, help="owner/name")
    p.add_argument("--repo-dir", default=".", help="the trusted checkout whose config is used (default: .)")
    p.add_argument("--dry-run", action="store_true", help="say which PR would be asked again, and send nothing")
    p.set_defaults(fn=cmd_coderabbit_retry)
    p = sub.add_parser(
        "dependabot",
        help="pass or fail a Dependabot PR's `bere` status from its files and commits alone, with no model "
        "(bere-prep.yml, MAV-405)",
    )
    p.add_argument("--repo", required=True, help="owner/name")
    p.add_argument("--pr", required=True, type=int, help="the pull request number")
    p.add_argument("--head-sha", required=True, help="the head commit the status goes on, from the event")
    p.add_argument("--repo-dir", default=".", help="the trusted copy of main whose config is used (default: .)")
    p.add_argument("--dry-run", action="store_true", help="say what the status would be, and send nothing")
    p.set_defaults(fn=cmd_dependabot)
    args = ap.parse_args()
    args.fn(args)


if __name__ == "__main__":
    main()
