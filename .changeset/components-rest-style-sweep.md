---
"@becket-ui/react": patch
---

Components: AspectRatio, Badge, Tag, Blockquote, Box, Container, Heading, Hide, Icon, Image, List, Prose, Separator, Spinner, Textarea. Internal cleanup with no change in the rendered output or behavior. The unexported helper prop types for `size`, `padding`, `background`, `radius`, `ratio`, `fit`, `marker`, `spacing`, `orientation` and `breakpoint` no longer appear in the declaration file; the props keep the same values.
