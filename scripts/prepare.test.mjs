import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const folder = mkdtempSync(join(tmpdir(), 'becket prepare '));
after(() => rmSync(folder, { recursive: true, force: true }));
const prepare = fileURLToPath(new URL('./prepare.mjs', import.meta.url));

test('prepare succeeds outside a Git checkout and configures hooks inside one', () => {
  execFileSync(process.execPath, [prepare], { cwd: folder });
  execFileSync('git', ['init', '-q'], { cwd: folder });
  execFileSync(process.execPath, [prepare], { cwd: folder });
  assert.equal(
    execFileSync('git', ['config', '--local', '--get', 'core.hooksPath'], {
      cwd: folder,
      encoding: 'utf8',
    }).trim(),
    '.githooks',
  );
});
