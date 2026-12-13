- A story may render a raw element when it shows what Becket replaces.

## Look for

- In `scripts/**/*.mjs`: an entry point that compares `import.meta.url` with `pathToFileURL(process.argv[1])` checks first that `process.argv[1]` is set. An import from `node -e` or from stdin leaves it undefined, and `pathToFileURL` throws on it. (source: https://github.com/kolmenadev/becket-ui/pull/260)
