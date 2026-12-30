---
"@becket-ui/react": patch
---

Components: Pagination, Breadcrumb, Icon. `ChevronLeftIcon`, `ChevronRightIcon` and `ExternalLinkIcon` mark their `svg` with `data-mirror`, so they turn around under `dir="rtl"`, Pagination's Previous and Next with them. `CheckIcon`, `CloseIcon` and the other glyphs don't.
