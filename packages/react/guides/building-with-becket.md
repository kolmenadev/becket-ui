# Writing app code with Becket UI

How to write React screens with `@becket-ui/react`. It's written for people and for agents: Claude
Design while it builds a design, Claude Code when it turns a design into app code, and any coding
agent connected to the Becket MCP. If you follow this guide, the code reads top to bottom, uses
Becket for everything Becket can do, and keeps working in dark and light themes.

Each rule says **Must** (required) or **Prefer / Avoid** (the default; deviate with a reason in a
comment).

## 1. Setup, once per app

- Install `@becket-ui/react` and `@becket-ui/tokens`. Import `@becket-ui/tokens/index.css` **once**,
  at the app entry.
- The theme lives on `<html data-theme="dark|light">` (dark is the default). Set it at the app root,
  never inside a screen. There is **no provider** and no theme wrapper.
- `index.css` already paints the page background, text color and font from the theme. Don't repeat
  that on a wrapper `div`.
- Connect the Becket MCP server (`npx -y @becket-ui/mcp`) to your coding agent, and add this to the
  app's `CLAUDE.md` (or Cursor rules) so the agent follows this guide:

```md claude-md
UI code follows `node_modules/@becket-ui/react/guides/building-with-becket.md`. Before writing UI, call the becket-ui MCP's `get_guidelines`; before finishing, run `review_usage` on the changed files.
```

## 2. Must use a Becket component when one exists

Raw elements with inline styles are the most common mistake. Use this table:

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
| `button`                                             | `Button variant="primary\|secondary\|neutral\|outline"`                                                                    |
| `input` + `label`                                    | `Field` + `FieldLabel` + `FieldInput`, or `TextField label`                                                                |
| `select` / `textarea`                                | `Select` / `Textarea` (or `FieldSelect` / `FieldTextarea` inside `Field`)                                                  |
| `input type="file"` or a drag-and-drop area          | `FileUpload label accept maxSize` (`multiple`, `maxFiles`)                                                                 |
| searchable `input` + dropdown list (autocomplete)    | `Combobox label options` (`onSearch` for server results, `suggestions` for a group above them)                             |
| checkbox / radio / toggle `input`                    | `Checkbox`, `RadioGroup` + `Radio`, `Switch`                                                                               |
| `table`, `tr`, `td`                                  | `Table`, `Thead`, `Tbody`, `Tr`, `Th`, `Td`; wrap a wide table in `TableContainer` (named with `aria-label`) so it scrolls instead of the page                                                                                |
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
`<VStack as="form" gap="md">`.

**Known gaps** (until these ship, an inline `style` with tokens is allowed, with a `TODO` naming the
gap):

- Font weight on `Text`: no `weight` prop yet; use `Text as="strong"` for bold.

## 2a. Choosing between neighbouring components

When two Becket components could fit, pick by what the user sees happen.

**Show a message**

| When                                                               | Use                                                                    | Because it                                                                   |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| The message belongs to a page or section (a failed load, a notice) | `Alert status title`                                                   | stays next to its content until dismissed (`onDismiss`) or its cause is gone |
| Something finished and needs no answer ("Saved", "Invite sent")    | `useToast().show({ status, title })`, `ToastProvider` once at the root | disappears after 5 seconds, unless it's `danger` or has an `action`          |
| The user must decide before going on (delete, discard changes)     | `Dialog role="alertdialog"`                                            | blocks the page; a backdrop click doesn't close it, Escape cancels           |
| One field's value is wrong                                         | `TextField invalid errorText`, or `FieldError` inside `Field`          | sits under the field and is read with it by screen readers                   |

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
language: `gap`, `align`, `justify`, `variant`, `size`, `radius`, `invalid`, `columns`.

- **Spacing:** semantic `gap="xs|sm|md|lg|xl"` (or the Fibonacci steps `1 2 3 5 8 13 21 34`). Never
  pixel numbers, and never Panda's in-between keys (`4`, `6`, `10`, `12`): they exist but are off
  the scale.
- **Style props accept only the values that `@becket-ui/tokens/index.css` ships;** any other value
  typechecks, renders nothing and logs nothing. `review_usage` flags it.
- **Sizes and ratios:** use the component's `size` prop rather than a width, since its steps are
  already on the scale. For fixed media, use the Fibonacci ratios (`AspectRatio ratio="3:2|8:5|13:8"`,
  or a portrait flip such as `"5:8"`), and `"16:9"` only for video. Don't bring in sizes or ratios
  from another system (`4:3`, 40px avatars).
