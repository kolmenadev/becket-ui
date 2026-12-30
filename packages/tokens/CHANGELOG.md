# @becket-ui/tokens

## 0.14.0

### Minor Changes

- b1463d7: Components: Avatar. The `avatar` recipe has a `glyph` slot: hidden by default, shown at
  `sm` at 2/3 of the disc, where the initials are hidden.
- b1463d7: Breaking: `Badge` shows its text in the case it's written in. The `badge` recipe and the
  `avatar` recipe's `initials` slot no longer set `text-transform: uppercase`, which gets Turkish i
  and German ß wrong. Write capitals in the text to keep them: `<Badge>NEW</Badge>`. `Avatar` still
  uppercases its initials in JavaScript, so it looks the same. A tokens test now fails on any recipe
  that sets `textTransform` to anything but `none`.

  Components: Badge, Avatar.

- b1463d7: Components: Badge. Badge sizes are Tag's: `md` text goes from `xs` to `sm` and `lg` from
  `sm` to `md`, so each size is taller than the one before it and a Badge is as tall as a Tag of the
  same size in one row. Badge padding now reads the `--beckui-tag-px-*` and `--beckui-tag-py-*`
  density variables, with the same defaults it had.
- 8221234: Components: Button. The Button recipe gains a `danger` variant: the outline look with a
  2px `danger` border and label. The hover fills with `surfaceHover` and turns the label to `text`;
  the border stays `danger`. It has no filled look and no `gradient`. `checkBecketThemeContrast` now
  also checks `danger` on `surfaceHover` at 3:1, for that border.
- 8325297: Components: Checkbox. A checkbox whose input has `indeterminate` set shows a dash on the
  checked fill, and a `HighlightText` dash on `Highlight` in forced colors. `indeterminate` is a DOM
  property, so the app sets it on the input through Checkbox's `ref`; there is no prop.
- 8325297: Components: Checkbox. The `checkbox` recipe draws a `danger` edge on the box next to an
  input with `aria-invalid="true"`, as the `radio` recipe already does.
- 8325297: Components: Checkbox, Radio. The label's line height goes from `1` to the `tight` step
  (1.25), so a label that wraps no longer has touching lines. The box stays centred on the first
  line, and a one-line label keeps its 24px row.
- 3a08034: Components: Drawer. The open panel is a flex column: the header and footer keep their
  size, and the body takes the height left between them and scrolls on its own. The footer sits at
  the end of the panel under short content and stays in view under long content, where only the body
  scrolls. The body has `xs` padding inside its scroll box, offset by an equal negative margin, so a
  field's focus ring at its edge isn't clipped and the text stays where it was.
- 88cab2d: Components: Field. On md fields, the default size, the error text is `sm`, a step above
  the helper, as on lg fields; sm fields keep `xs`.
- 01ae3a9: Breaking: the `fileUpload` recipe's `hint` slot is gone, with the
  `.beckui--fileUpload__hint` class. If you styled your own hint with it, use the `field` recipe's
  `helper` slot instead.

  Components: FileUpload.

- cbd48bd: Components: Pagination, Steps. Pagination's current page and a completed Steps marker
  fill with `indicator` and `textOnIndicator` ink, the selected look Tabs, Checkbox, Radio and the
  current step already use, instead of `primary` with `textOnBrand`. The line after a completed step
  is `indicator` too, so it matches its marker. In light that's the darker amber; dark looks the
  same, since `indicator` is `primary` there. Hovering the current page underlines its number and
  keeps the fill, so the number keeps its contrast in any theme. Because the fill now carries text,
  `checkBecketThemeContrast` checks `textOnIndicator` on `indicator` at 4.5:1 instead of 3:1, and
  `deriveBecketTheme` shades `indicator` away from its ink where the focus ring color doesn't reach
  that. A hand-written theme whose `indicator` only reached 3:1 against its ink now fails the check.
- 8221234: Components: Tag, Badge, Button. The outline gradient draws its edge on a masked
  `::before`, so the inside stays transparent and shows the Card, Dialog or other surface behind it
  instead of a patch of the page background. An outline gradient Button now also shows the outline
  hover fill. In forced colors the 2px border is still drawn.
- 8325297: Components: Radio. The RadioGroup legend takes the Field label's text style (size,
  weight, line height and color from the `field` recipe's `label` slot), so it matches a TextField
  label in the same form and stands apart from its options. The `radio` recipe's `legend` slot keeps
  only its padding, font family and the gap below it.
- 88cab2d: Components: TextField, Textarea, Combobox. A read-only field no longer looks editable: it
  takes the `background` fill and the plain `border` color, while the value keeps the `text` color
  and focus still shows the ring.
- 88cab2d: Components: Select. The arrow is a chevron drawn like Combobox's instead of a filled
  triangle, and in forced colors (Windows contrast themes), where it used to disappear, the browser
  draws its own arrow in the user's system colors.
- e7ebbb2: Components: Box, Card, Tooltip. In light, `surfaceSubtle` is now Paper (`colors.white`),
  the same as `surface` and `surfaceRaised`, instead of the canvas Cream (`neutral.50`). A `subtle`
  Box, the default (`subtle`) Card and the Tooltip fill now step off the light canvas instead of
  matching it, so the default Card no longer looks like the `outline` one. Dark doesn't change:
  `surfaceSubtle` stays `neutral.800`. Every contrast pair on `surfaceSubtle` still passes. A theme
  that sets `surfaceSubtle` itself is unaffected.
- fac8884: Components: Table. The `table` recipe has an `align` variant, `start` or `end`, for the
  `th` and `td` slots. It has no default: a `td` without it inherits `text-align`.
- fac8884: Components: Table. Column headers inside `Thead` are `muted` and the rule under the
  header row is `borderControl`, so the header reads apart from the body in both themes. Row headers
  (`Th` in `Tbody` or `Tfoot`) keep the `text` color.
- cbd48bd: Components: Tabs. A hovered tab that isn't selected shows its 2px underline in
  `borderControl`, so it no longer reads as half-selected; the selected tab keeps its `indicator`
  underline. Both hold 3:1 on the canvas in dark and light.
- b1463d7: Breaking: `Tag` and `Badge` default to `md` corners (0.5rem) instead of a pill, as
  DESIGN.md's "never pill-shaped by default" says, and so do the `tag` and `badge` recipes. Pass
  `radius="full"` (or `radius: 'full'` to the recipe) where you want to keep the pill.

  Components: Tag, Badge.

- 0ad0fd5: Components: none. `@becket-ui/tokens/figma/*` is a new export: `manifest.json` maps every
  token between its Panda path, CSS variable and Figma name, and the DTCG sets beside it
  (`primitives.json`, `semantic.dark.json`, `semantic.light.json`, `breakpoints.json`,
  `styles.json`, `$themes.json`, `$metadata.json`) load into Tokens Studio with Dark and Light
  modes. In `manifest.json`, colors are now written the way `index.css` declares them, so the
  backdrop keeps its alpha (`oklch(0 0 0 / 0.55)`) and `secondary` reads `oklch(0.70 0.13 125)`.
  `becketPublicColorKeys` lists the same keys as before, in the preset's order, so
  `defineBecketTheme` writes the same declarations in that order.

### Patch Changes

- cbd48bd: Components: Breadcrumb. The separator is drawn at the end of the item before it
  (`li:not(:last-child)::after`) instead of at the start of the next one, so a trail that wraps
  breaks between items and no line starts with a separator. A trail on one line looks the same.
- 8221234: Components: Button. Primary, secondary and neutral Buttons, gradient or not, draw a 1px
  `ButtonText` border in forced colors, where their fill and the neutral inset ring are dropped.
  Normal colors are unchanged.
- 8221234: Components: Button. The secondary gradient Button now responds to hover with the new
  `gradients.secondaryHover` (the `primaryHover` and `secondaryHover` stops), as the primary
  gradient does with `gradients.primaryHover`. The neutral gradient Button's label takes
  `textOnBrand` instead of the raw `neutral.900`; it renders the same color.
