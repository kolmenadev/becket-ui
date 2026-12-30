# Consumer theming

Rebrand Becket **without Panda** and without a React theme provider.

## Three knobs

| Kind                  | When                                                        | How                                                                       |
| --------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------- |
| **Brand theme**       | Recolor the whole app                                       | Override public CSS variables after `index.css`, or `defineBecketTheme()` |
| **Scale**             | Make the whole app denser, roomier, or change the text size | Three unit variables (below)                                              |
| **Instance override** | This one Button                                             | `style` or `className` on the component                                   |

Do **not** use Panda `css()` in a no-Panda app — those class names are not in `index.css` and will
no-op.

## Brand theme

```ts
import "@becket-ui/tokens/index.css";
import { defineBecketTheme } from "@becket-ui/tokens/theme";
```

```ts
const themeCss = defineBecketTheme({
  colors: {
    primary: "oklch(0.82 0.14 280)",
    background: { dark: "oklch(0.2 0.02 260)", light: "oklch(0.98 0.01 260)" },
    text: { dark: "oklch(0.96 0.01 260)", light: "oklch(0.22 0.02 260)" },
  },
  radii: { md: "4px" },
  sizes: { field: "16rem" },
  density: { button: { md: { px: "0.5rem", py: "0.25rem" } } },
});
```

Prefer writing `themeCss` to a `.css` file (or copying
[theme.example.css](../packages/tokens/theme.example.css)) and importing it **after** `index.css`.
Injecting it in a `<style>` tag works too; a stylesheet file keeps theme values out of your HTML.

`defineBecketTheme` only writes values it can read, and throws naming the key (`radii.md`) for
anything else:

| Keys                                                                          | Accepts                                                                                                                                             |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `radii.*`, `fontSizes.*`, `spacing.*`, `sizes.field`, `density.*.*.px` / `py` | A number, optionally with `px`, `rem`, `em` or `%`: `4px`, `0.25rem`, `-1px`, `50%`                                                                 |
| `fonts.sans`, `fonts.mono`                                                    | Font names separated by commas. Quote a name with spaces or dots: `'Segoe UI', system-ui, sans-serif`. Names use ASCII letters, digits, `-` and `_` |
| every `colors.*`, `{ dark, light }` and `neutral.*`                           | Hex (3, 4, 6 or 8 digits), `rgb()`, `hsl()`, `oklch()` or a basic color name, with an optional alpha                                                |

Colors are written back out in OKLCH, the same color within rounding (at most one step of 255 on a
channel): `#0a3d91` becomes `oklch(0.3856 0.1483 260.54)`, and an alpha below 1 stays (`#11223380`
becomes `oklch(0.2462 0.0398 249.73 / 0.502)`). `var()`, `calc()` and other functions aren't
accepted; set those in your own CSS after `index.css`. Empty values are skipped.

Plain text takes `fonts.sans` and `code`, `kbd`, `samp` and `pre` take `fonts.mono`, through
`--global-font-body` and `--global-font-mono` on `:root`. To give body text another font, set
`--global-font-body` (or `font-family` on `body`) in your own CSS.

