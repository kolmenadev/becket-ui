---
"@becket-ui/react": minor
---

Breaking: every alias deprecated for 1.0 is removed (MAV-288, D19 B). Run the rename codemod
before you upgrade, then fix what it can't rewrite by hand. The steps and the codemod command are in
the migration guide, `docs/migrate/0.8-to-1.0.md` ("Run the codemod before 1.0").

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
