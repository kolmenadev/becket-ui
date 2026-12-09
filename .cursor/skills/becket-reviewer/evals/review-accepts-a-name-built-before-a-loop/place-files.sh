#!/usr/bin/env bash
set -eu
# A checkout of the PR head, so Bere's review prompts carry the guides' keep list.
cp -R "$(dirname "$0")/files/checkout/." .
cp "$(dirname "$0")/files/pr.diff" .
git init -q
git add -A
git -c user.email=eval@example.com -c user.name=eval commit -qm "PR head"
git branch -m main
