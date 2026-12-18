---
"@becket-ui/tokens": patch
---

Components: Steps. A horizontal `Steps` in a container narrower than 30rem stacks its steps the way `vertical` draws them, so it no longer scrolls sideways at 320px (WCAG 1.4.10). It's a container query in CSS, so Steps still renders without client JS.
