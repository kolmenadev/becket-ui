#!/usr/bin/env node
// Both APIs are public and read without a token, so no secret, cookie or environment variable is
// read here, and a snapshot can be taken from any machine.
import { constants, globSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.argv.length !== 3) {
  console.error('usage: node scripts/metrics/snapshot.mjs <output.json>');
  process.exit(1);
}

// style-check keep: used four times below.
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

// Snapshots are internal numbers: they never go in the repo. The folder's real path, because Node
// resolves symlinks in the script's own path (macOS: /var is /private/var). Outside means `..`, or
// an absolute result: a folder on another Windows drive.
if (
  !/^(?:\.\.(?:[\\/]|$)|[A-Za-z]:|[\\/])/.test(
    relative(root, realpathSync(dirname(resolve(process.argv[2])))),
  )
) {
  console.error(
    `metrics snapshot: write ${process.argv[2]} outside the repo; snapshots are never committed`,
  );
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
    const response = await fetch(url, { headers: { accept: 'application/json' } }).catch(
      (error) => {
        // Node's fetch rejects every network failure as "fetch failed"; the cause says which one.
        throw new Error(`${url}: ${error.cause?.message ?? error.message}`);
      },
    );
    if (!response.ok) throw new Error(`${url} answered HTTP ${response.status}`);
    return response.json();
  }),
).catch((error) => {
  console.error(`metrics snapshot failed: ${error.message}`);
  process.exit(1);
});

writeFileSync(
  process.argv[2],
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
  // The folder check above doesn't see where a symlinked file points, so a symlink fails to open.
  // Windows has no O_NOFOLLOW, and `undefined` adds nothing to the flags.
  { flag: constants.O_WRONLY | constants.O_CREAT | constants.O_TRUNC | constants.O_NOFOLLOW },
);
console.log(`metrics snapshot written to ${process.argv[2]}`);
