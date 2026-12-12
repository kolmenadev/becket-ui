import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { becketPreset } from '../dist/preset.js';

// Not in scale.test.mjs: check-tokens.mjs imports that file before dist/ exists, and on Node 22.12
// its tests register on import too.
test("index.css declares no color, spacing or size key that Becket's preset doesn't define", () => {
  // style-check keep: read once per fixture in the loop below; inlined, the tree is walked for each.
  const defined = new Set(
    [
      ['colors', becketPreset.theme.extend.tokens.colors],
      ['colors', becketPreset.theme.extend.semanticTokens.colors],
      ['spacing', becketPreset.theme.extend.tokens.spacing],
      ['sizes', becketPreset.theme.extend.tokens.sizes],
    ].flatMap(function leaves([path, node]) {
      // Panda names a variable by its token path, with camelCase keys in kebab case.
      if ('value' in node) return [`--beckui--${path}`];
      return Object.entries(node).flatMap(([key, child]) =>
        leaves([`${path}-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`, child]),
      );
    }),
  );
  for (const [css, expected] of [
    [readFileSync(new URL('../index.css', import.meta.url), 'utf8'), []],
    [':where(:root, :host) { --beckui--spacing-7: 1.75rem; }', ['--beckui--spacing-7']],
  ]) {
    assert.deepEqual(
      [...new Set(css.match(/--beckui--(colors|spacing|sizes)-[\w-]+(?=:)/g))]
        // Panda core emits the breakpoints as sizes for its container queries.
        .filter((name) => !defined.has(name) && !name.startsWith('--beckui--sizes-breakpoint-')),
      expected,
    );
  }
});

// Panda passes a token key it doesn't know through as written, and the browser drops the
// declaration without a word. These are keys Panda's own preset defined (MAV-123) that aren't CSS.
test('no declaration in index.css takes a bare token word that is not CSS', () => {
  for (const [css, expected] of [
    [readFileSync(new URL('../index.css', import.meta.url), 'utf8'), []],
    [
      '.a { width: full; color: current; transition-duration: fast; cursor: default; color: currentColor; }',
      ['width: full', 'color: current', 'transition-duration: fast'],
    ],
  ]) {
    assert.deepEqual(
      [
        ...css.matchAll(
          /([\w-]+):\s*(full|min|max|fit|current|fastest|faster|fast|slow|slower|slowest|in|out|in-out|inner|xs|sm|md|lg|xl|2xl)\s*(?=[;}])/g,
        ),
      ].map(([, property, value]) => `${property}: ${value}`),
      expected,
    );
  }
});
