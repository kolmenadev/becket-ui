import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// Its own file because scale.test.mjs also runs inside check-tokens.mjs on a copy of the package
// that has no panda.config.ts.
test('staticCss builds every value list from preset/style-values.ts', () => {
  const config = readFileSync(new URL('../panda.config.ts', import.meta.url), 'utf8');
  // Two or more quoted values in a row are a literal list. truncate's lone 'true' is a switch,
  // and ['base', ...breakpoints] spreads a list from the theme.
  assert.deepEqual(
    config.slice(config.indexOf('staticCss:')).match(/\[\s*'[^']*'(\s*,\s*'[^']*')+\s*,?\s*\]/g),
    null,
  );
});
