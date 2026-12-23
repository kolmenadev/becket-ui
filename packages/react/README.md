# @becket-ui/react

<h1 align="center">React components, compiled CSS</h1>

Chakra-shaped (styled with props such as `gap="md"`, as Chakra UI components are) React components
whose styles are **compiled CSS**, not a CSS-in-JS runtime. Install two packages, import one
stylesheet, set `data-theme`, start building.

Aimed at small and mid React apps that should not have to invent a Tailwind design system first.

**Source:** [github.com/kolmenadev/becket-ui](https://github.com/kolmenadev/becket-ui)

## Install

```bash
pnpm add @becket-ui/react @becket-ui/tokens
```

```ts
import "@becket-ui/tokens/index.css";
import { Button } from "@becket-ui/react";
```

```html
<html data-theme="dark"></html>
```

Becket's stacks lead with Inter and JetBrains Mono, and Storybook and the design previews render
them. Load the faces Becket uses with one more import, or text falls back to the system font and its
widths change:

```ts
import "@becket-ui/tokens/fonts.css";
```

The browser downloads only the weights and scripts a page uses. To use your own fonts instead, skip
this import and set `fonts.sans` and `fonts.mono` ([theming](https://github.com/kolmenadev/becket-ui/blob/main/docs/THEMING.md#fonts)).

Apps that only use components do **not** need Panda, Tailwind, or a theme provider.

Rebrand with CSS variables after `index.css`, or `defineBecketTheme()` from
`@becket-ui/tokens/theme`. `deriveBecketTheme()` builds a full theme from one to three brand colors.
Becket UI is designed toward WCAG 2.2 AA and the ARIA Authoring Practices. Conformance has not yet
been verified. Text and label color pairs are tested at 4.5:1 in both themes. See
[docs/THEMING.md](https://github.com/kolmenadev/becket-ui/blob/main/docs/THEMING.md).

### Optional: Panda already in the app

```ts
import { becketPreset, becketPrefix } from "@becket-ui/tokens/preset";

// Panda 2 adds no base preset once `presets` is set: list it, or stack, flex and grid go missing.
export default defineConfig({
  presets: ["@pandacss/preset-base", becketPreset],
  prefix: becketPrefix,
  theme: { extend: { tokens: { colors: { primary: { value: "..." } } } } },
});
```

Do not copy this repo’s `panda.config.ts` into the app.

### Panda CSS exports

Most apps only need `index.css` + `@becket-ui/react`. Advanced imports:

| Import                         | Purpose                               |
| ------------------------------ | ------------------------------------- |
| `@becket-ui/tokens/index.css`  | Theme + utilities + recipes (default) |
| `@becket-ui/tokens/styles.css` | Panda utilities only                  |
| `@becket-ui/tokens/css`        | `css`, `cva`, `sva`                   |
| `@becket-ui/tokens/recipes`    | Recipe functions + variant types      |
| `@becket-ui/tokens/patterns`   | Layout patterns                       |
| `@becket-ui/tokens/types`      | Token and style types                 |
| `@becket-ui/tokens/jsx`        | Panda JSX factory                     |
| `@becket-ui/tokens/preset`     | `definePreset` + `becketPrefix`       |

Numeric `gap` on layout primitives uses the Fibonacci spacing scale: `0, 1, 2, 3, 5, 8, 13, 21, 34`
(plus `xs`–`xl`). Prefer semantic tokens (`gap="md"`).

## Getting started

- React 19 or later (the peer range is `>=19`).
- Node 22.12 or later for tooling (`engines`).
- TypeScript 5.0 or later, with `moduleResolution` set to `"bundler"` or `"node16"`. Becket ships ES
  modules only, so with `"node16"` import it from an ES module (`"type": "module"` in your
  `package.json`, or an `.mts` file). The published types are checked with `strict` and
  `skipLibCheck: false` on 5.0, the last 5.x, 6 and 7.
- A current stable Chrome, Edge, Firefox or Safari: see [Browser support](#browser-support).
- Next.js App Router, in four lines:
  1. `import "@becket-ui/tokens/index.css"` in `app/layout.tsx`.
  2. Set `data-theme="dark"` (or `"light"`) on `<html>`.
  3. Add no provider.
  4. Import components where you use them: those that need client JS carry their own `'use client'`.

  A working app is in [apps/next-example](https://github.com/kolmenadev/becket-ui/blob/main/apps/next-example).

## Browser support

Becket UI supports the current stable versions of Chrome, Edge, Firefox and Safari. There are no
minimum version numbers: the supported version moves with each stable release.

Components rely on three platform features:

- `<dialog>`, required, with no polyfill or fallback.
- The Popover API (the `popover` attribute, `showPopover()`, `hidePopover()` and
  `togglePopover()`), required, with no polyfill or fallback.
- CSS anchor positioning, with a JavaScript fallback in a browser that doesn't have it yet.

## Packages

- `@becket-ui/react` — React components
- `@becket-ui/tokens` — tokens, recipes, prebuilt CSS

Layout and directional icons mirror under `dir="rtl"`: recipes use logical properties, and the
chevrons, the Breadcrumb separator and `ExternalLinkIcon` flip. Set `dir` once on `<html>`.

## Docs

- [Component catalog](https://kolmenadev.github.io/becket-ui/) — Storybook (temporary public docs)
- [Theming](https://github.com/kolmenadev/becket-ui/blob/main/docs/THEMING.md) — brand CSS variables vs instance `style` / `className` (no theme
  provider)
- [Migrating from 0.8 to 1.0](https://github.com/kolmenadev/becket-ui/blob/main/docs/migrate/0.8-to-1.0.md) — run the codemod, then fix what it
  can't: every breaking change and deprecated alias on the way to 1.0
- [Claude Design](https://github.com/kolmenadev/becket-ui/blob/main/docs/CLAUDE-DESIGN.md) — sync Becket into your own Claude Design project (Pro or
  Max plan)
- [Writing app code with Becket](https://github.com/kolmenadev/becket-ui/blob/main/packages/react/guides/building-with-becket.md) — the coding guide
  for screens built with Becket (also used by Claude Design and coding agents)
- [Coding style](https://github.com/kolmenadev/becket-ui/blob/main/CONTRIBUTING.md#code-style) — how we write code in this repo, and how to check a
  change against it
- [Adding a component](https://github.com/kolmenadev/becket-ui/blob/main/docs/ADDING-COMPONENTS.md) — the steps from recipe to npm, the MCP catalog and
  Claude Design
- [MCP server](https://github.com/kolmenadev/becket-ui/blob/main/packages/mcp/README.md) — connect Claude Code, Cursor or VS Code to Becket
  (components, props, tokens, rules, code review)
- [Brand](https://github.com/kolmenadev/becket-ui/blob/main/docs/BRAND.md) — the name, the hive logo, colors and type, and how you may use them

## Contributing

Clone, Storybook, tests, and Turbo: [CONTRIBUTING.md](https://github.com/kolmenadev/becket-ui/blob/main/CONTRIBUTING.md).

## License

MIT © Kolmena de Software
