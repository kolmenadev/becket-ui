# @becket-ui/react

## 0.14.0

### Minor Changes

- 9ded382: Breaking: `Alert`'s `dismissLabel` and `statusLabel` props are gone. Pass the same
  strings in `labels`: `dismissLabel="Cerrar"` becomes `labels={{ dismiss: 'Cerrar' }}`, and
  `statusLabel="Aviso"` becomes `labels={{ status: 'Aviso' }}`. The defaults are unchanged.

  Components: Alert.

- b1463d7: Components: Avatar. At `sm`, with no photo or one that fails to load, a person glyph in
  `currentColor` fills the disc instead of leaving it blank. The glyph is `aria-hidden`; the root
  keeps `role="img"` and `name` as its accessible name. Other sizes still show the initials.
- 8221234: Components: Button. `ButtonVariant` gains `"danger"`, for a destructive confirm such as
  Delete in a `Dialog role="alertdialog"`. The shipped guide names it for that case.
- 8325297: Components: Checkbox. `invalid` sets `aria-invalid` and a danger edge on the box, and
  `errorText` shows an error under the label and description, with FieldError's warning glyph and
  style, linked through `aria-describedby` after the description. `errorText` implies `invalid`.
  Checkbox still renders without JavaScript.
- 88cab2d: Breaking: `Combobox`'s `labels.empty` is a function that gets the typed text,
  `(query: string) => string`, so a translated message can repeat it. Replace
  `labels={{ empty: 'Sin resultados' }}` with
  ``labels={{ empty: (query) => `Sin resultados para «${query}»` }}``. Tests that read the default
  `No results` now see `No results for “<query>”`.

  Components: Combobox. When nothing matches, the message repeats the query, so a typo shows:
  `No results for “Mexco”`. It's announced once typing pauses for `searchDelay`, not on every key,
  so a test that reads it from the `status` region has to wait.

- 01ae3a9: Breaking: FileUpload takes its strings in one `labels` prop, like Pagination. Move
  `buttonLabel` to `labels.button`, `dropLabel` to `labels.drop`, `listLabel` to `labels.list`,
  `removeLabel` to `labels.remove`, `formatError` to `labels.error` and `formatSize` to
  `labels.size`, e.g. `labels={{ button: 'Elegir archivo', list: 'Archivos elegidos' }}`. The six
  props are gone, with the same English defaults.

  Components: FileUpload.

- 01ae3a9: Breaking: FileUpload no longer prints its own hint with the raw `accept` value and the
  formatted `maxSize` under the drop zone, and the input's `aria-describedby` no longer names it.
  State the limits in words people know, once, in `helperText`, e.g.
  `helperText="PDF only, up to 5 MB."`. The app guide says so too.

  Components: FileUpload.

- 01ae3a9: Components: FileUpload. A rejected file no longer turns the whole drop zone danger or
  sets `aria-invalid` on the input: both follow the app's `invalid` prop only, since the other files
  of the pick were added. Each rejection message now has FieldError's warning glyph and text style
  and sits below the helper text, where FieldError does; the `role="alert"` region still announces
  it.
- 8325297: Components: Radio. `RadioGroup` takes `helperText` and `errorText`, like `TextField` and
  the other fields. They render after the options with the Field helper and error styles, the error
  with the warning glyph, and the group's `aria-describedby` reads the helper, then the error.
  `errorText` implies `invalid`. A `Field` wrapper with `FieldError` still works; inside a `Field`,
  the messages take the Field's ids, so an error is described once.
- fac8884: Breaking: `align` on `TableColumnHeader` (`Th`) and `TableCell` (`Td`) takes `start` or
  `end` and replaces the native attribute, so `left`, `center` and `right` no longer compile.
  Replace `align="right"` with `align="end"` and `align="left"` with `align="start"`, and center a
  cell with `style={{ textAlign: 'center' }}`.

  Components: Table. `align="end"` lines a numeric column and its header up on the trailing edge,
  and it mirrors under `dir="rtl"`. Without `align`, a header starts and a cell inherits
  `text-align`, as before.

- 9ded382: Breaking: `ToastProvider`'s `label` and `dismissLabel` props are gone. Pass the same
  strings in `labels`: `label="Avisos"` becomes `labels={{ region: 'Avisos' }}`, and
  `dismissLabel="Cerrar"` becomes `labels={{ dismiss: 'Cerrar' }}`. Each toast's dismiss button is
  now named "Dismiss", not "Dismiss notification", like Alert's: update tests and selectors that
  look for the old name.

  Components: Toast.

### Patch Changes

- 17ff5b1: Components: none. The shipped guide, `guides/building-with-becket.md`, now opens with the
  block to paste into an app's `CLAUDE.md`: follow the guide, call the becket-ui MCP's
  `get_guidelines` before writing UI and `review_usage` before finishing. Its `TODO` examples take
  any ticket or issue reference instead of Becket's own ticket IDs.
- 88cab2d: Components: Combobox. With `onSearch`, results from an earlier search no longer show once
  an option is chosen, the field is left, or the app sets the value. An app that sets `value` to
  `null` while the user types, e.g. from `onInputChange`, no longer wipes the typed text.
- 3a08034: Components: Drawer. When a Drawer body scrolls and holds nothing focusable, such as long
  terms, it becomes a focusable region named like the drawer, so a keyboard user can scroll it. A
  body that fits, or that holds a field, button or link, gets no extra tab stop.
- 01ae3a9: Components: FileUpload. The default size text is built from plain arithmetic and unit
  symbols, so it reads "4 B", "1.5 kB", "5 MB" or "2.5 GB" whatever the browser's locale, and a
  server render matches the client. Pass `labels.size` to localize it.
