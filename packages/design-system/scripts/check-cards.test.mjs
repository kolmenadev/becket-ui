import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';

import { checkCards } from './check-cards.mjs';

// The shape to-type-layout.mjs writes as sync-draft.json, which MAV-237 commits as sync-state.json.
const state = { version: '0.11.0', sha: 'a'.repeat(40), bundleSha256: 'b'.repeat(64), components: ['Button', 'Dialog'], cards: ['Button', 'Dialog'] };

describe('checkCards', () => {
  it('passes when cards list every component', () => {
    assert.deepEqual(checkCards({ components: ['Button', 'Dialog'], state }), []);
  });

  it('fails a component in neither cards nor skipped, naming it', () => {
    assert.deepEqual(
      checkCards({ components: ['Button', 'Dialog', 'Widget'], state }).map((line) => line.split(':')[0]),
      ['Widget has no Claude Design card'],
    );
  });

  it('accepts a skipped component with a reason and fails one without', () => {
    assert.deepEqual(checkCards({ components: ['Button', 'Widget'], state: { ...state, skipped: [{ name: 'Widget', reason: 'pending re-sync' }] } }), []);
    assert.deepEqual(checkCards({ components: ['Button', 'Widget'], state: { ...state, skipped: [{ name: 'Widget', reason: '' }] } }), [
      'Widget is under `skipped` in .design-sync/sync-state.json with no reason',
    ]);
  });
});

describe('check-cards CLI', () => {
  const roots = [];
  after(() => Promise.all(roots.map((root) => rm(root, { recursive: true, force: true }))));

  async function runIn({ components, syncState }) {
    const root = await mkdtemp(join(tmpdir(), 'check-cards-'));
    roots.push(root);
    await mkdir(join(root, 'packages', 'react', 'src', 'components'), { recursive: true });
    await mkdir(join(root, '.design-sync'));
    for (const file of components) {
      await mkdir(dirname(join(root, 'packages', 'react', 'src', 'components', file)), { recursive: true });
      await writeFile(join(root, 'packages', 'react', 'src', 'components', file), '');
    }
    if (syncState !== undefined) await writeFile(join(root, '.design-sync', 'sync-state.json'), syncState);
    return spawnSync('node', [join(import.meta.dirname, 'check-cards.mjs'), '--root', root], { encoding: 'utf8' });
  }

  it('exits 0 when every component has a card, ignoring tests, stories and Glyphs.tsx', async () => {
    const result = await runIn({
      components: ['Button.tsx', 'Button.test.tsx', 'Button.stories.tsx', 'Dialog.tsx', 'Glyphs.tsx'],
      syncState: JSON.stringify(state),
    });
    assert.equal(result.status, 0, result.stderr);
  });

  it('exits 1 and names a component without a card', async () => {
    const result = await runIn({ components: ['Button.tsx', 'Dialog.tsx', 'Widget.tsx'], syncState: JSON.stringify(state) });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /^Widget has no Claude Design card/m);
  });

  it('reads a component in its own folder, and ignores a folder without a same-name file', async () => {
    const result = await runIn({
      components: ['Button.tsx', 'Dialog.tsx', 'Widget/Widget.tsx', 'Widget/logo.svg', 'assets/logo.svg', 'assets/icons.tsx'],
      syncState: JSON.stringify(state),
    });
    assert.equal(result.status, 1);
    // The exact list: a check that counted `assets` would add it, and one that walked folders
    // recursively would add `icons`.
    assert.deepEqual(result.stderr.match(/^\S+(?= has no Claude Design card)/gm), ['Widget']);
  });

  it('exits 2 with no state file, invalid JSON, a state without version, sha or cards, or a malformed skipped entry', async () => {
    // JSON.stringify leaves out an undefined key, so the third to fifth states each lack one key.
    for (const syncState of [
      undefined,
      '{ nope',
      JSON.stringify({ ...state, cards: undefined }),
      JSON.stringify({ ...state, version: undefined }),
      JSON.stringify({ ...state, sha: undefined }),
      JSON.stringify({ ...state, skipped: [null] }),
      JSON.stringify({ ...state, skipped: [{ name: 'Widget', reason: 1 }] }),
    ])
      assert.equal((await runIn({ components: ['Button.tsx'], syncState })).status, 2, String(syncState));
  });
});
