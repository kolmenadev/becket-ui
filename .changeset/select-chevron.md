---
"@becket-ui/tokens": minor
---

Components: Select. The arrow is a chevron drawn like Combobox's instead of a filled triangle, and in forced colors (Windows contrast themes), where it used to disappear, the browser draws its own arrow in the user's system colors. Under `dir="rtl"` the arrow's position matches the `dir` attribute as well as `:dir()`, so it also moves to the inline end in builds whose CSS minifier rewrites `:dir()` (Vite 8's default).
