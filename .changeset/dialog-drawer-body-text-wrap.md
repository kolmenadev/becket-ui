---
"@becket-ui/tokens": patch
---

Components: Dialog, Drawer. The body slots set `text-wrap: pretty`, so a narrow panel no longer ends
a paragraph on a single word. Browsers without `pretty` wrap as before.
