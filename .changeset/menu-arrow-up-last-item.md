---
"@becket-ui/react": patch
---

Components: Menu. ArrowUp on a closed menu now opens it and focuses the last item, as the APG menu button pattern says; it focused the first item, because the frame Menu scheduled when it opened moved focus back after the key handler had focused the last. ArrowDown, Enter, Space and a click still focus the first item.
