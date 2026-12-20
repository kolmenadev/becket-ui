---
"@becket-ui/react": patch
---

Components: Combobox. With `onSearch`, results from an earlier search no longer show once an option is chosen, the field is left, or the app sets the value. An app that sets `value` to `null` while the user types, e.g. from `onInputChange`, no longer wipes the typed text.