- 8325297: Components: Checkbox, Radio. In forced colors, the check and the radio dot are drawn as
  shapes in `HighlightText` instead of the text glyphs ✓ and ●, which Chrome painted over with a
  black backplate, so a checked box and a selected radio show their mark again.
- 8221234: Components: Dialog, Drawer, Alert, Toast. The icon-only close and dismiss buttons draw a
  1px `ButtonText` border in forced colors, so the button's area shows and not only its glyph.
  Normal colors are unchanged.
- 3a08034: Components: Dialog, Drawer. The body slots set `text-wrap: pretty`, so a narrow panel no
  longer ends a paragraph on a single word. Browsers without `pretty` wrap as before.
- 3a08034: Components: Dialog, Drawer. When focus starts on the panel itself (no field sits outside
  the footer), the panel shows Becket's 2px `focusRing` outline on `:focus-visible`, drawn 4px
  inside its edge so the viewport can't clip a Drawer's ring, instead of the browser's own `auto`
  ring. It has no outline at rest, and forced colors keep it.
- b0a7c34: Components: none. `fonts.css` is generated from @fontsource/inter 5.3.2, which adds
  U+20C1–20C4 to the extended Latin range. The Inter woff2 files it ships are unchanged from 5.3.1.
- b0b4b49: Components: none. `fonts.css` is generated from @fontsource/jetbrains-mono 5.3.1; only
  the version in its license comment changes. The JetBrains Mono woff2 files it ships are unchanged
  from 5.3.0.
- 7f0df45: Plain text now uses the theme's `fonts.sans`, and `code`, `kbd`, `samp` and `pre` use
  `fonts.mono`. The reset read `--global-font-body` and `--global-font-mono`, which nothing set, so
  text outside Becket's headings and some components fell back to the system font. Both are now set
  on `:root` from the font tokens. An app that sets them itself, or sets `font-family` on `body`,
  keeps its own.

  `fonts.mono` now ends in the generic `monospace` family instead of a quoted `'monospace'`, which
  named a font of that name. Code without JetBrains Mono, Menlo or Consolas installed now falls back
  to a monospace font, not a proportional one.

- 88cab2d: Components: Select, Switch. Select's arrow and Switch's thumb follow the nearest `dir` at
  any depth in builds whose CSS minifier rewrites `:dir()` to a list of languages (Vite 8's
  default). There, `dir="rtl"` without an RTL `lang` left them on the wrong side.
- cbd48bd: Components: Breadcrumb, Icon. Under `dir="rtl"` the chevron Breadcrumb separator and the
  icon `svg`s marked `data-mirror` flip horizontally (`transform: scaleX(-1)`). They follow the
  nearest `dir` through `--becket-dir`, as Select's arrow and Switch's thumb do, so they also flip
  in builds whose CSS minifier rewrites `:dir()` (Vite 8's default). A region with its own `dir`
  that resolves to left-to-right keeps its arrows inside a right-to-left page. In those minified
  builds a `dir="auto"` region follows its `lang` instead of its text, so set `dir="ltr"` or
  `dir="rtl"` where the two differ.
- 88cab2d: Components: Select, Combobox. A long value ends before Select's arrow and Combobox's
  toggle at every size: the end padding is the field padding plus the room the glyph takes, set in
  the size variant so the variant's own padding no longer overrides it.
- cbd48bd: Components: Steps. A horizontal `Steps` in a container narrower than 30rem stacks its
  steps the way `vertical` draws them, so it no longer scrolls sideways at 320px (WCAG 1.4.10). It's
  a container query in CSS, so Steps still renders without client JS. In a parent that sizes to its
  content, such as a default `Card`, the list counts as 30rem wide, or as half the screen on a
  screen narrower than that, so it neither collapses nor scrolls the page. On a wider screen a grid
  or flex wrapper around the list keeps those 30rem as its minimum: give the wrapper `min-width: 0`,
  or its grid column `minmax(0, 1fr)`, when its space can be narrower.
- b1463d7: Components: Tag, Badge. The ellipsis moves from the `tag` and `badge` root to their child
  `span` (`min-width: 0`, `overflow: hidden`, `text-overflow: ellipsis`), because `text-overflow`
  never reached the text inside the flex box. Markup that applies the recipe class itself wraps its
  text in a `span` to get the ellipsis.

## 0.13.0

### Minor Changes

- 1858a77: Breaking: the `menu` recipe styles a button trigger and a popover. The `content` slot
  loses `position: absolute`, `z-index: 20` and `margin-top`; it resets the popover's UA inset,
  margin and color, places itself under the trigger with CSS anchor positioning (`anchor()` insets,
  flipped with `position-try-fallbacks`) and keeps a `{spacing.1}` start margin as the gap. The
  `trigger` slot loses the `summary` marker rules and `list-style`, and `root` loses
  `position: relative`. Slot names stay. If you apply these classes to your own `<details>` markup,
  the panel is no longer placed under its summary: move to a `popover` element anchored to its
  trigger.

  Components: Menu.

- cfeef24: Breaking: the last breaking 0.x release before 1.0-rc.1 removes the tokens deprecated in
  0.12.0 (MAV-288, decision A2), with their CSS variables. `defineBecketTheme` now throws
  `Unknown Becket theme key` on `colors.lightBackground` and `colors.lightText`. Run the codemod and
  clear the deprecation warnings before 1.0, as the migration guide, `docs/migrate/0.8-to-1.0.md`,
  says under "Automated migration"; it lists each name under "When each deprecated name is removed".
  None of these has a codemod, so search for them by hand (the guide's "Verify" step has the
  `grep`).

  Components: none.

  | Removed                                                                           | Use instead                                                                                                                 |
  | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
  | `colors.lightBackground` in `defineBecketTheme()`                                 | `colors: { background: { light: X } }`                                                                                      |
  | `colors.lightText` in `defineBecketTheme()`                                       | `colors: { text: { light: X } }`                                                                                            |
  | `lightBackground`, `lightText` in `BecketThemeColors` and `becketPublicColorKeys` | `background`, `text`                                                                                                        |
  | `colors.lightBackground` token, `--beckui--colors-light-background`               | `--beckui--colors-background` under `[data-theme='light']`                                                                  |
  | `colors.lightText` token, `--beckui--colors-light-text`                           | `--beckui--colors-text` under `[data-theme='light']`                                                                        |
  | `shadows.outline` token, `--beckui--shadows-outline`                              | No shadow token: `outline: 2px solid var(--beckui--colors-focus-ring); outline-offset: 2px`, as Becket's recipes draw focus |

- c39c477: Breaking: the `switch` recipe draws its state from the native checkbox. The `checked`
  variant is gone: `:checked` on the new `control` slot styles the track and thumb after it. The
  `wrap` slot is gone too, because `root` is now the `<label>` that holds the control, track, thumb
  and label. Slots are `root`, `control`, `track`, `thumb` and `label`. The focus ring is drawn
  around the track, and a disabled Switch dims its label too, as a Checkbox does. The thumb has no
  shadow, and in forced colors the thumb is `CanvasText` (`HighlightText` when on) and the on track
  `Highlight`. If you call `switchRecipe({ checked })`, drop `checked` and render a checkbox with
  the `control` class before the track.

  Components: Switch.

- 71ccf31: Components: Table, Tabs. The table `container` slot, and the tab list scrolls instead of
  the page. The tab focus ring now sits inside the tab (2px `focusRing` with a 2px gap), where the
  scrolling list can't clip it. The tab panel and the table container ring with a native `focusRing`
  outline and a 2px gap, like the other recipes, not the `shadows.outline` box-shadow. The 1px line
  under the list no longer runs under the tabs' underline, so the list is 1px taller and the
  underline sits on top of the line. The Tabs root is a block (`flow-root`) instead of a flex
  column, and the panel's top margin keeps the `md` space the gap gave: Safari leaves a scrolling
  flex item's horizontal scrollbar out of its height, which covered the tabs.
- 2bbe292: Breaking: the `tooltip` recipe styles a popover. It drops `position: fixed` and
  `z-index: 1000`, since the top layer stacks the tip, and resets the popover's UA styles (`inset`,
  `margin`, `overflow`; border and padding were already set). It also sets the text properties a tip
  would otherwise inherit from beside its trigger: `font-family`, `font-style`, `letter-spacing`,
  `text-transform`, alongside the existing `font-weight`, `white-space` and `text-align`. Under
  `[data-anchored]` each `placement` sets `position-area` and a flip fallback, and in forced colors
  the border is `CanvasText`. The `placement` variant stays. If you put the recipe's class on your
  own element, give it `popover` or your own `position` and stacking.

  Components: Tooltip.

