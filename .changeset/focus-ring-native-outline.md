---
"@becket-ui/tokens": minor
---

Components: Alert, Breadcrumb, Button, Checkbox, Dialog, Drawer, FileUpload, Link, Menu, Pagination, Prose, Radio, Select, SkipLink, Switch, Textarea, TextField. Focus rings are a native outline in `focusRing`, no longer the `shadows.outline` box-shadow. The 2px gap shows whatever the control sits on, so cards, dialogs and menus lose the band in the page color, and forced colors keep the ring without a transparent outline beside it. Button and the text fields animate the ring's width and offset, and drop that transition under reduced motion. The neutral Button keeps its inset ring while focused. `shadows.outline` stays until the last breaking 0.x release before 1.0-rc.1; draw your own rings as `outline: 2px solid var(--beckui--colors-focus-ring); outline-offset: 2px`.
