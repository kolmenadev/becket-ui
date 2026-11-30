---
"@becket-ui/react": minor
"@becket-ui/tokens": minor
"@becket-ui/mcp": minor
---

Adds `FileUpload`, a drop zone with a native file picker. It checks `accept`, `maxSize` and
`maxFiles`, lists the chosen files with a remove button each, and explains every rejected file next
to the control. The native input only ever holds the accepted files, so a form submits those. It
takes `label`, `helperText`, `errorText` and `invalid` like `TextField`.

- New glyph: `UploadIcon`.

Also exports the `TextFieldProps` type, which `FileUploadProps` picks its field props from.
