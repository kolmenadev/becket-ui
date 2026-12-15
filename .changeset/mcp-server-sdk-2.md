---
"@becket-ui/mcp": patch
---

Components: none. The server runs on `@modelcontextprotocol/server` 2.5.0 instead of
`@modelcontextprotocol/sdk` 1.32.2, so `npx @becket-ui/mcp` installs 8 packages instead of 99: the
HTTP stack the stdio server never loaded (express, hono, cors, jose and the rest) is gone. Tool
names, descriptions, input schemas and results are unchanged. Each schema's `$schema` now names JSON
Schema 2020-12 instead of draft-07, with the same keywords, and an input that fails validation gets
a reworded message, still with `isError` set.
