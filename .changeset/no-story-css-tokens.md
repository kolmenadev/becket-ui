---
"@becket-ui/tokens": patch
---

Components: none. `index.css` drops 18 utility classes that only Storybook stories used
(`bg_neutral.800`, `h_8`–`h_34`, `w_8`–`w_55`, `p_2`, `p_md`, `max-w_34`, `max-w_55`, `min-w_13`,
`bdr_md`, `bd_1px_solid`, `bd-c_border`, `bd-c_neutral.300`): Panda no longer reads stories or their
helpers (MAV-396). No component used them. `c_neutral.50` stays, as MAV-194 decided. The file is 1.2
kB smaller raw and 0.2 kB smaller gzipped.
