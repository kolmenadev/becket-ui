---
name: Becket UI
description:
  React components as compiled CSS, in a warm dark-first theme an agent can build with correctly.
colors:
  primary: "oklch(0.75 0.15 78)"
  primaryHover: "oklch(0.78 0.132 78)"
  secondary: "oklch(0.7 0.13 125)"
  tertiary: "oklch(0.63 0.16 48)"
  background: "oklch(0.22 0.015 60)"
  background-light: "oklch(0.96 0.012 78)"
  text: "oklch(0.96 0.012 78)"
  text-light: "oklch(0.22 0.015 60)"
  muted: "oklch(0.84 0.012 72)"
  muted-light: "oklch(0.53 0.014 62)"
  surface: "oklch(0.35 0.015 60)"
  surface-light: "oklch(0.99 0 0)"
  surfaceSubtle: "oklch(0.35 0.015 60)"
  surfaceSubtle-light: "oklch(0.99 0 0)"
  surfaceRaised: "oklch(0.35 0.015 60)"
  surfaceRaised-light: "oklch(0.99 0 0)"
  surfaceHover: "oklch(0.45 0.014 60)"
  surfaceHover-light: "oklch(0.94 0.012 78)"
  border: "oklch(0.45 0.014 60)"
  border-light: "oklch(0.89 0.012 75)"
  borderControl: "oklch(0.65 0.012 65)"
  borderControl-light: "oklch(0.55 0.014 62)"
  fillNeutral: "oklch(0.35 0.015 60)"
  fillNeutral-light: "oklch(0.89 0.012 75)"
  fillNeutralHover: "oklch(0.45 0.014 60)"
  fillNeutralHover-light: "oklch(0.84 0.012 72)"
  textOnNeutral: "oklch(0.96 0.012 78)"
  textOnNeutral-light: "oklch(0.22 0.015 60)"
  textOnBrand: "oklch(0.22 0.015 60)"
  accent: "oklch(0.86 0.12 125)"
  accent-light: "oklch(0.38 0.14 125)"
  link: "oklch(0.75 0.15 78)"
  link-light: "oklch(0.54 0.12 70)"
  focusRing: "oklch(0.75 0.15 78)"
  focusRing-light: "oklch(0.54 0.12 70)"
  indicator: "oklch(0.75 0.15 78)"
  indicator-light: "oklch(0.54 0.12 70)"
  danger: "oklch(0.76 0.16 25)"
  danger-light: "oklch(0.48 0.2 25)"
  warning: "oklch(0.74 0.16 42)"
  warning-light: "oklch(0.52 0.14 42)"
  success: "oklch(0.71 0.14 165)"
  success-light: "oklch(0.5 0.12 165)"
  info: "oklch(0.72 0.12 250)"
  info-light: "oklch(0.5 0.13 250)"
  backdrop: "oklch(0 0 0 / 0.55)"
typography:
  display:
    fontFamily: "'Inter', 'Roboto', 'Helvetica Neue', Arial, sans-serif"
    fontSize: "3.75rem"
    fontWeight: 700
    lineHeight: 1.25
  headline:
    fontFamily: "'Inter', 'Roboto', 'Helvetica Neue', Arial, sans-serif"
    fontSize: "2rem"
    fontWeight: 700
    lineHeight: 1.25
  title:
    fontFamily: "'Inter', 'Roboto', 'Helvetica Neue', Arial, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: "'Inter', 'Roboto', 'Helvetica Neue', Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'Inter', 'Roboto', 'Helvetica Neue', Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.5
  code:
    fontFamily: "'JetBrains Mono', 'Menlo', 'Consolas', 'monospace'"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  none: "0rem"
  sm: "0.25rem"
  md: "0.5rem"
  lg: "0.75rem"
  xl: "1.25rem"
  full: "9999px"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "0.75rem"
  lg: "1.25rem"
  xl: "2rem"
  2xl: "3.25rem"