### Patch Changes

- 566a69d: Components: none. `fonts.css` is generated from @fontsource/inter 5.3.1. The Inter woff2
  files it ships are unchanged from 5.3.0.
- eef8f16: Components: Pagination. In forced colors, the current page link is now a Highlight fill
  with HighlightText and an underline, the way Windows marks a current item, instead of an inset
  outline. The outline is free for the focus ring again, so keyboard focus shows on the current page
  too (WCAG 2.4.7), as the same 2px ring at a 2px offset that every other link gets.
- 1ed8e55: Components: none. `index.css` is built with Panda 2.6, which orders some rules
  differently inside their layers. No computed style changes: every reordered pair that sets the
  same property differs in specificity or can't match the same element.

## 0.12.0

### Minor Changes

- 38f08fb: Components: Card. The card recipe sets the size of the header gap, title and description
  as custom properties on the root (`--beckui-card-header-gap`, `--beckui-card-title-size`,
  `--beckui-card-description-size`), and the parts read them, so each part follows its nearest Card.
  A part outside any Card gets the `md` size (MAV-82).
- dcb3cfc: Components: none. `index.css` no longer carries Panda's default theme
  (`@pandacss/preset-panda`), so it drops 395 internal variables: Panda's color palettes and its
  untinted `neutral-950`, the `current` and `transparent` colors, spacing and size steps off
  Becket's scales, and Panda's extra radii (`xs`, `2xl`–`4xl`), font sizes (`2xs`, `7xl`–`9xl`),
  `fonts.serif`, font weights, line heights, letter spacings, shadows, blurs, durations, easings,
  aspect ratios, animations, `borders` and the `ping`, `pulse` and `bounce` keyframes. The keys
  components use stay, now declared by Becket with the same values: sizes `xs`, `sm`, `md`, `3xl`,
  `5xl`, `6xl` and `7xl`, and `letterSpacings.wide`. Recipes that read `colors.transparent`,
  `borders.none` or `easings.linear` now get the literal value. The file is 22.7 kB smaller raw and
  4.6 kB smaller gzipped (MAV-123).
- 5462e7c: Components: Alert, Breadcrumb, Button, Checkbox, Dialog, Drawer, FileUpload, Link, Menu,
  Pagination, Prose, Radio, Select, SkipLink, Switch, Textarea, TextField. Focus rings are a native
  outline in `focusRing`, no longer the `shadows.outline` box-shadow. The 2px gap shows whatever the
  control sits on, so cards, dialogs and menus lose the band in the page color, and forced colors
  keep the ring without a transparent outline beside it. Button and the text fields animate the
  ring's width and offset, and drop that transition under reduced motion. The neutral Button keeps
  its inset ring while focused. `shadows.outline` stays until the last breaking 0.x release before
  1.0-rc.1; draw your own rings as
  `outline: 2px solid var(--beckui--colors-focus-ring); outline-offset: 2px`.
- 5aaa1ad: Components: Button. A neutral Button draws a 2px inset `borderControl` ring at rest, so
  it shows on a Card or Dialog, where its dark fill is the surface color; the focus ring replaces it
  while focused, and the Button's size doesn't change. `borderControl` is now held at 3:1 on
  `surfaceRaised` and `surfaceSubtle` too, in `checkBecketThemeContrast()` and in the colors
  `deriveBecketTheme()` shades. The neutral-fill-on-`surface` known gap (MAV-72) is gone; the muted
  link against body text (MAV-201) is now the default theme's only known gap.
- f9a117f: Components: Badge, Button, Card, Checkbox, Combobox, FileUpload, Menu, Pagination, Radio,
  Select, Spinner, Switch, Table, Tag, Textarea, TextField. Recipes now color through semantic
  tokens alone, so a `data-theme` region nested in the other theme gets its own colors: a Card
  inside a dark region on a light page is dark (MAV-198). New tokens: `surfaceSubtle` (Box and Card
  `subtle`) and the shadows `raised` (Card, Menu, Combobox) and `overlay` (Dialog, Drawer, Toast).
  Visible in light: input, select, checkbox, radio, drop-zone and Menu trigger borders move to
  `borderControl` (`neutral.600`) and reach 3:1; neutral Badge, Tag and Button take `fillNeutral`
  with `textOnNeutral` (`neutral.200` with `neutral.900`); the Spinner track goes from `neutral.300`
  to `border` (`neutral.200`). Visible in both themes: the Switch off track is filled and outlined
  with `borderControl`, so the thumb is at least 4.7:1 on it, and a checked Switch has an
  `indicator` border. Visible in dark: `surfaceHover` goes from `neutral.800` to `neutral.700`, so a
  hovered outline Button, Pagination link or FileUpload browse button stands out from `surface`;
  checkbox and radio borders go from `neutral.400` to `borderControl` (`neutral.500`); the Spinner
  track and the Table header and footer borders go from `neutral.600` to `border` (`neutral.700`).
  Closes the Switch and input-border known gaps in `checkBecketThemeContrast()` (MAV-363).
- b24dad5: Breaking: 0.12.0 removes the tokens aliases deprecated in 0.10.0 (MAV-288, D19 B). The
  migration guide, `docs/migrate/0.8-to-1.0.md`, lists each one under "When each deprecated name is
  removed".

  Components: Avatar, Pagination, Steps, Switch.

  | Removed                                                                                             | Use instead                                                                                         |
  | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
  | `BECKET_PREFIX` (`@becket-ui/tokens/preset`)                                                        | `becketPrefix`                                                                                      |
  | `BECKET_PUBLIC_COLOR_KEYS` (`@becket-ui/tokens/theme`)                                              | `becketPublicColorKeys`                                                                             |
  | `BECKET_PUBLIC_NEUTRAL_STEPS` (`@becket-ui/tokens/theme`)                                           | `becketPublicNeutralSteps`                                                                          |
  | `advisories` in the `checkBecketThemeContrast` report                                               | `knownGaps`                                                                                         |
  | `--becket-switch-height`, `--becket-avatar-size`, `--becket-steps-marker`, `--becket-pagination-py` | `--beckui-switch-height`, `--beckui-avatar-size`, `--beckui-steps-marker`, `--beckui-pagination-py` |

- 83b4a7e: Breaking: the off-scale gaps 4 and 6 are gone. `index.css` drops the `gap_4` and `gap_6`
  classes and the `--beckui--spacing-4` and `--beckui--spacing-6` variables, and
  `@becket-ui/tokens/preset` drops `offScaleGapValues` (MAV-194). To migrate, replace `gap="4"` or
  `gap="6"` with `"3"` or `"5"`, chosen by eye, and `var(--beckui--spacing-4)` or `-6` with
  `var(--beckui--spacing-3)` or `-5`.

  Components: Stack, HStack, VStack, Flex, Grid, SimpleGrid. The value lists are also exported from
  the new `@becket-ui/tokens/style-values` entry, which needs no Panda, so `@becket-ui/react` reads
  its prop types from it.

