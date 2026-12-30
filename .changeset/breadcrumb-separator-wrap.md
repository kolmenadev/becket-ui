---
"@becket-ui/tokens": patch
---

Components: Breadcrumb. The separator is drawn at the end of the item before it (`li:not(:last-child)::after`) instead of at the start of the next one, so a trail that wraps breaks between items and no line starts with a separator. A trail on one line looks the same.
