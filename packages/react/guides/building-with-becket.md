# Writing app code with Becket UI

How to write React screens with `@becket-ui/react`. It's written for people and for agents: Claude
Design while it builds a design, Claude Code when it turns a design into app code, and any coding
agent connected to the Becket MCP. If you follow this guide, the code reads top to bottom, uses
Becket for everything Becket can do, and keeps working in dark and light themes.

Each rule says **Must** (required) or **Prefer / Avoid** (the default; deviate with a reason in a
comment).

Each rule ends with a hidden tag that names its kind and id, such as `<!-- rule becket:no-recipe-classes -->`.
`becket` rules are about using Becket: components, tokens, props, accessibility, native first.
`house-style` rules are the code style Becket UI's own code follows, each linked to its section of
[CODING-STYLE](https://github.com/kolmenadev/becket-ui/blob/main/docs/CODING-STYLE.md). They aren't
about Becket, so an app with its own style guide can follow that instead. The MCP's
`get_guidelines` takes `kind: "becket"` or `kind: "house-style"` to return one kind.

## 1. Setup, once per app

- Install `@becket-ui/react` and `@becket-ui/tokens`. Import `@becket-ui/tokens/index.css` **once**,
  at the app entry. <!-- rule becket:setup-import-css-once -->
- The theme lives on `<html data-theme="dark|light">` (dark is the default). Set it at the app root,
  never inside a screen. There is **no provider** and no theme wrapper. <!-- rule becket:setup-theme-at-root -->
- `index.css` already paints the page background, text color and font from the theme. Don't repeat
  that on a wrapper `div`. <!-- rule becket:setup-no-repainted-background -->
- Connect the Becket MCP server (`npx -y @becket-ui/mcp`) to your coding agent, and add this to the
  app's `CLAUDE.md` (or Cursor rules) so the agent follows this guide: <!-- rule becket:setup-connect-mcp -->

```md claude-md
UI code follows `node_modules/@becket-ui/react/guides/building-with-becket.md`. Before writing UI, call the becket-ui MCP's `get_guidelines`; before finishing, run `review_usage` on the changed files.
```

## 2. Must use a Becket component when one exists

Raw elements with inline styles are the most common mistake. Use this table: <!-- rule becket:use-becket-component -->

| Instead of                                           | Use                                                                                                                        |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| page wrapper `div` (max width, centering, gutters)   | `Container as="main" size="md"`                                                                                            |
| plain block `div` with padding, background or radius | `Box padding="md" background="subtle" radius="md"`                                                                         |
| `div` with `display: flex; flex-direction: column`   | `VStack` / `Stack`                                                                                                         |
| `div` with `display: flex` (row)                     | `HStack`, or `Flex` for wrap, grow and basis                                                                               |
| `div` with `display: grid`                           | `SimpleGrid columns={{ base: 1, md: 2 }}`                                                                                  |
| `h1`–`h6` with font styles                           | `Heading as="h1" size="2xl"`                                                                                               |
| `p` / `span` with font size or color                 | `Text fontSize="sm" color="muted"`                                                                                         |
| bold `span`                                          | `Text as="strong"`                                                                                                         |
| `hr`, or a 1px `div`                                 | `Separator` (`orientation="vertical"` inside a row)                                                                        |
| `button`                                             | `Button variant="primary\|secondary\|neutral\|outline\|danger"`                                                            |
| `input` + `label`                                    | `Field` + `FieldLabel` + `FieldInput`, or `TextField label`                                                                |
| `select` / `textarea`                                | `Select` / `Textarea` (or `FieldSelect` / `FieldTextarea` inside `Field`)                                                  |
| `input type="file"` or a drag-and-drop area          | `FileUpload label accept maxSize helperText` (`multiple`, `maxFiles`); state the limits in `helperText`                    |
| searchable `input` + dropdown list (autocomplete)    | `Combobox label options` (`onSearch` for server results, `suggestions` for a group above them)                             |
| checkbox / radio / toggle `input`                    | `Checkbox`, `RadioGroup` + `Radio`, `Switch`                                                                               |
| `table`, `tr`, `td`                                  | `Table`, `Thead`, `Tbody`, `Tr`, `Th`, `Td` (`align="end"` for numbers); wrap a wide table in `TableContainer` (named with `aria-label`) so it scrolls instead of the page                                                                                |
| panel `div` with border and padding                  | `Card` + `CardHeader` / `CardBody` / `CardFooter`                                                                          |
| pill `span`                                          | `Tag` (label) or `Badge` (count or status)                                                                                 |
| colored notice `div` (info, success, warning, danger) | `Alert status title` (`actions`, `onDismiss`)                                                                              |
| toast / snackbar, custom notification stack          | `ToastProvider` once at the app root, then `useToast().show({ status, title })`                                            |
| inline `svg` icon                                    | `Icon` around your SVG, or a built-in glyph (`SearchIcon`, `ChevronDownIcon`, …); add `label` only when it carries meaning |
| `a`                                                  | `Link`                                                                                                                     |
| `a` styled as a button (call to action)              | `Button as="a" href="…"` (anchor props are typed)                                                                          |
| HTML from Markdown or MDX (blog posts, docs)         | `<Prose as="article">`; Becket components inside keep their styles, other markup opts out with `data-not-prose`            |
| `ul` / `ol` with `li`                                | `List` (`as="ol"` for steps, `marker="none"` for nav) + `ListItem`                                                         |
| inline `code`, `kbd`, `mark`                         | `Code`, `Kbd`, `Mark`                                                                                                      |
| `blockquote` (+ attribution)                         | `Blockquote cite` + `BlockquoteCaption`                                                                                    |
| `img`                                                | `Image alt` (required; lazy by default), inside `Figure caption` when captioned                                            |
| profile photo or initials circle                     | `Avatar name src`                                                                                                          |
| centered box                                         | `Center` (`inline` for icons in text)                                                                                      |
| 12-column page layout                                | `Grid columns={{ base: 1, md: 12 }}` + `GridItem colSpan`                                                                  |
| fixed-ratio media (video, map, cover image)          | `AspectRatio ratio="8:5"` (`"16:9"` for video)                                                                                       |
| screen-reader-only text, skip link                   | `VisuallyHidden`, `SkipLink href="#main"`                                                                                  |
| custom modal, side panel, dropdown, tabs or tooltip  | `Dialog`, `Drawer`, `Menu`, `Tabs`, `Tooltip`                                                                              |

Raw elements are fine for semantics Becket doesn't cover (`form`, `main`, `nav`, `section`). Render
them through a layout component's `as` prop when they also lay things out:
`<VStack as="form" gap="md">`. <!-- rule becket:raw-semantic-elements -->

**Known gaps** (until these ship, an inline `style` with tokens is allowed, with a `TODO` naming the
gap): <!-- rule becket:known-gap-inline-style -->

- Font weight on `Text`: no `weight` prop yet; use `Text as="strong"` for bold. <!-- rule becket:gap-text-weight -->

## 2a. Choosing between neighbouring components

When two Becket components could fit, pick by what the user sees happen. <!-- rule becket:choose-by-behavior -->

**Show a message**

| When                                                               | Use                                                                                  | Because it                                                                   |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| The message belongs to a page or section (a failed load, a notice) | `Alert status title`                                                                 | stays next to its content until dismissed (`onDismiss`) or its cause is gone |
| Something finished and needs no answer ("Saved", "Invite sent")    | `useToast().show({ status, title })`, `ToastProvider` once at the root               | disappears after 5 seconds, unless it's `danger` or has an `action`          |
| The user must decide before going on (delete, discard changes)     | `Dialog role="alertdialog"`, with `Button variant="danger"` on a destructive confirm | blocks the page; a backdrop click doesn't close it, Escape cancels           |
| One field's value is wrong                                         | `TextField invalid errorText`, or `FieldError` inside `Field`                        | sits under the field and is read with it by screen readers                   |

**Ask for something in an overlay**

| When                                                             | Use                            | Because it                                                                          |
| ---------------------------------------------------------------- | ------------------------------ | ----------------------------------------------------------------------------------- |
| A short question or task (confirm, rename, a small form)         | `Dialog title footer`          | opens centered and blocks the page until closed                                     |
| Longer content to scroll or fill in (filters, record details)    | `Drawer placement="end" title` | slides in from the start or end edge and blocks the page until closed               |
| Actions on one item (Edit, Duplicate, Delete)                    | `Menu label` + `MenuItem`      | opens under its button and closes when an action runs                               |
| A short name or hint for a control, often an icon button         | `Tooltip content`              | shows only while the control is hovered or focused, so nothing in it can be clicked |
| A panel by its trigger that leaves the page usable (date picker) | No component yet               | keep yours, with the `TODO` that `review_usage` names on the line                   |

**Pick one or more**

| When                                                 | Use                                                | Because it                                   |
| ---------------------------------------------------- | -------------------------------------------------- | -------------------------------------------- |
| One of a few options the user compares               | `RadioGroup legend` + `Radio`                      | shows every option at once                   |
| One of a list the user already knows (country, role) | `Select label`                                     | opens the browser's native list              |
| One of a long list, or results from a server         | `Combobox label options` (`onSearch` for a server) | filters the list as the user types           |
| Several options from a list                          | a `Checkbox label` per option                      | toggles each one on its own                  |
| A setting that applies at once (notifications on)    | `Switch label`                                     | takes effect when flipped, with no Save      |
| A yes or no sent with a form (accept the terms)      | `Checkbox label`                                   | is sent when the form is submitted           |
| A view of the same page, not a value                 | `Tabs` + `TabList`, `Tab`, `TabPanel`              | swaps the panel in place and submits nothing |

**Move around**

| When                                                       | Use                                                     | Because it                                                                      |
| ---------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------- |
| An action on this page (save, open a dialog)               | `Button`                                                | runs without leaving the page                                                   |
| Another page, from text or a list                          | `Link href`                                             | navigates and reads as part of the text                                         |
| A call to action that goes to another page ("Get started") | `Button as="a" href`                                    | looks like a button but is a link, so the user can open it in a new tab         |
| Another view inside one page                               | `Tabs`                                                  | changes the panel without changing the URL                                      |
| Where the page sits in a hierarchy                         | `Breadcrumb` + `BreadcrumbItem` (`current` on the last) | links each level above the current page                                         |
| The pages of a long list                                   | `Pagination page pageCount href`                        | links previous, next and the pages around the current one                       |
| Progress through a multi-step process                      | `Steps` + `Step status`                                 | shows where the user is but isn't clickable: add your own Back and Next buttons |
## 3. Prefer props, then tokens. Never classes, never literals

Style with component props, written inline where the component is used. That's Becket's design
language: `gap`, `align`, `justify`, `variant`, `size`, `radius`, `invalid`, `columns`. <!-- rule becket:style-with-props -->

- **Spacing:** semantic `gap="xs|sm|md|lg|xl"` (or the Fibonacci steps `1 2 3 5 8 13 21 34`). Never
  pixel numbers, and never Panda's in-between keys (`4`, `6`, `10`, `12`): they exist but are off
  the scale. <!-- rule becket:spacing-tokens -->
- **Style props accept only the values that `@becket-ui/tokens/index.css` ships;** any other value
  typechecks, renders nothing and logs nothing. `review_usage` flags it. <!-- rule becket:style-values-shipped -->
- **Sizes and ratios:** use the component's `size` prop rather than a width, since its steps are
  already on the scale. For fixed media, use the Fibonacci ratios (`AspectRatio ratio="3:2|8:5|13:8"`,
  or a portrait flip such as `"5:8"`), and `"16:9"` only for video. Don't bring in sizes or ratios
  from another system (`4:3`, 40px avatars). <!-- rule becket:sizes-and-ratios -->
- **When you need your own CSS** (a known gap above, or a one-off like `minWidth: 0`), use token
  variables: `var(--beckui--colors-muted)`, `var(--beckui--spacing-lg)`, `var(--beckui--sizes-4xl)`,
  `var(--beckui--radii-md)`; inside running text, `var(--beckui--spacing-text-2)` (em-based). Never hex,
  `rgb()`, or raw `px`/`rem`/`em` values for spacing and color, since they ignore the app's theme overrides. <!-- rule becket:css-token-variables -->
- **Must not** write or copy `.beckui--*` class names. They're generated, not API. <!-- rule becket:no-recipe-classes -->
- **Avoid** named styled wrappers, CSS files per screen, or style objects defined away from the
  element. A reader shouldn't have to look anything up to see how an element looks. <!-- rule becket:no-styled-wrappers -->
- **Colors carry meaning:** `primary` (yellow), `secondary` (sage) and `tertiary` (amber) are brand
  identity; `danger`, `warning`, `success` and `info` are status only. For a status chip use
  `Badge` or `Tag` with `variant="success|warning|danger|info"`, never a brand variant. <!-- rule becket:color-meaning -->

## 4. Avoid hasty abstraction: inline first, extract on the third copy

Write markup inline. Extract a local component only when the same markup appears **three times** in
the same feature
([CODING-STYLE § Avoid hasty abstraction](https://github.com/kolmenadev/becket-ui/blob/main/docs/CODING-STYLE.md#avoid-hasty-abstraction)).
Then: <!-- rule house-style:inline-first -->

- Build it only from Becket components and tokens; a helper made of raw `div`s and `span`s is the
  same mistake, just moved
  ([CODING-STYLE § Prefer design-system components over raw elements](https://github.com/kolmenadev/becket-ui/blob/main/docs/CODING-STYLE.md#prefer-design-system-components-over-raw-elements)). <!-- rule house-style:helpers-from-becket -->
- Keep it in the same file, or next to it, until a second feature needs it
  ([CODING-STYLE § Prefer code colocation](https://github.com/kolmenadev/becket-ui/blob/main/docs/CODING-STYLE.md#prefer-code-colocation)). <!-- rule house-style:helpers-colocated -->
- Name it for what it shows (`MemberName`), not how (`TitleCell`)
  ([CODING-STYLE § Prefer descriptive names](https://github.com/kolmenadev/becket-ui/blob/main/docs/CODING-STYLE.md#prefer-descriptive-names)). <!-- rule house-style:helpers-named-for-content -->

**Prefer** to write static rows out, as in § 10, and not to loop over a hand-written array of
objects. Loop when the rows come from props, state, a hook or an API, or when several places use the
list
([CODING-STYLE § Prefer to write static rows out](https://github.com/kolmenadev/becket-ui/blob/main/docs/CODING-STYLE.md#prefer-to-write-static-rows-out)). <!-- rule house-style:static-rows -->

## 5. Prefer inversion of control: compose, don't configure

Pass content in instead of adding flags: `children`, element props (`actions={<Button>…</Button>}`),
and Becket's compound parts (`CardHeader` / `CardBody` / `CardFooter`, `DialogHeader` /
`DialogFooter`, `TabList` / `Tab` / `TabPanel`). A screen component with `showX`, `isY` and
`variantZ` booleans is a sign to invert. This is house style at **prefer** strength: follow it
unless you have a reason not to
([CODING-STYLE § Prefer inversion of control](https://github.com/kolmenadev/becket-ui/blob/main/docs/CODING-STYLE.md#prefer-inversion-of-control)). <!-- rule house-style:compose-dont-configure -->

## 6. Prefer native HTML and zero JavaScript

Becket is native-first. Prefer the components and props that work without client JavaScript.
Interactive ones (`Tabs`, `Menu`, `Tooltip`, controlled `Dialog` / `Drawer`) ship JS. Use them when
the interaction needs them, not for static content. <!-- rule becket:native-first -->

Put `'use client'` only on the leaf component that holds state or handlers, never on a whole page
or barrel file. <!-- rule becket:use-client-on-leaf -->

## 7. State and effects

- **Derive, don't sync:** compute values from props and state during render
  (`const activeCount = members.filter((m) => m.isActive).length`). Don't mirror them into state
  with an effect
  ([CODING-STYLE § Prefer derived values over synced state](https://github.com/kolmenadev/becket-ui/blob/main/docs/CODING-STYLE.md#prefer-derived-values-over-synced-state)). <!-- rule house-style:derive-dont-sync -->
- **Effects** are only for syncing with something outside React (subscriptions, timers, storage).
  Theme and analytics belong at the app root
  ([CODING-STYLE § Use effects only to sync with something outside React](https://github.com/kolmenadev/becket-ui/blob/main/docs/CODING-STYLE.md#use-effects-only-to-sync-with-something-outside-react)). <!-- rule house-style:effects-sync-outside -->
- **Must not mutate** state, props or shared constants. Create new values with spread, `map`,
  `filter` or `toSorted()`
  ([CODING-STYLE § Must not mutate arrays or objects you don't own](https://github.com/kolmenadev/becket-ui/blob/main/docs/CODING-STYLE.md#must-not-mutate-arrays-or-objects-you-dont-own)). <!-- rule house-style:no-mutation -->
- Keep each piece of state in one place, as low in the tree as it can live
  ([CODING-STYLE § Prefer derived values over synced state](https://github.com/kolmenadev/becket-ui/blob/main/docs/CODING-STYLE.md#prefer-derived-values-over-synced-state)). <!-- rule house-style:state-in-one-place -->

## 8. Accessibility (WCAG 2.2 AA)

- Every control has a name: a visible label (`TextField label`, `FieldLabel`, `Switch label`) or
  `aria-label` when the label is visual only, such as a `Switch` in a table row:
  ``aria-label={`Access for ${member.name}`}``. <!-- rule becket:a11y-control-name -->
- Every `Dialog` and `Drawer` has a name: `title`, `aria-label` or `aria-labelledby`. When a
  `DialogTitle` or `DrawerTitle` child names it, pass `titleFromChild`. The props type requires one. <!-- rule becket:a11y-dialog-name -->
- One `h1` per page. Headings follow the document outline (`Heading as="h2"` for sections). <!-- rule becket:a11y-heading-outline -->
- Use `Button` for actions and `Link` for navigation, never a clickable `div`. <!-- rule becket:a11y-button-or-link -->
- Don't rely on color alone for status: keep the text ("Active", "Invited"). <!-- rule becket:a11y-not-color-alone -->
- An invalid field says what's wrong in text: `invalid` with `errorText` on `TextField`, `Select`
  and `Textarea` (`helperText` stays as the hint), or a `FieldError` inside `Field`. <!-- rule becket:a11y-error-text -->
- Mark a required field with `required` and a visible "(required)" in its label, or say once above
  the form which fields are required. <!-- rule becket:a11y-required-field -->
- Announce loading through a status region that is already in the page, and mount the `Spinner` inside it
  with `role={undefined}` so the regions don't nest: `<div role="status">{isLoading ? <Spinner role={undefined} /> : null}</div>`.
  A live region inserted together with its text is not reliably announced. `Spinner` reads "Loading" by
  default; set `label` to say what is loading ("Saving"). <!-- rule becket:a11y-loading-status -->
- `Alert` is `role="status"` by default. Pass `role="alert"` only for urgent errors the user must
  act on now; it interrupts the screen reader. Toasts never take focus, so anything the user must
  act on also belongs on the page, not only in a toast. <!-- rule becket:a11y-alert-role -->

### Default strings

Becket ships English defaults for a few strings ("Close", "Loading", "Previous"). Override them
through props. There is no provider. <!-- rule becket:strings-override-props -->

1. One string takes one named prop, `<purpose>Label`, with an English default. Where the string is
   the accessible name of a native element, the native `aria-label` is the override (`Breadcrumb`).
   `Spinner` keeps its `label` prop. <!-- rule becket:strings-one-prop -->
2. Two or more strings take `labels={{ … }}`, a partial object. A string that contains a number is a
   function (`labels.page(n)`), so you can use `Intl.PluralRules`. <!-- rule becket:strings-labels-object -->
3. No provider and no context for strings. <!-- rule becket:strings-no-provider -->
4. Components never format numbers, dates or currency. Format them yourself. <!-- rule becket:strings-no-formatting -->
5. Every JSDoc on a string prop says "Defaults are English." <!-- rule becket:strings-jsdoc-english -->
6. Catalog keys `becket.<component>.<part>.<purpose>` identify strings in docs and tests only. There
   is no runtime lookup. <!-- rule becket:strings-catalog-keys -->
7. A visible close glyph defaults to `CloseIcon` with `aria-hidden`, so no visible text needs
   translating. <!-- rule becket:strings-close-glyph -->

An icon-only `DialogClose` or `DrawerClose` is named "Close". Pass `aria-label` to it to change the
name. <!-- rule becket:strings-close-name -->

### Text direction

- Layout mirrors through logical properties in the recipes. In your own styles, use them too
  (`marginInlineStart`, `paddingInlineEnd`, `textAlign: 'start'`), never `left` or `right`. <!-- rule becket:rtl-logical-properties -->
- Icons that mirror under `dir="rtl"`: `ChevronLeftIcon`, `ChevronRightIcon`, the `Breadcrumb`
  separator, `Steps` connectors, `ExternalLinkIcon`. Never mirror `CheckIcon`, `CloseIcon`,
  `CopyIcon`, `InfoIcon`, `WarningIcon`, `SunIcon`, `MoonIcon`, `MenuIcon`, `LinkIcon`, numbers or
  media controls. <!-- rule becket:rtl-mirrored-icons -->
- Plan for text expansion, about 30% and up to 200% for strings under 10 characters: no fixed widths
  on text containers. <!-- rule becket:text-expansion -->
- User-generated strings whose direction can differ from the page (`Avatar` `name`, `Breadcrumb`
  items, `Tag` text, `Table` cells) use `dir="auto"` or `<bdi>`. Set `dir` and `lang` once on
  `<html>`, like the theme. <!-- rule becket:rtl-user-strings -->
- No CSS `text-transform` on user text. <!-- rule becket:no-text-transform -->
- Numbers, dates, currency and plurals are yours. Plural strings use function labels with CLDR
  categories, never `count === 1`. <!-- rule becket:plural-categories -->

## 9. TypeScript and naming

- Type props explicitly (`type MemberTableProps = { … }`). Let TypeScript infer locals. Must not use
  `any`
  ([CODING-STYLE § Prefer inference inside, explicit types at boundaries](https://github.com/kolmenadev/becket-ui/blob/main/docs/CODING-STYLE.md#prefer-inference-inside-explicit-types-at-boundaries),
  [§ Must not use `any`](https://github.com/kolmenadev/becket-ui/blob/main/docs/CODING-STYLE.md#must-not-use-any)). <!-- rule house-style:explicit-prop-types -->
- Use string unions and `as const` data instead of `enum`:
  `const roles = ['owner', 'admin', 'member'] as const`. Constants are camelCase like any other
  name; UPPER_SNAKE_CASE is for environment variables only
  ([CODING-STYLE § Prefer unions and `as const` over enums](https://github.com/kolmenadev/becket-ui/blob/main/docs/CODING-STYLE.md#prefer-unions-and-as-const-over-enums),
  [§ Name consistency](https://github.com/kolmenadev/becket-ui/blob/main/docs/CODING-STYLE.md#name-consistency)). <!-- rule house-style:unions-not-enums -->
- Use stable keys from data (`key={member.id}`), never the array index for lists that change
  ([CODING-STYLE § Must use stable keys](https://github.com/kolmenadev/becket-ui/blob/main/docs/CODING-STYLE.md#must-use-stable-keys)). <!-- rule house-style:stable-keys -->
- Callback props are `onX`; handlers inside are `handleX`. Booleans start with `is`, `has`, `should`
  or `can`
  ([CODING-STYLE § Name props `onX` and handlers `handleX`](https://github.com/kolmenadev/becket-ui/blob/main/docs/CODING-STYLE.md#name-props-onx-and-handlers-handlex),
  [§ Boolean](https://github.com/kolmenadev/becket-ui/blob/main/docs/CODING-STYLE.md#boolean)). <!-- rule house-style:callback-and-boolean-names -->
- Functions say what they do (`selectActiveMembers`, `formatSeatCount`), not `getX`. Keep
  initialisms in one case (`userID`, `inviteURL`)
  ([CODING-STYLE § Avoid implied keywords in function names](https://github.com/kolmenadev/becket-ui/blob/main/docs/CODING-STYLE.md#avoid-implied-keywords-in-function-names),
  [§ Initialisms](https://github.com/kolmenadev/becket-ui/blob/main/docs/CODING-STYLE.md#initialisms)). <!-- rule house-style:function-names -->
- Sort imports: third-party (React, then `@becket-ui/react`), then absolute app modules, then
  relative
  ([CODING-STYLE § Prefer sorted imports](https://github.com/kolmenadev/becket-ui/blob/main/docs/CODING-STYLE.md#prefer-sorted-imports)). <!-- rule house-style:sorted-imports -->
- Comment **why**, not what. A `TODO` names its ticket or issue:
  `// TODO (<ticket or issue>): use Text weight`
  ([CODING-STYLE § Comment why, not how](https://github.com/kolmenadev/becket-ui/blob/main/docs/CODING-STYLE.md#comment-why-not-how),
  [§ TODO comments must have a ticket number](https://github.com/kolmenadev/becket-ui/blob/main/docs/CODING-STYLE.md#todo-comments-must-have-a-ticket-number)). <!-- rule house-style:comment-why -->

## 10. Example: a settings screen

### Avoid

From a real Claude Design handoff. It uses Becket's Tabs, Table and Switch correctly, but builds
everything else from raw markup:

```tsx
<div style={{ minHeight: '100vh', background: 'var(--beckui--colors-background)', padding: '48px 24px' }}>
  <div style={{ maxWidth: 880, display: 'flex', flexDirection: 'column', gap: 28 }}>
    <h1 style={{ margin: 0, fontSize: 'var(--beckui--font-sizes-2xl)', fontWeight: 600 }}>Workspace settings</h1>
    <p style={{ margin: 0, color: 'var(--beckui--colors-muted)' }}>Manage how the workspace behaves.</p>
    {PREFS.map((pref, i) => (
      <div key={pref.k}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 24, padding: '16px 0' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontWeight: 600 }}>{pref.title}</span>
            <span style={{ color: 'var(--beckui--colors-muted)' }}>{pref.desc}</span>
          </div>
          <Switch checked={prefs[pref.k]} onCheckedChange={…} aria-label={pref.title} />
        </div>
        {i < PREFS.length - 1 && <div style={{ height: 1, background: 'var(--beckui--colors-border)' }} />}
      </div>
    ))}
  </div>
</div>
```

What's wrong:

- Flex `div`s instead of `VStack` / `HStack`.
- `h1` / `p` / `span` instead of `Heading` / `Text`.
- A 1px `div` instead of `Separator`.
- Pixel gaps.
- A background the CSS already paints.
- A cryptic data key (`k`), and an UPPER_SNAKE constant (`PREFS`).
- A loop over a hand-written array, so each row's state is looked up by key.

### Prefer

```tsx
import { useState, type ComponentProps } from "react";
import {
  Card,
  CardBody,
  Container,
  Heading,
  HStack,
  Separator,
  Switch,
  Text,
  VStack,
} from "@becket-ui/react";

function Preference({
  title,
  description,
  ...props
}: Omit<ComponentProps<typeof Switch>, "aria-label" | "label" | "title"> & {
  title: string;
  description: string;
}) {
  return (
    <HStack justify="between" align="center" gap="lg">
      <VStack gap="xs">
        <Text as="strong" fontSize="sm">
          {title}
        </Text>
        <Text fontSize="sm" color="muted">
          {description}
        </Text>
      </VStack>
      <Switch aria-label={title} {...props} />
    </HStack>
  );
}

export function WorkspaceSettings() {
  const [isPublic, setIsPublic] = useState(false);
  const [canInviteGuests, setCanInviteGuests] = useState(true);
  const [isSSORequired, setIsSSORequired] = useState(true);

  return (
    <Container as="main" size="md">
      <VStack gap="xl">
        <VStack gap="xs">
          <Heading as="h1" size="2xl">
            Workspace settings
          </Heading>
          <Text fontSize="sm" color="muted">
            Manage how the workspace behaves for everyone in it.
          </Text>
        </VStack>

        <Card variant="outline" fullWidth>
          <CardBody>
            <VStack gap="md">
              <Preference
                title="Public workspace"
                description="Anyone with the link can request to join."
                checked={isPublic}
                onCheckedChange={setIsPublic}
              />
              <Separator />
              <Preference
                title="Allow guests"
                description="Invite people outside your domain with limited access."
                checked={canInviteGuests}
                onCheckedChange={setCanInviteGuests}
              />
              <Separator />
              <Preference
                title="Require SSO"
                description="Members sign in through your identity provider."
                checked={isSSORequired}
                onCheckedChange={setIsSSORequired}
              />
            </VStack>
          </CardBody>
        </Card>
      </VStack>
    </Container>
  );
}
```

No raw layout or text elements are left: `Container` renders the `main` landmark, and every visual
decision is a prop with a token value. The three settings are written out, each with its own state,
and `Preference` holds the markup they share because it has three uses.

## 11. Before you finish

- [ ] No flex or grid `div`s, no `h1`–`h6` / `p` / `span` with font styles, no 1px divider `div`s. <!-- rule becket:use-becket-component -->
- [ ] Where two components could fit (Dialog or Drawer, Alert or a toast, Select or Combobox), the choice follows § 2a. <!-- rule becket:choose-by-behavior -->
- [ ] No hex or `rgb()` colors, no pixel spacing. <!-- rule becket:css-token-variables -->
- [ ] No `.beckui--*` classes. <!-- rule becket:no-recipe-classes -->
- [ ] Every inline `style` uses tokens and has a `TODO (<reference>)` naming the gap it covers. <!-- rule becket:known-gap-inline-style -->
- [ ] Local helpers exist only for markup used three or more times, and are built from Becket. <!-- rule house-style:inline-first -->
- [ ] Every control has an accessible name. <!-- rule becket:a11y-control-name -->
- [ ] Status isn't shown by color alone. <!-- rule becket:a11y-not-color-alone -->
- [ ] Theme is set at the app root. <!-- rule becket:setup-theme-at-root -->
- [ ] `index.css` is imported once. <!-- rule becket:setup-import-css-once -->
