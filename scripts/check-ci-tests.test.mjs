import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { findMissingTests } from './check-ci-tests.mjs';

const script = fileURLToPath(new URL('check-ci-tests.mjs', import.meta.url));

function withRepo({ scripts, steps }, check) {
  // macOS links its temp folder, and a script run through a link doesn't know it is the main module.
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'becket-ci-tests-')));
  try {
    mkdirSync(join(root, '.github/workflows'), { recursive: true });
    mkdirSync(join(root, 'scripts'));
    writeFileSync(
      join(root, 'package.json'),
      JSON.stringify({ scripts: Object.fromEntries(scripts.map((name) => [name, 'node --test'])) }),
    );
    writeFileSync(join(root, '.github/workflows/ci.yml'), steps.join('\n'));
    return check(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test('every root test script runs in a workflow of this repo', () => {
  const { status, stderr } = spawnSync(process.execPath, [script], { encoding: 'utf8' });
  assert.equal(status, 0, stderr);
});

test('a script with no step fails the command, which names it and only it', () => {
  withRepo(
    { scripts: ['build', 'test:a', 'test:b'], steps: ['      - run: pnpm test:a'] },
    (root) => {
      cpSync(script, join(root, 'scripts/check-ci-tests.mjs'));
      const { status, stderr } = spawnSync(
        process.execPath,
        [join(root, 'scripts/check-ci-tests.mjs')],
        { encoding: 'utf8' },
      );
      assert.equal(status, 1);
      assert.deepEqual(stderr.match(/^- .+$/gm), ['- test:b']);
    },
  );
});

for (const [name, steps, missing] of [
  ['`pnpm run` counts', ['      - run: pnpm run test:a'], []],
  ['`pnpm -w` counts', ['      - run: pnpm -w test:a'], []],
  ['a filtered package does not', ['      - run: pnpm -F @becket-ui/cli test:a'], ['test:a']],
  ['a step in a multi-line run counts', ['        run: |', '          pnpm test:a && echo ok'], []],
  ['a commented-out step does not', ['      # - run: pnpm test:a'], ['test:a']],
  [
    "a step's name does not",
    ['      - name: Run pnpm test:a', '        run: pnpm lint', '        name: pnpm test:a'],
    ['test:a'],
  ],
  ['a comment after a step does not', ['      - run: pnpm lint # pnpm test:a'], ['test:a']],
  [
    'a longer script name does not',
    ['      - run: pnpm test:a-b', '      - run: pnpm test:a:b'],
    ['test:a'],
  ],
]) {
  test(name, () => {
    assert.deepEqual(
      withRepo({ scripts: ['test:a'], steps }, (root) => findMissingTests(root, {})),
      missing,
    );
  });
}

test('a dot in a script name matches only a dot', () => {
  withRepo(
    { scripts: ['test:a.json', 'test:b.json'], steps: ['pnpm test:a-json', 'pnpm test:b.json'] },
    (root) => assert.deepEqual(findMissingTests(root, {}), ['test:a.json']),
  );
});

test('a .yaml workflow counts', () => {
  withRepo({ scripts: ['test:a'], steps: [] }, (root) => {
    writeFileSync(join(root, '.github/workflows/more.yaml'), '      - run: pnpm test:a');
    assert.deepEqual(findMissingTests(root, {}), []);
  });
});

test('an exemption needs a reason', () => {
  withRepo({ scripts: ['test:a', 'test:b'], steps: [] }, (root) =>
    assert.deepEqual(findMissingTests(root, { 'test:a': 'Needs a Mac.', 'test:b': '' }), [
      'test:b',
    ]),
  );
});
