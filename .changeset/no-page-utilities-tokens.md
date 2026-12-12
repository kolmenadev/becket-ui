---
"@becket-ui/tokens": patch
---

Components: Pagination, SimpleGrid, Grid, GridItem, Stack, Image. `index.css` drops utility classes
that Panda made from component props in the stories: `page_4` (Pagination's `page`), `columns_*`
(SimpleGrid's `columns`), `grid-c_span_*` (GridItem's `colSpan`), `jc_between` and `w_320`. None set
a style a component reads. It adds the `rowGap` and `columnGap` classes for every gap value at every
breakpoint, so SimpleGrid's `rowGap` and `columnGap` work without Panda (MAV-177).