- dbf1148: Style-prop values come from one list, exported from `@becket-ui/tokens/preset`
  (`gapValues`, `directionValues`, `textFontSizeValues` and the rest). The prebuilt `index.css` adds
  responsive `flexDirection`, `alignItems`, `justifyContent`, `flexWrap` and `gap` at every
  breakpoint, and Flex `grow`, `shrink`, `basis` and `order`, so
  `<Stack direction={{ base: 'column', md: 'row' }}>` now works without Panda. No class was removed.
- c08c417: Components: Alert, Badge, Card, Tag, Tooltip. New semantic colors, in dark and light,
  each with a contrast guarantee that fails the build when broken: `borderControl` (3:1 on
  `background` and `surface`), `surfaceRaised` and `surfaceHover` (text at 4.5:1), `fillNeutral` and
  `fillNeutralHover` with `textOnNeutral` (4.5:1), `textOnBrand` (4.5:1 on the brand fills) and
  `backdrop`. `defineBecketTheme()` accepts them, and `focusRing` and `indicator`, under
  `becketPublicColorKeys`, and `deriveBecketTheme()` fits them to your brand: the focus ring and
  checked mark follow brand color 1 in both themes. Visible in dark: `--beckui--colors-border` goes
  from `neutral.200` to `neutral.700`, so Card's outline and Tooltip's border sit a step from the
  canvas (to keep the old look, pass `colors: { border: 'oklch(0.89 0.012 75)' }` to
  `defineBecketTheme()`); and `warning` and `success` are a little lighter so their text reaches
  4.5:1 on `surface` too. No recipe moves to the new tokens yet (MAV-362).
- c45057a: Components: none. `@becket-ui/tokens/fonts.css` is a new, opt-in export with the faces
  Becket's font stacks name: Inter at 400, 500 and 700, and JetBrains Mono at 400, every script,
  with `unicode-range` and `font-display: swap`. The `.woff2` files and each family's SIL Open Font
  License ship in the package's `fonts/` folder, so there's nothing else to install. Add
  `import "@becket-ui/tokens/fonts.css"` next to `index.css` in place of the four `@fontsource`
  imports, and drop `@fontsource/inter` and `@fontsource/jetbrains-mono` if nothing else uses them.
  `index.css` still loads no font, and an app that brings its own fonts skips the new file
  (MAV-391).

### Patch Changes

- af6ddae: Components: none. The `deprecated` notes on `colors.lightBackground`, `colors.lightText`
  and `shadows.outline`, and the `@deprecated` JSDoc on the `lightBackground` and `lightText` keys
  of `defineBecketTheme`, say they're removed in the last breaking 0.x release before 1.0-rc.1, not
  in 1.0. The CSS variable API report shows the new note (MAV-288).
- fc62f04: Components: Link. `checkBecketThemeContrast()` no longer measures `muted` against `text`,
  so the default theme has no known gaps left. A muted Link in running text keeps its underline, so
  color isn't its only cue (WCAG 1.4.1) and the 3:1 link-against-text minimum doesn't apply. No
  colors change.
- 62bee07: Components: Pagination, SimpleGrid, Grid, GridItem, Stack, Image. `index.css` drops
  utility classes that Panda made from component props in the stories: `page_4` (Pagination's
  `page`), `columns_*` (SimpleGrid's `columns`), `grid-c_span_*` (GridItem's `colSpan`),
  `jc_between` and `w_320`. None set a style a component reads. It adds the `rowGap` and `columnGap`
  classes for every gap value at every breakpoint, so SimpleGrid's `rowGap` and `columnGap` work
  without Panda (MAV-177).
- e45070a: Components: none. `index.css` drops 18 utility classes that only Storybook stories used
  (`bg_neutral.800`, `h_8`–`h_34`, `w_8`–`w_55`, `p_2`, `p_md`, `max-w_34`, `max-w_55`, `min-w_13`,
  `bdr_md`, `bd_1px_solid`, `bd-c_border`, `bd-c_neutral.300`): Panda no longer reads stories or
  their helpers (MAV-396). No component used them. `c_neutral.50` stays, as MAV-194 decided. The
  file is 1.2 kB smaller raw and 0.2 kB smaller gzipped.
- a53b8b0: Components: Avatar, Button, Tooltip. The Tooltip fills with `surfaceSubtle`, so its
  border shows in dark again; in light the fill goes from `neutral.100` to `neutral.50` and the
  border from `neutral.300` to `border` (`neutral.200`). Avatar initials use `textOnNeutral`, the
  ink made for their `fillNeutral` fill, with the same default colors. The neutral gradient Button
  keeps fixed `neutral.900` ink, since its fill is a fixed light gray in both themes. The two known
  gaps left in `checkBecketThemeContrast()`, the neutral fill on `surface` and the muted link
  against body text, now name MAV-72 and MAV-201 and are due in 0.13.0 (MAV-363).
- 73c09dc: `colors.lightBackground`, `colors.lightText` and `shadows.outline` carry a `deprecated`
  note naming their replacement, removed in the last breaking 0.x release before 1.0-rc.1: use
  `background` and `text` with a light value, and build the focus ring from `focusRing`. The CSS
  variable API report shows the note. THEMING.md lists every semantic token with its role and its
  dark and light values, and how to migrate off each deprecated name and off the old bright dark
  `border` (MAV-364).

## 0.11.0

### Minor Changes

- 882fd8b: Components: Button. A secondary Button now changes color on hover (new `secondaryHover`
  color token, 88% secondary mixed with white, `neutral.900` label at AA in both themes), an icon
  and its label are separated by `gap: sm`, and the base transition animates only background,
  border, color and shadow instead of `all`. New public token: `secondaryHover` (theme color name
  and `--beckui--colors-secondary-hover`).
- 0f2025b: Components: Button, Dialog, Drawer. A Button without `fullWidth` now sizes to its label
  plus padding instead of a fixed 12.5rem (`field`), and the Dialog and Drawer footer rules that
  tried to do this and never applied are removed. Migration: add `fullWidth`, or a width, where the
  200px box was wanted.
- 0f33ffe: Contrast: `contrastPairs` gains 15 pairs for borders, the switch, neutral Tag, Badge and
  Button, Tooltip, Avatar, muted links and the gradient Heading, each measured in dark and light,
  and a pair can name tokens per theme with `foregroundByTheme` and `backgroundByTheme`. Eleven
  results across nine pairs fall below their minimum and are tracked as known gaps (MAV-212, due in
  0.12.0), and `checkBecketThemeContrast` reports them in `knownGaps`; the default theme no longer
  has none. Select: the chevron is painted with the `muted` token instead of a fixed gray, so it
  follows the theme, and its size is the new `--beckui-select-arrow` property. `deriveBecketTheme`
  darkens `tertiary` when a gradient Heading would miss 3:1 on the light background.
- 4e7ff60: Components: Link. `variant="muted"` keeps its underline inside running text, where it
  differs from the body text by color alone (WCAG 1.4.1). Inside `nav`, `ul` and `ol` it stays
  without an underline until hover. An app with a muted link in a paragraph will see the underline;
  wrap navigation in `nav` or a list to keep the old look.
- f3489ff: Components: Button. Breaking: the Button focus ring follows `:focus-visible`, so it no
  longer shows on a mouse click, and the static state attribute changes from `data-focus` to
  `data-focus-visible`. If you set `data-focus` on a Button (stories, visual tests, a custom focus
  manager), replace it with `data-focus-visible` or the ring disappears.

### Patch Changes

- 3b69952: Components: Avatar. At `size="sm"` the avatar no longer shows initials: at 20px they were
  8px glyphs that were illegible and ignored the browser's text size. The accessible name
  (`role="img"` with the name) is unchanged. Use `md` or larger where identity matters.
- c3bb0c4: Components: none. Declare provenance in `publishConfig`, so a release that loses it fails
  `publish:check` instead of going unnoticed. Add `SECURITY.md`.
