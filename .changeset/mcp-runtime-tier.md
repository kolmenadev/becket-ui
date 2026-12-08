---
"@becket-ui/mcp": minor
---

Components: none. `list_components` and `catalog.json` report each component's runtime tier (`runtime:none`, `optional`, `enhanced` or `required`, from its story tag) instead of client or server-safe. To migrate, code that read `client` or `server-safe` from `list_components` reads `runtime:<tier>` instead; `catalog.json` keeps its `client` field.
