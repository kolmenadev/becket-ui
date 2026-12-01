import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

// jsdom applies no CSS, so these read the built stylesheet.
const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'index.css'), 'utf8');

test('a hovered option repaints its description like the active one', () => {
  assert.match(
    css,
    /\[role=option\]:hover \.beckui--combobox__optionDescription \{\s*color: inherit;/,
  );
});

test('the active option has a focus-ring outline that a hovered option lacks', () => {
  assert.match(
    css,
    /\.beckui--combobox__option:is\(\[aria-selected=true\], \[data-selected\]\) \{[^}]*outline-style: solid;\s*outline-color: var\(--beckui--colors-focus-ring\);/,
  );
  for (const [, declarations] of css.matchAll(
    /\.beckui--combobox__option:is\(:hover, \[data-hover\]\)[^{]*\{([^}]*)\}/g,
  ))
    assert.doesNotMatch(declarations, /outline/);
});