components:
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.accent}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0.5rem 1rem"
  button-outline-hover:
    backgroundColor: "{colors.surfaceHover}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.textOnBrand}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0.5rem 1rem"
  button-primary-hover:
    backgroundColor: "{colors.primaryHover}"
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.textOnBrand}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0.5rem 1rem"
  button-neutral:
    backgroundColor: "{colors.fillNeutral}"
    textColor: "{colors.textOnNeutral}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0.5rem 1rem"
  button-neutral-hover:
    backgroundColor: "{colors.fillNeutralHover}"
  button-danger:
    backgroundColor: "transparent"
    textColor: "{colors.danger}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0.5rem 1rem"
  button-danger-hover:
    backgroundColor: "{colors.surfaceHover}"
    textColor: "{colors.text}"
  text-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0.5rem 0.75rem"
  card-subtle:
    backgroundColor: "{colors.surfaceSubtle}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
  card-outline:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
  tooltip:
    backgroundColor: "{colors.surfaceSubtle}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
---

# Design System: Becket UI

## Overview

**Creative North Star: "The Warm Workshop"**

Becket is a craftsman's bench at dusk. The room is dark and warm: brown-black neutrals with a hint
of amber (hue 60–78 in OKLCH, never a cold gray), lit by honey. Every tool hangs where you expect
it, labeled in bold. Nothing is there to impress. A component earns its place by doing its job
clearly, and the warmth comes from the materials (the neutrals, the honey, the sage), not from
ornament.

Dark is the default theme. Light is the same workshop in daylight: cream and paper surfaces, the
same warm hue and deeper inks so every pair keeps its contrast. Every value the components use is a
semantic token with a dark and a light value. A component never paints with a raw palette color,
which is why a subtree can switch theme just by setting `data-theme` on an element.

Density is moderate and set by tokens. Spacing follows Fibonacci steps (1, 2, 3, 5, 8, 13… times
0.25rem), so gaps grow the way the eye expects instead of in even, flat increments. The system
serves a vibecoder who takes every default. Contrast, focus, target size and semantics are right
before anyone tunes them.

**Key Characteristics:**

- Warm dark-first neutrals; no cold grays anywhere.
- Honey (Becket Yellow) is the one brand light: fills, links, focus and selected state.
- Flat surfaces on 1px borders; shadows only for things that float.
- Bold labels and clear edges; a visible focus ring on every control.
- One token per decision, with dark and light values; no raw colors in components.

## Colors

The palette is warm wood and honey: brown-black and cream neutrals on hue 60–78, three brand accents
from the hive (yellow, sage, amber) and a separate set of status colors. The keys above are the
token names you write (`bg="surface"`); a `-light` key is the same token's value under
`data-theme="light"`.

### Primary

- **Becket Yellow** (`primary`): the brand light. It fills primary buttons, and in dark it is also
  `link`, `focusRing` and `indicator` (the selected mark on tabs, switches, checkboxes and radios).
  In light those three move to a deeper **Honey Ink** so they keep 3:1 on paper, while `primary`
  itself stays the same yellow. Labels on a yellow fill are always Hearth (`textOnBrand`), in both
  themes.
- **Becket Yellow, hover** (`primaryHover`): 88% yellow mixed with white. Used only for the hover
  state of a yellow fill.

### Secondary

- **Hive Sage** (`secondary`): the secondary fill, for a second action that should still read as
  brand. Its ink is **Sage Ink** (`accent`), which colors the default outline button, the outline
  tag and, close to it, the visited link.

### Tertiary

- **Comb Amber** (`tertiary`): the far end of the primary gradient (yellow → amber) and of the
  gradient on large headings. The secondary gradient runs yellow → sage. Amber never appears alone
  as a fill or as text.

### Neutral

