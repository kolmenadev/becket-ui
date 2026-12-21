---
"@becket-ui/tokens": patch
---

Components: Select, Switch. Select's arrow and Switch's thumb follow the nearest `dir` at any depth
in builds whose CSS minifier rewrites `:dir()` to a list of languages (Vite 8's default). There,
`dir="rtl"` without an RTL `lang` left them on the wrong side.
