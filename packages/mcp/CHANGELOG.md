# @becket-ui/mcp

## 0.14.0

### Minor Changes

- 43736b4: Components: none. `get_guidelines` takes an optional `kind`: `"becket"` returns only the
  rules about using Becket, `"house-style"` only the code style Becket UI's own code follows, and
  `"all"` (the default) returns the whole guide as before. A filtered answer says which kind it
  holds. `review_usage` findings carry `ruleID`, the `kind:id` of the guide rule each check
  enforces, and the text prints it at the end of each finding, such as
  `[becket:use-becket-component]`.
- 6222b71: Components: none. `review_usage` reports a `.map()` that renders a hand-written array of
  objects as an advisory finding, `no-static-row-loop`, with the rule ID `house-style:static-rows`.
  It never fails the check. Rows from props, state, a hook or an API, plain values and tuples aren't
  reported.

### Patch Changes

- 17ff5b1: Components: none. `review_usage` treats a line with `TODO (…)` and any reference, such as
  `TODO (GH-12)`, as an acknowledged gap; it used to need a Becket ticket ID (`TODO (MAV-106)`,
  which still counts). A bare `TODO` is still flagged. The README gives the same `CLAUDE.md` block
  as the guide.
- 745a87b: Components: none. `doctor` reads `package.json`, `index.html` and each package's manifest
  only when it's a regular file of 1 MB or less whose real path is under the working directory. A
  committed symlink to `/dev/zero`, `/dev/stdin` or a FIFO, or to a file outside the app, no longer
  hangs the server or reaches the reply: doctor reports the file missing. Workspaces and pnpm's
  store, which stay under the working directory, read as before.
- 684ee24: Components: none. `doctor` and `review_usage` echo a value read from the app only when
  it's well formed: an installed version only when it's a semver, a Chakra UI dependency only when
  it's a valid npm name, and a file path only when it holds plain path characters (letters, digits
  and `_ . / @ ( ) [ ] + ~ -`, up to 200). Anything else shows as `<unrecognised value>`, in the
  text and the structured result, so text planted in a manifest or a file name can't pose as the
  server's. Next.js route paths such as `app/[slug]/page.tsx` and `app/@modal/(.)photo/page.tsx`
  show as before; a path with a space in it no longer does.
- 01ae3a9: Components: none. The guide that `get_guidelines` serves now tells you to state
  FileUpload's file limits in `helperText`, because the component no longer prints them.
- a9b665a: Components: none. `package.json` now carries
  `"mcpName": "io.github.kolmenadev/becket-ui"`, the name the official MCP Registry checks to
  confirm that the `io.github.kolmenadev/becket-ui` listing and `@becket-ui/mcp` on npm belong to
  the same publisher. Nothing changes in the server itself.
- 09bb601: Components: none. `review_usage` no longer stalls on a crafted file. A CSS property name
  over 64 characters, or one on a line over 2,000 characters that the review skips, is no longer
  carried to the lines after it, and a file of unclosed `import {` lines is scanned in linear time.
  A file that took minutes now takes well under a second; the findings on real code are unchanged.
- 9672896: Components: none. `suggest_theme` shows at most 12 of the colors a brand manual states,
  like its other capped lists, and names each with at most the two words before it, cut to 24
  characters. A crafted PDF can no longer flood the reply or spell an instruction to the agent down
  the table; a real manual's colors and names show as before.
- 592a30e: Components: none. `suggest_theme` skips an SVG attribute or style value over 100
  characters before reading it, so a crafted logo can no longer stall the server for seconds.
  `!important` is still stripped from a color value, which is then read as before.
- c79f829: Components: none. `suggest_theme` reads a crafted PDF in linear time. A font name is cut
  to PostScript's 127-character limit before it's cleaned up, and the colors a manual states are
  deduplicated with a set and capped at the first 50. A PDF of 80,000 distinct hex codes took over
  15 s and now takes about half a second; real manuals read as before.

## 0.13.0

### Minor Changes

- cfeef24: Breaking: `get_theme` no longer lists the `light-background` and `light-text` colors or
  the `outline` shadow, and `set_theme` rejects `lightBackground` and `lightText` as unknown color
  keys, because `@becket-ui/tokens` removes them in the last breaking 0.x release before 1.0-rc.1
  (MAV-288). Pass `background: { light }` and `text: { light }` instead, and draw focus rings with
  `outline: 2px solid var(--beckui--colors-focus-ring); outline-offset: 2px`. The migration guide,
  `docs/migrate/0.8-to-1.0.md`, lists every removed name under "When each deprecated name is
  removed"; run the codemod before 1.0.

  Components: none.

  | Removed                                                             | Use instead                                                                |
  | ------------------------------------------------------------------- | -------------------------------------------------------------------------- |
  | `light-background` in `get_theme`, `lightBackground` in `set_theme` | `background` (`{ light }`)                                                 |
  | `light-text` in `get_theme`, `lightText` in `set_theme`             | `text` (`{ light }`)                                                       |
  | `outline` in `get_theme` shadows                                    | `outline: 2px solid var(--beckui--colors-focus-ring); outline-offset: 2px` |