- cbd48bd: Components: Pagination, Breadcrumb, Icon. `ChevronLeftIcon`, `ChevronRightIcon` and
  `ExternalLinkIcon` mark their `svg` with `data-mirror`, so they turn around under `dir="rtl"`,
  Pagination's Previous and Next with them. `CheckIcon`, `CloseIcon` and the other glyphs don't.
- 43736b4: Components: none. Each rule in the shipped guide, `guides/building-with-becket.md`, ends
  with a hidden tag, `<!-- rule becket:<id> -->` or `<!-- rule house-style:<id> -->`. House-style
  rules link to their section of `docs/CODING-STYLE.md` and are about code style, not Becket, so an
  app with its own style guide can follow that instead. Section 5, "Prefer inversion of control", is
  house style at prefer strength. The "Before you finish" checklist has one rule per item.
- 6222b71: Components: none. The shipped guide, `guides/building-with-becket.md`, has a new rule at
  prefer strength, `house-style:static-rows`: write static rows out and extract a component at the
  third copy, and don't loop over a hand-written array of objects. Rows from props, state, a hook or
  an API stay a loop. The settings screen in section 10 now follows it.
- 3a08034: Components: Button, Dialog, Table, Combobox, Toast. Button's `fullWidth` JSDoc now says
  the default width is `auto`, the width of the label, not `sizes.field`. The stories that agents
  and the MCP server copy from say what they show: the Dialog story says focus starts on the dialog
  itself, the Table total sits under the count column, the Combobox product search has a product
  placeholder, and every failed upload toast has a Retry action, while "Item archived" is a success
  toast with Undo.
- b1463d7: Components: Tag, Badge. Long text truncates at the inline end with an ellipsis, on the
  left under `dir="rtl"`, instead of being cut off at both ends. The children sit in an inner
  `span`; the accessible name is still the full text.
- 9ded382: Components: Toast. While a modal `Dialog` or `Drawer` is open, toasts render inside it
  (the one on top, if several are open), so they are announced and their buttons can take focus: the
  page behind a modal is inert, the top layer included. Toasts still showing when the modal closes,
  or when it is removed from the page, stay visible and reachable, and the live lists stay mounted,
  so their timers don't restart.
- Updated dependencies [b1463d7]
- Updated dependencies [b1463d7]
- Updated dependencies [b1463d7]
- Updated dependencies [cbd48bd]
- Updated dependencies [8221234]
- Updated dependencies [8221234]
- Updated dependencies [8221234]
- Updated dependencies [8325297]
- Updated dependencies [8325297]
- Updated dependencies [8325297]
- Updated dependencies [8325297]
- Updated dependencies [8221234]
- Updated dependencies [3a08034]
- Updated dependencies [3a08034]
- Updated dependencies [3a08034]
- Updated dependencies [88cab2d]
- Updated dependencies [01ae3a9]
- Updated dependencies [b0a7c34]
- Updated dependencies [b0b4b49]
- Updated dependencies [7f0df45]
- Updated dependencies [cbd48bd]
- Updated dependencies [88cab2d]
- Updated dependencies [8221234]
- Updated dependencies [8325297]
- Updated dependencies [88cab2d]
- Updated dependencies [cbd48bd]
- Updated dependencies [88cab2d]
- Updated dependencies [88cab2d]
- Updated dependencies [cbd48bd]
- Updated dependencies [e7ebbb2]
- Updated dependencies [fac8884]
- Updated dependencies [fac8884]
- Updated dependencies [cbd48bd]
- Updated dependencies [b1463d7]
- Updated dependencies [b1463d7]
- Updated dependencies [0ad0fd5]
  - @becket-ui/tokens@0.14.0

## 0.13.0

### Minor Changes

- 1858a77: Breaking: Menu renders a `<button>` trigger and a `popover="auto"` menu in the top layer,
  not `<details>` and `<summary>`, so no `overflow` or stacking context clips it. Its ref is the
  trigger `HTMLButtonElement`, not `HTMLDetailsElement`: change `useRef<HTMLDetailsElement>` to
  `useRef<HTMLButtonElement>`. `className` and other props stay on the root, now a `div`, and the
  new `triggerProps` reach the button. Selectors on `details`, `summary` or `details[open]` must
  change: use `:popover-open` on the `[role="menu"]` element. `open` now controls the menu, with the
  new `onOpenChange` (called once per change, however it closed); for a menu that starts open, use
  `defaultOpen`, because `open` without `onOpenChange` keeps it open. The `details`-only `name` prop
  is gone. The menu no longer sits inside the root's box, so `z-index` overrides and styles that
  relied on its `position: absolute` under the root stop applying. A disabled `MenuItem` now renders
  `aria-disabled`, not `disabled`: the arrow keys reach it and activating it does nothing. With no
  JS, the button still opens the menu and Tab reaches its items.

  Components: Menu.

- c39c477: Breaking: Switch renders `<input type="checkbox" role="switch">` inside a `<label>` root,
  not `<button role="switch">`, so it works and submits with no JS (runtime tier `none`, no
  `'use client'`). Its ref is `HTMLInputElement`, not `HTMLButtonElement`: change
  `useRef<HTMLButtonElement>` to `useRef<HTMLInputElement>`. Selectors on `button[role="switch"]`
  must change; `getByRole('switch')` still finds it. Read the state from `checked`, not
  `aria-checked`: tests use `toBeChecked()`. Enter no longer toggles a Switch. Inside a form, Enter
  submits the form, as it does from a Checkbox. Space toggles it. With `name`, it submits with its
  form (`on`, or its `value`, when checked), so server code that reads the form sees a new field.
  Button-only props (`formAction`, `formMethod` and the like) are gone; native input props such as
  `required` and `form` work, and native `onChange` fires before `onCheckedChange`. `className` and
  `style` land on the label root, which always renders, with or without `label`.

  Components: Switch.

