---
"@becket-ui/tokens": patch
---

Components: none. `index.css` is built with Panda 2.6, which orders some rules differently inside their layers. No computed style changes: every reordered pair that sets the same property differs in specificity or can't match the same element.
