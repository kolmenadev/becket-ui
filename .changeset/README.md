# Changesets

Version notes for `@becket-ui/react`, `@becket-ui/tokens` and `@becket-ui/mcp`. The three are one
`fixed` group: a changeset for any of them bumps all three to the same version.

Add `.changeset/<name>.md` on the feature branch. Do not hand-edit `version` fields. Publishing to
npm and creating GitHub Releases is
[`.cursor/skills/publish-becket/SKILL.md`](../.cursor/skills/publish-becket/SKILL.md). Turbo only
builds.

- A changeset names the one package it describes, even though the group bumps all three.
- A breaking change starts with `Breaking:`.
- The first line starts with `Components: X, Y`, naming the components it affects, so the generated
  changelog can be read per component. A change that touches none writes `Components: none`.

```md
---
"@becket-ui/react": minor
---

Components: Dialog, Popover. `Dialog` closes on Escape and returns focus to the trigger.
```

Released changelog entries stay as published.