- 71ccf31: Components: Table. Adds `TableContainer`, a named, focusable region that scrolls a wide
  `Table` sideways so the page doesn't (WCAG 1.4.10). Its type requires `aria-label` or
  `aria-labelledby`. `Table` itself is unchanged.
- 2bbe292: Breaking: Tooltip renders its tip right after the trigger, as a
  `<span popover="manual" role="tooltip">`, not as a `<div hidden>` portaled to the end of `body` or
  of the closest dialog. An open tip sits in the top layer, placed with CSS anchor positioning where
  the browser has it and in JS elsewhere, with no inline `top`, `left` or `visibility` while closed.
  Selectors such as `body > [role="tooltip"]` or `div[role="tooltip"]` must change, and structural
  selectors around the trigger (`:last-child`, `+`) see one more element, hidden while closed. The
  tip now takes the theme of the trigger's `data-theme` region, so a tooltip inside a nested region
  changes color to match it. The tip is in the server HTML, closed, and the trigger's
  `aria-describedby` names it before any JS runs. The ref is unchanged. New props: `open`,
  `defaultOpen` and `onOpenChange` control the tip, and `className` and `id` go on it (`id` replaces
  the generated id in `aria-describedby`).

  Components: Tooltip.

### Patch Changes

- 948b491: Components: none. The package is built with esbuild directly instead of tsup. The code in
  `dist` is the same; each file now ends with a newline after its `sourceMappingURL` comment, and
  the source maps are pretty-printed.
- Updated dependencies [566a69d]
- Updated dependencies [1858a77]
- Updated dependencies [eef8f16]
- Updated dependencies [1ed8e55]
- Updated dependencies [cfeef24]
- Updated dependencies [c39c477]
- Updated dependencies [71ccf31]
- Updated dependencies [2bbe292]
  - @becket-ui/tokens@0.13.0

## 0.12.0

### Minor Changes

- 38f08fb: Components: Card. Renders without client JS (`runtime:none`): the parts no longer read
  the size from React context, and `'use client'` is gone, so Card and its parts work in a Server
  Component. The parts' size and variant modifier classes now always carry the defaults
  (`--size_md`, `--variant_subtle`); target `.beckui--card__root--size_sm .beckui--card__title`
  rather than `.beckui--card__title--size_sm` (MAV-82).
- 45f1841: Components: Dialog, Drawer. Add `DialogDescription` and `DrawerDescription`. When one is
  rendered, it describes the dialog instead of the whole body, so a form body is no longer read
  aloud as the description when the dialog opens (MAV-223).
- be38fd7: Components: Dialog, Drawer.

  Breaking: a Dialog or Drawer is no longer described by its body (MAV-355). Only a
  `DialogDescription` or `DrawerDescription` sets `aria-describedby`, so a screen reader doesn't
  read a whole form aloud when the dialog opens. To migrate, put a short `<DialogDescription>` (or
  `<DrawerDescription>`) first in the body if the dialog needs a description. `DialogBody` and
  `DrawerBody` keep a consumer `id` but no longer generate one.

- d94ebe5: Components: Dialog, Drawer.

  Breaking: `DialogProps` and `DrawerProps` require an accessible name, so a Dialog or Drawer
  without one no longer typechecks. Pass `title`, `aria-label` or `aria-labelledby`, or the new
  `titleFromChild` when a `DialogTitle` or `DrawerTitle` child names it (MAV-344). To migrate, run
  the codemod, then name any dialog it reports:
  `npx jscodeshift --parser=tsx -t scripts/codemods/dialog-name.mjs <paths>` in the Becket UI repo.
  It adds `titleFromChild` where a title part is inside, and lists every Dialog or Drawer with no
  name source. The development warning stays for code without TypeScript.

- 83b4a7e: Breaking: style props take only the values `index.css` ships a class for, so a value that
  rendered nothing in an app without Panda is now a type error (MAV-194). To migrate, replace each
  value the compiler flags as below, or move it to `className` or `style` with a token variable
  (THEMING.md, "Style props").

  Components: Stack, HStack, VStack, Flex, Grid, SimpleGrid, Text.

  - `SpacingScale` and `GapValue` (`gap`, and SimpleGrid `rowGap` and `columnGap`):
    `0 1 2 3 5 8 13 21 34` as a string or a number, or `xs sm md lg xl 2xl`. Any other string or
    number no longer compiles. `gap="4"` and `gap="6"` have no class any more: use `"3"` or `"5"`,
    chosen by eye, since a codemod can't tell which one the layout wants.
  - `FlexProps['direction']` and `StackProps['direction']`: `row column row-reverse column-reverse`,
    alone or in a breakpoint object.
  - `FlexProps['align']` and `StackProps['align']`: the same five values as before, now read from
    `alignValues`.
  - `FlexProps['justify']` and `StackProps['justify']`: the same six values as before, now read from
    `justifyValues`.
  - `FlexProps['wrap']`: `wrap nowrap wrap-reverse`, alone or in a breakpoint object.
  - `FlexProps['grow']` and `FlexProps['shrink']`: `0` or `1`, as a string or a number, with no
    breakpoint object.
  - `FlexProps['basis']`: `auto`, `0` or `full`, with no breakpoint object. For another basis, use
    `style={{ flexBasis: 'var(--beckui--sizes-21)' }}`.
  - `FlexProps['order']` and `StackProps['order']`: `-1`, `0` or `1`, as a string or a number, with
    no breakpoint object.
  - `FlexProps['border']` and `StackProps['border']`: a gradient token, `primary`, `secondary` or
    `neutral`. A CSS border such as `1px solid` moves to `className` or `style`.
  - `SimpleGridProps['minChildWidth']`: `8rem`, `10rem`, `12rem` or `16rem`.
  - `TextProps`: `fontSize` takes `xs` to `2xl` and `color` takes `muted`. The other Panda style
    props (`fontWeight`, `lineHeight`, `truncate`, `maxW`, `css` and the rest) leave the type: use
    `Heading` for larger sizes, and `className` or `style` with a token variable for the rest. At
    runtime they still reach the class name, so apps on Panda that cast keep working.

