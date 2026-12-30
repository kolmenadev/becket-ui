---
"@becket-ui/tokens": patch
---

Components: Breadcrumb, Icon. Under `dir="rtl"` the chevron Breadcrumb separator and the icon `svg`s marked `data-mirror` flip horizontally (`transform: scaleX(-1)`). They follow the nearest `dir` through `--becket-dir`, as Select's arrow and Switch's thumb do, so they also flip in builds whose CSS minifier rewrites `:dir()` (Vite 8's default). A region with its own `dir` that resolves to left-to-right keeps its arrows inside a right-to-left page. In those minified builds a `dir="auto"` region follows its `lang` instead of its text, so set `dir="ltr"` or `dir="rtl"` where the two differ.
