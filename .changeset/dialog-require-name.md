---
"@becket-ui/react": minor
---

Components: Dialog, Drawer.

Breaking: `DialogProps` and `DrawerProps` require an accessible name, so a Dialog or Drawer
without one no longer typechecks. Pass `title`, `aria-label` or `aria-labelledby`, or the new
`titleFromChild` when a `DialogTitle` or `DrawerTitle` child names it (MAV-344). To migrate, run the
codemod, then name any dialog it reports:
`npx jscodeshift --parser=tsx -t scripts/codemods/dialog-name.mjs <paths>` in the Becket UI repo.
It adds `titleFromChild` where a title part is inside, and lists every Dialog or Drawer with no
name source. The development warning stays for code without TypeScript.
