# design-sync notes — Becket UI

## Scope
- 2026-10-29: re-sync to 46 components. Added (graded match): AspectRatio, Avatar, Blockquote, Breadcrumb, Center, Code, Figure, Grid, Image, Kbd, List, Mark, Pagination, Prose, SkipLink, Steps, VisuallyHidden. Re-graded after story changes: Flex, Hide, Icon, SimpleGrid, Stack, Tooltip, Button. Converter: design-sync skill bundled with Claude Code 2.1.309 (pipeline churn spot-checked: Drawer, Separator, Card, Table, Badge, Textarea, Field all still match).
- 2026-10-13: full kit synced (the 5-component pilot plus Flex, Tag, Radio, TextField, Badge, Checkbox, Switch, SimpleGrid, Heading, Select, Textarea, Separator, Link, Text, Hide, Drawer, Tooltip, Spinner, Table, Menu, Tabs). The pilot's `titleMap` null exclusions were removed.

## Route
- 2026-11-30: Route decision: `route: C` (decision D8, Miguel, 2026-11-07). Becket's own producer, `packages/design-system/scripts/to-type-layout.mjs`, builds the Design System type's files from `main`, and Claude publishes them into the existing artifact `f734fe9a-4941-49c2-a7da-9eb79c8858cc`. Publish with `via` "Claude Code · kolmenadev/becket-ui@<sha>", never a "CI" prefix (the page then shows an overwrite banner). Golden prompts and scorer: `.design-sync/golden/`.

## Repo facts
- Monorepo (pnpm). DS package `packages/react` (@becket-ui/react); `main`/`exports` point at `src/index.ts` in the workspace, so the converter uses `--entry packages/react/dist/index.js` (unbundled ESM from esbuild; tokens/recipes resolve from `@becket-ui/tokens`).
- Storybook config lives in `apps/docs/.storybook` (not next to the package); stories are `packages/react/src/components/*.stories.tsx`.
- React 19.3. Styles are compiled Panda CSS in `@becket-ui/tokens/index.css`; dark is default via `data-theme` on `<html>`.
- [GENERAL] Contributors sync into their own Claude Design project (guide: `docs/CLAUDE-DESIGN.md`). They delete `projectId` locally and mark `config.json` skip-worktree, so a run with no `projectId` here is a first sync into a new project, not a lost pin. Never commit a contributor's `projectId`; the committed one is Kolmena's project.

- [GENERAL] App-code guide: `packages/react/guides/building-with-becket.md` is synced via `cfg.guidelinesGlob: ["guides/**/*.md"]` and lands at `guidelines/guides/building-with-becket.md`; `conventions.md` points the design agent at that path. The same file ships in the npm package (`files: ["dist", "guides"]`, enforced by `pack:check`). Editing it changes only `aux` on re-sync (grades carry).
- Always fetch `_ds_sync.json` from the project right before running the driver; a stale `.cache/remote-sync.json` makes unchanged components look changed.

