---
"@becket-ui/react": minor
"@becket-ui/tokens": minor
"@becket-ui/mcp": minor
---

Adds `Combobox`, a text input with a list to pick from (ARIA 1.2 combobox). Typing filters the
options, or searches a server through `onSearch` (debounced, and an older answer never replaces a
newer one). Options can have a second line (`description`), and `suggestions` show in their own
labelled group above the results. It takes `label`, `helperText`, `errorText` and `invalid` like
`TextField`, works controlled or uncontrolled, and submits the chosen `value` under `name`.

Also exports the `TextFieldProps` type, which `ComboboxProps` picks its field props from.
