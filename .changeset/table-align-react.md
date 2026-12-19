---
"@becket-ui/react": minor
---

Breaking: `align` on `TableColumnHeader` (`Th`) and `TableCell` (`Td`) takes `start` (the default)
or `end` and replaces the native attribute, so `left`, `center` and `right` no longer compile.
Replace `align="right"` with `align="end"`, drop `align="left"`, and center a cell with
`style={{ textAlign: 'center' }}`.

Components: Table. `align="end"` lines a numeric column and its header up on the trailing edge, and
it mirrors under `dir="rtl"`.
