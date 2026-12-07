import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

// The script finds the repo from its own location, so the fixture repo gets a copy of it.
function check(publishConfigs) {
  const folder = mkdtempSync(join(tmpdir(), 'becket-publish-fixture-'));
  try {
    mkdirSync(join(folder, 'scripts'));
    copyFileSync(join(dirname(fileURLToPath(import.meta.url)), 'check-publishable.mjs'), join(folder, 'scripts', 'check-publishable.mjs'));
    writeFileSync(join(folder, 'package.json'), JSON.stringify({ private: true }));
    for (const [name, publishConfig] of Object.entries(publishConfigs)) {
      mkdirSync(join(folder, 'packages', name), { recursive: true });
      writeFileSync(
        join(folder, 'packages', name, 'package.json'),
        JSON.stringify({ name: `@becket-ui/${name}`, files: ['dist'], publishConfig }),
      );
    }
    return spawnSync(process.execPath, [join(folder, 'scripts', 'check-publishable.mjs')], { encoding: 'utf8' });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

test('passes when every publishable package declares provenance', () => {
  const declared = { access: 'public', provenance: true };
  assert.equal(check({ react: declared, tokens: declared, mcp: declared }).status, 0);
});

test('fails naming the package that does not declare provenance', () => {
  const declared = { access: 'public', provenance: true };
  const result = check({ react: declared, tokens: { access: 'public' }, mcp: declared });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /tokens \(@becket-ui\/tokens\): publishConfig\.provenance must be true/);
});

test('fails when provenance is switched off rather than missing', () => {
  const declared = { access: 'public', provenance: true };
  const result = check({ react: declared, tokens: declared, mcp: { access: 'public', provenance: false } });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /mcp \(@becket-ui\/mcp\): publishConfig\.provenance must be true/);
});
