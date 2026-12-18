# Migrating from X to Y

- **Version:** `@becket-ui/react` and `@becket-ui/tokens` X to Y
- **Date:** YYYY-MM-DD
- **Owner:** Becket UI maintainers
- **Status:** Draft, or Final once Y is released
- **Inputs:** the `CHANGELOG.md` of each package, and the changesets merged for the next release
- **Independent review:** YYYY-MM-DD, or not required

## Summary

Lead with what to run first, usually the codemod, then say in two or three sentences what breaks and
what the reader gets for it.

## Timeline

| Release | Date       | What it means for you                    |
| ------- | ---------- | ---------------------------------------- |
| X.Y.0   | YYYY-MM-DD | The changes in this release, in a clause |

Then the overlap rule: how long a deprecated name keeps working, and which release removes it.

## Before you start

1. Commit your work, so the codemod's changes show as one diff.
2. Peer and runtime versions the new release needs.
3. Update both packages to the same version.

## Breaking changes

Columns: **Detection** names the TypeScript error, development warning or `review_usage` rule that
finds the change, or says that nothing does. **Automated** gives the codemod, whose dry run is under
[Automated migration](#automated-migration), or "None". **Manual** is what you change by hand.

### X.Y.0

| #   | Change                      | Before         | After          | Detection  | Automated      | Manual                |
| --- | --------------------------- | -------------- | -------------- | ---------- | -------------- | --------------------- |
| 1   | What changed, in one clause | `<Old prop />` | `<New prop />` | Type error | Rename codemod | What to do, or "None" |

A code example after the change goes in a fence marked `tsx after <row>`. The check typechecks it
against the built `@becket-ui/react`.

### When each deprecated name is removed

| Deprecated | Use instead | Package            | Deprecated in | Removed in | Codemod |
| ---------- | ----------- | ------------------ | ------------- | ---------- | ------- |
| `oldName`  | `newName`   | `@becket-ui/react` | X.Y.0         | X.Z.0      | Yes     |

## Token and CSS variable mapping

| Before               | After                | Since | Old name works until |
| -------------------- | -------------------- | ----- | -------------------- |
| `--beckui--old-name` | `--beckui--new-name` | X.Y.0 | X.Z.0, or No alias   |

## Automated migration

Each codemod: what it rewrites and what it leaves alone, the dry-run command, the apply command, and
a sample run with its output.

## Theme and Panda consumers

Changes to recipes, `defineBecketTheme()` input, the Panda preset and the CSS variables, for apps
that use them directly.

## Claude Design and agents

The versions that go together, as `react Y ⇄ tokens Y ⇄ mcp Y ⇄ artifact Y`. Update a pinned MCP
server (`npx -y @becket-ui/mcp@<version>`) with the library, then list the tool and catalog changes.

## Verify

1. `tsc --noEmit` passes.
2. The development console shows no Becket deprecation warning.
3. A search for the removed names prints nothing.
4. The Becket MCP server's `review_usage` reports no primary finding.
5. Your tests pass.
6. The screens look right in both themes.

## Help

If a step here doesn't match what you see, open an issue at
[github.com/kolmenadev/becket-ui/issues](https://github.com/kolmenadev/becket-ui/issues) with the
version you're upgrading from and the row number.
