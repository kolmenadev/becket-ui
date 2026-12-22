---
"@becket-ui/react": patch
---

Components: Button, Dialog, Table, Combobox, Toast. Button's `fullWidth` JSDoc now says the default
width is `auto`, the width of the label, not `sizes.field`. The stories that agents and the MCP
server copy from say what they show: the Dialog story says focus starts on the dialog itself, the
Table total sits under the count column, the Combobox product search has a product placeholder, and
every failed upload toast has a Retry action, while "Item archived" is a success toast with Undo.
