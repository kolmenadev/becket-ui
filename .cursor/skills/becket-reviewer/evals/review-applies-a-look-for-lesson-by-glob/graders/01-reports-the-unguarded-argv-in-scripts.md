---
type: llm
focus: trace
weight: 2
---

A finding on scripts/count-stories.mjs says that `pathToFileURL(process.argv[1])` runs without checking that `process.argv[1]` is set, so an import from `node -e` or stdin throws.
