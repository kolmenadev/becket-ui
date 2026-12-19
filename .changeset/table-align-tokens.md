---
"@becket-ui/tokens": minor
---

Breaking: a `TableCell` (`Td`) now starts its text instead of inheriting `text-align` from its row,
table or parent. If you aligned cells from a parent, set `align="end"` on the cells.

Components: Table. The `table` recipe has an `align` variant, `start` (the default) or `end`, for
the `th` and `td` slots.
