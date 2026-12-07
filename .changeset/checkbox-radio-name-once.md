---
"@becket-ui/react": patch
---

Components: Checkbox, Radio. The accessible name is now the label text only, and the description is announced once, through `aria-describedby`, instead of also being part of the name. A consumer `aria-label` still wins, and a consumer `aria-labelledby` is merged with the label id. A Checkbox or Radio with a description but no `label` needs an `aria-label`.
