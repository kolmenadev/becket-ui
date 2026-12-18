# Migration guides

Each guide lists the changes that need you to edit an app between two versions, how to find them in
your code, and how to fix them. Newest first:

- [0.8 to 1.0](./0.8-to-1.0.md): the renames and their codemod, the deprecated aliases that 0.12.0
  and 0.13.0 removed, and the breaking changes of 0.10 to 0.13.

A new guide starts from [TEMPLATE.md](./TEMPLATE.md). `node scripts/check-migration.mjs` checks
every guide here: the template's headings in order, no empty table cell, and each `tsx after`
example typechecked against the built `@becket-ui/react` (run `pnpm build` first).
