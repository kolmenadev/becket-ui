---
"@becket-ui/react": minor
---

Components: Dialog, Drawer. A `role="dialog"` now opens with focus on `data-becket-initial-focus`, else an element with the `autofocus` attribute, else the first control in the body, instead of the first footer button. An `alertdialog` still starts on its first footer button. Focus lands on the dialog itself when the body has nothing to focus. Below 1.0 this ships as `minor`: an app with a form dialog starts on a different control. To keep the old start, mark the footer button with `data-becket-initial-focus`.
