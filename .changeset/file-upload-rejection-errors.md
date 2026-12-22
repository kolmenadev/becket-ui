---
"@becket-ui/react": minor
---

Components: FileUpload. A rejected file no longer turns the whole drop zone danger or sets
`aria-invalid` on the input: both follow the app's `invalid` prop only, since the other files of the
pick were added. Each rejection message now has FieldError's warning glyph and text style and sits
below the helper text, where FieldError does; the `role="alert"` region still announces it.
