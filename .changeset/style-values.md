---
"@becket-ui/tokens": minor
---

Style-prop values come from one list, exported from `@becket-ui/tokens/preset` (`gapValues`,
`directionValues`, `textFontSizeValues` and the rest). The prebuilt `index.css` adds responsive
`flexDirection`, `alignItems`, `justifyContent`, `flexWrap` and `gap` at every breakpoint, and Flex
`grow`, `shrink`, `basis` and `order`, so `<Stack direction={{ base: 'column', md: 'row' }}>` now
works without Panda. No class was removed.
