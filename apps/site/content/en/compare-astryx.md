<!-- block heading -->

# Becket UI or Astryx: which to pick

<!-- block lead -->

Pick Becket UI if a coding agent writes your new React app and you want every screen built from one
kit and checked against its rules. Pick Astryx if TODO(miguel): verify the case where it is the
better choice. Each answer in the table links to its source and shows the day it was checked.

<!-- block facts -->

## The facts

| Question                                     | Becket UI                                                                                                                                                                                      | Astryx                                                                                                       | Checked      |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------ |
| How its styles reach the browser             | [As compiled CSS, with no CSS-in-JS runtime](https://github.com/kolmenadev/becket-ui/blob/@becket-ui/react@{{version}}/packages/react/package.json)                                            | TODO(miguel): verify how its styles are written, and whether any style code runs in the browser              | TODO(miguel) |
| What an app sets up for its theme            | [A `data-theme` attribute and CSS variables; no provider](https://github.com/kolmenadev/becket-ui/blob/@becket-ui/react@{{version}}/docs/THEMING.md)                                           | TODO(miguel): verify whether an app needs a provider, and how it sets its colors                             | TODO(miguel) |
| What works without JavaScript in the browser | [{{componentsUsableWithoutJSCount}} of {{componentCount}} components; {{componentsWithoutClientJSCount}} ship none]({{siteURL}}/facts.json)                                                    | TODO(miguel): verify which of its components need JavaScript in the browser                                  | TODO(miguel) |
| What it gives a coding agent                 | [An MCP server with {{mcpToolCount}} tools, one of them a check of the code the agent wrote](https://github.com/kolmenadev/becket-ui/blob/@becket-ui/react@{{version}}/packages/mcp/README.md) | TODO(miguel): verify whether it has an MCP server or rules for agents, and whether it checks what they write | TODO(miguel) |
| License                                      | [MIT](https://github.com/kolmenadev/becket-ui/blob/@becket-ui/react@{{version}}/LICENSE)                                                                                                       | TODO(miguel): verify its license                                                                             | TODO(miguel) |

<!-- block others-better -->

## What Astryx does better

TODO(miguel): verify at least one thing Astryx does better, with a source.

[The status page](/status) lists what Becket UI doesn't do yet.

<!-- block becket-only -->

## What Becket UI does that Astryx doesn't

- It derives a full theme, dark and light, from one to three brand colors. TODO(miguel): verify that
  Astryx doesn't.
- Its `review_usage` tool reports what an agent got wrong, with the file, the line and the fix.
  TODO(miguel): verify that Astryx has no such check.

<!-- block last-checked -->

## Last checked

Becket UI, version {{version}}: 2026-12-30. Astryx: TODO(miguel), with the version checked.
