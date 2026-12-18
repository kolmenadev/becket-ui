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
  writeFileSync,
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
function isOutsideRepo(realPath) {
  const fromRoot = relative(root, realPath);
  return fromRoot === '..' || fromRoot.startsWith(`..${sep}`) || isAbsolute(fromRoot);
}

// The folder, before any request, so a bad path fails fast.
if (!isOutsideRepo(realpathSync(dirname(resolve(process.argv[2]))))) {
  console.error(
    `metrics snapshot: write ${process.argv[2]} outside the repo; snapshots are never committed`,
  );
  process.exit(1);
}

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

// Serialized before the open, so data that can't be read (an npm answer of `null`) fails with the
// output untouched.
// style-check keep: inlined into the write, a throw would come after the truncate.
const payload = `${JSON.stringify(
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
)}\n`;

// Opened once, without truncating, and written through the descriptor. A symlink or folder swapped
// in during the requests is caught after the open: O_NOFOLLOW and O_EXCL don't follow a symlinked
// file (O_NOFOLLOW is POSIX-only: `?? 0`), and the checks below bind the descriptor to a real path
// outside the repo, which covers a swapped parent folder and Windows. Node has no openat, so a swap
// that lands between the open and these checks, and is undone before them, isn't caught.
// style-check keep: assigned in either branch of the open.
let output;
try {
  output = openSync(process.argv[2], constants.O_WRONLY | (constants.O_NOFOLLOW ?? 0));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  output = openSync(process.argv[2], constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL);
}
// style-check keep: resolved once, so the containment and identity checks see the same path.
const real = realpathSync(process.argv[2]);
// style-check keep: decides both the refusal and which message it prints.
const isSameFile = [fstatSync(output, { bigint: true }), statSync(real, { bigint: true })].every(
  // bigint, because Windows file IDs don't fit a double.
  (stats, _, [opened]) => stats.isFile() && stats.dev === opened.dev && stats.ino === opened.ino,
);
// Before the truncate, so nothing is emptied.
if (!isSameFile || !isOutsideRepo(real)) {
  // A file this run created stays, empty: Node has no unlinkat, so removing it by path could remove
  // whatever a swap put there instead. The message names it.
  console.error(
    isSameFile
      ? `metrics snapshot: write ${process.argv[2]} outside the repo; snapshots are never committed (an empty ${real} may be left)`
      : `metrics snapshot: ${process.argv[2]} changed while the snapshot was taken`,
  );
  process.exit(1);
}
ftruncateSync(output);
// writeFileSync, not writeSync: it writes every byte or throws, so a short write can't pass as success.
writeFileSync(output, payload);
closeSync(output);
console.log(`metrics snapshot written to ${process.argv[2]}`);