- **Hearth** (`background`, and `textOnBrand`): the dark canvas, and body text in light.
- **Cream** (`text`): body text in dark, and the light canvas.
- **Bench** (`surface`, `surfaceSubtle`, `surfaceRaised`, `fillNeutral`): every surface in dark:
  fields, cards, tooltips and the neutral fill. In light they split into **Paper** (white, for
  `surface`, `surfaceRaised` and `surfaceSubtle`) and **Paper Edge** (`fillNeutral`).
- **Bench Edge** (`border`, `surfaceHover`, `fillNeutralHover`): dividers and card borders in dark,
  and the hover fill on outline buttons, menu items and neutral fills.
- **Ash** (`muted`): muted text such as descriptions, hints and placeholders.
- **Control Edge** (`borderControl`): the border of anything you type into or tick (fields,
  checkboxes, radios, the off switch track), and the rule under a table's header row. It is darker
  than a divider so a control reads as a control (3:1).
- **Backdrop** (`backdrop`): the scrim behind dialogs and drawers.

### Status

- **Danger, Warning, Success, Info** (`danger`, `warning`, `success`, `info`): text, icons, invalid
  borders and filled status chips. Their hues stay clear of the brand: warning is a lighter orange
  than Comb Amber, so a warning never reads as a brand accent.

### Named Rules

**The One Light Rule.** Becket Yellow is the only brand color that marks state: focus, selection,
links, the checked indicator. Sage and amber never stand in for it.

**The Warm Neutral Rule.** Every neutral sits on hue 60–78 with chroma about 0.012–0.015. A pure
gray (chroma 0) is wrong anywhere except white paper and the black scrim.

**The Semantic-Only Rule.** Components and app code use semantic tokens (`surface`, `border`,
`borderControl`, `focusRing`, `textOnBrand`…), never `neutral.*`, `white`, `black` or `brand.*`. A
test in the tokens package enforces this for every recipe.

**The Tested Pair Rule.** Text pairs hold 4.5:1 and UI marks (control borders, focus, indicators)
hold 3:1 in both themes. A new pairing gets added to the contrast manifest before it ships.

## Typography

**Body Font:** Inter (with Roboto, Helvetica Neue, Arial, sans-serif) **Label/Mono Font:** JetBrains
Mono (with Menlo, Consolas, monospace)

**Character:** one plain, sturdy sans for everything, made distinct by weight rather than by a
second face. Bold (700) carries headings and every button label. Regular (400) carries reading text.
The mono is for code, keys and token names only. The faces ship opt-in: the app imports
`@becket-ui/tokens/fonts.css`, or loads its own, or text falls back to the system font.

### Hierarchy

- **Display** (700, 3.75–6rem, line-height 1.25): `Heading` sizes `4xl`–`6xl`, for hero lines. From
  `xl` up, a heading may take the yellow → amber gradient.
- **Headline** (700, 1.5–3rem, 1.25): `Heading` sizes `xl`–`3xl`, for page and section titles. `xl`
  (1.5rem) is the default heading.
- **Title** (700, 1–1.25rem, 1.25): card titles and small headings (`md`, `lg`).
- **Body** (400, 1rem, 1.5): all reading text. Muted copy drops to `sm` (0.875rem) in Ash.
- **Label** (700, 1rem, 1.5): button labels. Badges add wide letter spacing at small sizes.
- **Code** (400 mono, 0.875rem): `Code`, `Kbd`, install commands.

Sizes run `xs` 0.75rem, `sm` 0.875rem, `md` 1rem, `lg` 1.25rem, `xl` 1.5rem, `2xl` 2rem, `3xl` 3rem,
`4xl` 3.75rem, `5xl` 4.5rem, `6xl` 6rem. The `text-*` sizes are the same steps in `em`, for type
that scales with its parent.

### Named Rules

**The Weight Not Face Rule.** Hierarchy comes from size and weight in Inter. Don't add a display
face inside the product; Baloo 2 is for brand surfaces only (site hero, social cards, slides).

**The Large-Only Gradient Rule.** Gradient text is for headings `xl` and up. Its end stop holds 3:1,
not 4.5:1, so smaller text stays solid.

