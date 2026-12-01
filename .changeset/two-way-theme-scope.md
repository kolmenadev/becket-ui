---
"@becket-ui/tokens": minor
---

Components: none. This is a theme change in `@becket-ui/tokens`: `data-theme="dark"` and `data-theme="light"` now work on any element, nested in either
order, so a dark band inside a light page (or the reverse) takes its own colors. They used to work
on `<html>` only.

Tokens: `index.css` gains a `[data-theme='dark']` block that mirrors the light one, and sets
`color-scheme` to match the theme. Components whose recipes still carry a light-theme block (listed
in the theming guide) follow the page theme until a later release removes those blocks.

`defineBecketTheme()` now writes three blocks: `:root, [data-theme]` for values that apply to both
themes, `:root, [data-theme='dark']` for `{ dark }` values, and `[data-theme='light']` for
`{ light }` values, last. A `{ dark }` value with no `light` goes in the shared block, so it applies in
light regions too, as before. The light block was `html[data-theme='light']` (specificity 0,1,1) and is
now `[data-theme='light']` (0,1,0). Not breaking, but it changes which of your own overrides wins: a
rule on `html[data-theme='light']` now beats it whatever the order, and a rule on `:root` or
`[data-theme='light']` that used to lose now wins when it comes after the theme CSS.