### Patch Changes

- 17a77fe: Components: none. The server runs on `@modelcontextprotocol/server` 2.5.0 instead of
  `@modelcontextprotocol/sdk` 1.32.2, so `npx @becket-ui/mcp` installs 8 packages instead of 99: the
  HTTP stack the stdio server never loaded (express, hono, cors, jose and the rest) is gone. Tool
  names, descriptions, input schemas and results are unchanged. Each schema's `$schema` now names
  JSON Schema 2020-12 instead of draft-07, with the same keywords, and an input that fails
  validation gets a reworded message, still with `isError` set.
- a1da931: Components: none. `suggest_theme` runs on unpdf 1.9.1 and still finds the brand font in a
  PDF manual: pdf.js 6.4 stopped sending a font's name unless asked for it.

## 0.12.0

### Minor Changes

- 884195a: Components: none. New `doctor` tool checks an app's Becket setup (install, version match,
  React 19, CSS import, data-theme, no Chakra) and says how to fix each failure.
- 0545ce1: Components: none. `list_components` and `catalog.json` report each component's runtime
  tier (`runtime:none`, `optional`, `enhanced` or `required`, from its story tag) instead of client
  or server-safe. To migrate, code that read `client` or `server-safe` from `list_components` reads
  `runtime:<tier>` instead; `catalog.json` keeps its `client` field.
- 503452c: Components: none. `set_theme` also returns a `DESIGN.md` for the generated theme, so
  design tools such as Impeccable enforce Becket's values. A call with nothing to set returns the
  `DESIGN.md` for Becket's default theme.
- 53aebf4: review_usage flags gap, fontSize and color values outside Becket's lists as primary
  `style-value-missing` findings, `gap="4"` and `gap="6"` included.

  The off-scale advisory MAV-357 planned (`style-value-off-scale`) is not shipped. To migrate,
  replace `gap="4"` or `gap="6"` with the nearest step on the scale, `gap="3"` or `gap="5"`.

### Patch Changes

- af6ddae: Components: none. `get_theme` says `light-background`, `light-text` and the `outline`
  shadow are removed in the last breaking 0.x release before 1.0-rc.1, not in 1.0 (MAV-288).
- 1feaa24: Components: none. The catalog drops tag-only lines such as `@public` from component
  summaries, and a file that exports a family (Glyphs) takes its summary from its first export, so
  every component in `list_components` has a one-sentence summary (MAV-368).
- 7814167: Components: none. `review_usage`'s `no-color-literals` now flags a bare hex as a CSS
  color value (`color: #333`, `stop-color: #fff`, `drop-shadow(… #000)`) and the modern color
  functions (`oklch()`, `oklab()`, `lab()`, `lch()`, `hwb()`, `color(display-p3 …)`). It no longer
  flags a fragment link (`href="#add"`), a theme override (`--beckui--colors-primary: …`), a
  relative color that keeps a token's channels (`oklch(from var(--beckui--…) l c h / 50%)`) or the
  inside of a `defineBecketTheme` call, so the theme `set_theme` returns passes. Comments and
  strings inside or around the call don't change where it ends. A value on the lines after its
  property name (`color:` then `#fff;`, as Prettier formats a long value) is read with that name, up
  to the next `;`, `{` or `}` (MAV-372, MAV-373).
- 15d7edc: Components: none. Pin the MCP server's runtime dependencies to exact versions.
- c45057a: Components: none. The `installation` tool adds `import '@becket-ui/tokens/fonts.css'`
  next to the CSS import, and says to skip it and set `fonts.sans` and `fonts.mono` with `set_theme`
  for your own fonts (MAV-391).
- 8c17b06: Components: none. `review_usage` flags a hand-built modal (`role="dialog"`,
  `role="alertdialog"`, `aria-modal` or a raw `<dialog>`) and points to `Dialog` or `Drawer`.
  `position: fixed` is an advisory, since a sticky bar can be right (MAV-371).
- f81366b: Components: none. `review_usage` no longer reports a token variable such as
  `var(--beckui--colors-surface)` as a recipe class; `.beckui--*` class names are still flagged
  (MAV-367).