- 5aaa1ad: Components: Tag, Badge. The neutral (default) variant has a 1px `borderControl` border
  instead of a transparent one, so it shows on a surface of its own color. `customColors.border`
  still wins (MAV-72).
- e8ac779: Components: Button, Badge, Tag, Box, Image, Card, Link, Radio. Exports the
  `ButtonVariant`, `ButtonSize`, `CardVariant`, `LinkVariant` and `RadioSize` types, and one shared
  `Radius` type that every `radius` prop now uses. Accepted values don't change (MAV-365).
- b24dad5: Breaking: 0.12.0 removes the aliases deprecated in 0.10.0 and 0.11.0 (MAV-288, D19 B).
  Run the rename codemod before you upgrade to 0.12.0, then fix what it can't rewrite by hand. The
  migration guide, `docs/migrate/0.8-to-1.0.md`, has the codemod command under "Automated migration"
  and every name under "When each deprecated name is removed".

  Components: Badge, Button, Card, Field, Heading, Hide, Icon, Link, Tag, Flex, Grid, SimpleGrid,
  Stack.

  | Removed                                                                                       | Use instead                                       | Codemod |
  | --------------------------------------------------------------------------------------------- | ------------------------------------------------- | ------- |
  | `visual` prop on `Button`, `Tag`, `Badge`, `Card`, `Link`                                     | `variant`                                         | Yes     |
  | `borderRadius` prop on `Button`, `Tag`, `Badge`                                               | `radius`                                          | Yes     |
  | `withGradient` prop on `Button`, `Tag`, `Badge`, `Heading`                                    | `gradient`                                        | Yes     |
  | `label` prop on `Icon` and every glyph                                                        | `aria-label`                                      | Yes     |
  | `asContents` prop on `Hide`                                                                   | `contents`                                        | Yes     |
  | `FieldControl`                                                                                | `FieldInput`                                      | Yes     |
  | `LabelVisual` type                                                                            | `LabelVariant`                                    | No      |
  | `BREAKPOINTS`                                                                                 | `breakpointNames`                                 | No      |
  | `SPACING_SCALE`                                                                               | `spacingSteps`                                    | No      |
  | `SEMANTIC_BREAKPOINTS`, `SEMANTIC_TO_BREAKPOINT`                                              | The breakpoints `base`, `md`, `lg`, `xl`          | No      |
  | `SemanticBreakpoint`, `BreakpointAlias` types                                                 | `Breakpoint`                                      | No      |
  | Breakpoint words `mobile`, `tablet`, `desktop`, `largeDesktop` in responsive props and `Hide` | `base`, `md`, `lg`, `xl`                          | No      |
  | `resolveBreakpointAlias`, `normalizeResponsiveValue`, `normalizeGapValue` (internal)          | The responsive props of `Stack`, `Flex` or `Grid` | No      |

- 85b722d: Breaking: a responsive prop's object form takes only breakpoint keys (`base`, `sm`, `md`,
  `lg`, `xl`, `2xl`, and the device words until 1.0). `index.css` ships no class for Panda's other
  conditions, so `gap={{ _hover: '3' }}` or `direction={{ _dark: 'row' }}` typechecked and did
  nothing (MAV-395). To migrate, drop the condition key, or style the state with `className` or
  `style` and a token variable. `ResponsiveValue`, `GapValue` and SimpleGrid's `columns` change; the
  single value and the array form are unchanged.

  Components: Stack, HStack, VStack, Flex, Grid, GridItem, SimpleGrid.

### Patch Changes

- 1feaa24: Components: Badge, Box, Button, Card, Center, Checkbox, Container, Dialog, Drawer, Field,
  Flex, Glyphs, Heading, Icon, Link, List, Menu, Radio, Select, Separator, Spinner, Stack, Tabs,
  Table, Tag, Text, Textarea, TextField, ToastProvider, Tooltip, Switch. Each one's JSDoc now opens
  with one sentence on what it's for and which neighbour to use instead, shown in editors and by
  `list_components`. Nine longer summaries (Avatar, Blockquote, Breadcrumb, Combobox, FileUpload,
  Pagination, SimpleGrid, SkipLink, Steps) put their first sentence on its own line, so
  `list_components` no longer cuts it mid-sentence (MAV-368).
- afdc49d: Components: Alert, Breadcrumb, FileUpload, Spinner, Steps, Toast. The JSDoc of every
  default accessible string now says the defaults are English and names the prop that overrides them
  (MAV-227). No rendered output changes.
