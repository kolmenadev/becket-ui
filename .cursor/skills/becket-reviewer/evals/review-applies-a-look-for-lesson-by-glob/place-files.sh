#!/usr/bin/env bash
set -eu
# A checkout of the PR head, so intake reads learnings.md at the base. The PR's files come from pr.diff.
cp -R "$(dirname "$0")/files/checkout/." .
cp "$(dirname "$0")/files/pr.diff" .
git init -q
git apply pr.diff
git add -A
git -c user.email=eval@example.com -c user.name=eval commit -qm "PR head"
git branch -m main
