---
"@becket-ui/react": minor
"@becket-ui/tokens": minor
---

Components: Button, Tag, Badge, Heading. `withGradient` is renamed `gradient` on all four, and the `withGradient` prop still works with a deprecation warning until 1.0 (MAV-288). A gradient Heading now clips the gradient to the text only from `size="xl"` up, where the gradient's end stop reaches 3:1 as large text, and renders solid below that; its start stop is now `link`, which clears 4.5:1 on the canvas in both themes. A new `gradients.text` token holds that gradient.

Breaking: the recipe variant `withGradient` is renamed `gradient` in the `button`, `tag`, `badge` and `heading` recipes with no alias. Code that calls these recipes directly (`button({ withGradient: true })`) must pass `gradient: true`; components are unaffected. Run `grep -rn withGradient` over your code and replace each use with `gradient`.
