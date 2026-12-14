---
"@becket-ui/tokens": minor
---

Components: Table, Tabs. The table `container` slot, and the tab list scrolls instead of the page.
The tab focus ring now sits inside the tab (2px `focusRing` with a 2px gap), where the scrolling
list can't clip it. The tab panel and the table container ring with a native `focusRing` outline
and a 2px gap, like the other recipes, not the `shadows.outline` box-shadow. The 1px line under the list no longer runs under the tabs' underline, so the
list is 1px taller and the underline sits on top of the line. The Tabs root is a block (`flow-root`)
instead of a flex column, and the panel's top margin keeps the `md` space the gap gave: Safari
leaves a scrolling flex item's horizontal scrollbar out of its height, which covered the tabs.
