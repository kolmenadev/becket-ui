import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

// jsdom applies no CSS, so this reads the built stylesheet.
test('a hovered option repaints its description like the active one', () => {
  assert.match(
    readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'index.css'), 'utf8'),
    /\[role=option\]:hover \.beckui--combobox__optionDescription \{\s*color: inherit;/,
  );
});
