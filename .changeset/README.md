# Changesets

Version notes for `@becket-ui/react`, `@becket-ui/tokens` and `@becket-ui/mcp`. The three are one
`fixed` group: a changeset for any of them bumps all three to the same version.

Add `.changeset/<name>.md` on the feature branch. Do not hand-edit `version` fields. Publishing to
npm and creating GitHub Releases is
[`.cursor/skills/publish-becket/SKILL.md`](../.cursor/skills/publish-becket/SKILL.md). Turbo only
builds.

- A changeset names the one package it describes, even though the group bumps all three.
- The text starts with `Components: X, Y`, naming the components it affects, so the generated
  changelog can be read per component. A change that touches none writes `Components: none`.
- A breaking change is the one exception: it starts with a `Breaking:` paragraph that says what to
  migrate, and the `Components:` line comes right after it.

```md
---
"@becket-ui/react": minor
---

Components: Dialog, Popover. `Dialog` closes on Escape and returns focus to the trigger.
```

A breaking change:

```md
---
"@becket-ui/tokens": minor
---

Breaking: the off-scale gaps 4 and 6 are gone. Replace `gap="4"` or `gap="6"` with `"3"` or `"5"`.

Components: Stack, Flex, Grid, SimpleGrid.
```

Released changelog entries stay as published.
