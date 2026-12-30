---
"@becket-ui/react": minor
---

Components: Radio. `RadioGroup` takes `helperText` and `errorText`, like `TextField` and the other fields. They render after the options with the Field helper and error styles, the error with the warning glyph, and the group's `aria-describedby` reads the helper, then the error. `errorText` implies `invalid`. A `Field` wrapper with `FieldError` still works; inside a `Field`, the messages take the Field's ids, so an error is described once.
