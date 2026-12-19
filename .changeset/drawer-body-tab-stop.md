---
"@becket-ui/react": patch
---

Components: Drawer. When a Drawer body scrolls and holds nothing focusable, such as long terms, it
becomes a focusable region named like the drawer, so a keyboard user can scroll it. A body that fits,
or that holds a field, button or link, gets no extra tab stop.
