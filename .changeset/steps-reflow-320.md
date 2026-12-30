---
"@becket-ui/tokens": patch
---

Components: Steps. A horizontal `Steps` in a container narrower than 30rem stacks its steps the way `vertical` draws them, so it no longer scrolls sideways at 320px (WCAG 1.4.10). It's a container query in CSS, so Steps still renders without client JS. In a parent that sizes to its content, such as a default `Card`, the list counts as 30rem wide, or as half the screen on a screen narrower than that, so it neither collapses nor scrolls the page. On a wider screen a grid or flex wrapper around the list keeps those 30rem as its minimum: give the wrapper `min-width: 0`, or its grid column `minmax(0, 1fr)`, when its space can be narrower.