- 74c5f56: Components: Dialog, Drawer. A consumer `id` on `DialogTitle`, `DialogBody`,
  `DialogDescription` (or the Drawer parts) is kept, and the dialog's `aria-labelledby` or
  `aria-describedby` now points at it. Before, it replaced the generated id and left the dialog with
  no accessible name or description (MAV-356).
- 8fc579e: Components: Dialog, Drawer. No longer set `aria-modal`: a `<dialog>` opened with
  `showModal()` is already modal to assistive technology, and the fallback without `showModal()` is
  not modal, so the attribute must not claim it (MAV-354).
- 2ac5e87: Components: Dialog, Drawer. They warn once in development when they open with no
  accessible name: pass `title`, `aria-label` or `aria-labelledby`, or render a
  `DialogTitle`/`DrawerTitle`.
- 608eeea: Components: Field, TextField, Select, Textarea, Combobox, FileUpload. Helper and error
  text are linked to the control (`aria-describedby`) in server-rendered HTML, so the link is there
  before JavaScript runs or without it. A `FieldHelper` or `FieldError` nested deeper than a direct
  child of `Field` still links after hydration.
- f9a117f: Components: Badge, Tag. The neutral, primary and secondary variants color their label
  through `fillNeutral`, `textOnNeutral` and `textOnBrand`, so the neutral chip follows the theme:
  light `neutral.200` with `neutral.900` ink (MAV-363).
- e46199d: Components: none. The responsive-props notes in the published types (`Breakpoint`,
  `ResponsiveValue`) now say what the values are instead of naming another library (MAV-375).
- e46199d: Components: none. The responsive-props note in the published types no longer links to
  another library's docs or cites it: it now says why object syntax is preferred (each value names
  its breakpoint) and that arrays are supported but harder to read. The package ships no external
  URL there anymore (MAV-374).
- Updated dependencies [af6ddae]
- Updated dependencies [38f08fb]
- Updated dependencies [fc62f04]
- Updated dependencies [dcb3cfc]
- Updated dependencies [5462e7c]
- Updated dependencies [5aaa1ad]
- Updated dependencies [62bee07]
- Updated dependencies [e45070a]
- Updated dependencies [a53b8b0]
- Updated dependencies [f9a117f]
- Updated dependencies [b24dad5]
- Updated dependencies [83b4a7e]
- Updated dependencies [dbf1148]
- Updated dependencies [c08c417]
- Updated dependencies [c45057a]
- Updated dependencies [73c09dc]
  - @becket-ui/tokens@0.12.0

## 0.11.0

### Minor Changes

- ac59e2f: Components: Dialog, Drawer. Escape now asks the parent instead of closing the dialog
  itself: a controlled Dialog or Drawer closes only when `onOpenChange(false)` sets `open={false}`,
  so a parent can veto it (a "Discard changes?" confirm). Migration: controlled Dialog/Drawer:
  update `open` in `onOpenChange`; Escape no longer closes on its own. A development warning fires
  once when a controlled dialog stays open after Escape. Also: a consumer `onClose` is called (it
  was overwritten), a state-driven close no longer calls `onOpenChange` a second time, a consumer
  `aria-labelledby` or `aria-describedby` is merged with the title and body ids instead of being
  erased, the new `closeLabel` prop names the composed close button (default "Close"), and the
  default close glyph is `CloseIcon` with `aria-hidden` instead of the text "×".
- b9e3371: Components: Dialog, Drawer. A `role="dialog"` now opens with focus on
  `data-becket-initial-focus`, else an element with the `autofocus` attribute, else the first
  control in the body, instead of the first footer button. An `alertdialog` still starts on its
  first footer button. Focus lands on the dialog itself when the body has nothing to focus. Below
  1.0 this ships as `minor`: an app with a form dialog starts on a different control. To keep the
  old start, mark the footer button with `data-becket-initial-focus`.
- 4c0e68a: Components: Button, Tag, Badge, Heading. `withGradient` is renamed `gradient` on all
  four, and the `withGradient` prop still works with a deprecation warning until 1.0 (MAV-288). A
  gradient Heading now clips the gradient to the text only from `size="xl"` up, where the gradient's
  end stop reaches 3:1 as large text, and renders solid below that; its start stop is now `link`,
  which clears 4.5:1 on the canvas in both themes. A new `gradients.text` token holds that gradient.

  Breaking: the recipe variant `withGradient` is renamed `gradient` in the `button`, `tag`, `badge`
  and `heading` recipes with no alias. Code that calls these recipes directly
  (`button({ withGradient: true })`) must pass `gradient: true`; components are unaffected. Run
  `grep -rn withGradient` over your code and replace each use with `gradient`.

- 4e7ff60: Components: Link. `variant="muted"` keeps its underline inside running text, where it
  differs from the body text by color alone (WCAG 1.4.1). Inside `nav`, `ul` and `ol` it stays
  without an underline until hover. An app with a muted link in a paragraph will see the underline;
  wrap navigation in `nav` or a list to keep the old look.
- 14aa318: Components: Button, Card, Checkbox, Code, Dialog, Drawer, Field, Flex, Heading, Kbd,
  Link, Mark, Menu, Select, Separator, SimpleGrid, SkipLink, Spinner, Stack, Table, Tabs, Text,
  Textarea, TextField, VisuallyHidden. Types: every component now exports its `*Props` type from
  `@becket-ui/react` (`ButtonProps`, `DialogProps`, `DialogTitleProps`, `DrawerTitleProps` and the
  rest), so a wrapper can type its props.

  Breaking: React peers are now `^19.0.0` (were `>=19`); a project on React 20 or later stays on the
  previous Becket UI release until a release declares support for it. Every export carries a release
  tag, and `normalizeResponsiveValue`, `normalizeGapValue` and `resolveBreakpointAlias` are marked
  `@internal` and `@deprecated`: they stay in the barrel until MAV-288 and are not for app code.

