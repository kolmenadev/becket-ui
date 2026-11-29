import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

for (const [sentence, isClaim] of [
  ['The theme passes WCAG 2.2 AA.', true],
  ['Labels that are not disabled pass WCAG 2.2 AA.', true],
  ["Text that isn't decorative passes AA.", true],
  ['Themes not only pass AA but also AAA.', true],
  ['The theme does not yet pass WCAG 2.2 AA.', false],
  ['It cannot pass AA with the brand color.', false],
  ["It doesn't fully pass AA.", false],
]) {
  test(`${isClaim ? 'reports' : 'allows'} "${sentence}"`, () => {
    // The guard reads the tree around its own file, so each case runs a copy in a scratch repo.
    const root = mkdtempSync(join(tmpdir(), 'becket-wcag-claims-'));
    try {
      mkdirSync(join(root, 'scripts'));
      mkdirSync(join(root, 'docs'));
      mkdirSync(join(root, 'packages'));
      copyFileSync(
        join(dirname(fileURLToPath(import.meta.url)), 'assert-no-wcag-claims.mjs'),
        join(root, 'scripts/assert-no-wcag-claims.mjs'),
      );
      writeFileSync(join(root, 'README.md'), '# Becket UI\n');
      writeFileSync(join(root, 'docs/guide.md'), `${sentence}\n`);
      const result = spawnSync(process.execPath, [join(root, 'scripts/assert-no-wcag-claims.mjs')], {
        encoding: 'utf8',
      });
      assert.equal(result.status, isClaim ? 1 : 0, result.stdout + result.stderr);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
}