- 14afec0: Components: none. Internal cleanup of the theme and recipe sources to follow the style
  guide. The built `index.css` and the public API are unchanged.

## 0.10.0

### Minor Changes

- 1295123: Components: Alert, Toast. Adds the `alert` and `toast` slot recipes and their theme
  tokens.
- 1dff278: `Badge` and `Tag` take `visual="success" | "warning" | "danger" | "info"`, filled with
  the status color and the canvas color as ink, at 4.5:1 or more in dark and light.

  Tokens: `success` and `warning` now have a darker light-theme value, like `danger`, so they pass
  4.5:1 on the light canvas. Their dark values don't change. A new `info` status color (hue 250) is
  added. `defineBecketTheme` accepts `{ dark, light }` for `success`, `warning` and `info`, and the
  contrast check covers status text, status icons and filled status chips. If you drew text or icons
  in `success` or `warning` on the light theme, they get darker.

- 0e162ad: Components: the public constants that were UPPER_SNAKE now have camelCase names, and the
  old names stay as deprecated aliases until 1.0. To migrate: use `breakpointNames` (was
  `BREAKPOINTS`), `spacingSteps` (was `SPACING_SCALE`), `becketPrefix` (was `BECKET_PREFIX`),
  `becketPublicColorKeys` (was `BECKET_PUBLIC_COLOR_KEYS`) and `becketPublicNeutralSteps` (was
  `BECKET_PUBLIC_NEUTRAL_STEPS`). `SEMANTIC_BREAKPOINTS` and `SEMANTIC_TO_BREAKPOINT` have no
  replacement: use the token breakpoints `base`, `md`, `lg` and `xl` instead.
- a379161: Components: Combobox. Adds the `combobox` slot recipe and its styles, with the option's
  second line kept readable on the active and hovered fill, and a focus-ring outline that marks the
  active option apart from the hovered one.
- 8da73b8: Contrast failures now fail the build. `@becket-ui/tokens` checks every pair in
  `contrastPairs`, and the scales, in `build` right after the CSS is written, and again before
  packing.

  - The pairs Becket's default theme still misses are `level: 'known-gap'` (was `'advisory'`), each
    with the `issue` that fixes it and the version it's due in (`until`). To migrate, compare
    `level` with `'known-gap'` instead of `'advisory'`.
  - `checkBecketThemeContrast(theme, { version })` treats a known gap as a failure once `version`
    reaches its `until`.
  - The report's `advisories` is now `knownGaps`. `advisories` still works and is removed in 1.0.
  - `set_theme` labels those rows "known gap" and names the issue that fixes each one.

- a0b7290: `DialogClose` and `DrawerClose` with visible text, such as
  `<DialogClose>Cancel</DialogClose>`, are now named by that text instead of "Close", so voice
  control users can say "click Cancel". The default × button is still named "Close", and an explicit
  `aria-label` still wins. To migrate: pass `aria-label` when the children are an icon (such as
  `CloseIcon`) or may render nothing, because those buttons no longer get the automatic "Close"
  name.
- c633de9: `TextField`, `Select` and `Textarea` take an `errorText` prop. When `invalid`, the error
  and `helperText` show together, and the control's `aria-describedby` lists the error, then the
  hint. `invalid` with only `helperText` still shows that text as the error, so nothing needs
  migrating.

  - `FieldError` shows a warning glyph before its text, so an error isn't marked by color alone. The
    glyph is hidden from assistive tech; the alert reads the message only.
  - In development, an invalid field with no message warns once in the console.

- dd8de24: Components: FileUpload. Adds the `fileUpload` slot recipe, registered in the preset and
  the recipes index, for the drop zone, the file list and the remove button.
- 769195f: Components: Checkbox, Radio, Switch, Tabs, Steps, Spinner, TextField, Select, Textarea.
  The focus ring, checked controls and the Spinner arc now read at least 3:1 on the light canvas
  (WCAG 1.4.11); on the default theme they were 2.01:1.

  Tokens: new semantic colors `focusRing`, `indicator` and `textOnIndicator`. In dark they are
  `primary`, `primary` and `neutral.900`, so dark looks the same except the check mark, radio dot
  and switch thumb, which are `neutral.900` instead of white (7.65:1 on `primary`, was 2.20:1). In
  light `focusRing` and `indicator` are `oklch(0.54 0.12 70)` and `textOnIndicator` is white
  (5.05:1).

  - `shadows.outline` and the text input, select and textarea focus use `focusRing`; the 35% and 45%
    alpha ring is gone.
  - Checkbox and Radio checked fills, the Switch track, the Tabs selected underline, the Steps
    current ring and the Spinner arc use `indicator`. The Checkbox check is drawn with `mask-image`
    and `textOnIndicator`, not a white SVG.
  - Filled Button and the current Pagination page keep `primary` with `neutral.900` text.
  - The `primary` known gap (MAV-132) is closed: `checkBecketThemeContrast` lists `focusRing`,
    `indicator` and `textOnIndicator` pairs as `required`, and `knownGaps` no longer has a `primary`
    row.
  - If you set `primary` and rely on the focus ring following it, that holds on dark only; set
    `--beckui--colors-focus-ring` and `--beckui--colors-indicator` in your CSS for light.

- 9fda464: Becket respects the OS setting "Reduce motion". Under `prefers-reduced-motion: reduce`,
  `index.css` cuts every animation and transition to 0.01ms, runs animations once and turns off
  smooth scrolling, and the Spinner stops rotating and shows its arc still.

  Nothing changes without the setting.

- ffdcc5c: Components: Avatar, Badge, Button, Card, Link, Pagination, Steps, Switch, Tag.

  Breaking: the 1.0 rename pass for CSS variables and recipe keys.

  - `--becket-switch-height` is now `--beckui-switch-height`. Until 1.0-rc.1 the recipe still reads
    a `--becket-switch-height` you set.
  - `--becket-avatar-size` is now `--beckui-avatar-size`, with the same fallback until 1.0-rc.1.
  - `--becket-steps-marker` is now `--beckui-steps-marker`, with the same fallback until 1.0-rc.1.
  - `--becket-pagination-py` is now `--beckui-pagination-py`, with the same fallback until 1.0-rc.1.
  - The `tag` and `badge` recipes read `--beckui-label-bg`, `--beckui-label-border`,
    `--beckui-label-color` and `--beckui-label-gradient` (were `--mav-label-*`), with no alias.
  - Recipes `button`, `tag`, `badge`, `link` and `card`: variant key `visual` is now `variant`, with
    no alias. A direct call such as `button({ visual: 'primary' })` becomes
    `button({ variant: 'primary' })`, `variantMap.visual` becomes `variantMap.variant`, and the
    generated classes change from `--visual_*` to `--variant_*`.
  - Recipes `button`, `tag` and `badge`: variant key `borderRadius` is now `radius`, with no alias:
    `button({ radius: 'full' })`, `variantMap.radius`, classes `--radius_*`.

- 4617359: Components: Tabs, Drawer, Select, Switch, Table, Tooltip, Menu and SkipLink now mirror
  under `dir="rtl"`. In Tabs, ArrowLeft moves to the next tab and ArrowRight to the previous. The
  recipes use logical properties (`marginInlineEnd`, `paddingInlineEnd`, `insetInlineStart`,
  `textAlign: 'start'`), so a start Drawer sits on the right edge, text aligns to the start, and the
  Select chevron moves to the left edge. The Switch thumb flips through the new `--becket-dir`
  variable (1, or -1 under `[dir="rtl"]`). Left-to-right layouts look the same. Tooltip
  `placement="left"` and `"right"` stay physical.
