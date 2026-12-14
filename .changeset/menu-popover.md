---
"@becket-ui/react": minor
---

Breaking: Menu renders a `<button>` trigger and a `popover="auto"` menu in the top layer, not
`<details>` and `<summary>`, so no `overflow` or stacking context clips it. Its ref is the trigger
`HTMLButtonElement`, not `HTMLDetailsElement`: change `useRef<HTMLDetailsElement>` to
`useRef<HTMLButtonElement>`. `className` and other props stay on the root, now a `div`, and the new
`triggerProps` reach the button. Selectors on `details`, `summary` or `details[open]` must change:
use `:popover-open` on the `[role="menu"]` element. `open` now controls the menu, with the new
`onOpenChange` (called once per change, however it closed); for a menu that starts open, use
`defaultOpen`, because `open` without `onOpenChange` keeps it open. The `details`-only `name` prop is
gone. The menu no longer sits inside the root's box, so `z-index` overrides and styles that relied on
its `position: absolute` under the root stop applying. A disabled `MenuItem` now renders
`aria-disabled`, not `disabled`: the arrow keys reach it and activating it does nothing. With no JS,
the button still opens the menu and Tab reaches its items.

Components: Menu.
