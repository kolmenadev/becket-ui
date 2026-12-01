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
