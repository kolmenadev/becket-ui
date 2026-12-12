---
"@becket-ui/tokens": minor
---

Breaking: the off-scale gaps 4 and 6 are gone. `index.css` drops the `gap_4` and `gap_6` classes and
the `--beckui--spacing-4` and `--beckui--spacing-6` variables, and `@becket-ui/tokens/preset` drops
`offScaleGapValues` (MAV-194). To migrate, replace `gap="4"` or `gap="6"` with `"3"` or `"5"`,
chosen by eye, and `var(--beckui--spacing-4)` or `-6` with `var(--beckui--spacing-3)` or `-5`.

Components: Stack, HStack, VStack, Flex, Grid, SimpleGrid. The value lists are also exported from
the new `@becket-ui/tokens/style-values` entry, which needs no Panda, so `@becket-ui/react` reads
its prop types from it.
