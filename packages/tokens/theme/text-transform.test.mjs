import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

// No CSS text-transform on user text (building-with-becket.md): CSS uppercasing gets Turkish i and
// German ß wrong, so text shows in the case it's written in. `none` is allowed, because Tooltip sets
// it to undo the case it would inherit from around its trigger.
test('no recipe transforms the case of its text', () => {
  // style-check keep: listed once before the loop; inlined, each pass would resolve it again.
  const recipes = join(dirname(fileURLToPath(import.meta.url)), '..', 'recipes');
  for (const file of readdirSync(recipes)) {
    assert.doesNotMatch(
      readFileSync(join(recipes, file), 'utf8'),
      /(?:textTransform|['"]text-transform['"])\s*:\s*['"`](?!none['"`])/,
      `${file} sets text-transform`,
    );
  }
});
