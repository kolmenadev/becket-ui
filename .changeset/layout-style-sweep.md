---
"@becket-ui/react": patch
---

Components: Stack, Flex, Grid, SimpleGrid. Internal cleanup with no change in the rendered output. The unexported helper types `AlignVariant`, `JustifyVariant`, and `BorderProp` no longer appear in the declaration file; the `align`, `justify` and `border` props keep the same values.