- 1f93429: `Spinner` announces its `label` ("Loading" by default) as visually hidden text inside its
  status region, not as an `aria-label` on an empty element. New `label` prop sets the announced
  text. `aria-label` still passes through and names the region; the text is never its name, because
  `role="status"` takes its name from the author only.

  Migrate: `Spinner` no longer accepts `children`, so pass that text as `label`. If you set
  `aria-label` to change what is announced, pass that text as `label` instead: `aria-label` now only
  names the region, and the live region announces its text, which stays "Loading". Tests that
  queried `getByRole('status', { name: 'Loading' })` now query by text, for example
  `getByRole('status')` and its text content, or `getByText('Loading')`. To announce loading
  reliably, keep a `<div role="status">` in the page before loading starts and mount
  `<Spinner role={undefined} />` inside it.

- 357b964: The current step no longer relies on color alone to stand out (WCAG 1.4.1). Its marker
  has a 3px ring instead of 2px and a bold number, and its title is bold. The widths and weight
  survive grayscale and Windows contrast themes. The marker keeps its size, so nothing shifts.
- 633efd2: Tabs calls the latest `onValueChange` after a parent re-render. Before, a new callback
  was ignored until the selection changed, so it kept running the first one with stale parent state.
  A controlled `Tabs` (`value` set) no longer needs `defaultValue`; an uncontrolled one still does.
  To migrate: a wrapper whose props are `Omit<ComponentProps<typeof Tabs>, …>` (or `Pick`) now sees
  both `value` and `defaultValue` as optional, so the spread fits neither branch of the union and no
  longer type-checks; give the wrapper its own `value`/`defaultValue` (controlled or uncontrolled),
  or use a distributive `Omit`.
- a1e02f8: Components: Button, TextField, Select, Textarea, Tab, the Menu trigger and items, Switch,
  Checkbox and Radio are now at least 24px high (WCAG 2.5.8 Target Size, Minimum), and Button and
  the Menu trigger at least 24px wide. The Switch `sm` root was 20px high, and the Textarea `sm` was
  21px. Button `sm` also grows where its line height is low.

  Tokens: the floor is a literal `24px` on each recipe, not a variable, so
  `defineBecketTheme({ density })` can't lower it. The track of a Switch stays centered in its root,
  and the label row is the larger target. A new `target-size.test.mjs` asserts the rule on every
  recipe class in `index.css`.

- cb2c560: Components: Tooltip now meets WCAG 1.4.13 Content on Hover or Focus. The tip takes
  pointer events, so the pointer can move from the trigger onto it, with a 100ms grace gap, and it
  stays open. Scroll and resize no longer close it while the trigger is hovered or focused: it
  follows the trigger instead. Escape closes only the tip, so inside a Dialog the first Escape
  closes the tip and the second the Dialog. The tip is always rendered, hidden while closed, and the
  trigger keeps `aria-describedby` pointing at it, so the description is there before `delayMs` has
  passed. Inside a Dialog the tip renders in the dialog instead of the body, so it shows above the
  top layer.
- b7a7368: Components: none. This is a theme change in `@becket-ui/tokens`: `data-theme="dark"` and
  `data-theme="light"` now work on any element, nested in either order, so a dark band inside a
  light page (or the reverse) takes its own colors. They used to work on `<html>` only.

  Tokens: `index.css` gains a `[data-theme='dark']` block that mirrors the light one, and sets
  `color-scheme` to match the theme. Components whose recipes still carry a light-theme block
  (listed in the theming guide) follow the page theme until a later release removes those blocks.

  `defineBecketTheme()` now writes three blocks: `:root, [data-theme]` for values that apply to both
  themes, `:root, [data-theme='dark']` for `{ dark }` values, and `[data-theme='light']` for
  `{ light }` values, last. A `{ dark }` value with no `light` goes in the shared block, so it
  applies in light regions too, as before. The light block was `html[data-theme='light']`
  (specificity 0,1,1) and is now `[data-theme='light']` (0,1,0). Not breaking, but it changes which
  of your own overrides wins: a rule on `html[data-theme='light']` now beats it whatever the order,
  and a rule on `:root` or `[data-theme='light']` that used to lose now wins when it comes after the
  theme CSS.

- 91cf844: defineBecketTheme rejects values that are not lengths, font names or colors; colors are
  re-serialised.

  - A length, font list or color that carries anything else (`4px; x: y`, `Inter}</style>`,
    `red; background: url(…)`) throws an error that names the key, such as `radii.md`.
  - Colors are written in OKLCH, with the alpha kept: `#0a3d91` becomes
    `oklch(0.3856 0.1483 260.54)`. It's the same color within rounding: at most one step of 255 on a
    channel.
  - Font names with spaces must be quoted (`'Open Sans', sans-serif`). `var()` and `calc()` values
    aren't accepted; set them in your own CSS.
  - `parseColor` now returns null for malformed channels (`rgb(1;x 2 3)`, a fourth channel without
    `/`, an alpha above 1, `hsl(0, 100, 50)` with a bare saturation or lightness in the comma form)
    instead of reading the leading number. `hsl(0 100 50)` now reads a bare saturation and lightness
    as percentages, as CSS Color 4 does, where it used to clamp to white. A `5.` number or an angle
    unit on anything but a hue (`rgb(1deg 2 3)`) also returns null. A hue in `turn`, `grad` or `rad`
    is converted to degrees (`hsl(0.5turn 100% 50%)` is `hsl(180 100% 50%)`); it used to be read as
    that many degrees. Units and `none` are case-insensitive, as in CSS (`120DEG`).
  - The MCP `set_theme` tool refuses keys over 32 characters and values over 64.

  Migration: values that used to pass now throw, each naming its key.

  - `fonts.sans: 'Open Sans, sans-serif'` becomes `"'Open Sans', sans-serif"`. Names with characters
    other than ASCII letters, digits, spaces, `.`, `_` and `-` aren't accepted.
  - `var(--x)` and `calc(...)` in a length, font or color: put the value in your own CSS instead.
  - A length is a number, optionally with `px`, `rem`, `em` or `%`.
  - A color is hex, `rgb()`, `hsl()`, `oklch()` or a basic color name; `color-mix()` and the like
    throw. Hex now comes out as `oklch(...)`, the same color within rounding.

### Patch Changes

- 4c2a0c9: Components: none. The npm page now shows a tokens-specific README, with links that work
  off GitHub.
- 873951f: Components: Button, Badge, Tag, Heading, Flex, Stack. The default `tertiary`
  (`combAmber`), the end of every brand gradient, is a little lighter: `oklch(0.63 0.16 48)`
  (`#D4651C`), was `oklch(0.60 0.16 48)` (`#C95B0A`). A `neutral.900` label over that end of a
  gradient fill now reaches 4.67:1 in both themes, was 4.13:1. Hue and chroma don't change.

  - The last known gap (MAV-166) is closed: `checkBecketThemeContrast` lists `neutral.900` on
    `tertiary` as `required`, and the default theme's `knownGaps` is empty.
  - If you set your own `tertiary`, the check now fails it below 4.5:1 against `neutral.900`.
    `deriveBecketTheme` already shades a brand `tertiary` to pass.

- 4a52975: Public docs no longer say the theme passes WCAG 2.2 AA. It is designed toward that level,
  and conformance is not yet verified.

## 0.9.0

### Minor Changes

- 81aa2a9: Checked, selected and current states stay visible in Windows contrast themes (forced
  colors). Those themes drop background images and repaint brand colors to one system color, so a
  state drawn only with color disappeared.

  - Checkbox and Radio draw a check or a dot in `HighlightText` on a `Highlight` fill.
  - The selected tab is 4px thick; unselected tabs stay 2px.
  - The current page is underlined, with an inset outline.
  - The current step's marker border is `Highlight`.
  - A gradient heading falls back to `CanvasText` instead of disappearing.

  Nothing changes outside forced colors.

### Patch Changes

- 65d1bc4: Activating a menu item closes the menu and returns focus to the trigger. An item that
  moves focus itself keeps that focus. An item that cancels the event stays open.
- e2dba1a: Text forwards DOM attributes, handlers, ref, style, and the css prop to the element it
  renders.
