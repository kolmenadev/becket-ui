import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const folder = mkdtempSync(join(tmpdir(), 'becket prepare '));
after(() => rmSync(folder, { recursive: true, force: true }));
const env = {
  // GIT_DIR and the rest, set when this runs inside a git hook, would point every git call below at
  // the checkout running the tests instead of the throwaway repos.
  ...Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_'))),
  // Git stops looking for a repository above the temp folder, so a TMPDIR inside a checkout can't
  // turn the "outside" half into an inside one.
  GIT_CEILING_DIRECTORIES: dirname(folder),
  // A hooks path or commit signing in the user's own config stays out of the repos under test.
  GIT_CONFIG_GLOBAL: join(folder, 'no-global-config'),
  GIT_CONFIG_NOSYSTEM: '1',
};

const git = (cwd, ...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8' });
const prepare = (cwd, overrides = {}) =>
  spawnSync(process.execPath, [fileURLToPath(new URL('./prepare.mjs', import.meta.url))], {
    cwd,
    env: { ...env, ...overrides },
    encoding: 'utf8',
  });
// `--get` exits 1 when the key is unset, which execFileSync would throw on.
const hooksPath = (repo) =>
  spawnSync('git', ['config', '--get', 'core.hooksPath'], { cwd: repo, env, encoding: 'utf8' })
    .stdout;

function makeRepo(name) {
  const repo = join(folder, name);
  mkdirSync(repo);
  git(repo, 'init', '-q', '-b', 'main');
  git(repo, 'config', 'user.email', 'test@example.com');
  git(repo, 'config', 'user.name', 'Prepare tests');
  git(repo, 'commit', '-q', '--allow-empty', '-m', 'base');
  return repo;
}

test('prepare succeeds and prints nothing outside a Git checkout or without Git', () => {
  // A PATH that holds only the temp folder has no git on it.
  for (const { status, stderr } of [prepare(folder), prepare(folder, { PATH: folder })]) {
    assert.equal(stderr, '');
    assert.equal(status, 0);
  }
});

test('prepare leaves a fresh clone without a hooks path', () => {
  const repo = makeRepo('fresh');
  assert.equal(prepare(repo).status, 0);
  assert.equal(hooksPath(repo), '');
});

test('prepare removes the .githooks path an earlier install set', () => {
  const repo = makeRepo('migrated');
  git(repo, 'config', 'core.hooksPath', '.githooks');
  prepare(repo);
  assert.equal(hooksPath(repo), '');
});

test('prepare fails while it cannot remove the .githooks path, and a retry removes it', () => {
  const repo = makeRepo('locked');
  git(repo, 'config', 'core.hooksPath', '.githooks');
  // Git holds this file while it writes the config, and a crashed git leaves it behind.
  writeFileSync(join(repo, '.git/config.lock'), '');
  const { status, stderr } = prepare(repo);
  assert.equal(status, 1);
  assert.match(stderr, /config\.lock|could not lock config/i);
  assert.match(stderr, /core\.hooksPath=\.githooks is still set.*run pnpm install again/s);
  assert.equal(hooksPath(repo).trim(), '.githooks');

  rmSync(join(repo, '.git/config.lock'));
  assert.equal(prepare(repo).status, 0);
  assert.equal(hooksPath(repo), '');
});

test('prepare keeps a hooks path the user chose', () => {
  const repo = makeRepo('own hooks');
  for (const value of [join(folder, 'my hooks'), '.githooks/extra', 'hooks']) {
    git(repo, 'config', 'core.hooksPath', value);
    prepare(repo);
    assert.equal(hooksPath(repo).trim(), value);
  }
});

test("a branch's .githooks never run on checkout, merge or worktree add", () => {
  // An existing clone, so the test also covers the migration on its next install.
  const repo = makeRepo('outside pr');
  git(repo, 'config', 'core.hooksPath', '.githooks');
  prepare(repo);
  git(repo, 'switch', '-q', '-c', 'pr');
  mkdirSync(join(repo, '.githooks'));
  for (const hook of ['post-checkout', 'post-merge', 'reference-transaction'])
    writeFileSync(
      join(repo, '.githooks', hook),
      `#!/bin/sh\necho ${hook} >> '${join(folder, 'hook ran')}'\n`,
      { mode: 0o755 },
    );
  git(repo, 'add', '.githooks');
  git(repo, 'commit', '-q', '-m', 'hooks');
  git(repo, 'checkout', '-q', 'main');

  git(repo, 'checkout', '-q', 'pr');
  git(repo, 'checkout', '-q', 'main');
  git(repo, 'checkout', '-q', '--detach', 'pr');
  git(repo, 'checkout', '-q', 'main');
  git(repo, 'merge', '-q', '--ff-only', 'pr');
  git(repo, 'status');
  git(repo, 'worktree', 'add', '-q', join(folder, 'pr worktree'), 'pr');
  git(join(folder, 'pr worktree'), 'status');

  assert.equal(existsSync(join(folder, 'hook ran')), false, 'a hook from the branch ran');
});
