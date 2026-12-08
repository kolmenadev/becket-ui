---
"@becket-ui/react": patch
---

Components: Field, TextField, Select, Textarea, Combobox, FileUpload. Helper and error text are linked to the control (`aria-describedby`) in server-rendered HTML, so the link is there before JavaScript runs or without it. A `FieldHelper` or `FieldError` nested deeper than a direct child of `Field` still links after hydration.
