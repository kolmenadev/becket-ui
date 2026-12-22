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

// The input's own size variant sets `padding-inline`, and a rule outside that variant loses to it,
// so a long value ran under the toggle (MAV-470).
test('each input size reserves the field padding plus the toggle at the end', () => {
  for (const size of ['sm', 'md', 'lg'])
    assert.match(
      css,
      new RegExp(
        `\\.beckui--textField--size_${size}\\[role=combobox\\] \\{\\s*padding-inline-end: calc\\(var\\(--beckui-field-px-${size}\\) \\+ var\\(--beckui--spacing-8\\)\\);`,
      ),
    );
});