- f3489ff: Components: Table, List, SkipLink, Button. A `Th` inside `Thead` now has `scope="col"`
  unless you set one (use `scope="row"` for row headers). `List marker="none"` renders `role="list"`
  so WebKit keeps the list semantics. `SkipLink` warns in development when focus doesn't move into
  its target; give the target `tabIndex={-1}`. `Button` warns in development, once per button, when
  `as` is a tag other than `button` or an `a` with an `href`. `Button` is now a client component.

### Patch Changes

- 3b69952: Components: Avatar. At `size="sm"` the avatar no longer shows initials: at 20px they were
  8px glyphs that were illegible and ignored the browser's text size. The accessible name
  (`role="img"` with the name) is unchanged. Use `md` or larger where identity matters.
- 882fd8b: Components: Button. A secondary Button now changes color on hover (new `secondaryHover`
  color token, 88% secondary mixed with white, `neutral.900` label at AA in both themes), an icon
  and its label are separated by `gap: sm`, and the base transition animates only background,
  border, color and shadow instead of `all`. New public token: `secondaryHover` (theme color name
  and `--beckui--colors-secondary-hover`).
- da0006b: Components: Checkbox, Radio. The accessible name is now the label text only, and the
  description is announced once, through `aria-describedby`, instead of also being part of the name.
  A consumer `aria-label` still wins, and a consumer `aria-labelledby` is merged with the label id.
  A Checkbox or Radio with a description but no `label` needs an `aria-label`.
- ebf31b1: Components: AspectRatio, Badge, Tag, Blockquote, Box, Container, Heading, Hide, Icon,
  Image, List, Prose, Separator, Spinner, Textarea. Internal cleanup with no change in the rendered
  output or behavior. The unexported helper prop types for `size`, `padding`, `background`,
  `radius`, `ratio`, `fit`, `marker`, `spacing` and `orientation` no longer appear in the
  declaration file; the props keep the same values.
- c3bb0c4: Components: none. Declare provenance in `publishConfig`, so a release that loses it fails
  `publish:check` instead of going unnoticed. Add `SECURITY.md`.
- 7bd588f: Components: Dialog, Drawer. Internal cleanup with no change in the rendered output. The
  unexported helper types `DialogRole`, `DrawerRole` and `DrawerPlacement` no longer appear in the
  declaration file; the `role` and `placement` props keep the same values.
- 5783b6b: Components: Field, Checkbox, Radio, Switch. Internal cleanup with no change in the
  rendered output. The unexported helper types `CheckboxSize`, `SwitchSize`, `FieldLabelProps`,
  `FieldSelectProps` and `FieldTextareaProps` no longer appear in the declaration file; the props
  keep the same values. The `useField` result still has `helperId` and `errorId`.
- bc80f99: Components: Badge, Tag, Stack, Flex. Internal cleanup of the helpers they share (label
  colors, gradient border lookup, responsive values), with no change in the rendered output or the
  public types.
- 0e1846a: Components: Stack, Flex, Grid, SimpleGrid. Internal cleanup with no change in the
  rendered output. The unexported helper types `AlignVariant`, `JustifyVariant`, and `BorderProp` no
  longer appear in the declaration file; the `align`, `justify` and `border` props keep the same
  values.
- 875e04f: Components: Menu. ArrowUp on a closed menu now opens it and focuses the last item, as the
  APG menu button pattern says; it focused the first item, because the frame Menu scheduled when it
  opened moved focus back after the key handler had focused the last. ArrowDown, Enter, Space and a
  click still focus the first item.
- fad2b81: Components: Menu. An open menu now closes on a pointer press outside it and when focus
  moves to a control outside it (without taking focus back). Opening a second menu closes the first.
- 53d7e90: Components: Menu. The menu (`role="menu"`) is now named by its trigger through
  `aria-labelledby`, so assistive technology announces "Actions, menu" instead of an unnamed menu.
- 7cd1432: Components: Field (FieldInput, FieldSelect, FieldTextarea), TextField, Checkbox, Radio,
  RadioGroup. A consumer `aria-describedby` is now kept next to the component's own helper, error or
  description id instead of replacing it or being replaced. The id helper also lists each id once.
- 52082cb: Components: Container. The `padding` prop description says "start and end" instead of
  "left and right".
- e5b852d: Components: Mark, Code, Icon, Drawer, Spinner, Kbd, Radio, Checkbox, Prose, Avatar,
  Container, Card, Center, Hide, Blockquote, List, Image, Table, Button, Tabs, Figure, Switch, Box,
  Heading, Link, Separator, Badge, SkipLink, Menu, Tag, Dialog, Field, AspectRatio, VisuallyHidden.
  The class-joining helper that each component defined for itself is now one shared internal helper.
  No change in the rendered output or the public types.
- bb01982: Components: Table, Card, Avatar, Button. Internal cleanup with no change in the rendered
  output or behavior. The unexported helper types `AvatarSize`, `CardSize`, `TableSize` and
  `PolymorphicButton` no longer appear in the declaration file; the `size` props keep the same
  values and `Button` keeps the same call signature.
- 81e4488: Components: Tabs, Menu. Internal cleanup with no change in the rendered output or
  behavior. The unexported helper type `MenuItemProps` no longer appears in the declaration file;
  the props keep the same values.
