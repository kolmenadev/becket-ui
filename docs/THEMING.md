# Consumer theming

Rebrand Becket **without Panda** and without a React theme provider.

## Three knobs

| Kind | When | How |
| --- | --- | --- |
| **Brand theme** | Recolor the whole app | Override public CSS variables after `index.css`, or `defineBecketTheme()` |
| **Scale** | Make the whole app denser, roomier, or change the text size | Three unit variables (below) |
| **Instance override** | This one Button | `style` or `className` on the component |

Do **not** use Panda `css()` in a no-Panda app — those class names are not in `index.css` and will no-op.

## Brand theme

```ts
import '@becket-ui/tokens/index.css';
import { defineBecketTheme } from '@becket-ui/tokens/theme';
```

```ts
const themeCss = defineBecketTheme({
  colors: {
    primary: 'oklch(0.82 0.14 280)',
    background: { dark: 'oklch(0.2 0.02 260)', light: 'oklch(0.98 0.01 260)' },
    text: { dark: 'oklch(0.96 0.01 260)', light: 'oklch(0.22 0.02 260)' },
  },
  radii: { md: '4px' },
  sizes: { field: '16rem' },
  density: { button: { md: { px: '0.5rem', py: '0.25rem' } } },
});
```

Prefer writing `themeCss` to a `.css` file (or copying [theme.example.css](../packages/tokens/theme.example.css)) and importing it **after** `index.css`. Injecting it in a `<style>` tag works too; a stylesheet file keeps theme values out of your HTML.

`defineBecketTheme` only writes values it can read, and throws naming the key (`radii.md`) for anything else:

| Keys | Accepts |
| --- | --- |
| `radii.*`, `fontSizes.*`, `spacing.*`, `sizes.field`, `density.*.*.px` / `py` | A number, optionally with `px`, `rem`, `em` or `%`: `4px`, `0.25rem`, `-1px`, `50%` |
| `fonts.sans`, `fonts.mono` | Font names separated by commas. Quote a name with spaces or dots: `'Segoe UI', system-ui, sans-serif`. Names use ASCII letters, digits, `-` and `_` |
| every `colors.*`, `{ dark, light }` and `neutral.*` | Hex (3, 4, 6 or 8 digits), `rgb()`, `hsl()`, `oklch()` or a basic color name, with an optional alpha |

Colors are written back out in OKLCH, the same color within rounding (at most one step of 255 on a channel): `#0a3d91` becomes `oklch(0.3856 0.1483 260.54)`, and an alpha below 1 stays (`#11223380` becomes `oklch(0.2462 0.0398 249.73 / 0.502)`). `var()`, `calc()` and other functions aren't accepted; set those in your own CSS after `index.css`. Empty values are skipped.

