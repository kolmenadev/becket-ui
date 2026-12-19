---
"@becket-ui/tokens": minor
---

Breaking: `Tag` and `Badge` default to `md` corners (0.5rem) instead of a pill, as DESIGN.md's
"never pill-shaped by default" says, and so do the `tag` and `badge` recipes. Pass `radius="full"`
(or `radius: 'full'` to the recipe) where you want to keep the pill.

Components: Tag, Badge.