## Layout

Spacing is a Fibonacci scale on a 0.25rem unit: 0, 1, 2, 3, 5, 8, 13, 21 and 34 units (0 to 8.5rem),
with semantic aliases `xs` (1), `sm` (2), `md` (3), `lg` (5), `xl` (8) and `2xl` (13). Prefer the
aliases (`gap="md"`). The `text-*` spacing steps are the same in `em`.

Breakpoints are `sm` 30rem, `md` 48rem, `lg` 62rem, `xl` 80rem and `2xl` 96rem, written as
mobile-first object syntax (`{ base, md }`). Layout primitives (`Stack`, `HStack`, `Flex`,
`SimpleGrid`, `Container`) carry the layout. App code doesn't hand-write flex or grid.

Component padding has its own density variables, separate from the spacing scale, so a denser button
doesn't shrink a stack's gaps. A medium button is 0.5rem by 1rem and a medium field is 0.5rem by
0.75rem. Every control keeps a 24px minimum target (WCAG 2.5.8) that density can't lower.

Layout uses logical properties (`paddingInline`, `insetInlineStart`), so it mirrors under
`dir="rtl"`, and so do the directional icons: the chevrons, the Breadcrumb separator and
`ExternalLinkIcon`.

## Elevation & Depth

Flat, lifted only to float. Surfaces sit on the canvas with a 1px border (`border`) and a tonal step
(`surface`, `surfaceSubtle`). A shadow appears only when an element floats above the page: an
elevated card, a menu or list, a dialog, a drawer, a toast. In dark the floating shadow is deep and
adds a faint 1px white rim, because a soft shadow alone disappears on a dark canvas. In light it
softens to an ordinary drop shadow.

### Shadow Vocabulary

- **Raised** (`raised`): elevated cards and attached popups (menus, combobox lists). Dark: a deep
  32px shadow plus the faint rim. Light: a 3px/6px drop.
- **Overlay** (`overlay`): dialogs, drawers and toasts, which sit above the whole page. Dark: the
  same as raised. Light: an 8px/16px drop, one step above raised.
- **sm / md / lg**: plain drops (1/3, 3/6, 8/16px) for app code that needs a small lift. Components
  don't use them.

### Named Rules

**The Float Rule.** A shadow means "this is above the page". A surface that sits in the flow gets a
border and a tone, never a shadow.

## Shapes

Gently rounded, never pill-shaped by default. Most components default to `md` (0.5rem): buttons,
fields, cards, tooltips. Buttons, tags and avatars also take a `radius` prop from `none` through
`full`. The scale is `sm` 0.25rem, `md` 0.5rem, `lg` 0.75rem, `xl` 1.25rem and `full` 9999px.
Borders are 1px hairlines, except outline buttons (2px, so the outline reads as a button and not as
a field) and the selected tab line (2px). Card corners clip their content (`overflow: hidden`).

## Components

Sturdy and plain-spoken: bold labels, clear edges, a visible focus ring, no ornament.

### Buttons

- **Shape:** gently rounded (0.5rem), 0.5rem by 1rem at medium size, at least 24px by 24px.
- **Outline (the default):** transparent with a 2px Sage Ink border and Sage Ink label; the hover
  fills with `surfaceHover`. The quiet button is the default, so a filled button stands out as the
  main action.
- **Primary:** a Becket Yellow fill with a Hearth label; the hover lightens the yellow. `gradient`
  swaps the fill for yellow → amber.
- **Secondary:** a Hive Sage fill with a Hearth label. `gradient` swaps the fill for yellow → sage.
- **Neutral:** the `fillNeutral` fill with `textOnNeutral` ink and a 2px inset `borderControl` ring,
  for actions that shouldn't carry brand color. In dark the fill is the surface color, so the ring
  is what shows where the button is on a card or dialog.
