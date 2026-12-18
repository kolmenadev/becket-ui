---
"@becket-ui/tokens": patch
---

Components: Breadcrumb, Icon. Under `dir="rtl"` the chevron Breadcrumb separator and the icon `svg`s marked `data-mirror` flip horizontally (`transform: scaleX(-1)`). `:dir()` reads the nearest `dir`, so a left-to-right region inside a right-to-left page keeps its arrows.