- **When you need your own CSS** (a known gap above, or a one-off like `minWidth: 0`), use token
  variables: `var(--beckui--colors-muted)`, `var(--beckui--spacing-lg)`, `var(--beckui--sizes-4xl)`,
  `var(--beckui--radii-md)`; inside running text, `var(--beckui--spacing-text-2)` (em-based). Never hex,
  `rgb()`, or raw `px`/`rem`/`em` values for spacing and color, since they ignore the app's theme overrides.
- **Must not** write or copy `.beckui--*` class names. They're generated, not API.
- **Avoid** named styled wrappers, CSS files per screen, or style objects defined away from the
  element. A reader shouldn't have to look anything up to see how an element looks.
- **Colors carry meaning:** `primary` (yellow), `secondary` (sage) and `tertiary` (amber) are brand
  identity; `danger`, `warning`, `success` and `info` are status only. For a status chip use
  `Badge` or `Tag` with `variant="success|warning|danger|info"`, never a brand variant.

## 4. Avoid hasty abstraction: inline first, extract on the third copy

Write markup inline. Extract a local component only when the same markup appears **three times** in
the same feature. Then:

- Build it only from Becket components and tokens; a helper made of raw `div`s and `span`s is the
  same mistake, just moved.
- Keep it in the same file, or next to it, until a second feature needs it.
- Name it for what it shows (`MemberName`), not how (`TitleCell`).

## 5. Prefer inversion of control: compose, don't configure

Pass content in instead of adding flags: `children`, element props (`actions={<Button>…</Button>}`),
and Becket's compound parts (`CardHeader` / `CardBody` / `CardFooter`, `DialogHeader` /
`DialogFooter`, `TabList` / `Tab` / `TabPanel`). A screen component with `showX`, `isY` and
`variantZ` booleans is a sign to invert.

## 6. Prefer native HTML and zero JavaScript

Becket is native-first. Prefer the components and props that work without client JavaScript.
Interactive ones (`Tabs`, `Menu`, `Tooltip`, controlled `Dialog` / `Drawer`) ship JS. Use them when
the interaction needs them, not for static content. Put `'use client'` only on the leaf component
that holds state or handlers, never on a whole page or barrel file.

## 7. State and effects

- **Derive, don't sync:** compute values from props and state during render
  (`const activeCount = members.filter((m) => m.isActive).length`). Don't mirror them into state
  with an effect.
- **Effects** are only for syncing with something outside React (subscriptions, timers, storage).
  Theme and analytics belong at the app root.
- **Must not mutate** state, props or shared constants. Create new values with spread, `map`,
  `filter` or `toSorted()`.
- Keep each piece of state in one place, as low in the tree as it can live.

## 8. Accessibility (WCAG 2.2 AA)

- Every control has a name: a visible label (`TextField label`, `FieldLabel`, `Switch label`) or
  `aria-label` when the label is visual only, such as a `Switch` in a table row:
  ``aria-label={`Access for ${member.name}`}``.
- Every `Dialog` and `Drawer` has a name: `title`, `aria-label` or `aria-labelledby`. When a
  `DialogTitle` or `DrawerTitle` child names it, pass `titleFromChild`. The props type requires one.
- One `h1` per page. Headings follow the document outline (`Heading as="h2"` for sections).
- Use `Button` for actions and `Link` for navigation, never a clickable `div`.
- Don't rely on color alone for status: keep the text ("Active", "Invited").
- An invalid field says what's wrong in text: `invalid` with `errorText` on `TextField`, `Select`
  and `Textarea` (`helperText` stays as the hint), or a `FieldError` inside `Field`.
- Mark a required field with `required` and a visible "(required)" in its label, or say once above
  the form which fields are required.
- Announce loading through a status region that is already in the page, and mount the `Spinner` inside it
  with `role={undefined}` so the regions don't nest: `<div role="status">{isLoading ? <Spinner role={undefined} /> : null}</div>`.
  A live region inserted together with its text is not reliably announced. `Spinner` reads "Loading" by
  default; set `label` to say what is loading ("Saving").
- `Alert` is `role="status"` by default. Pass `role="alert"` only for urgent errors the user must
  act on now; it interrupts the screen reader. Toasts never take focus, so anything the user must
  act on also belongs on the page, not only in a toast.

### Default strings

Becket ships English defaults for a few strings ("Close", "Loading", "Previous"). Override them
through props. There is no provider.

1. One string takes one named prop, `<purpose>Label`, with an English default. Where the string is
   the accessible name of a native element, the native `aria-label` is the override (`Breadcrumb`).
   `Spinner` keeps its `label` prop.
2. Two or more strings take `labels={{ … }}`, a partial object. A string that contains a number is a
   function (`labels.page(n)`), so you can use `Intl.PluralRules`.
3. No provider and no context for strings.
4. Components never format numbers, dates or currency. Format them yourself.
5. Every JSDoc on a string prop says "Defaults are English."
6. Catalog keys `becket.<component>.<part>.<purpose>` identify strings in docs and tests only. There
   is no runtime lookup.
