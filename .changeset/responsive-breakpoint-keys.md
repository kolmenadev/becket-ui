---
"@becket-ui/react": minor
---

Breaking: a responsive prop's object form takes only breakpoint keys (`base`, `sm`, `md`, `lg`,
`xl`, `2xl`, and the device words until 1.0). `index.css` ships no class for Panda's other
conditions, so `gap={{ _hover: '3' }}` or `direction={{ _dark: 'row' }}` typechecked and did nothing
(MAV-395). To migrate, drop the condition key, or style the state with `className` or `style` and a
token variable. `ResponsiveValue`, `GapValue` and SimpleGrid's `columns` change; the single value
and the array form are unchanged.

Components: Stack, HStack, VStack, Flex, Grid, GridItem, SimpleGrid.