- 6758d76: A tooltip trigger that isn't a tab stop, such as an Icon, a Tag or a Link without an
  href, now becomes one, so its hint opens from the keyboard. The trigger keeps its own element,
  layout and ref. Controls and triggers that set their own tabIndex are left as they are, and a
  disabled tooltip adds no tab stop. The hint is added to the trigger's own aria-describedby instead
  of replacing it. A component that drops the props it's given gets a focusable wrapper. In
  development, an Icon trigger without a label logs a warning. Disabled buttons still need their own
  wrapper.

## 0.8.1

### Patch Changes

- e788d8b: Focus stays visible in Windows contrast themes (forced colors). Those themes drop box
  shadows, and Becket drew every focus ring with one, so keyboard users saw no focus at all. Every
  focusable component now also sets a transparent outline on focus, which the system repaints in its
  own color, and in forced colors `index.css` outlines any `:focus-visible` element that doesn't set
  its own. Nothing changes outside forced colors.

  If you override a Becket recipe's focus style or write your own focus CSS, don't set
  `outline: none` on focus: keep an outline (a transparent one is fine), or contrast-theme users
  lose the focus indicator again. Becket's fallback doesn't override an outline you set.

## 0.8.0

### Minor Changes

- d54b0a1: Add `Breadcrumb` and `Steps`, the rest of the navigation basics. Both render without
  client JS.

  - `Breadcrumb` (`size`, `separator: chevron | slash`) is a `nav` landmark around an ordered list
    of `BreadcrumbItem`s. An item is a link (`href`, `as` for a router link); `current` marks the
    page the user is on with `aria-current="page"`, as plain text when it has no `href`. Separators
    are drawn in CSS, so screen readers don't read them.
  - `Steps` (`orientation`, `size`) is a display-only list of `Step`s. Each step sets its own
    `status` (`complete | current | upcoming`); the current one gets `aria-current="step"`, and the
    others announce "(completed)" or "(not started)" after the title (`statusLabel` translates it).

  The `breadcrumb` and `steps` slot recipes ship in `@becket-ui/tokens`.

- a5c76b2: Components: Prose, Card, Code. `Prose` now leaves embedded Becket components alone. Any
  element inside an article that carries a Becket class (a `Card`, `Code`…), and everything inside
  it, keeps its own styles with no wrapper, so a list or paragraph inside a card no longer picks up
  the article's margins and markers. `data-not-prose` still opts out markup that isn't Becket's.

  If you wrapped Becket components in `data-not-prose`, the wrapper still works and is no longer
  needed. If you relied on Prose styling markup inside a Becket component, style it there instead.

## 0.7.0

### Minor Changes

- 21a870f: Add `Pagination`: links to the pages of a paged list, with previous and next. Every page
  is a plain link built by your `href(page)` function, so it works with server routing and renders
  without client JS. `linkAs` takes a router's link component, `siblings` sets how many pages show
  around the current one, and `labels` translates the text. The `pagination` slot recipe ships in
  `@becket-ui/tokens`. Also adds a `ChevronLeftIcon` glyph.

## 0.6.1

### Patch Changes

- 5ec68db: Fix the published types of `@becket-ui/tokens/preset`. In 0.6.0, `dist/preset.d.ts`
  referred to `RecipeConfig`, `SlotRecipeConfig` and a `Panda` namespace without importing them.
  With `skipLibCheck: false`, TypeScript reported about 90 errors in Becket's file; with the default
  `skipLibCheck: true`, `becketPreset` was silently typed `any`. `becketPreset` is now typed as
  Panda's `Preset`, as it was in 0.5.1. The preset's runtime value and the generated CSS are
  unchanged.

## 0.6.0

### Minor Changes

- c14096a: Build `@becket-ui/tokens` with Panda CSS 2.3.

  If you only import `@becket-ui/tokens/index.css` and `@becket-ui/react`, nothing changes in how
  Becket components render. Apps that build their own CSS from the preset, or import Panda's
  generated modules from `@becket-ui/tokens`, should check the following.

  - **Panda 2 is required to use the preset.** The optional `@pandacss/dev` peer range is now
    `^2.0.0`. Panda 2 needs Node 22 or later.
  - **List `@pandacss/preset-base` next to the preset.** Once `presets` is set, Panda 2 no longer
    adds the base preset itself, so `stack`, `flex`, `grid` and the other patterns go missing
    without it: `presets: ['@pandacss/preset-base', becketPreset]`.
  - **Generated files are `.js` and `.d.ts`.** `styled-system/**/*.mjs` and `.d.mts` are gone. The
    package's exports point at the new files, so imports through `@becket-ui/tokens/*` don't change.
  - **Token types moved to `@becket-ui/tokens/types`.** `@becket-ui/tokens/tokens` now exports only
    the `token()` function. Import `GradientToken`, `ColorToken`, `Token` and the other token types
    from `@becket-ui/tokens/types`.
  - **Panda 2 renamed or removed some generated APIs.** `@becket-ui/tokens/jsx` replaces
    `createStyleContext` with `createRecipeContext` and `createSlotRecipeContext`.
    `@becket-ui/tokens/types` no longer exports `RecipeConfig`, `SlotRecipeConfig`, `Nested` and
    other config types (import those from `@pandacss/dev`). `@becket-ui/tokens/css` adds
    `keyframes`, `positionTry`, `viewTransition` and `firstThatWorks`.
  - **Compound variants are classes now.** A recipe with a compound variant returns one
    `--compound__…` class instead of atomic utilities (`hide({ below: 'lg' })` returns
    `beckui--hide--compound__…__below_lg`, not `beckui--d_none lg:beckui--d_contents`). Tests that
    match on class names need updating.
  - **Breakpoints use media query ranges.** `@media screen and (min-width: 48rem)` is now
    `@media (width >= 48rem)`: Safari 16.4 or later, and responsive styles now apply when printing
    too.
  - **Panda's built-in palette is oklch.** `red`, `blue`, `slate` and the other palettes from
    `@pandacss/preset-panda` now carry Tailwind 4's oklch values, and `mauve`, `olive`, `mist` and
    `taupe` are new. Becket's own colors, including `neutral.50`–`neutral.900`, are unchanged;
    `neutral.950`, which Becket doesn't define, now comes through as `oklch(14.5% 0 0)`. New tokens:
    `shadows.inner` and `aspectRatios.video`.
  - `sizes.prose` stays at 65ch. Becket now sets it, because Panda 2's default is 60ch.
  - `Avatar`, `Blockquote`, `Card`, `Checkbox`, `Dialog`, `Drawer`, `Field`, `Figure`, `Menu`,
    `Radio`, `Switch`, `Table` and `Tabs` recipes are registered as slot recipes. Their exports and
    class names are the same.
  - **Fixed:** `Flex` and `Stack` with `border="secondary"` or `border="neutral"` now draw the
    border. Only `primary` had CSS before.
  - Recipes that overrode each other by position (Prose spacing, AspectRatio children) now do it by
    specificity, because Panda 2 orders recipe rules differently. Every story's screenshot matches
    the previous release apart from the fix above.

## 0.5.1

### Patch Changes

- 6c3934a: Make the declarations typecheck with TypeScript's `nodenext` resolution.

  - Panda's generated declarations ship as `.d.mts` next to their `.mjs` runtime, and their relative
    imports name the `.mjs` file. A `nodenext` project with `skipLibCheck: false` went from 111
    errors to none; `bundler` projects went from 10 to none.
  - The root entry now exports the `aspectRatio`, `box`, `center`, `container` and `visuallyHidden`
    patterns. Recipes with the same names made both `export *` cancel out, so the root had neither.
    The recipes are still at `@becket-ui/tokens/recipes`.
  - The root declarations no longer re-export Panda's internal helpers, which have no types. The
    runtime still exports them.

## 0.5.0

### Minor Changes

