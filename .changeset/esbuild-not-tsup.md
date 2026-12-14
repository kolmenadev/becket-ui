---
"@becket-ui/react": patch
---

Components: none. The package is built with esbuild directly instead of tsup. The code in `dist` is the same; each file now ends with a newline after its `sourceMappingURL` comment, and the source maps are pretty-printed.
