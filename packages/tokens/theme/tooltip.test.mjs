import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

// WCAG 1.4.13 hoverable: a tip with pointer-events: none can't be reached by a magnifier user.
test('the tooltip recipe takes pointer events', () => {
  assert.doesNotMatch(
    readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), '..', 'recipes', 'tooltip.recipe.ts'),
      'utf8',
    ),
    /pointerEvents:\s*['"]none['"]/,
  );
});

// The tip is a popover: the UA hides it with `display: none` until it opens and stacks it in the
// top layer, so a `display` in the recipe would show a closed tip, and a position or z-index is moot.
test('the tooltip recipe leaves display, position and stacking to the popover', () => {
  // style-check keep: checked for at least one rule, then each rule is checked.
  const rules = [
    ...readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), '..', 'index.css'),
      'utf8',
    ).matchAll(/\.beckui--tooltip[^{]*\{([^}]*)\}/g),
  ].map(([, body]) => body);
  assert.ok(rules.length > 0);
  for (const body of rules) assert.doesNotMatch(body, /(?:^|\s)(?:display|position|z-index):/);
});