- 7f8d750: Brand themes from colors, a logo or a brand manual.

  - `@becket-ui/mcp`: two new tools. `suggest_theme` reads a logo (PNG, JPEG, SVG) or a brand manual
    (PDF) from a path, a public https URL or base64, and walks the user through brand colors, font,
    corners and text size one step at a time. `set_theme` turns the confirmed values into theme CSS
    and `defineBecketTheme()` code with a WCAG 2.2 AA report for dark and light. Neither writes
    files.
  - `@becket-ui/tokens/theme`: `deriveBecketTheme({ brand })` builds a full color theme from one to
    three brand colors that passes AA in both themes; `checkBecketThemeContrast(theme)` checks any
    theme; `contrastRatio` and `parseColor` read hex, `rgb()`, `hsl()`, `oklch()` and basic color
    names (`navy`, `teal`).
  - `defineBecketTheme` accepts `surface`, `link`, `linkHover` and `linkVisited`, so a rebrand can
    recolor light-theme links instead of leaving them Becket yellow.

## 0.4.0

### Minor Changes

- 3c15eb4: Every recipe length now comes from a Becket scale, checked by a new tokens test.

  - `Avatar` sizes are Fibonacci steps: `sm` 20px, `md` 32px, `lg` 52px, and a new `xl` at 84px.
    Initials scale with the circle.
  - `AspectRatio` takes a named ratio instead of a number: `'1:1'`, `'3:2'`, `'5:3'`, `'8:5'`,
    `'13:8'`, their portrait flips, and `'16:9'` / `'9:16'` for video.
  - `Switch` height follows the type scale, and its track and thumb use Fibonacci proportions. `md`
    is slightly smaller and `lg` slightly larger.
  - `Textarea` heights, `Menu` minimum width and `Tooltip` maximum width move to Fibonacci size
    steps.
  - `Icon`, `Spinner`, `Checkbox`, `Radio` and `Select` use the type scale, at the same pixel sizes
    as before.

- 44fb747: Resize all of Becket with three CSS variables:

  - `--beckui--spacing-unit` (0.25rem) drives every Fibonacci spacing step, every size step, and
    button, field and tag padding.
  - `--beckui--spacing-text-unit` (0.25em) drives spacing inside running text.
  - `--beckui--font-sizes-base` (1rem) drives the type scale.

  `defineBecketTheme` accepts these as `spacing.unit`, `spacing.textUnit` and `fontSizes.base`.

  - New text-relative tokens: `spacing.text-1…text-13` and `fontSizes.text-xs…text-2xl`. Prose,
    Code, Kbd, Mark, List and Link use them instead of raw `em` values. A few values moved to the
    nearest step: the Prose `h1` is now 2em (was 2.25em), and Kbd padding is slightly larger.
  - Radii are in rem (same size at a 16px root).
  - Badge letter spacing uses the `wide` token.

- 3c15eb4: Add the basics for content sites and blogs.

  - Typography: `List` + `ListItem` (`as="ul|ol"`, `spacing`, `marker`), `Code`, `Kbd`, `Mark`,
    `Blockquote` + `BlockquoteCaption` (renders `figure > blockquote + figcaption`).
  - Media: `Image` (`alt` required, lazy-loaded, `fit`, `radius`), `Figure` (`caption`), `Avatar`
    (`name`, `src`, `size`; initials fallback, also when the photo fails to load).
  - Accessibility: `SkipLink` (hidden until focused, defaults to `#main`), `VisuallyHidden`.
  - Layout: `Center` (`inline`), `Grid` + `GridItem` (12 columns, responsive `columns` and `colSpan`
    incl. `"full"`; every count and span ships in the prebuilt CSS at every breakpoint),
    `AspectRatio` (`ratio`).
  - New recipes in `@becket-ui/tokens/recipes`: `list`, `code`, `kbd`, `mark`, `blockquote`,
    `image`, `figure`, `avatar`, `skipLink`, `visuallyHidden`, `center`, `aspectRatio`.

### Patch Changes

- 1aaf06d: Fix WCAG AA text contrast in light theme.

  - Links: new semantic tokens `link`, `linkHover` and `linkVisited`. Dark theme keeps the brand
    yellow and sage; light theme uses darker shades of the same hues. Light links go from 2.02:1 to
    4.62:1, hover and visited also pass, and dark visited links now clear 4.5:1 on surfaces. `Link`
    and `Prose` use them.
  - `muted` text in light theme moves from `neutral.600` (4.33:1) to a slightly darker gray
    (4.71:1).
  - New tokens test: every semantic text color is at least 4.5:1 on `background` and `surface` in
    both themes.

## 0.3.0

### Minor Changes

- ec9c22f: Add `Prose`, which styles HTML from Markdown or MDX with Becket tokens: headings,
  paragraphs, links, lists, blockquotes, inline code and code blocks, `kbd`, `mark`, images and
  figures, tables, definition lists and rules. `<Prose as="article" size="sm|md|lg">`; spacing
  scales with `size`. CSS only, no JS. Rules have zero specificity and skip anything inside
  `[data-not-prose]`, so embedded Becket components keep their own styles. New `prose` recipe in
  `@becket-ui/tokens/recipes`.
- 76fcf51: Rename the spacing token `2xs` to `2xl`.

  `2xs` resolved to Fibonacci step 13 (3.25rem), larger than `xl`, so the name said the opposite of
  the value. It's now `2xl`, the step after `xl` (`xs` 0.25 → `sm` 0.5 → `md` 0.75 → `lg` 1.25 →
  `xl` 2 → `2xl` 3.25rem).

  **Migration:** replace `gap="2xs"` with `gap="2xl"` (same 3.25rem), and
  `var(--beckui--spacing-2xs)` with `var(--beckui--spacing-2xl)`. TypeScript flags the old value.
  Numeric `gap={13}` is unchanged.

## 0.2.0

### Minor Changes

- 93bc35d: Add `Container` and `Box`.

  - `Container`: centered page-width wrapper. `size="sm|md|lg|xl|full"` (48, 64, 72, 80rem or none;
    default `lg`), `padding="none|xs|sm|md|lg|xl"` for inline gutters (default `md`), and `as` for
    landmarks such as `main`.
  - `Box`: a block with token-only `padding`, `background="background|surface|subtle"` and `radius`,
    plus `as`.
  - New `container` and `box` recipes in `@becket-ui/tokens/recipes`, included in `index.css`.

  **Breaking for `@becket-ui/tokens/jsx` only:** Panda's built-in `Box` and `Container` JSX patterns
  are renamed to `PandaBox` and `PandaContainer`. Without the rename, Panda's extractor read
  Becket's `<Box>` and `<Container>` props as style props and emitted invalid CSS.
  `@becket-ui/react` users are unaffected.

- 4e70f5c: Add `Icon` and 13 built-in glyphs.

  - `Icon` sizes any inline SVG on the size scale (`size="sm|md|lg|xl"`: 1, 1.25, 1.5, 2rem) and
    colors it with `currentColor`. It's decorative (`aria-hidden`) by default; pass `label` to give
    it an accessible name (`role="img"`).
  - Glyphs, drawn on one 24px grid and stroke: `ChevronDownIcon`, `ChevronRightIcon`, `CloseIcon`,
    `MenuIcon`, `CheckIcon`, `CopyIcon`, `ExternalLinkIcon`, `LinkIcon`, `SearchIcon`, `SunIcon`,
    `MoonIcon`, `InfoIcon`, `WarningIcon`. They're tree-shakeable: importing one doesn't bundle the
    others.
  - New `icon` recipe in `@becket-ui/tokens/recipes`, included in `index.css`.

## 0.1.3

No changes in this release.

## 0.1.2

### Patch Changes

- c27c70b: Separate the warning and success colors from brand yellow and sage.

## 0.1.1

### Patch Changes

- dc2e3e1: Meet WCAG 2.2 AA contrast on brand fills, danger text, and outline sage. Focus rings use
  a canvas + primary double stroke so they stay visible on yellow.
