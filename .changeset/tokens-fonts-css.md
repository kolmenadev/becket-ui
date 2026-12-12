---
"@becket-ui/tokens": minor
---

Components: none. `@becket-ui/tokens/fonts.css` is a new, opt-in export with the faces Becket's font
stacks name: Inter at 400, 500 and 700, and JetBrains Mono at 400, every script, with
`unicode-range` and `font-display: swap`. The `.woff2` files and each family's SIL Open Font License
ship in the package's `fonts/` folder, so there's nothing else to install. Add
`import "@becket-ui/tokens/fonts.css"` next to `index.css` in place of the four `@fontsource`
imports, and drop `@fontsource/inter` and `@fontsource/jetbrains-mono` if nothing else uses them.
`index.css` still loads no font, and an app that brings its own fonts skips the new file (MAV-391).
