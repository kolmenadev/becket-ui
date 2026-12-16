# Becket UI: instructions for coding agents

This project uses Becket UI (@becket-ui/react) for its interface.

- Read ./guides/building-with-becket.md before you write UI.
- Use a Becket component wherever one exists.
- Do not write custom CSS for something a token covers.
- MCP server: `npx -y @becket-ui/mcp`.
- With the MCP server connected: call `get_guidelines` and `list_components` before writing UI, and
  run `review_usage` on changed files before you finish; repeat until it reports no issues.
