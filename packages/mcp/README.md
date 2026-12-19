# @becket-ui/mcp

An [MCP](https://modelcontextprotocol.io) server that teaches coding agents (Claude Code, Cursor, VS
Code and others) to build UIs with Becket UI: which components exist, their exact props, real
examples, the design tokens, the app-code rules, and a check for code that drifts from them.

It runs over stdio. All its data is generated at build time from this repo's own sources:
`@becket-ui/react` exports and type declarations, recipe variant values, Storybook stories,
`@becket-ui/tokens/index.css` and `packages/react/guides/building-with-becket.md`. It can't drift
from the library it ships with.

It ships with the same version number as `@becket-ui/react`: `@becket-ui/mcp@latest` describes
`@becket-ui/react@latest`. Needs Node 22 or later.

## Tools

| Tool                    | What it returns                                                                                                                                                                                                                                                                         |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `installation`          | Packages, the CSS import and the opt-in fonts import, the theme on `<html>`, no provider                                                                                                                                                                                                |
| `list_components`       | Every component by group, its parts, and whether it needs client JS                                                                                                                                                                                                                     |
| `get_component_props`   | Exact TypeScript declarations and recipe variant values. Accepts parts too (`CardHeader`, `Thead`, `SearchIcon`)                                                                                                                                                                        |
| `get_component_example` | Usage examples (the component's Storybook stories), all or one by name                                                                                                                                                                                                                  |
| `get_theme`             | Tokens with dark and light values: colors, spacing, radii, sizes, font-sizes, shadows                                                                                                                                                                                                   |
| `get_guidelines`        | The app-code guide, whole or one section (`component`, `tokens`, `accessibility`, `example`, `checklist`, …). `kind: "becket"` returns only the rules about using Becket, `kind: "house-style"` only the code-style rules; default `"all"`                                              |
| `review_usage`          | Checks pasted code or files and folders (`paths`) for raw layout, text and controls, hand-built modals, menus, tabs, tooltips and listboxes, literal colors, pixel spacing, recipe classes, loops over hand-written rows, Chakra imports and unknown exports, each with its fix, file, line, severity and `[kind:id]`  |
| `doctor`                | Checks a whole app folder: Becket installed, its version equal to the server's, React 19, `@becket-ui/tokens/index.css` imported once, `data-theme` set, no Chakra UI. Each failure says how to fix it                                                                                  |
| `suggest_theme`         | Reads a logo (PNG, JPEG, SVG) or brand manual (PDF) from a path, https URL or base64 and suggests brand tokens, with a step-by-step script for the agent                                                                                                                                |
| `set_theme`             | Turns brand colors and tokens into theme CSS and `defineBecketTheme()` code, plus a `DESIGN.md` so design tools such as Impeccable check the app against Becket's values. Becket UI is designed toward WCAG 2.2 AA; conformance not yet verified. Writes nothing                        |

## Connect

**Claude Code**

```bash
claude mcp add becket-ui -- npx -y @becket-ui/mcp@0.13.0
```

On native Windows (not WSL), `npx` needs a `cmd /c` wrapper:

```bash
claude mcp add becket-ui -- cmd /c npx -y @becket-ui/mcp@0.13.0
```

**Cursor**: `.cursor/mcp.json` in your app (or `~/.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "becket-ui": {
      "command": "npx",
      "args": ["-y", "@becket-ui/mcp@0.13.0"]
    }
  }
}
```

**VS Code**: `.vscode/mcp.json`:

```json
{
  "servers": {
    "becket-ui": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@becket-ui/mcp@0.13.0"]
    }
  }
}
```

The version is pinned, so a new release runs on your machine only when you move the pin. To get a
newer one, fixes included, run `npm view @becket-ui/mcp version`, put that version in your config
and restart your agent. To match an app that pins an older Becket, pin the server to the same
version.

The server can read the files under the folder your agent starts it in, plus any file path or public
`https` URL given to `suggest_theme`.

Then ask your agent something like "build a settings page with Becket UI". It should call
`get_guidelines` and `list_components` first, and `review_usage` before it finishes. Add this to your
app's `CLAUDE.md` (or Cursor rules) to make that the habit:

```md claude-md
UI code follows `node_modules/@becket-ui/react/guides/building-with-becket.md`. Before writing UI, call the becket-ui MCP's `get_guidelines`; before finishing, run `review_usage` on the changed files.
```

## Brand themes

Ask your agent "theme Becket from our logo" and give it the file path, a URL or the brand manual
PDF. It calls `suggest_theme`, then asks you one thing at a time: which brand colors, then the font
and the corner radius and text size if the manual states them. Then it calls `set_theme` and writes
the CSS file. Already know your colors? Ask for `set_theme` with them directly.

- Becket UI is designed toward WCAG 2.2 AA and the ARIA Authoring Practices. Conformance has not yet
  been verified. Text and label color pairs are tested at 4.5:1 in both themes. A brand color too
  dark for a button label is lightened for the button and kept as is where it passes (light-theme
  links, for example), and the reply says why.
- `set_theme` returns code; your agent writes the file. Neither tool changes anything on disk.
- `suggest_theme` reads local files and fetches public `https` URLs only (25 MB, 15 s, no private or
  local addresses). SVG is read as text: nothing in it runs or loads.
- WebP and GIF aren't read yet; export the logo as SVG or PNG. For an image pasted in chat, the
  agent passes the colors it sees.

`review_usage` is heuristic (line patterns, not a parser). A line containing `TODO (…)` with any
reference counts as an acknowledged gap.

`review_usage` takes `code`, `paths`, or both. `paths` are files or folders under the working
directory (`.tsx`, `.jsx`, `.ts`, `.css`; `node_modules`, `dist`, `build`, `.git`, `.next` and
`coverage` are skipped, symlinks are not followed, up to 500 files of 1 MB each). A path outside the
working directory is refused. Each finding is `primary` (the check fails) or `advisory` (worth a
look, never a failure: inline flex/grid, raw text styles, a raw divider, pixel spacing,
`position: fixed`, a loop over a hand-written array of objects). The text lists primary findings, then advisories; the structured result holds
the counts and every finding with its file, line, rule, severity and `ruleID`: the `kind:id` of
the rule in the guide that the check enforces, which the text prints at the end of the finding.

`review_usage` and `doctor` echo a file path, version or package name from your app only when it's
well formed. Anything else, such as a path with a space in it, shows as `<unrecognised value>`.
