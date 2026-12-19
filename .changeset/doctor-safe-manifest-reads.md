---
"@becket-ui/mcp": patch
---

Components: none. `doctor` reads `package.json`, `index.html` and each package's manifest only when
it's a regular file of 1 MB or less whose real path is under the working directory. A committed
symlink to `/dev/zero`, `/dev/stdin` or a FIFO, or to a file outside the app, no longer hangs the
server or reaches the reply: doctor reports the file missing. Workspaces and pnpm's store, which
stay under the working directory, read as before.
