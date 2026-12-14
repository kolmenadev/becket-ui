import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

// Becket draws focus with a native outline in `focusRing`: forced colors keep and repaint it, and its
// gap shows whatever the control sits on. Reads the built CSS, so shared styles spread into recipes count.
const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'index.css'), 'utf8');
const recipeRules = [
  ...css
    .slice(css.indexOf('@layer recipes'), css.indexOf('@layer utilities'))
    .matchAll(/([^{}]+)\{([^{}]*)\}/g),
];

test('no recipe draws focus with the shadows.outline box-shadow or a transparent outline', () => {
  assert.deepEqual(
    recipeRules
      .filter(([, , declarations]) =>
        /--beckui--shadows-outline\)|outline:[^;]*transparent/.test(declarations),
      )
      .map(([, selector]) => selector.trim()),
    [],
  );
});

test('a focusRing outline has no width at rest, so forced colors paint none', () => {
  assert.deepEqual(
    recipeRules
      .filter(
        ([, selector, declarations]) =>
          /outline-color: var\(--beckui--colors-focus-ring\)/.test(declarations) &&
          !/focus|aria-selected/.test(selector),
      )
      .filter(([, , declarations]) => !/outline-width: 0;/.test(declarations))
      .map(([, selector]) => selector.trim()),
    [],
  );
});

test('every focus-visible rule that widens the outline gives it the 2px gap', () => {
  const widening = recipeRules.filter(
    ([, selector, declarations]) =>
      /:focus-visible/.test(selector) && /outline-width: 2px;/.test(declarations),
  );
  assert.ok(widening.length >= 18, `${widening.length} focus rules widen the outline`);
  for (const [, selector, declarations] of widening) {
    // The tab's gap is inside it: the scrolling tab list clips anything outside a tab, so the ring
    // sits its own 2px plus the 2px gap in from the edge.
    assert.match(
      declarations,
      /^\.beckui--tabs__tab:/.test(selector.trim()) ? /outline-offset: -4px;/ : /outline-offset: 2px;/,
      selector.trim(),
    );
  }
});

test('the base layer gives :focus-visible an outline in forced colors', () => {
  assert.match(
    css,
    /@media \(forced-colors: active\) \{\s*:focus-visible \{\s*outline: 2px solid Highlight;/,
  );
});

test('no focus rule fades its ring with color-mix, and every ring is the focusRing token', () => {
  const focusRules = recipeRules.filter(([, selector]) => /:focus-visible/.test(selector));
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
