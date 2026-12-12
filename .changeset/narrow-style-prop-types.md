---
"@becket-ui/react": minor
---

Breaking: style props take only the values `index.css` ships a class for, so a value that rendered
nothing in an app without Panda is now a type error (MAV-194). To migrate, replace each value the
compiler flags as below, or move it to `className` or `style` with a token variable (THEMING.md,
"Style props").

Components: Stack, HStack, VStack, Flex, Grid, SimpleGrid, Text.

- `SpacingScale` and `GapValue` (`gap`, and SimpleGrid `rowGap` and `columnGap`):
  `0 1 2 3 5 8 13 21 34` as a string or a number, or `xs sm md lg xl 2xl`. Any other string or
  number no longer compiles. `gap="4"` and `gap="6"` have no class any more: use `"3"` or `"5"`,
  chosen by eye, since a codemod can't tell which one the layout wants.
- `FlexProps['direction']` and `StackProps['direction']`: `row column row-reverse column-reverse`,
  alone or in a breakpoint object.
- `FlexProps['align']` and `StackProps['align']`: the same five values as before, now read from
  `alignValues`.
- `FlexProps['justify']` and `StackProps['justify']`: the same six values as before, now read from
  `justifyValues`.
- `FlexProps['wrap']`: `wrap nowrap wrap-reverse`, alone or in a breakpoint object.
- `FlexProps['grow']` and `FlexProps['shrink']`: `0` or `1`, as a string or a number, with no
  breakpoint object.
- `FlexProps['basis']`: `auto`, `0` or `full`, with no breakpoint object. For another basis, use
  `style={{ flexBasis: 'var(--beckui--sizes-21)' }}`.
- `FlexProps['order']` and `StackProps['order']`: `-1`, `0` or `1`, as a string or a number, with no
  breakpoint object.
- `FlexProps['border']` and `StackProps['border']`: a gradient token, `primary`, `secondary` or
  `neutral`. A CSS border such as `1px solid` moves to `className` or `style`.
- `SimpleGridProps['minChildWidth']`: `8rem`, `10rem`, `12rem` or `16rem`.
- `TextProps`: `fontSize` takes `xs` to `2xl` and `color` takes `muted`. The other Panda style props
  (`fontWeight`, `lineHeight`, `truncate`, `maxW`, `css` and the rest) leave the type: use `Heading`
  for larger sizes, and `className` or `style` with a token variable for the rest. At runtime they
  still reach the class name, so apps on Panda that cast keep working.