7. A visible close glyph defaults to `CloseIcon` with `aria-hidden`, so no visible text needs
   translating.

An icon-only `DialogClose` or `DrawerClose` is named "Close". Pass `aria-label` to it to change the
name.

### Text direction

- Layout mirrors through logical properties in the recipes. In your own styles, use them too
  (`marginInlineStart`, `paddingInlineEnd`, `textAlign: 'start'`), never `left` or `right`.
- Icons that mirror under `dir="rtl"`: `ChevronLeftIcon`, `ChevronRightIcon`, the `Breadcrumb`
  separator, `Steps` connectors, `ExternalLinkIcon`. Never mirror `CheckIcon`, `CloseIcon`,
  `CopyIcon`, `InfoIcon`, `WarningIcon`, `SunIcon`, `MoonIcon`, `MenuIcon`, `LinkIcon`, numbers or
  media controls.
- Plan for text expansion, about 30% and up to 200% for strings under 10 characters: no fixed widths
  on text containers.
- User-generated strings whose direction can differ from the page (`Avatar` `name`, `Breadcrumb`
  items, `Tag` text, `Table` cells) use `dir="auto"` or `<bdi>`. Set `dir` and `lang` once on
  `<html>`, like the theme.
- No CSS `text-transform` on user text.
- Numbers, dates, currency and plurals are yours. Plural strings use function labels with CLDR
  categories, never `count === 1`.

## 9. TypeScript and naming

- Type props explicitly (`type MemberTableProps = { … }`). Let TypeScript infer locals. Must not use
  `any`.
- Use string unions and `as const` data instead of `enum`:
  `const roles = ['owner', 'admin', 'member'] as const`. Constants are camelCase like any other
  name; UPPER_SNAKE_CASE is for environment variables only.
- Use stable keys from data (`key={member.id}`), never the array index for lists that change.
- Callback props are `onX`; handlers inside are `handleX`. Booleans start with `is`, `has`, `should`
  or `can`.
- Functions say what they do (`selectActiveMembers`, `formatSeatCount`), not `getX`. Keep
  initialisms in one case (`userID`, `inviteURL`).
- Sort imports: third-party (React, then `@becket-ui/react`), then absolute app modules, then
  relative.
- Comment **why**, not what. A `TODO` names its ticket or issue:
  `// TODO (<ticket or issue>): use Text weight`.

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

### Prefer

```tsx
import { useState } from "react";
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

// as const: the state's keys below are the union of these ids.
const preferences = [
  {
    id: "public",
    title: "Public workspace",
    description: "Anyone with the link can request to join.",
  },
  {
    id: "guests",
    title: "Allow guests",
    description: "Invite people outside your domain with limited access.",
  },
  {
    id: "sso",
    title: "Require SSO",
    description: "Members sign in through your identity provider.",
  },
] as const;

export function WorkspaceSettings() {
  const [enabled, setEnabled] = useState<Record<(typeof preferences)[number]["id"], boolean>>({
    public: false,
    guests: true,
    sso: true,
  });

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
              {preferences.map((preference, index) => (
                <VStack key={preference.id} gap="md">
                  {index > 0 && <Separator />}
                  <HStack justify="between" align="center" gap="lg">
                    <VStack gap="xs">
                      <Text as="strong" fontSize="sm">
                        {preference.title}
                      </Text>
                      <Text fontSize="sm" color="muted">
                        {preference.description}
                      </Text>
                    </VStack>
                    <Switch
                      aria-label={preference.title}
                      checked={enabled[preference.id]}
                      onCheckedChange={(isOn) =>
                        setEnabled((current) => ({ ...current, [preference.id]: isOn }))
                      }
                    />
                  </HStack>
                </VStack>
              ))}
            </VStack>
          </CardBody>
        </Card>
      </VStack>
    </Container>
  );
}
```

No raw layout or text elements are left: `Container` renders the `main` landmark, and every visual
decision is a prop with a token value.

## 11. Before you finish

- [ ] No flex or grid `div`s, no `h1`–`h6` / `p` / `span` with font styles, no 1px divider `div`s.
- [ ] Where two components could fit (Dialog or Drawer, Alert or a toast, Select or Combobox), the choice follows § 2a.
- [ ] No hex or `rgb()` colors, no pixel spacing, no `.beckui--*` classes.
- [ ] Every inline `style` uses tokens and has a `TODO (<reference>)` naming the gap it covers.
- [ ] Local helpers exist only for markup used three or more times, and are built from Becket.
- [ ] Every control has an accessible name; status isn't shown by color alone.
- [ ] Theme is set at the app root; `index.css` is imported once.