- **Danger:** the outline button in `danger`: a 2px `danger` border and label on a transparent fill.
  It confirms a destructive action, such as Delete in an alertdialog. The hover fills with
  `surfaceHover` and turns the label to `text`, because `danger` on that fill is 3.1:1 in dark; the
  border stays `danger`. There is no filled danger button and no danger gradient.
- **Focus:** a 2px ring in `focusRing` with a 2px canvas gap, shown on keyboard focus only
  (`:focus-visible`). Transitions run 0.2s on color, border and shadow only.
- **Disabled:** 60% opacity and a not-allowed cursor.

### Inputs / Fields

- **Style:** a `surface` fill, a 1px `borderControl` border, 0.5rem corners, body type, and
  placeholders in Ash.
- **Focus:** the border turns `focusRing` and the 2px ring appears, plus a transparent outline so
  the focused field stays visible in forced-colors mode.
- **Error / Disabled:** invalid fields take a `danger` border, focused or not. Disabled is 60%
  opacity.
- **Checkbox, Radio, Switch:** unchecked boxes and the off switch track have a `borderControl`
  border. Checked or on, they fill with `indicator`.

### Cards / Containers

- **Corner Style:** 0.5rem, clipping its content.
- **Background:** `subtle` (the default) uses `surfaceSubtle`, `outline` is transparent, and
  `elevated` uses `surfaceRaised` with the Raised shadow. All three have a 1px `border`.
- **Internal Padding:** set by size. The title is bold and tight, and the description is muted.

### Tags and Badges

- **Tag:** a neutral chip by default, with a 1px `borderControl` border (a neutral Badge has the
  same) so it shows on a surface of its own color. The outline variant colors its label `accent`.
  Sizes set their padding with density variables.
- **Badge:** a small, bold label with wide letter spacing, for counts and status. It keeps the case
  its text is written in, because CSS uppercasing gets Turkish i and German ß wrong.

### Navigation

- **Tabs:** a 1px `border` line under the list. Each tab has a 2px underline that turns `indicator`
  when it's selected, and in forced colors the selected line grows to 4px. A list wider than its
  space scrolls sideways, so the focus ring sits inside each tab, where the scroll can't clip it.
  **Links** are Becket Yellow in dark and Honey Ink in light. Muted links stay underlined in running
  text, because their color alone doesn't separate them from body text.
- **Menu:** a panel with the Raised shadow. Items hover with `surfaceHover`.

### Tooltip

A small `surfaceSubtle` panel with body-color text at `xs`, 0.5rem corners and a 1px edge. It can be
hovered, dismissed and stays open while you read it (WCAG 1.4.13).

## Do's and Don'ts

### Do:

- **Do** use semantic tokens for every color (`surface`, `border`, `borderControl`, `focusRing`,
  `indicator`, `textOnBrand`, `textOnNeutral`) and let `data-theme` pick the dark or light value.
- **Do** leave secondary actions on the default outline button, so the filled one reads as the main
  action.
- **Do** space with the Fibonacci aliases (`gap="md"`, `p="lg"`) instead of pixels.
- **Do** keep every control at least 24px by 24px, with the 2px `focusRing` on `:focus-visible`.
- **Do** float things with `raised` or `overlay` only when they sit above the page.
- **Do** keep muted links underlined inside running text.

### Don't:

- **Don't** paint with raw palette values (`neutral.700`, `white`, `#8a8a8a`) or cold grays in app
  code or recipes.
- **Don't** put Cream or another light color on a Becket Yellow fill. The label is always Hearth
  (`textOnBrand`).
- **Don't** use Hive Sage or Comb Amber to show focus, selection or links. That's Becket Yellow's
  job (The One Light Rule).
- **Don't** put gradient text below heading size `xl`, or put text over the ring band.
- **Don't** add shadows to surfaces that sit in the flow, or glows, bevels or decorative outlines to
  anything.
- **Don't** use Baloo 2 or the wordmark face inside components. Inter is the only text face in the
  product.
