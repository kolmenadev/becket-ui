---
"@becket-ui/react": patch
---

Components: Field, Checkbox, Radio, Switch. Internal cleanup with no change in the rendered output. The unexported helper types `CheckboxSize`, `SwitchSize`, `FieldLabelProps`, `FieldSelectProps` and `FieldTextareaProps` no longer appear in the declaration file; the props keep the same values. The `useField` result still has `helperId` and `errorId`.
