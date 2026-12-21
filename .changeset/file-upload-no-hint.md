---
"@becket-ui/react": minor
---

Breaking: FileUpload no longer prints its own hint with the raw `accept` value and the formatted
`maxSize` under the drop zone, and the input's `aria-describedby` no longer names it. State the
limits in words people know, once, in `helperText`, e.g. `helperText="PDF only, up to 5 MB."`.
The app guide says so too.

Components: FileUpload.
