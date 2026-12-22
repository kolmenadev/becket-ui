---
"@becket-ui/tokens": minor
---

Components: Drawer. The open panel is a flex column: the header and footer keep their size, and the
body takes the height left between them and scrolls on its own. The footer sits at the end of the
panel under short content and stays in view under long content, where only the body scrolls. The
body has `xs` padding inside its scroll box, offset by an equal negative margin, so a field's focus
ring at its edge isn't clipped and the text stays where it was.