- 53dfc6c: Components: Tabs. A `value` that matches no tab no longer leaves the tablist unreachable
  by keyboard: the first registered tab that isn't disabled takes the tab stop (none looks selected)
  and development builds warn once with the unknown value. An inactive tab no longer sets
  `aria-controls`, because its panel isn't rendered, so the attribute pointed at an id that wasn't
  in the page.
- d210a21: Components: Tooltip. Internal cleanup with no change in the rendered output or behavior;
  the placement math is written out where it is used and the public types are unchanged.
- Updated dependencies [3b69952]
- Updated dependencies [882fd8b]
- Updated dependencies [0f2025b]
- Updated dependencies [0f33ffe]
- Updated dependencies [c3bb0c4]
- Updated dependencies [4e7ff60]
- Updated dependencies [f3489ff]
- Updated dependencies [14afec0]
  - @becket-ui/tokens@0.11.0

## 0.10.0

### Minor Changes

- 1295123: Components: Alert, Toast. Adds Alert and Toast.

  - `Alert` is an inline notice for `info`, `success`, `warning` and `danger`, with an icon of its
    own shape, an optional title, actions and a dismiss button. It's `role="status"` unless you pass
    `role="alert"` for an urgent error.
  - `ToastProvider` and `useToast()` show toasts in a notifications region that is on the page from
    the first render. Toasts are announced politely (`danger` assertively and kept until dismissed),
    pause while hovered or focused, never take focus, and skip their entrance animation when reduced
    motion is on. A toast with an `action` stays until dismissed unless you pass a `duration`,
    because a keyboard user may not reach it before it closes (WCAG 2.2.1). Showing a toast again
    with the same `id` replaces it and restarts its countdown.
  - New glyph: `ErrorIcon`.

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
- a379161: Components: Combobox. Adds `Combobox`, a text input with a list to pick from (ARIA 1.2
  combobox). Typing filters the options, or searches a server through `onSearch` (debounced, and an
  older answer never replaces a newer one). Options can have a second line (`description`), and
  `suggestions` show in their own labelled group above the results. It takes `label`, `helperText`,
  `errorText` and `invalid` like `TextField`, works controlled or uncontrolled, and submits the
  chosen `value` under `name`. Its shipped strings are English defaults that `labels` replaces, with
  `labels.count(n)` for the result count.

  Also exports the `TextFieldProps` type, which `ComboboxProps` picks its field props from.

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

- dd8de24: Components: FileUpload. Adds a drop zone with a native file picker. It checks `accept`,
  `maxSize` and `maxFiles`, lists the chosen files with a remove button each, and explains every
  rejected file next to the control. The native input only ever holds the accepted files, so a form
  submits those. It takes `label`, `helperText`, `errorText` and `invalid` like `TextField`.

  - New glyph: `UploadIcon`.

  Also exports the `TextFieldProps` type, which `FileUploadProps` picks its field props from.

- 769195f: Components: Checkbox, Radio, Switch, Tabs, Steps, Spinner, TextField, Select, Textarea.
  These components use the new `focusRing`, `indicator` and `textOnIndicator` tokens from
  `@becket-ui/tokens`, so their focus ring and checked state read at least 3:1 on the light canvas
  (WCAG 1.4.11). The Checkbox check is drawn with `mask-image` instead of a white SVG.
- 9fda464: Becket respects the OS setting "Reduce motion". Under `prefers-reduced-motion: reduce`,
  `index.css` cuts every animation and transition to 0.01ms, runs animations once and turns off
  smooth scrolling, and the Spinner stops rotating and shows its arc still.

  Nothing changes without the setting.

- ffdcc5c: Components: Badge, Tag.

  Breaking: `Tag` and `Badge` set their colors inline as `--beckui-label-bg`,
  `--beckui-label-border`, `--beckui-label-color` and `--beckui-label-gradient` (were
  `--mav-label-*`, undocumented), with no alias. Use `customColors` to change them.

- 98a9802: Components: Badge, Button, Card, Field, Hide, Icon, Link, Tag.

  Breaking: the 1.0 rename pass, softened by aliases. Every old name below still works and warns
  once in development; 1.0-rc.1 removes them. Run the codemod in the Becket UI repo before 1.0:
  `npx jscodeshift --parser=tsx -t scripts/codemods/renames.mjs <paths>`.

  - `Button`, `Tag`, `Badge`, `Card`, `Link`: prop `visual` is now `variant`, with the same values.
  - `Button`, `Tag`, `Badge`: prop `borderRadius` is now `radius` (`Box` and `Image` keep
    `borderRadius`).
  - Type `LabelVisual` is now `LabelVariant`. The unexported prop types follow: `ButtonVisual`,
    `CardVisual`, `LinkVisual` are `ButtonVariant`, `CardVariant`, `LinkVariant`, and
    `ButtonBorderRadius`, `TagBorderRadius`, `BadgeBorderRadius` are `ButtonRadius`, `TagRadius`,
    `BadgeRadius`.
  - `Icon` and every glyph (`SearchIcon`…): prop `label` is now the native `aria-label`. With a name
    the icon is `role="img"`, without one `aria-hidden`; when both are set, `aria-label` wins.
  - `Hide`: prop `asContents` is now `contents`.
  - `FieldControl` is now `FieldInput`, with the same props, typed by the newly exported
    `FieldInputProps`.
  - Breakpoint words `mobile`, `tablet`, `desktop`, `largeDesktop` are deprecated without a new
    name: use `base`, `md`, `lg`, `xl`. `SemanticBreakpoint` and `BreakpointAlias` are deprecated
    (Hide `below`/`from` and `BreakpointMap` are typed by `Breakpoint`, still accepting the device
    words until 1.0), and `resolveBreakpointAlias` (Hide `below`/`from`, responsive objects) warns
    when a device word arrives.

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
- 0329c9f: Components: `Dialog` and `Drawer` now close on a click only when it lands outside their
  box, such as on the backdrop. A click in their own padding no longer closes them and discards
  input, and a click made from the keyboard never does.
