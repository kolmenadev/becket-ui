---
"@becket-ui/tokens": minor
---

Components: Tag, Badge, Button. The outline gradient draws its edge on a masked `::before`, so the
inside stays transparent and shows the Card, Dialog or other surface behind it instead of a patch of
the page background. An outline gradient Button now also shows the outline hover fill. In forced
colors the 2px border is still drawn.
