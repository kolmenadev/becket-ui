#!/usr/bin/env node
// Both APIs are public and read without a token, so no secret, cookie or environment variable is
// read here, and a snapshot can be taken from any machine.
import {
  closeSync,
  constants,
  fstatSync,
  ftruncateSync,
  globSync,
  lstatSync,
  openSync,
  readFileSync,
  realpathSync,
  statSync,
  writeSync,
} from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.argv.length !== 3) {
  console.error('usage: node scripts/metrics/snapshot.mjs <output.json>');
  process.exit(1);
}

// style-check keep: used four times below.
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

// Snapshots are internal numbers: they never go in the repo. Real paths, because Node resolves
// symlinks in the script's own path (macOS: /var is /private/var). An absolute result is a path on
// another Windows drive.
// style-check keep: checked at two different times, before the requests and after the open.
function refuseInsideRepo(realPath) {
  const fromRoot = relative(root, realPath);
  if (fromRoot === '..' || fromRoot.startsWith(`..${sep}`) || isAbsolute(fromRoot)) return;
  console.error(
    `metrics snapshot: write ${process.argv[2]} outside the repo; snapshots are never committed`,
  );
  process.exit(1);
}

// The folder, before any request, so a bad path fails fast.
refuseInsideRepo(realpathSync(dirname(resolve(process.argv[2]))));

// The folder check doesn't see where a symlinked file points.
if (lstatSync(process.argv[2], { throwIfNoEntry: false })?.isSymbolicLink()) {
  console.error(`metrics snapshot: ${process.argv[2]} is a symlink; write to a plain file`);
  process.exit(1);
}

// Every request finishes before anything is written, so a failed one leaves no partial file.
const [repository, ...downloads] = await Promise.all(
  [
    'https://api.github.com/repos/kolmenadev/becket-ui',
    ...JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
      .workspaces.flatMap((pattern) => globSync(`${pattern}/package.json`, { cwd: root }))
      .map((file) => JSON.parse(readFileSync(join(root, file), 'utf8')))
      .filter((json) => !json.private && json.name?.startsWith('@becket-ui/'))
      .map((json) => `https://api.npmjs.org/downloads/point/last-week/${json.name}`)
      .toSorted(),
  ].map(async (url) => {
    try {
      const response = await fetch(url, { headers: { accept: 'application/json' } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      // Awaited here, so a body that breaks off or isn't JSON is reported with its URL too.
      return await response.json();
    } catch (error) {
      // Node's fetch rejects a network failure as "fetch failed" and a broken body as "terminated";
      // the cause says which one. A connect that fails on every address gives an AggregateError: a
      // code and an empty message.
      throw new Error(`${url}: ${error.cause?.message || error.cause?.code || error.message}`);
    }
  }),
).catch((error) => {
  console.error(`metrics snapshot failed: ${error.message}`);
  process.exit(1);
});

// Opened once, without truncating, and written through the descriptor. A symlink or folder swapped
// in during the requests is caught after the open: O_NOFOLLOW refuses a symlinked file where the
// platform has it (Windows doesn't: `?? 0`), and the checks below bind the descriptor to a real
// path outside the repo, which covers a swapped parent folder and Windows. Node has no openat, so a
// swap that lands between the open and these checks, and is undone before them, isn't caught.
const output = openSync(
  process.argv[2],
  constants.O_WRONLY | constants.O_CREAT | (constants.O_NOFOLLOW ?? 0),
);
// style-check keep: resolved once, so the containment and identity checks see the same path.
const real = realpathSync(process.argv[2]);
refuseInsideRepo(real);
// Before the truncate, so nothing is emptied: the descriptor and the real path are the same plain
// file (bigint, because Windows file IDs don't fit a double).
if (
  ![fstatSync(output, { bigint: true }), statSync(real, { bigint: true })].every(
    (stats, _, [opened]) => stats.isFile() && stats.dev === opened.dev && stats.ino === opened.ino,
  )
) {
  console.error(`metrics snapshot: ${process.argv[2]} changed while the snapshot was taken`);
  process.exit(1);
}
ftruncateSync(output);
writeSync(
  output,
  `${JSON.stringify(
    {
      date: new Date().toISOString().slice(0, 10),
      github: {
        repository: repository.full_name,
        stars: repository.stargazers_count,
        forks: repository.forks_count,
      },
      npm: {
        period: 'last-week',
        downloads: Object.fromEntries(downloads.map((entry) => [entry.package, entry.downloads])),
      },
    },
    null,
    2,
  )}\n`,
);
closeSync(output);
console.log(`metrics snapshot written to ${process.argv[2]}`);