Unlayered `:root` wins over `@layer tokens`. Set `data-theme="dark" | "light"` on `<html>`; any
element can carry its own (see [Theme scope](#theme-scope)). Dark is the default. `background` /
`text` / `muted` / `danger` are semantic: one name, two values via `data-theme`. Filled brand
controls use `textOnBrand` ink (`neutral.900`) so yellow/sage fills stay AA. The violet in the
Button **Brand Theme** story is a `defineBecketTheme({ colors: { primary } })` demo (hue 280), not
the default primary.

Public names: `primary` / `secondary` / `tertiary` / `primaryHover` / `secondaryHover`, neutrals
50–900, `background` / `text` / `muted` / `border` / `danger` / `accent` / `surface` / `link` /
`linkHover` / `linkVisited`, status, the [semantic tokens](#semantic-tokens) below, `radii.*`,
`fontSizes.base` + `xs–6xl`, `spacing.unit` / `textUnit` + `xs–xl` (layout / Stack gap),
`sizes.field`, `fonts.sans` / `mono`, plus component density `--beckui-button-px-md` /
`--beckui-field-*` / `--beckui-tag-*`.

Component geometry variables follow the same `--beckui-<component>-<property>` grammar. Each was
renamed in the 1.0 rename pass, and the old `--becket-*` name is no longer read:

| Variable                 | Was                      | Sets                                                         |
| ------------------------ | ------------------------ | ------------------------------------------------------------ |
| `--beckui-switch-height` | `--becket-switch-height` | Switch track height; track, thumb and inset are ratios of it |
| `--beckui-avatar-size`   | `--becket-avatar-size`   | Avatar box; initials are `2/5` of it                         |
| `--beckui-steps-marker`  | `--becket-steps-marker`  | Steps marker circle and its connector offsets                |
| `--beckui-pagination-py` | `--becket-pagination-py` | Pagination link padding and its square minimum width         |

Tag and Badge set `--beckui-label-bg`, `--beckui-label-border`, `--beckui-label-color` and
`--beckui-label-gradient` inline (they were `--mav-label-*`). Change those colors with the
`customColors` prop, not the variables.

Setting `primary` retints hover and gradients, and the focus ring and checked marks on dark. You do
not also set `--beckui--colors-brand-becket-yellow`.

## Semantic tokens

Components color themselves through semantic tokens only, never through a neutral step or a brand
color directly. Each token has a dark and a light value, so a [nested `data-theme`](#theme-scope)
region recolors every component by changing tokens alone. Set the ones marked as `defineBecketTheme`
keys there, with a string or `{ dark, light }`. Set the others as CSS variables after `index.css`:
the variable is `--beckui--colors-` plus the name in kebab case
(`--beckui--colors-text-on-indicator`).

| Token              | Role                                                                                                                                                                                          | Dark                  | Light                 | `defineBecketTheme` key |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | --------------------- | ----------------------- |
| `border`           | Decorative dividers and card outlines. No contrast minimum (WCAG 1.4.11 exempts them)                                                                                                         | `neutral.700`         | `neutral.200`         | yes                     |
| `borderControl`    | The outline that identifies a control: text field, select, textarea, combobox, checkbox, radio, drop zone, Menu trigger, and the Switch off track. At least 3:1 on `background` and `surface` | `neutral.500`         | `neutral.600`         | yes                     |
| `surfaceRaised`    | Card fill, and the checkbox and radio box                                                                                                                                                     | `neutral.800`         | `white`               | yes                     |
| `surfaceSubtle`    | Box and Card `subtle`, and the Tooltip fill                                                                                                                                                   | `neutral.800`         | `white`               | yes                     |
| `surfaceHover`     | A hovered menu item, combobox option, outline Button, Pagination link or FileUpload browse button                                                                                             | `neutral.700`         | `neutral.100`         | yes                     |
| `fillNeutral`      | Neutral Button, Tag and Badge fill, and the Avatar                                                                                                                                            | `neutral.800`         | `neutral.200`         | yes                     |
| `fillNeutralHover` | A hovered neutral Button                                                                                                                                                                      | `neutral.700`         | `neutral.300`         | yes                     |
| `textOnNeutral`    | Label on `fillNeutral` and `fillNeutralHover`, and Avatar initials                                                                                                                            | `neutral.50`          | `neutral.900`         | yes                     |
| `textOnBrand`      | Label on a `primary` or `secondary` fill: filled Button, Mark, Skip link                                                                                                                      | `neutral.900`         | `neutral.900`         | yes                     |
| `backdrop`         | The scrim behind Dialog and Drawer                                                                                                                                                            | `oklch(0 0 0 / 0.55)` | `oklch(0 0 0 / 0.55)` | yes                     |
| `focusRing`        | The 2px focus ring outline, and the focused text input border                                                                                                                                 | `primary`             | `oklch(0.54 0.12 70)` | yes                     |
| `indicator`        | Checkbox and Radio checked fills, Switch track and checked border, Tabs underline, Steps current ring, completed fill and the line after it, Pagination current page, Spinner arc                                | `primary`             | `oklch(0.54 0.12 70)` | yes                     |
| `textOnIndicator`  | Check mark, radio dot, switch thumb, completed step check and current page number on an `indicator` fill                                                                                      | `neutral.900`         | `white`               | no                      |

Every color token's dark and light value, and the contrast of every pair Becket checks, is listed on
[Foundations/Color](https://kolmenadev.github.io/becket-ui/?path=/docs/foundations-color--docs),
generated from the tokens package.

`focusRing` and `indicator` read at least 3:1 on `background` and `surface` in both themes;
`textOnIndicator` reads 7.65:1 on dark and 5.05:1 on light, and at least 4.7:1 on the
`borderControl` off track. `checkBecketThemeContrast` measures every text pair on these surfaces at
4.5:1, `textOnIndicator` on `indicator` included, since Pagination's current page number sits on that
fill. `deriveBecketTheme` shades `indicator` away from its ink where the focus ring color alone
doesn't reach it.

Two shadows follow the theme too. Black shadows wash out on dark surfaces, so dark takes `elevated`
and light a lighter step. They aren't `defineBecketTheme` keys: set `--beckui--shadows-raised` or
`--beckui--shadows-overlay` after `index.css`.

| Shadow    | Used by               | Dark       | Light |
| --------- | --------------------- | ---------- | ----- |
| `raised`  | Card, Menu, Combobox  | `elevated` | `md`  |
| `overlay` | Dialog, Drawer, Toast | `elevated` | `lg`  |

### Removed tokens and migration

The last breaking 0.x release before 1.0-rc.1 removes these names; `defineBecketTheme` throws on the
two keys. The [migration guide](./migrate/0.8-to-1.0.md#when-each-deprecated-name-is-removed) lists
them with the rest.

| Removed                                                        | Removed in        | Migrate to                                                                                                                                                                                                           |
| -------------------------------------------------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `colors.lightBackground` (`--beckui--colors-light-background`) | Last breaking 0.x | `background`. In `defineBecketTheme`, `colors: { lightBackground: X }` becomes `colors: { background: { light: X } }`; in CSS, read `--beckui--colors-background` under `[data-theme='light']`                       |
| `colors.lightText` (`--beckui--colors-light-text`)             | Last breaking 0.x | `text`. `colors: { lightText: X }` becomes `colors: { text: { light: X } }`; in CSS, read `--beckui--colors-text`                                                                                                    |
| `shadows.outline` (`--beckui--shadows-outline`)                | Last breaking 0.x | An outline in `focusRing`, as Becket's own recipes draw it: `outline: 2px solid var(--beckui--colors-focus-ring); outline-offset: 2px`. The gap stays transparent on any surface, and forced colors keep the outline |

The dark `border` changed from `neutral.200` to `neutral.700` in 0.12.0. It's for decorative lines,
which need no contrast, so dark dividers and card outlines now sit a step from the canvas instead of
glowing. If your own CSS used `--beckui--colors-border` to outline a control, switch it to
`--beckui--colors-border-control`, which keeps 3:1. To keep the old line, set
`border: { dark: '<your color>' }` in `defineBecketTheme`.

## Checking your theme

`checkBecketThemeContrast(theme)` runs the WCAG 2.2 AA pairs against any theme you pass
`defineBecketTheme`, and lists the ones that fail. Run it on your own theme in CI. In this repo,
`scripts/check-example-themes.mjs` does it for the Next example's theme and the config in
[Brand theme](#brand-theme), and fails the build when either misses a pair. Pass it files that
export `theme` to check others.

## Theme scope

`data-theme="dark"` and `data-theme="light"` work on any element, nested in either order. The
semantic colors are CSS custom properties, so the nearest ancestor with a `data-theme` wins: a dark
band inside a light page, or a light card inside a dark one.

```html
<html data-theme="light">
  <body>
    <section
      data-theme="dark"
      style="background: var(--beckui--colors-background); color: var(--beckui--colors-text)"
    >
      …
    </section>
  </body>
</html>
```

- A nested `data-theme` changes variables only. The page background is painted on `html body`, so
  give the region its own `background` and `color` as above.
- `defineBecketTheme()` follows the same scope. A plain string is that color in every theme;
  `{ dark }` and `{ light }` values apply under `[data-theme='dark']` (and `:root`) and
  `[data-theme='light']`. A `{ dark }` value with no `light` goes in the shared
  `:root, [data-theme]` block, so it applies in every theme, nested light regions included; give it
  a `light` value to keep it out of light regions. The light block is now `[data-theme='light']`
  (specificity 0,1,0) instead of `html[data-theme='light']` (0,1,1): a rule of your own on
  `html[data-theme='light']` now beats it whatever the order, and one on `:root` or
  `[data-theme='light']` that used to lose now wins when it comes after the theme CSS.
- Tooltip renders its tip right after the trigger, inside the region, so an open tip takes the
  region's theme.
- The theme is still plain CSS: no React provider is involved.

Do **not** shrink Stack gaps to make only buttons denser. Override `--beckui-button-px-md` (and
friends), not `--beckui--spacing-md`. To make everything denser, change `--beckui--spacing-unit`.

## From brand colors, a logo or a brand manual

Changing `primary` alone rarely passes contrast: filled buttons put dark `neutral.900` labels on it,
and light-theme links have their own darker shade. Let Becket derive the rest:

```ts
import { defineBecketTheme, deriveBecketTheme } from "@becket-ui/tokens/theme";

const { theme, notes, contrast } = deriveBecketTheme({ brand: ["#0a3d91", "#f5a623"] });
// contrast.passes: every required pair reaches its threshold; contrast.knownGaps lists the tracked pairs not yet met.
// notes: why each value is what it is ("lightened from L 0.39 to 0.62 so labels reach 4.5:1").
const themeCss = defineBecketTheme(theme);
```

Becket UI is designed toward WCAG 2.2 AA and the ARIA Authoring Practices. Conformance has not yet
been verified. Text and label color pairs are tested at 4.5:1 in both themes.

- One to three brand colors, most important first: hex, `rgb()`, `hsl()` or `oklch()`. Only
  lightness moves; the hue never does. A color that already passes is used exactly.
- `pinned: { background: { dark: '…', light: '…' } }` keeps colors you must match. They're checked
  and never shaded (defineBecketTheme writes them in OKLCH, the same color within rounding), and
  anything on them is shaded to fit.
- `checkBecketThemeContrast(theme)` checks any theme, hand-written ones included. A known-gap row, a
  pair Becket's own default theme misses too, is reported in `knownGaps` but not enforced until the
  release it's due in (`until`), and names the issue that fixes it. The default theme has none.
  `advisories`, the old name for `knownGaps`, was removed in 0.12.0.

A pair can name different tokens per theme (`foregroundByTheme`, `backgroundByTheme`). Beyond text,
these pairs are measured in both themes:

| Pair                                                                                                                                                    | Minimum | Default theme |
| ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------------- |
| Control border, and the neutral Button ring and Tag and Badge border (`borderControl`), on `background`, `surface`, `surfaceRaised` and `surfaceSubtle` | 3:1     | passes        |
| Switch thumb (`textOnIndicator`) on its `borderControl` off track                                                                                       | 3:1     | passes        |
| Label on a neutral Tag, Badge or Button, and Avatar initials (`textOnNeutral` on `fillNeutral`)                                                         | 4.5:1   | passes        |
| Gradient Heading end stop (`tertiary`) on `background`, as large text                                                                                   | 3:1     | passes        |
| `success` and `warning` text on `surface`                                                                                                               | 4.5:1   | passes        |

A muted link isn't measured against body text: in running text it keeps its underline, so color
isn't its only cue (WCAG 1.4.1) and the 3:1 link-against-text minimum doesn't apply.

With an agent, the Becket MCP does this for you: `suggest_theme` reads a logo or brand manual PDF
and asks you one decision at a time; `set_theme` returns the CSS. See the
[MCP README](../packages/mcp/README.md#brand-themes).

## Scale: resize everything with three variables

Every length in Becket comes from a token (`pnpm -F @becket-ui/tokens test` enforces it), and every
scale is derived from one unit. Override a unit and the whole scale moves in proportion:

| Variable                      | Default   | Drives                                                                                                            |
| ----------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------- |
| `--beckui--spacing-unit`      | `0.25rem` | Fibonacci spacing (`gap`, padding) and sizes (avatar, textarea) and component padding (button, field, tag)        |
| `--beckui--spacing-text-unit` | `0.25em`  | Spacing inside running text: Prose rhythm, inline code, kbd, list indent. In em, so it also follows the text size |
| `--beckui--font-sizes-base`   | `1rem`    | Every font size (`xs`–`6xl` are ratios of it)                                                                     |

The spacing steps these units produce by default are listed on
[Foundations/Spacing](https://kolmenadev.github.io/becket-ui/?path=/docs/foundations-spacing--docs),
generated from the tokens package.

A full rebrand fits in a few lines:

```css
/* after @becket-ui/tokens/index.css */
:root {
  --beckui--colors-primary: oklch(0.62 0.19 255);
  --beckui--fonts-sans: "Söhne", system-ui, sans-serif;
  --beckui--spacing-unit: 0.2rem; /* denser product UI */
  --beckui--font-sizes-base: 0.9375rem;
  --beckui--radii-md: 0.25rem; /* squarer corners */
}
```

Or `defineBecketTheme({ spacing: { unit: '0.2rem' }, fontSizes: { base: '0.9375rem' } })`.

Keep units in `rem` (and the text unit in `em`) so browser font-size settings still work (WCAG
1.4.4). Named layout widths (`sizes.xs`–`8xl`, `prose`) and the 24px minimum target size don't scale
on purpose.

## Fonts

`--beckui--fonts-sans` leads with Inter and `--beckui--fonts-mono` with JetBrains Mono, each
followed by system fallbacks. `index.css` loads no font file, so an app that loads neither face
renders the fallback (Roboto, Helvetica Neue or Arial, whichever the OS has first), and text widths,
wrapping and button sizes differ from Storybook.

`@becket-ui/tokens/fonts.css` loads the four faces Becket uses: Inter at 400 (body), 500 (`medium`)
and 700 (`bold`), and JetBrains Mono at 400 (Code, Kbd, Prose code). It's opt-in, one import next to
`index.css`:

```ts
import "@becket-ui/tokens/index.css";
import "@becket-ui/tokens/fonts.css";
```

The font files ship in the package (`fonts/`, with each family's SIL Open Font License), so there's
nothing else to install. They cover every script Inter and JetBrains Mono have, with `unicode-range`
and `font-display: swap`, and the browser downloads only the weights and ranges the page uses. Your
bundler copies the files it needs into the build.

A brand font replaces the stack instead: skip `fonts.css`, set
`--beckui--fonts-sans: Satoshi, system-ui, sans-serif;` or
`defineBecketTheme({ fonts: { sans: 'Satoshi, system-ui, sans-serif' } })` (font names for
`defineBecketTheme` are ASCII), and load its 400, 500 and 700 weights yourself.

## Motion

Becket honors the OS setting "Reduce motion" (`prefers-reduced-motion: reduce`) with no setup.
`index.css` shortens every animation and transition to 0.01ms, runs animations once, and turns off
smooth scrolling. `Spinner` also stops rotating and shows its arc still.

Hover and focus feedback stays for everyone else. Your own CSS in the document is covered too,
because the rule applies to every element and uses `!important`. `!important` declarations in inline
`style` or in a layer you order before `base`, elements inside a shadow root (the document
stylesheet can't reach them, so give the shadow root its own reduced-motion styles), and motion
driven by JavaScript still run. Animations that carry meaning of their own need another cue (text,
an icon) that works without motion.

## Instance override

```tsx
<Button variant="primary" style={{ background: "rebeccapurple", borderRadius: "9999px" }}>
  One-off
</Button>
```

`className` merges after the recipe. Prefer brand tokens for product-wide color.

## Style props

Layout and text components take style props whose values have a class in the prebuilt `index.css`,
so they work in apps that don't run Panda. The prop types accept these values and no others; the
lists are exported from `@becket-ui/tokens/style-values`.

| Component                     | Prop                                         | Values                                                                   | Breakpoint object |
| ----------------------------- | -------------------------------------------- | ------------------------------------------------------------------------ | ----------------- |
| Stack, Flex, Grid, SimpleGrid | `gap` (and SimpleGrid `rowGap`, `columnGap`) | `0 1 2 3 5 8 13 21 34`, as a string or a number, or `xs sm md lg xl 2xl` | yes               |
| Stack, Flex                   | `direction`                                  | `row column row-reverse column-reverse`                                  | yes               |
| Stack, Flex                   | `align`                                      | `start center end stretch baseline`                                      | no                |
| Stack, Flex                   | `justify`                                    | `start center end between around evenly`                                 | no                |
| Stack, Flex                   | `order`                                      | `-1 0 1`                                                                 | no                |
| Stack, Flex                   | `border`                                     | the gradient tokens `primary secondary neutral`                          | no                |
| Flex                          | `wrap`                                       | `wrap nowrap wrap-reverse`                                               | yes               |
| Flex                          | `grow`, `shrink`                             | `0 1`                                                                    | no                |
| Flex                          | `basis`                                      | `auto 0 full`                                                            | no                |
| SimpleGrid                    | `minChildWidth`                              | `8rem 10rem 12rem 16rem`                                                 | no                |
| Text                          | `fontSize`                                   | `xs sm md lg xl 2xl`; larger sizes are `Heading`'s                       | no                |
| Text                          | `color`                                      | `muted`                                                                  | no                |

For any other value, set `className` or `style` with a token variable:

```tsx
<Text
  style={{ fontWeight: "var(--beckui--font-weights-bold)", maxWidth: "var(--beckui--sizes-34)" }}
>
  One-off
</Text>
```

Apps on Panda can still pass other style props from JavaScript; the class only exists if their own
Panda build generates it.

## Machine-readable tokens

The Panda preset is the source of every token. The build generates the rest from it, and
`@becket-ui/tokens/figma/*` ships them. `@becket-ui/tokens/figma/manifest.json` lists each token
once, with its Panda path, its CSS variable, its Figma name, its type and its resolved dark and
light values: read it to map a token between code, CSS and design tools. The other files in `figma/`
are [DTCG](https://www.designtokens.org/) sets for Tokens Studio: `primitives.json`,
`semantic.dark.json` and `semantic.light.json` (the Dark and Light modes), `breakpoints.json`,
`styles.json` (shadows, gradients and type styles), and `$themes.json` and `$metadata.json`, which
tie them together. A color's value is the sRGB hex, mapped into the gamut, and its OKLCH stays in
`$extensions["com.becket"].oklch`. Tokens in `em` or `ch` have no Figma unit, so they stay out of
the sets and `$metadata.json` lists them. The files are generated, so change the preset rather than
these files: `pnpm --filter @becket-ui/tokens test` runs `export-tokens.mjs --check`, which fails
when they or `index.css` drift from the preset.

## Power path (optional)

Apps that already run Panda: `presets: [becketPreset]` and `theme.extend.tokens` / `semanticTokens`.
Same visual result; they own codegen.
