import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = join(dirname(fileURLToPath(import.meta.url)), 'check-example-themes.mjs');

test('passes for the example theme and the config in THEMING.md as they are', () => {
  assert.equal(spawnSync(process.execPath, [script], { encoding: 'utf8' }).status, 0);
});

test('fails naming the pair when a primary is too dark for the dark canvas', () => {
  const folder = mkdtempSync(join(tmpdir(), 'becket-theme-fixture-'));
  try {
    writeFileSync(join(folder, 'theme.mjs'), "export const theme = { colors: { primary: '#0a3d91' } };\n");
    const result = spawnSync(process.execPath, [script, join(folder, 'theme.mjs')], { encoding: 'utf8' });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /dark link\/background .* needs 4\.5:1/);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
