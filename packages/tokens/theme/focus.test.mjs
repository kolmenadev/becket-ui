import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

// Forced colors (Windows contrast themes) drop every box-shadow, and Becket draws focus rings with
// one. A focus rule keeps a visible indicator there only if it also sets a real outline, which the
// system repaints in its own color. Reads the built CSS, so shared styles spread into recipes count.
const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'index.css'), 'utf8');

test('every recipe focus rule that draws a ring also sets an outline forced colors can paint', () => {
  assert.deepEqual(
    [
      ...css
        .slice(css.indexOf('@layer recipes'), css.indexOf('@layer utilities'))
        .matchAll(/([^{}]+)\{([^{}]*)\}/g),
    ]
      // A `:not(:focus-visible)` rule styles the resting state (the neutral Button ring), not focus.
      .filter(([, selector]) => /:focus/.test(selector.replace(/:not\([^)]*\)/g, '')))
      .filter(([, , declarations]) => /box-shadow:|outline:/.test(declarations))
      // `outline: 'none'` in a recipe compiles to the `borders.none` token.
      .filter(([, , declarations]) =>
        /^(none|var\(--beckui--borders-none\))?$/.test(
          declarations.match(/outline:\s*([^;]+);/)?.[1].trim() ?? '',
        ),
      )
      .map(([, selector]) => selector.trim()),
    [],
  );
});

test('the base layer gives :focus-visible an outline in forced colors', () => {
  assert.match(
    css,
    /@media \(forced-colors: active\) \{\s*:focus-visible \{\s*outline: 2px solid Highlight;/,
  );
});

test('no focus rule fades its ring with color-mix, and every ring is the focusRing token', () => {
  const focusRules = [
    ...css
      .slice(css.indexOf('@layer recipes'), css.indexOf('@layer utilities'))
      .matchAll(/([^{}]+)\{([^{}]*)\}/g),
  ].filter(([, selector]) => /:focus-visible/.test(selector));
  assert.ok(focusRules.length > 0);
  for (const [, selector, declarations] of focusRules) {
    assert.doesNotMatch(declarations, /color-mix\(/, selector.trim());
    for (const [, color] of declarations.matchAll(
      /(?:border|outline)(?:-[\w-]+)?-color:\s*([^;]+);/g,
    )) {
      assert.ok(
        /focus-ring|transparent|danger|highlight/i.test(color),
        `${selector.trim()} paints its focus ring ${color}`,
      );
    }
  }
  assert.match(
    css,
    /--beckui--shadows-outline: 0 0 0 2px var\(--beckui--colors-background\), 0 0 0 4px var\(--beckui--colors-focus-ring\);/,
  );
});

test('the controlStyles source has no alpha ring', () => {
  const source = readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), '..', 'recipes', 'controlStyles.ts'),
    'utf8',
  );
  assert.doesNotMatch(source, /color-mix\(/);
  assert.match(source, /borderColor: 'focusRing'/);
});

test('the checked check mark, dot and thumb are not a literal white', () => {
  for (const file of ['checkbox.recipe.ts', 'radio.recipe.ts', 'switch.recipe.ts']) {
    assert.doesNotMatch(
      readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'recipes', file), 'utf8')
        // The idle fills in light are the only white left.
        .replaceAll("backgroundColor: 'white',", ''),
      /stroke='white'|\{colors\.white\}|bg: 'white'/,
      file,
    );
  }
});