Unlayered `:root` wins over `@layer tokens`. Set `data-theme="dark" | "light"` on `<html>`; any element can carry its own (see [Theme scope](#theme-scope)). Dark is the default. `background` / `text` / `muted` / `danger` are semantic: one name, two values via `data-theme`. Filled brand controls use `neutral.900` ink so yellow/sage fills stay AA. The violet in the Button **Brand Theme** story is a `defineBecketTheme({ colors: { primary } })` demo (hue 280), not the default primary.

Public names: `primary` / `secondary` / `tertiary` / `primaryHover` / `secondaryHover`, neutrals 50–900, `background` / `text` / `muted` / `border` / `danger` / `accent` / `surface` / `link` / `linkHover` / `linkVisited`, status, `radii.*`, `fontSizes.base` + `xs–6xl`, `spacing.unit` / `textUnit` + `xs–xl` (layout / Stack gap), `sizes.field`, `fonts.sans` / `mono`, plus component density `--beckui-button-px-md` / `--beckui-field-*` / `--beckui-tag-*`.

Component geometry variables follow the same `--beckui-<component>-<property>` grammar. Each was renamed in the 1.0 rename pass; until 1.0-rc.1 the recipe still reads the old name when you set it:

| Variable | Was | Sets |
| --- | --- | --- |
| `--beckui-switch-height` | `--becket-switch-height` | Switch track height; track, thumb and inset are ratios of it |
| `--beckui-avatar-size` | `--becket-avatar-size` | Avatar box; initials are `2/5` of it |
| `--beckui-steps-marker` | `--becket-steps-marker` | Steps marker circle and its connector offsets |
| `--beckui-pagination-py` | `--becket-pagination-py` | Pagination link padding and its square minimum width |

Tag and Badge set `--beckui-label-bg`, `--beckui-label-border`, `--beckui-label-color` and `--beckui-label-gradient` inline (they were `--mav-label-*`). Change those colors with the `customColors` prop, not the variables.

Setting `primary` retints hover and gradients, and the focus ring and checked marks on dark. You do not also set `--beckui--colors-brand-becket-yellow`.

Three semantic colors carry the non-text contrast (WCAG 1.4.11), each with a dark and a light value. They aren't `defineBecketTheme` keys; set `--beckui--colors-focus-ring`, `--beckui--colors-indicator` and `--beckui--colors-text-on-indicator` in your own CSS after `index.css`. `checkBecketThemeContrast` reads them as `focusRing`, `indicator` and `textOnIndicator`.

| Token | Dark | Light | Used by |
| --- | --- | --- | --- |
| `focusRing` | `primary` | `oklch(0.54 0.12 70)` | The 4px focus ring, and the focused text input border |
| `indicator` | `primary` | `oklch(0.54 0.12 70)` | Checkbox and Radio checked fills, Switch track, Tabs underline, Steps current ring, Spinner arc |
| `textOnIndicator` | `neutral.900` | `white` | Check mark, radio dot and switch thumb on an `indicator` fill |

`focusRing` and `indicator` read at least 3:1 on `background` and `surface` in both themes; `textOnIndicator` reads 7.65:1 on dark and 5.05:1 on light. Fills that carry `neutral.900` text (filled Button, Pagination current page) keep `primary`.

## Checking your theme

`checkBecketThemeContrast(theme)` runs the WCAG 2.2 AA pairs against any theme you pass `defineBecketTheme`, and lists the ones that fail. Run it on your own theme in CI. In this repo, `scripts/check-example-themes.mjs` does it for the Next example's theme and the config in [Brand theme](#brand-theme), and fails the build when either misses a pair. Pass it files that export `theme` to check others.

## Theme scope

`data-theme="dark"` and `data-theme="light"` work on any element, nested in either order. The semantic colors are CSS custom properties, so the nearest ancestor with a `data-theme` wins: a dark band inside a light page, or a light card inside a dark one.

```html
<html data-theme="light">
  <body>
    <section data-theme="dark" style="background: var(--beckui--colors-background); color: var(--beckui--colors-text)">
      …
    </section>
  </body>
</html>
```

- A nested `data-theme` changes variables only. The page background is painted on `html body`, so give the region its own `background` and `color` as above.
- `defineBecketTheme()` follows the same scope. A plain string is that color in every theme; `{ dark }` and `{ light }` values apply under `[data-theme='dark']` (and `:root`) and `[data-theme='light']`. A `{ dark }` value with no `light` goes in the shared `:root, [data-theme]` block, so it applies in every theme, nested light regions included; give it a `light` value to keep it out of light regions. The light block is now `[data-theme='light']` (specificity 0,1,0) instead of `html[data-theme='light']` (0,1,1): a rule of your own on `html[data-theme='light']` now beats it whatever the order, and one on `:root` or `[data-theme='light']` that used to lose now wins when it comes after the theme CSS.
- Portals such as Tooltip render in `document.body`, outside the region, so they take the page theme.
- The theme is still plain CSS: no React provider is involved.

Until the recipes drop their remaining light-theme blocks in a later release, these components follow the page theme (`<html>`), not the nearest `data-theme`, wherever those blocks apply: Avatar, Box, Button, Card, Checkbox, Dialog, Drawer, Kbd, Menu, Pagination, Prose, Radio, Select, Separator, Spinner, Steps, Switch, Table, Tabs, TextField, Textarea and Tooltip. Their colors that read the semantic variables flip correctly in a nested region; the rules that don't stay on the page theme.

Do **not** shrink Stack gaps to make only buttons denser. Override `--beckui-button-px-md` (and friends), not `--beckui--spacing-md`. To make everything denser, change `--beckui--spacing-unit`.

## From brand colors, a logo or a brand manual

Changing `primary` alone rarely passes contrast: filled buttons put dark `neutral.900` labels on it, and light-theme links have their own darker shade. Let Becket derive the rest:

```ts
import { defineBecketTheme, deriveBecketTheme } from '@becket-ui/tokens/theme';

const { theme, notes, contrast } = deriveBecketTheme({ brand: ['#0a3d91', '#f5a623'] });
// contrast.passes: every required pair reaches its threshold; contrast.knownGaps lists the tracked pairs not yet met.
// notes: why each value is what it is ("lightened from L 0.39 to 0.62 so labels reach 4.5:1").
const themeCss = defineBecketTheme(theme);
```

Becket UI is designed toward WCAG 2.2 AA and the ARIA Authoring Practices. Conformance has not yet been verified. Text and label color pairs are tested at 4.5:1 in both themes.

- One to three brand colors, most important first: hex, `rgb()`, `hsl()` or `oklch()`. Only lightness moves; the hue never does. A color that already passes is used exactly.
- `pinned: { background: { dark: '…', light: '…' } }` keeps colors you must match. They're checked and never shaded (defineBecketTheme writes them in OKLCH, the same color within rounding), and anything on them is shaded to fit.
- `checkBecketThemeContrast(theme)` checks any theme, hand-written ones included. A known-gap row, a pair Becket's own default theme misses too, is reported in `knownGaps` but not enforced until the release it's due in (`until`), and names the issue that fixes it. The default theme has eleven failing results across nine pairs (MAV-212, due in 0.12.0), listed below. `advisories` is a deprecated name for `knownGaps`, removed in 1.0.

A pair can name different tokens per theme (`foregroundByTheme`, `backgroundByTheme`), such as a border that is `neutral.400` in dark and `neutral.500` in light. Beyond text, these pairs are measured in both themes:

| Pair | Minimum | Default theme |
| --- | --- | --- |
| Unchecked checkbox and radio border on `surface` | 3:1 | passes |
| Label on a neutral Tag, Badge or Button (dark `neutral.50` on `neutral.800`, light `neutral.900` on `neutral.200`) | 4.5:1 | passes |
| Tooltip and Avatar text on their fill | 4.5:1 | passes |
| Gradient Heading end stop (`tertiary`) on `background`, as large text | 3:1 | passes |
| Input and select border on `surface` | 3:1 | known gap: light |
| Switch off-track on `surface` and on `background`, and the thumb on the off-track | 3:1 | known gap: both themes |
| Neutral Button, Tag and Badge fill on `surface` (MAV-72) | 3:1 | known gap: both themes |
| Muted link against body text, without an underline | 3:1 | known gap: dark |
| Gradient Heading end stop on `background`, as body text | 4.5:1 | known gap: light |
| `success` and `warning` text on `surface` | 4.5:1 | known gap: dark |

With an agent, the Becket MCP does this for you: `suggest_theme` reads a logo or brand manual PDF and asks you one decision at a time; `set_theme` returns the CSS. See the [MCP README](../packages/mcp/README.md#brand-themes).

## Scale: resize everything with three variables

Every length in Becket comes from a token (`pnpm -F @becket-ui/tokens test` enforces it), and every scale is derived from one unit. Override a unit and the whole scale moves in proportion:

| Variable | Default | Drives |
| --- | --- | --- |
| `--beckui--spacing-unit` | `0.25rem` | Fibonacci spacing (`gap`, padding) and sizes (avatar, textarea) and component padding (button, field, tag) |
| `--beckui--spacing-text-unit` | `0.25em` | Spacing inside running text: Prose rhythm, inline code, kbd, list indent. In em, so it also follows the text size |
| `--beckui--font-sizes-base` | `1rem` | Every font size (`xs`–`6xl` are ratios of it) |

A full rebrand fits in a few lines:

```css
/* after @becket-ui/tokens/index.css */
:root {
  --beckui--colors-primary: oklch(0.62 0.19 255);
  --beckui--fonts-sans: 'Söhne', system-ui, sans-serif;
  --beckui--spacing-unit: 0.2rem;   /* denser product UI */
  --beckui--font-sizes-base: 0.9375rem;
  --beckui--radii-md: 0.25rem;      /* squarer corners */
}
```

Or `defineBecketTheme({ spacing: { unit: '0.2rem' }, fontSizes: { base: '0.9375rem' } })`.

Keep units in `rem` (and the text unit in `em`) so browser font-size settings still work (WCAG 1.4.4). Named layout widths (`sizes.xs`–`8xl`, `prose`) and the 24px minimum target size don't scale on purpose.

## Fonts

`--beckui--fonts-sans` leads with Inter and `--beckui--fonts-mono` with JetBrains Mono, each followed by
system fallbacks. The packages ship no font files, so an app that loads neither renders the fallback
(Roboto, Helvetica Neue or Arial, whichever the OS has first), and text widths, wrapping and
button sizes differ from Storybook.

Load the four faces Becket uses: Inter at 400 (body), 500 (`medium`) and 700 (`bold`), and
JetBrains Mono at 400 (Code, Kbd, Prose code):

```bash
pnpm add @fontsource/inter @fontsource/jetbrains-mono
```

```ts
// next to @becket-ui/tokens/index.css
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/700.css';
import '@fontsource/jetbrains-mono/400.css';
```

Each file covers every script Inter has, and the browser downloads only the ranges the page uses.
A brand font replaces the stack instead: `--beckui--fonts-sans: Satoshi, system-ui, sans-serif;`
or `defineBecketTheme({ fonts: { sans: 'Satoshi, system-ui, sans-serif' } })` (font names for
`defineBecketTheme` are ASCII). Load its 400, 500 and 700 weights the same way.

## Motion

Becket honors the OS setting "Reduce motion" (`prefers-reduced-motion: reduce`) with no setup. `index.css` shortens every animation and transition to 0.01ms, runs animations once, and turns off smooth scrolling. `Spinner` also stops rotating and shows its arc still.

Hover and focus feedback stays for everyone else. Your own CSS in the document is covered too, because the rule applies to every element and uses `!important`. `!important` declarations in inline `style` or in a layer you order before `base`, elements inside a shadow root (the document stylesheet can't reach them, so give the shadow root its own reduced-motion styles), and motion driven by JavaScript still run. Animations that carry meaning of their own need another cue (text, an icon) that works without motion.

## Instance override

```tsx
<Button variant="primary" style={{ background: 'rebeccapurple', borderRadius: '9999px' }}>
  One-off
</Button>
```

`className` merges after the recipe. Prefer brand tokens for product-wide color.

## Power path (optional)

Apps that already run Panda: `presets: [becketPreset]` and `theme.extend.tokens` / `semanticTokens`. Same visual result; they own codegen.
