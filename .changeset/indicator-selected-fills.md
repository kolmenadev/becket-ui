---
"@becket-ui/tokens": minor
---

Components: Pagination, Steps. Pagination's current page and a completed Steps marker fill with `indicator` and `textOnIndicator` ink, the selected look Tabs, Checkbox, Radio and the current step already use, instead of `primary` with `textOnBrand`. The line after a completed step is `indicator` too, so it matches its marker. In light that's the darker amber; dark looks the same, since `indicator` is `primary` there. Hovering the current page underlines its number and keeps the fill, so the number keeps its contrast in any theme. Because the fill now carries text, `checkBecketThemeContrast` checks `textOnIndicator` on `indicator` at 4.5:1 instead of 3:1, and `deriveBecketTheme` shades `indicator` away from its ink where the focus ring color doesn't reach that. A hand-written theme whose `indicator` only reached 3:1 against its ink now fails the check.