- f9a117f: Components: none. `get_theme` lists `surfaceSubtle` and the `raised` and `overlay`
  shadows, and `set_theme` checks the contrast pairs the recipes now draw (MAV-363).
- c08c417: Components: none. `get_theme` lists the new semantic colors (`borderControl`,
  `focusRing`, `indicator`, `surfaceRaised`, `surfaceHover`, `fillNeutral`, `fillNeutralHover`,
  `textOnNeutral`, `textOnBrand`, `backdrop`), and `set_theme` accepts them and checks their
  contrast pairs (MAV-362).
- 73c09dc: `get_theme` lists `light-background`, `light-text` and the `outline` shadow, each marked
  deprecated with its replacement. `set_theme` leaves them out of the DESIGN.md it writes, so a new
  theme doesn't reach for a deprecated token (MAV-364).
- 721522c: `review_usage` flags a hand-built menu, tabs, tooltip or listbox (`role="menu"`,
  `role="tablist"`, `role="tooltip"`, `role="listbox"` and their parts, or `aria-haspopup`), and
  names the Becket component that replaces it. Each fix, and `no-custom-overlay`'s, points to
  `get_guidelines("choosing")`.

## 0.11.0

### Minor Changes

- 940725f: Components: none. `review_usage` also takes `paths` (files or folders under the working
  directory) and reports each finding with its file and line. Every rule is now `primary` (the check
  fails) or `advisory` (inline flex/grid, raw text styles, a raw divider, pixel spacing: worth a
  look, never a failure), and the result carries the counts and findings as structured content. A
  path outside the working directory is refused. Pasted `code` works as before.

### Patch Changes

- c3bb0c4: Components: none. Declare provenance in `publishConfig`, so a release that loses it fails
  `publish:check` instead of going unnoticed. Add `SECURITY.md`.
- 03928bb: `engines.node` is now `>=22.12.0`, the floor the repo's other packages and CI already
  use. Node 22.0 to 22.11 are no longer supported.
- 844616d: Components: none. Internal cleanup of the MCP server sources and build script to follow
  the style guide. Tool output is unchanged.
- 2e52311: MCP: label document-derived text, cap inputs, refuse interlaced PNGs. `suggest_theme`
  prints what it read from a file under one "untrusted file" heading, echoes no SVG color value it
  can't read and no PDF font name outside a plain-family pattern, and refuses interlaced PNGs
  without decoding them. Decoder failures give a fixed message. String inputs now have length caps,
  and `review_usage` echoes an imported name only when it is a plain identifier and skips lines over
  2,000 characters.

## 0.10.0

### Minor Changes

- 1dff278: `Badge` and `Tag` take `visual="success" | "warning" | "danger" | "info"`, filled with
  the status color and the canvas color as ink, at 4.5:1 or more in dark and light.

  Tokens: `success` and `warning` now have a darker light-theme value, like `danger`, so they pass
  4.5:1 on the light canvas. Their dark values don't change. A new `info` status color (hue 250) is
  added. `defineBecketTheme` accepts `{ dark, light }` for `success`, `warning` and `info`, and the
  contrast check covers status text, status icons and filled status chips. If you drew text or icons
  in `success` or `warning` on the light theme, they get darker.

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

- 9fda464: Becket respects the OS setting "Reduce motion". Under `prefers-reduced-motion: reduce`,
  `index.css` cuts every animation and transition to 0.01ms, runs animations once and turns off
  smooth scrolling, and the Spinner stops rotating and shows its arc still.

  Nothing changes without the setting.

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

- 437b6a3: Components: none. The package gains a `typecheck` script that CI runs; nothing in the
  published package changes.
- 4c2a0c9: Components: none. The README uses `@latest` in its examples and no longer carries the
  maintainer section. The tarball now ships the LICENSE and README files.
- ffdcc5c: Components: Field.

  `review_usage` suggests `Field` + `FieldInput` (was `FieldControl`) for a raw `input`, and the
  bundled guide uses `variant` and `FieldInput`.

- 873951f: Components: none. `set_theme` checks the label over the tertiary end of a gradient as a
  required pair, so it counts 66 required pairs and lists no known gaps for a theme that keeps
  Becket's `tertiary`. A theme whose `tertiary` is below 4.5:1 against `neutral.900` is reported as
  a failure.
- 4126316: Components: update the MCP SDK to 1.32.2.
- 4a52975: Public docs no longer say the theme passes WCAG 2.2 AA. It is designed toward that level,
  and conformance is not yet verified.

## 0.9.0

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

No changes in this release.

## 0.8.0

No changes in this release.

## 0.7.0

No changes in this release.

## 0.6.1

No changes in this release.

## 0.6.0

No changes in this release.

## 0.5.1

No changes in this release.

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
