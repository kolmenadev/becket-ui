---
"@becket-ui/mcp": minor
---

Breaking: `get_theme` no longer lists the `light-background` and `light-text` colors or the
`outline` shadow, and `set_theme` rejects `lightBackground` and `lightText` as unknown color keys,
because `@becket-ui/tokens` removes them in the last breaking 0.x release before 1.0-rc.1
(MAV-288). Pass `background: { light }` and `text: { light }` instead, and draw focus rings with
`outline: 2px solid var(--beckui--colors-focus-ring); outline-offset: 2px`. The migration guide,
`docs/migrate/0.8-to-1.0.md`, lists every removed name under "When each deprecated name is
removed"; run the codemod before 1.0.

Components: none.

| Removed | Use instead |
| --- | --- |
| `light-background` in `get_theme`, `lightBackground` in `set_theme` | `background` (`{ light }`) |
| `light-text` in `get_theme`, `lightText` in `set_theme` | `text` (`{ light }`) |
| `outline` in `get_theme` shadows | `outline: 2px solid var(--beckui--colors-focus-ring); outline-offset: 2px` |
