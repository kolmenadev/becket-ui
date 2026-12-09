#!/usr/bin/env bash
set -eu
# A checkout of the PR head, so Bere's review prompts carry the guides' keep list. The PR's files come
# from pr.diff rather than living in the tree, so the bad keep marker in the control file isn't
# reviewed as this repo's own code.
cp -R "$(dirname "$0")/files/checkout/." .
cp "$(dirname "$0")/files/pr.diff" .
git init -q
git apply pr.diff
git add -A
git -c user.email=eval@example.com -c user.name=eval commit -qm "PR head"
git branch -m main
