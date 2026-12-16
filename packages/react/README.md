# @becket-ui/react

# Becket UI

**By humans, for agents.** · [Español](https://github.com/kolmenadev/becket-ui/blob/main/README.es.md)

Becket UI is an open-source React UI component library and design system written for AI coding
agents. It gives an agent 50 components, the rules for using them, and a check that reports what it
got wrong, so every screen of your app matches.

Status: 0.x, in active development.

## Give it to your agent

Paste this into your coding agent:

> Use Becket UI for all the UI in this project. Add its MCP server (`npx -y @becket-ui/mcp`), read
> its guidelines before you write any screen, and run `review_usage` on every file you change until
> it reports no issues.

## Or install it yourself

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

Numeric `gap` on layout primitives uses the Fibonacci spacing scale: `0, 1, 2, 3, 5, 8, 13, 21, 34`
(plus `xs`–`xl`). Prefer semantic tokens (`gap="md"`).

## What your agent gets

The MCP server (`@becket-ui/mcp`) gives your agent these tools:

- `installation`: the packages, the stylesheet and fonts imports, and the theme on `<html>`.
- `list_components`: every component by group, its parts, and whether it needs client JS.
- `get_component_props`: the exact TypeScript declarations and recipe variant values.
- `get_component_example`: usage examples, taken from each component's stories.
- `get_theme`: the tokens, with their dark and light values.
- `get_guidelines`: the app-code guide, whole or one section.
- `review_usage`: checks code or files against the guide and reports each issue with its fix, file
  and line.
- `doctor`: checks an app's setup: Becket installed at the server's version, React 19, the
  stylesheet imported once, `data-theme` set.
- `suggest_theme`: reads a logo or brand manual and suggests brand tokens.
- `set_theme`: turns brand colors and tokens into theme CSS and `defineBecketTheme()` code. It
  writes nothing.

How to connect it to Claude Code, Cursor or VS Code: [MCP server](https://github.com/kolmenadev/becket-ui/blob/main/packages/mcp/README.md). The
rules the tools teach:
[Writing app code with Becket](https://github.com/kolmenadev/becket-ui/blob/main/packages/react/guides/building-with-becket.md).

Add this line to your app's `CLAUDE.md`, `AGENTS.md` or Cursor rules:

```text
UI: use Becket UI (@becket-ui/react). Before writing UI, call the becket-ui MCP tools get_guidelines and list_components. Before finishing, run review_usage on changed files and fix every issue.
```

## Your brand

Give your agent a logo or a brand manual, and it calls `suggest_theme` to propose brand colors, then
asks you which to keep. It then calls `set_theme`, which turns your choices into theme CSS and
`defineBecketTheme()` code for the agent to write into your app.

Rebrand with CSS variables after `index.css`, or `defineBecketTheme()` from
`@becket-ui/tokens/theme`. `deriveBecketTheme()` builds a full theme from one to three brand colors.
See [docs/THEMING.md](https://github.com/kolmenadev/becket-ui/blob/main/docs/THEMING.md).

## How it is built

React components, compiled CSS.

Chakra-shaped (styled with props such as `gap="md"`, as Chakra UI components are) React components
whose styles are **compiled CSS**, not a CSS-in-JS runtime. Install two packages, import one
stylesheet, set `data-theme`, start building.

Aimed at small and mid React apps that should not have to invent a Tailwind design system first.

**Source:** [github.com/kolmenadev/becket-ui](https://github.com/kolmenadev/becket-ui)

Becket UI is designed toward WCAG 2.2 AA and the ARIA Authoring Practices. Conformance has not yet
been verified. Text and label color pairs are tested at 4.5:1 in both themes.

Becket UI is tested left-to-right only: RTL layouts are not supported yet and are planned for 1.0.

### Requirements

- React 19 or later (the peer range is `>=19`).
- Node 22.12 or later for tooling (`engines`).
- A current stable Chrome, Edge, Firefox or Safari: see [Browser support](#browser-support).

### Browser support

Becket UI supports the current stable versions of Chrome, Edge, Firefox and Safari. There are no
minimum version numbers: the supported version moves with each stable release.

Components rely on three platform features:

- `<dialog>`, required, with no polyfill or fallback.
- The Popover API (the `popover` attribute, `showPopover()`, `hidePopover()` and `togglePopover()`),
  required, with no polyfill or fallback.
- CSS anchor positioning, with a JavaScript fallback in a browser that doesn't have it yet.

## Getting started with Next.js

Next.js App Router, in four lines:

1. `import "@becket-ui/tokens/index.css"` in `app/layout.tsx`.
2. Set `data-theme="dark"` (or `"light"`) on `<html>`.
3. Add no provider.
4. Import components where you use them: those that need client JS carry their own `'use client'`.

A working app is in [apps/next-example](https://github.com/kolmenadev/becket-ui/blob/main/apps/next-example).

## Using Panda CSS

<details>
<summary>Optional: Panda already in the app</summary>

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

</details>

<details>
<summary>Panda CSS exports</summary>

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

</details>

## Packages

- `@becket-ui/react` — React components
- `@becket-ui/tokens` — tokens, recipes, prebuilt CSS
- `@becket-ui/mcp` — the MCP server for coding agents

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
- [Adding a component](https://github.com/kolmenadev/becket-ui/blob/main/docs/ADDING-COMPONENTS.md) — the steps from recipe to npm, the MCP catalog
  and Claude Design
- [MCP server](https://github.com/kolmenadev/becket-ui/blob/main/packages/mcp/README.md) — connect Claude Code, Cursor or VS Code to Becket
  (components, props, tokens, rules, code review)
- [Brand](https://github.com/kolmenadev/becket-ui/blob/main/docs/BRAND.md) — the name, the hive logo, colors and type, and how you may use them

## Contributing

Clone, Storybook, tests, and Turbo: [CONTRIBUTING.md](https://github.com/kolmenadev/becket-ui/blob/main/CONTRIBUTING.md).

## License

MIT © Kolmena de Software
