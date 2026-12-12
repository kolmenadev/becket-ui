## What and why

## Checklist

- [ ] Recipe: `pnpm -F @becket-ui/tokens build` and `test` pass; `index.css` and API reports are committed
- [ ] Component and its `Props` type are exported from `packages/react/src/index.ts`
- [ ] Stories: controls, an `Open` story for overlays, the `runtime:<tier>` tag, markup snapshots regenerated
- [ ] Tests: axe, plus keyboard if APG
- [ ] Claude Design: overlay `overrides` in `.design-sync/config.json`; rules in `.design-sync/conventions.md` if agents need them
- [ ] Changeset (`minor` for a new component, first line `Components: Name`; a breaking change puts its `Breaking:` paragraph first and `Components:` right after), or none for docs, tests and CI only
- [ ] `pnpm lint:style` is clean

New component? Walk [docs/ADDING-COMPONENTS.md](../docs/ADDING-COMPONENTS.md). Delete the rows that don't apply.
