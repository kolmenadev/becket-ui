---
"@becket-ui/tokens": minor
---

Components: none. `@becket-ui/tokens/figma/*` is a new export: `manifest.json` maps every token between its Panda path, CSS variable and Figma name, and the DTCG sets beside it (`primitives.json`, `semantic.dark.json`, `semantic.light.json`, `breakpoints.json`, `styles.json`, `$themes.json`, `$metadata.json`) load into Tokens Studio with Dark and Light modes. In `manifest.json`, colors are now written the way `index.css` declares them, so the backdrop keeps its alpha (`oklch(0 0 0 / 0.55)`) and `secondary` reads `oklch(0.70 0.13 125)`. `becketPublicColorKeys` lists the same keys as before, in the preset's order, so `defineBecketTheme` writes the same declarations in that order.