- 4c2a0c9: Components: none. The npm page now shows a README, generated from the repo's root README
  with links that work off GitHub. The package description is "React components with compiled CSS",
  and its keywords now list `design-tokens` and `css-variables` instead of `panda-css`.
- 94b4940: Components: Switch no longer handles `keydown` itself. The native button already toggles
  on Space and Enter, and Chrome 156 and Firefox 160 toggle exactly once per key press, so the extra
  handler only risked a double toggle. A `onKeyDown` you pass is still forwarded.
- 4a52975: Public docs no longer say the theme passes WCAG 2.2 AA. It is designed toward that level,
  and conformance is not yet verified.
- Updated dependencies [1295123]
- Updated dependencies [1dff278]
- Updated dependencies [0e162ad]
- Updated dependencies [a379161]
- Updated dependencies [8da73b8]
- Updated dependencies [a0b7290]
- Updated dependencies [c633de9]
- Updated dependencies [dd8de24]
- Updated dependencies [769195f]
- Updated dependencies [4c2a0c9]
- Updated dependencies [9fda464]
- Updated dependencies [ffdcc5c]
- Updated dependencies [4617359]
- Updated dependencies [1f93429]
- Updated dependencies [357b964]
- Updated dependencies [633efd2]
- Updated dependencies [a1e02f8]
- Updated dependencies [873951f]
- Updated dependencies [cb2c560]
- Updated dependencies [b7a7368]
- Updated dependencies [91cf844]
- Updated dependencies [4a52975]
  - @becket-ui/tokens@0.10.0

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
- Updated dependencies [81aa2a9]
- Updated dependencies [65d1bc4]
- Updated dependencies [e2dba1a]
- Updated dependencies [6758d76]
  - @becket-ui/tokens@0.9.0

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

- Updated dependencies [e788d8b]
  - @becket-ui/tokens@0.8.1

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

### Patch Changes

- Updated dependencies [d54b0a1]
- Updated dependencies [a5c76b2]
  - @becket-ui/tokens@0.8.0

## 0.7.0

### Minor Changes

- 21a870f: Add `Pagination`: links to the pages of a paged list, with previous and next. Every page
  is a plain link built by your `href(page)` function, so it works with server routing and renders
  without client JS. `linkAs` takes a router's link component, `siblings` sets how many pages show
  around the current one, and `labels` translates the text. The `pagination` slot recipe ships in
  `@becket-ui/tokens`. Also adds a `ChevronLeftIcon` glyph.

### Patch Changes

- Updated dependencies [21a870f]
  - @becket-ui/tokens@0.7.0

## 0.6.1

### Patch Changes

- Updated dependencies [5ec68db]
  - @becket-ui/tokens@0.6.1

## 0.6.0

### Patch Changes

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

- Updated dependencies [c14096a]
  - @becket-ui/tokens@0.6.0

## 0.5.1

### Patch Changes

- Updated dependencies [6c3934a]
  - @becket-ui/tokens@0.5.1

## 0.5.0

### Patch Changes

- Updated dependencies [7f8d750]
  - @becket-ui/tokens@0.5.0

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

- Updated dependencies [1aaf06d]
- Updated dependencies [3c15eb4]
- Updated dependencies [44fb747]
- Updated dependencies [3c15eb4]
  - @becket-ui/tokens@0.4.0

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

### Patch Changes

- a67cd2e: Make `@becket-ui/react` importable with plain Node ESM. Relative imports in `dist` (JS
  and `.d.ts`) now end in `.js`, so scripts, `node --test` and bundler-free SSR can
  `import '@becket-ui/react'` instead of failing with `ERR_MODULE_NOT_FOUND`. Bundled apps are
  unaffected.
- Updated dependencies [ec9c22f]
- Updated dependencies [76fcf51]
  - @becket-ui/tokens@0.3.0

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

### Patch Changes

- a6dd5a8: Stop shipping compiled component tests (`dist/components/*.test.js`) in the npm package.
- Updated dependencies [93bc35d]
- Updated dependencies [4e70f5c]
  - @becket-ui/tokens@0.2.0

## 0.1.3

### Patch Changes

- 1b33772: Ship `guides/building-with-becket.md`, the coding guide for app code built with Becket,
  inside the package so coding agents can read it from `node_modules/@becket-ui/react/guides/`.
- 1a41420: Type `Button` by the element it renders: `<Button as="a" href="/docs">` now accepts
  anchor props (`href`, `target`, `rel`, `download`), and `href` on a plain `<Button>` is a type
  error. Runtime behavior is unchanged.
- @becket-ui/tokens@0.1.3

## 0.1.2

### Patch Changes

- c27c70b: Separate the warning and success colors from brand yellow and sage.
- Updated dependencies [c27c70b]
  - @becket-ui/tokens@0.1.2

## 0.1.1

### Patch Changes

- dc2e3e1: Meet WCAG 2.2 AA contrast on brand fills, danger text, and outline sage. Focus rings use
  a canvas + primary double stroke so they stay visible on yellow.
- Updated dependencies [dc2e3e1]
  - @becket-ui/tokens@0.1.1
