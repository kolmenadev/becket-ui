---
"@becket-ui/tokens": minor
"@becket-ui/react": minor
---

Components: Button, TextField, Select, Textarea, Tab, the Menu trigger and items, Switch, Checkbox
and Radio are now at least 24px high (WCAG 2.5.8 Target Size, Minimum), and Button and the Menu
trigger at least 24px wide. The Switch `sm` root was 20px high, and the Textarea `sm` was 21px.
Button `sm` also grows where its line height is low.

Tokens: the floor is a literal `24px` on each recipe, not a variable, so
`defineBecketTheme({ density })` can't lower it. The track of a Switch stays centered in its root,
and the label row is the larger target. A new `target-size.test.mjs` asserts the rule on every
recipe class in `index.css`.
