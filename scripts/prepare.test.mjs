import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const folder = mkdtempSync(join(tmpdir(), 'becket prepare '));
after(() => rmSync(folder, { recursive: true, force: true }));
// Git stops looking for a repository above the temp folder, so a TMPDIR inside a checkout can't
// turn the "outside" half into an inside one.
const env = { ...process.env, GIT_CEILING_DIRECTORIES: dirname(folder) };

test('prepare succeeds outside a Git checkout and configures hooks inside one', () => {
  // Without the rev-parse guard, `git config --local` prints "fatal: --local can only be used
  // inside a git repository" and prepare still exits 0, so stderr is what shows the guard works.
  assert.equal(
    spawnSync(process.execPath, [fileURLToPath(new URL('./prepare.mjs', import.meta.url))], {
      cwd: folder,
      env,
      encoding: 'utf8',
    }).stderr,
    '',
  );
  execFileSync('git', ['init', '-q'], { cwd: folder, env });
  execFileSync(process.execPath, [fileURLToPath(new URL('./prepare.mjs', import.meta.url))], {
    cwd: folder,
    env,
  });
  assert.equal(
    execFileSync('git', ['config', '--local', '--get', 'core.hooksPath'], {
      cwd: folder,
      env,
      encoding: 'utf8',
    }).trim(),
    '.githooks',
  );
});
