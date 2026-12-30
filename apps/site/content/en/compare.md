<!-- block heading -->

# How Becket UI compares with shadcn/ui, Mantine, MUI and Astryx

<!-- block lead -->

Pick Becket UI if a coding agent writes your new React app and you want every screen built from one
kit and checked against its rules. When to pick each of the others is still TODO(miguel): verify.
Every answer below links to its source and shows the day somebody checked it.

<!-- block facts -->

## How its styles reach the browser

| Library   | Answer, linked to its source                                                                                                                        | Checked      |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| Becket UI | [As compiled CSS, with no CSS-in-JS runtime](https://github.com/kolmenadev/becket-ui/blob/@becket-ui/react@{{version}}/packages/react/package.json) | 2026-12-30   |
| shadcn/ui | TODO(miguel): verify how its styles are written, and whether any style code runs in the browser                                                     | TODO(miguel) |
| Mantine   | TODO(miguel): verify how its styles are written, and whether any style code runs in the browser                                                     | TODO(miguel) |
| MUI       | TODO(miguel): verify how its styles are written, and whether any style code runs in the browser                                                     | TODO(miguel) |
| Astryx    | TODO(miguel): verify how its styles are written, and whether any style code runs in the browser                                                     | TODO(miguel) |

## What an app sets up for its theme

| Library   | Answer, linked to its source                                                                                                                         | Checked      |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| Becket UI | [A `data-theme` attribute and CSS variables; no provider](https://github.com/kolmenadev/becket-ui/blob/@becket-ui/react@{{version}}/docs/THEMING.md) | 2026-12-30   |
| shadcn/ui | TODO(miguel): verify whether an app needs a provider, and how it sets its colors                                                                     | TODO(miguel) |
| Mantine   | TODO(miguel): verify whether an app needs a provider, and how it sets its colors                                                                     | TODO(miguel) |
| MUI       | TODO(miguel): verify whether an app needs a provider, and how it sets its colors                                                                     | TODO(miguel) |
| Astryx    | TODO(miguel): verify whether an app needs a provider, and how it sets its colors                                                                     | TODO(miguel) |

## What works without JavaScript in the browser

| Library   | Answer, linked to its source                                                                                                                | Checked      |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| Becket UI | [{{componentsUsableWithoutJSCount}} of {{componentCount}} components; {{componentsWithoutClientJSCount}} ship none]({{siteURL}}/facts.json) | 2026-12-30   |
| shadcn/ui | TODO(miguel): verify which of its components need JavaScript in the browser                                                                 | TODO(miguel) |
| Mantine   | TODO(miguel): verify which of its components need JavaScript in the browser                                                                 | TODO(miguel) |
| MUI       | TODO(miguel): verify which of its components need JavaScript in the browser                                                                 | TODO(miguel) |
| Astryx    | TODO(miguel): verify which of its components need JavaScript in the browser                                                                 | TODO(miguel) |

## What it gives a coding agent

| Library   | Answer, linked to its source                                                                                                                                                                   | Checked      |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| Becket UI | [An MCP server with {{mcpToolCount}} tools, one of them a check of the code the agent wrote](https://github.com/kolmenadev/becket-ui/blob/@becket-ui/react@{{version}}/packages/mcp/README.md) | 2026-12-30   |
| shadcn/ui | TODO(miguel): verify whether it has an MCP server or rules for agents, and whether it checks what they write                                                                                   | TODO(miguel) |
| Mantine   | TODO(miguel): verify whether it has an MCP server or rules for agents, and whether it checks what they write                                                                                   | TODO(miguel) |
| MUI       | TODO(miguel): verify whether it has an MCP server or rules for agents, and whether it checks what they write                                                                                   | TODO(miguel) |
| Astryx    | TODO(miguel): verify whether it has an MCP server or rules for agents, and whether it checks what they write                                                                                   | TODO(miguel) |

## License

| Library   | Answer, linked to its source                                                             | Checked      |
| --------- | ---------------------------------------------------------------------------------------- | ------------ |
| Becket UI | [MIT](https://github.com/kolmenadev/becket-ui/blob/@becket-ui/react@{{version}}/LICENSE) | 2026-12-30   |
| shadcn/ui | TODO(miguel): verify its license                                                         | TODO(miguel) |
| Mantine   | TODO(miguel): verify its license                                                         | TODO(miguel) |
| MUI       | TODO(miguel): verify its license                                                         | TODO(miguel) |
| Astryx    | TODO(miguel): verify its license                                                         | TODO(miguel) |

<!-- block others-better -->

## What the others do better

- **shadcn/ui:** TODO(miguel): verify what it does better than Becket UI, with a source.
- **Mantine:** TODO(miguel): verify what it does better than Becket UI, with a source.
- **MUI:** TODO(miguel): verify what it does better than Becket UI, with a source.
- **Astryx:** TODO(miguel): verify what it does better than Becket UI, with a source.

[The status page](/status) lists what Becket UI doesn't do yet.

<!-- block becket-only -->

## What Becket UI does that the others don't

- It derives a full theme, dark and light, from one to three brand colors. TODO(miguel): verify that
  none of the others does.
- Its `review_usage` tool reports what an agent got wrong, with the file, the line and the fix.
  TODO(miguel): verify that none of the others does.

<!-- block one-to-one -->

## One to one

- [Becket UI or shadcn/ui](/compare/shadcn)
- [Becket UI or Astryx](/compare/astryx)

<!-- block last-checked -->

## Last checked

Becket UI, version {{version}}: 2026-12-30. The others: TODO(miguel).
