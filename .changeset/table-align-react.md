---
"@becket-ui/react": minor
---

Breaking: `align` on `TableColumnHeader` (`Th`) and `TableCell` (`Td`) takes `start` or `end` and
replaces the native attribute, so `left`, `center` and `right` no longer compile. Replace
`align="right"` with `align="end"` and `align="left"` with `align="start"`, and center a cell with
`style={{ textAlign: 'center' }}`.

Components: Table. `align="end"` lines a numeric column and its header up on the trailing edge, and
it mirrors under `dir="rtl"`. Without `align`, a header starts and a cell inherits `text-align`, as
before.
