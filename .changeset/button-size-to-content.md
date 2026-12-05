---
"@becket-ui/tokens": minor
---

Components: Button, Dialog, Drawer. A Button without `fullWidth` now sizes to its label plus padding instead of a fixed 12.5rem (`field`), and the Dialog and Drawer footer rules that tried to do this and never applied are removed. Migration: add `fullWidth`, or a width, where the 200px box was wanted.
