---
"@becket-ui/react": minor
---

Breaking: 0.12.0 removes the aliases deprecated in 0.10.0 and 0.11.0 (MAV-288, D19 B). Run the
rename codemod before you upgrade to 0.12.0, then fix what it can't rewrite by hand. The migration
guide, `docs/migrate/0.8-to-1.0.md`, has the codemod command under "Automated migration" and every
name under "When each deprecated name is removed".

Components: Badge, Button, Card, Field, Heading, Hide, Icon, Link, Tag, Flex, Grid, SimpleGrid, Stack.

| Removed | Use instead | Codemod |
| --- | --- | --- |
| `visual` prop on `Button`, `Tag`, `Badge`, `Card`, `Link` | `variant` | Yes |
| `borderRadius` prop on `Button`, `Tag`, `Badge` | `radius` | Yes |
| `withGradient` prop on `Button`, `Tag`, `Badge`, `Heading` | `gradient` | Yes |
| `label` prop on `Icon` and every glyph | `aria-label` | Yes |
| `asContents` prop on `Hide` | `contents` | Yes |
| `FieldControl` | `FieldInput` | Yes |
| `LabelVisual` type | `LabelVariant` | No |
| `BREAKPOINTS` | `breakpointNames` | No |
| `SPACING_SCALE` | `spacingSteps` | No |
| `SEMANTIC_BREAKPOINTS`, `SEMANTIC_TO_BREAKPOINT` | The breakpoints `base`, `md`, `lg`, `xl` | No |
| `SemanticBreakpoint`, `BreakpointAlias` types | `Breakpoint` | No |
| Breakpoint words `mobile`, `tablet`, `desktop`, `largeDesktop` in responsive props and `Hide` | `base`, `md`, `lg`, `xl` | No |
| `resolveBreakpointAlias`, `normalizeResponsiveValue`, `normalizeGapValue` (internal) | The responsive props of `Stack`, `Flex` or `Grid` | No |