## Fixes
- [GENERAL] `[FONT_MISSING]` Inter / JetBrains Mono -> Becket's font stacks name them but no package ships font files (Storybook didn't load them either) -> `@becket-ui/tokens` ships them as the opt-in `@becket-ui/tokens/fonts.css` (MAV-391), and Storybook loads that file via `apps/docs/.storybook/fonts.ts` (`previewAnnotations` in main.ts). The converter harvests them from the reference Storybook's CSS (`[CSS_FROM_STORYBOOK]`).
- [GENERAL] **Build sb-reference with `STORYBOOK_BASE=./`** (relative asset URLs). With the default `/` base the scraped CSS has `url(/assets/...)` font paths the converter can't resolve, so it ships dead @font-face rules (Claude Design's checker flags them). Do NOT also set `cfg.extraFonts` - that ships a second copy of every face.
- `_ds_bundle.css` keeps its own copy of the @font-face rules (27 since MAV-391: every script of the four faces) (rewritten to `./fonts/`) alongside `fonts/fonts.css` - converter behavior; identical rules, harmless. Claude Design's checker may still list them as duplicates.
- Claude Design's checker also lists custom properties under `::placeholder` and ~66 "unsorted" tokens: both come from Panda's generated CSS (`tokens/index.css`); not fixable without editing generated output. Advisory only.
- [GENERAL] `! preview decorator bundle failed: No loader ... .woff2` -> font CSS imported from `preview.ts` pulls woff2 binaries into the converter's decorator bundle -> keep font imports in `.storybook/fonts.ts`, never in `preview.ts`.
- [GENERAL] Storybook decorator forced `data-theme="dark"` whenever no background global was selected, which would override the Claude Design card's own theme switch -> decorator now sets `data-theme` only when a background is explicitly picked; `:root` is dark by default anyway.
- `[FONT_MISSING]` "Cambria" (`--beckui--fonts-serif`) came from `@pandacss/preset-panda`, which MAV-123 removed; `index.css` no longer declares the serif stack, so the next re-sync should not report it.
- `[CSS_FROM_STORYBOOK]`: `_ds_bundle.css` is scraped from sb-reference (minified Panda output). The real stylesheet `@becket-ui/tokens/index.css` also ships via `[TOKENS_PKG]` as `tokens/index.css`, first in `styles.css`. `cfg.cssEntry` can't point at it (bounded to packages/react).
- [GENERAL] Preview cards paint `body{background:#fff}` (converter card chrome, app-contract - not forkable), so dark-theme text (labels, helper text) was white-on-white -> the Storybook decorator in `apps/docs/.storybook/preview.ts` now wraps every story in a div painted with `--beckui--colors-background` / `--beckui--colors-text` (+0.75rem padding). Do NOT switch to `cfg.provider` for this: it would write "Wrap the tree in <X>" into every prompt.md, and Becket needs no provider.
- Sheet thumbnails downscale 1px borders and can make them look brighter - check raw/ PNGs before grading a border as a mismatch.
- Box: Backgrounds and Radii rows are wider than a grid cell -> `[GRID_OVERFLOW] wide` -> `cfg.overrides.Box.cardMode: "column"` (presentation only; grades carry).
- Story caps: Button has 7 stories, Pagination 8, Flex 9; compare caps at 6, so pass `--max-stories 9` when re-capturing them.
- Prose (Article) and AspectRatio (Ratios) stories are taller than the default 700px capture, which cut off the preview side -> `cfg.overrides.<Name>.viewport: "900x1200"`. Grade only once the whole story is visible.
- Steps: With Descriptions is wider than a grid cell -> `[GRID_OVERFLOW]` -> `cfg.overrides.Steps.cardMode: "column"` (presentation only).
- A bare `package-build.mjs` run wipes `ds-bundle/_screenshots/`; grades in `.cache/compare/` survive, so re-run compare for the components still to grade.
- Standalone Claude Design closes by 2026-12-14 (Claude Design now lives in Claude); where this project lives afterwards is an open decision on MAV-73.
- Switch: Sizes row is wider than a grid cell -> `[GRID_OVERFLOW] wide` -> `cfg.overrides.Switch.cardMode: "column"`. No other component flagged `[GRID_OVERFLOW]` or `[PORTAL?]`.
- Dialog, Drawer, Menu: the original stories start closed, so cards showed only the trigger -> added an `Open` story to each + `cardMode: "single"`, `primaryStory: "Open"`. compare.mjs crops the Storybook side to `#storybook-root`, which excludes top-layer overlays (`<dialog>` modal, `<details>` popup), so grade Open stories against a full-viewport Storybook capture at 900x700. Tooltip has no open prop; its stories stay resting triggers.
- Hide: compare captures below the `lg` breakpoint, so `below="desktop"` content is hidden on both sides and Hide Below Desktop shows only the mobile line. Both panels agree. The desktop-visible branch is not in these shots.

## Re-sync risks
- Dialog, Drawer, and Menu have an `Open` story (starts open) and use `cardMode: "single"` + `primaryStory: "Open"`, so their cards show the panel. Other stories still start closed. Tooltip has no open prop, so its card shows only triggers; showing the bubble needs a library API (e.g. `defaultOpen`), which is a DS-owner decision.
- The converter's README always adds a "decorators ... theme/i18n providers" note when `.storybook/preview` has decorators. `emit.mjs` can't be forked and `cfg.provider` would be wrong (Becket has no provider), so `conventions.md` Setup explicitly says that note doesn't apply.
- Hide grades cover the below-desktop viewport only. A desktop-width capture would show the other branch.
- Switch uses `cardMode: "column"` so the Sizes row is not cropped. Presentation-only; grades carry.
- No owned previews. Every new component graded from the generated story wrappers.
- No accepted `close`s.
- Card "elevated" shadows spill outside the decorator surface onto white card chrome (framing, graded match).
- Fonts come from `@becket-ui/tokens/fonts.css`, copied from the exact-pinned `@fontsource/*@5.3.0` devDeps of packages/tokens by `pnpm -F @becket-ui/tokens fonts:update`; bumping them changes shipped font bytes (zero-regrade, re-upload).
- Cambria serif substitute accepted by Miguel 2026-10-13; moot since MAV-123 removed the serif stack.
- Converter toolchain: design-sync skill bundled with Claude Code 2.1.309; Storybook 10; React 19.3.
