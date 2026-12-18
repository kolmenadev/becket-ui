# Migration guides

Each guide lists the changes that need you to edit an app between two versions, how to find them in
your code, and how to fix them. Newest first:

- [0.8 to 1.0](./0.8-to-1.0.md): the renames and their codemod, the deprecated aliases that 0.12.0
  and 0.13.0 removed, and the breaking changes of 0.10 to 0.13.
- [0.5 to 0.6](./0.5-to-0.6.md): `@becket-ui/tokens` built with Panda CSS 2.3: Panda 2 and the base
  preset for the preset's users, token types in `@becket-ui/tokens/types`, compound-variant class
  names, and media query ranges that need Safari 16.4.
- [0.3 to 0.4](./0.3-to-0.4.md): recipe lengths on Becket's scales, with small size changes to
  `Switch`, `Textarea`, `Menu` and `Tooltip`, and darker light-theme links and muted text.
- [0.2 to 0.3](./0.2-to-0.3.md): the spacing token `2xs` renamed `2xl`, in the `gap` prop and the
  CSS variable.

A new guide starts from [TEMPLATE.md](./TEMPLATE.md). `node scripts/check-migration.mjs` checks
every guide here: the template's headings in order, no empty table cell, and each `tsx after`
example typechecked against the built `@becket-ui/react` (run `pnpm build` first).
