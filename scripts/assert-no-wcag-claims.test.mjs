import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

// Each text maps to the lines the guard must report; an empty list means it must pass.
for (const [text, claimLines] of [
  ['The theme passes WCAG 2.2 AA.', [1]],
  ['Labels that are not disabled pass WCAG 2.2 AA.', [1]],
  ["Text that isn't decorative passes AA.", [1]],
  ['Themes not only pass AA but also AAA.', [1]],
  ['Labels pass\nWCAG 2.2 AA.', [1]],
  ['Checks that pass\n\nThemes pass WCAG 2.2 AA.', [3]],
  ['Themes pass [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/).', [1]],
  ['| Pair | not yet | passes AA in dark |', [1]],
  ['| Disabled | not |\n| Passes WCAG 2.2 AA |', [2]],
  ['Checks do not\n\nPasses WCAG 2.2 AA.', [3]],
  ['The theme does not yet pass WCAG 2.2 AA.', []],
  ['It cannot pass AA with the brand color.', []],
  ["It doesn't fully pass AA.", []],
  ['It doesn’t yet pass WCAG 2.2 AA.', []],
  ['It can’t pass AA.', []],
  ['Themes do not **pass AA** contrast checks.', []],
  ['It does not\npass AA.', []],
]) {
  test(`${claimLines.length ? 'reports' : 'allows'} ${JSON.stringify(text)}`, () => {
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
      writeFileSync(join(root, 'docs/guide.md'), `${text}\n`);
      const result = spawnSync(process.execPath, [join(root, 'scripts/assert-no-wcag-claims.mjs')], {
        encoding: 'utf8',
      });
      assert.equal(result.status, claimLines.length ? 1 : 0, result.stdout + result.stderr);
      assert.deepEqual(
        result.stdout
          .split('\n')
          .filter(Boolean)
          .map((line) => Number(line.split(':')[1])),
        claimLines,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
}
