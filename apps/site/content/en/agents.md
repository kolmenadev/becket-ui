<!-- block heading -->

# Becket UI for agents

<!-- block lead -->

Becket UI is an open-source React UI component library and design system written for AI coding
agents. It ships {{componentCount}} components styled with compiled CSS, an MCP server that returns
exact props, tokens and usage rules, and a check, `review_usage`, that reports non-Becket patterns
with fixes.

<!-- block prompt -->

```text
{{prompt}}
```

<!-- block contract -->

## When to use it

Use Becket UI for new React apps that should look consistent on every screen. The app needs React 19
or later. Don't add Becket UI on top of another UI library.

## Install

Two packages, one stylesheet import, and `data-theme` on `<html>`. There is no provider.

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

## MCP

The server runs over stdio and needs Node 22 or later.

### Claude Code

```bash
{{mcpClaudeCode}}
```

On native Windows (not WSL), `npx` needs a `cmd /c` wrapper:

```bash
{{mcpClaudeCodeWindows}}
```

### Cursor

`.cursor/mcp.json` in the app, or `~/.cursor/mcp.json`:

```json
{{mcpCursor}}
```

### VS Code

`.vscode/mcp.json`:

```json
{{mcpVSCode}}
```

## Tools

The server describes its tools like this:

{{toolList}}

## Rules

- Call `get_guidelines` and `list_components` before you write UI.
- Use a Becket component wherever one exists.
- Write no custom CSS for something a token covers.
- Run `review_usage` on the files you changed. Fix what it reports and run it again until it is
  clean.

## Done

You are done when `review_usage` returns "No issues found." on every file you changed.

## The rule to leave in the project

Add this line to the app's `CLAUDE.md`, `AGENTS.md` or Cursor rules:

```text
UI: use Becket UI (@becket-ui/react). Before writing UI, call the becket-ui MCP tools get_guidelines and list_components. Before finishing, run review_usage on changed files and fix every issue.
```

## Version pinning

{{mcpPinning}}

## Status

What is shipped and what is not, as data: [/status.json](/status.json).
