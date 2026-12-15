---
"@becket-ui/tokens": minor
---

Breaking: the last breaking 0.x release before 1.0-rc.1 removes the tokens deprecated in 0.12.0
(MAV-288, decision A2), with their CSS variables. `defineBecketTheme` now throws
`Unknown Becket theme key` on `colors.lightBackground` and `colors.lightText`. Run the codemod and
clear the deprecation warnings before 1.0, as the migration guide, `docs/migrate/0.8-to-1.0.md`,
says under "Automated migration"; it lists each name under "When each deprecated name is removed".
None of these has a codemod, so search for them by hand (the guide's "Verify" step has the `grep`).

Components: none.

| Removed | Use instead |
| --- | --- |
| `colors.lightBackground` in `defineBecketTheme()` | `colors: { background: { light: X } }` |
| `colors.lightText` in `defineBecketTheme()` | `colors: { text: { light: X } }` |
| `lightBackground`, `lightText` in `BecketThemeColors` and `becketPublicColorKeys` | `background`, `text` |
| `colors.lightBackground` token, `--beckui--colors-light-background` | `--beckui--colors-background` under `[data-theme='light']` |
| `colors.lightText` token, `--beckui--colors-light-text` | `--beckui--colors-text` under `[data-theme='light']` |
| `shadows.outline` token, `--beckui--shadows-outline` | No shadow token: `outline: 2px solid var(--beckui--colors-focus-ring); outline-offset: 2px`, as Becket's recipes draw focus |
