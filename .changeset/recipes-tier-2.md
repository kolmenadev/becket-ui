---
"@becket-ui/tokens": minor
---

Components: Badge, Button, Card, Checkbox, Combobox, FileUpload, Menu, Pagination, Radio, Select,
Spinner, Switch, Table, Tag, Textarea, TextField, Tooltip. Recipes now color through semantic tokens
alone, so a `data-theme` region nested in the other theme gets its own colors: a Card inside a dark
region on a light page is dark (MAV-198). New tokens: `surfaceSubtle` (Box and Card `subtle`, and
the Tooltip fill) and the shadows `raised` (Card, Menu, Combobox) and `overlay` (Dialog, Drawer,
Toast). Visible in light: input, select, checkbox, radio, drop-zone and Menu trigger borders move to
`borderControl` (`neutral.600`) and reach 3:1; neutral Badge, Tag and Button take `fillNeutral` with
`textOnNeutral` (`neutral.200` with `neutral.900`); the Tooltip fill goes from `neutral.100` to
`neutral.50` and its border from `neutral.300` to `border` (`neutral.200`); the Spinner track goes
from `neutral.300` to `border` (`neutral.200`). Visible in both themes: the Switch off track is
filled and outlined with `borderControl`, so the thumb is at least 4.7:1 on it, and a checked Switch
has an `indicator` border. Visible in dark: `surfaceHover` goes from `neutral.800` to `neutral.700`,
so a hovered outline Button, Pagination link or FileUpload browse button stands out from `surface`;
checkbox and radio borders go from `neutral.400` to `borderControl` (`neutral.500`); the Spinner
track and the Table header and footer borders go from `neutral.600` to `border` (`neutral.700`).
Closes the Switch and input-border known gaps in `checkBecketThemeContrast()`. The two gaps left,
the neutral fill on `surface` and the muted link against body text, now name MAV-72 and MAV-201 and
are due in 0.13.0 (MAV-363).
