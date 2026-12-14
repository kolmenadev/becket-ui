---
"@becket-ui/react": minor
---

Breaking: Switch renders `<input type="checkbox" role="switch">` inside a `<label>` root, not
`<button role="switch">`, so it works and submits with no JS (runtime tier `none`, no
`'use client'`). Its ref is `HTMLInputElement`, not `HTMLButtonElement`: change
`useRef<HTMLButtonElement>` to `useRef<HTMLInputElement>`. Selectors on `button[role="switch"]` must
change; `getByRole('switch')` still finds it. Read the state from `checked`, not `aria-checked`:
tests use `toBeChecked()`. Enter no longer toggles a Switch. Inside a form, Enter submits the form,
as it does from a Checkbox. Space toggles it. With `name`, it submits with its form (`on`, or its
`value`, when checked), so server code that reads the form sees a new field. Button-only props
(`formAction`, `formMethod` and the like) are gone; native input props such as `required` and `form`
work, and native `onChange` fires before `onCheckedChange`. `className` and `style` land on the
label root, which always renders, with or without `label`.

Components: Switch.
