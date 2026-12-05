---
"@becket-ui/react": patch
---

Components: Tabs. A `value` that matches no tab no longer leaves the tablist unreachable by keyboard: the first registered tab that isn't disabled takes the tab stop (none looks selected) and development builds warn once with the unknown value. An inactive tab no longer sets `aria-controls`, because its panel isn't rendered, so the attribute pointed at an id that wasn't in the page.
