// The config globs are matched by the checker's own matcher, because path.matchesGlob is experimental on
// Node 22.12, the floor (MAV-17). It has to agree with path.matchesGlob on every pattern a config can use.
import assert from 'node:assert/strict';
import { it } from 'node:test';

import { matchesGlob } from '../../../../packages/cli/src/engine.mjs';

it('matches the globs a config can use', () => {
  for (const [glob, file, expected] of [
    ['apps/next-example/**', 'apps/next-example/a/b.tsx', true],
    ['apps/next-example/**', 'apps/other/b.tsx', false],
    ['**/*.examples.tsx', 'Button.examples.tsx', true],
    ['**/*.examples.tsx', 'x/y/Button.examples.tsx', true],
    ['packages/react/src/components/**/*.tsx', 'packages/react/src/components/a/B.tsx', true],
    ['src/*.{ts,tsx}', 'src/App.tsx', true],
    ['src/*.{ts,tsx}', 'src/App.js', false],
    ['src/*.{ts,tsx}', 'src/a/App.ts', false],
    ['file?.mjs', 'file1.mjs', true],
    ['file?.mjs', 'file12.mjs', false],
    ['file?.mjs', 'file.mjs', false],
    ['a/[ab]c.js', 'a/ac.js', true],
    ['a/[ab]c.js', 'a/cc.js', false],
    ['a/[!ab]c.js', 'a/cc.js', true],
    ['a/[!ab]c.js', 'a/ac.js', false],
    ['a.b', 'axb', false],
  ])
    assert.equal(matchesGlob(file, glob), expected, `${glob} on ${file}`);
});
