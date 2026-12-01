---
"@becket-ui/react": minor
---

Components: Badge, Button, Card, Field, Hide, Icon, Link, Tag.

Breaking: the 1.0 rename pass, softened by aliases. Every old name below still works and warns once
in development; 1.0-rc.1 removes them. Run the codemod in the Becket UI repo before 1.0:
`npx jscodeshift --parser=tsx -t scripts/codemods/renames.mjs <paths>`.

- `Button`, `Tag`, `Badge`, `Card`, `Link`: prop `visual` is now `variant`, with the same values.
- `Button`, `Tag`, `Badge`: prop `borderRadius` is now `radius` (`Box` and `Image` keep
  `borderRadius`).
- Type `LabelVisual` is now `LabelVariant`. The unexported prop types follow: `ButtonVisual`,
  `CardVisual`, `LinkVisual` are `ButtonVariant`, `CardVariant`, `LinkVariant`, and
  `ButtonBorderRadius`, `TagBorderRadius`, `BadgeBorderRadius` are `ButtonRadius`, `TagRadius`,
  `BadgeRadius`.
- `Icon` and every glyph (`SearchIcon`…): prop `label` is now the native `aria-label`. With a name
  the icon is `role="img"`, without one `aria-hidden`; when both are set, `aria-label` wins.
- `Hide`: prop `asContents` is now `contents`.
- `FieldControl` is now `FieldInput`, with the same props, typed by the newly exported
  `FieldInputProps`.
- Breakpoint words `mobile`, `tablet`, `desktop`, `largeDesktop` are deprecated without a new name:
  use `base`, `md`, `lg`, `xl`. `SemanticBreakpoint` and `BreakpointAlias` are deprecated (Hide
  `below`/`from` and `BreakpointMap` are typed by `Breakpoint`, still accepting the device words
  until 1.0), and `resolveBreakpointAlias` (Hide `below`/`from`, responsive objects) warns when a
  device word arrives.
