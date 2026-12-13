import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const fibonacci = ['0', '1', '2', '3', '5', '8', '13', '21', '34', '55'];

// Recipes stay on Becket's scales (see "Sizing and spacing" in .cursor-config/becket.mdc).
// An off-scale key such as sizes-10 or spacing-6 compiles silently once a preset declares it;
// this reads the built recipe CSS and finds them and raw lengths. It's
// exported because scripts/check-tokens.mjs runs the same checks at the end of every build.
export function findScaleProblems(css) {
  // The first `@layer recipes {` is the layer-order statement at the top of the file; the last
  // one opens the recipe rules, and `@layer recipes.slots` follows it before the utilities.
  // style-check keep: each index is checked for -1 before the slice reads it; a missing marker
  // would otherwise slice to an empty or cut-short string, and every check below would pass.
  const recipesStart = css.lastIndexOf('@layer recipes {');
  // style-check keep: as above.
  const utilitiesStart = css.indexOf('@layer utilities {');
  if (recipesStart === -1 || utilitiesStart <= recipesStart) {
    throw new Error(
      'index.css has no recipes layer before the utilities layer, so the scale checks cannot run.',
    );
  }
  const recipes = css.slice(recipesStart, utilitiesStart);
  // One variable per scale is enough to resize Becket: spacing, text spacing and type.
  const root = Object.fromEntries(
    [
      ...css.slice(css.indexOf(':where(:root, :host)')).matchAll(/(--beckui--[\w-]+):\s*([^;}]+)/g),
    ].map(([, name, value]) => [name, value.trim()]),
  );
  // style-check keep: built once; inlined into the filter, the sets would be rebuilt for every match.
  const allowed = {
    // Fibonacci steps, semantic gaps, and em-based steps (text-1 to text-13) inside running text.
    spacing: new Set([
      ...fibonacci,
      ...['xs', 'sm', 'md', 'lg', 'xl', '2xl'],
      ...fibonacci.slice(1, 7).map((step) => `text-${step}`),
    ]),
    // Fibonacci steps, named widths for panels and containers, and the intrinsic keywords.
    sizes: new Set([
      ...fibonacci,
      ...['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl', '7xl', '8xl'],
      ...['prose', 'full', 'min', 'max', 'fit', 'field'],
    ]),
  };
  // style-check keep: built once; inlined into the filter, the set would be rebuilt for every name.
  const defined = new Set([...css.matchAll(/(--beckui--[\w-]+):/g)].map(([, name]) => name));
  // The CSS properties Becket's utility classes set: the style props whose values
  // preset/style-values.ts lists (plus Grid's templates and Text's truncate), and the css() calls in
  // components and stories. The lists hold values, not properties, so the properties are named here.
  // style-check keep: built once; inlined into the filter, the set would be rebuilt for every rule.
  const utilityProperties = new Set([
    ...['display', 'gap', 'row-gap', 'column-gap', 'order', 'font-size', 'color'],
    ...['flex-direction', 'flex-wrap', 'flex-grow', 'flex-shrink', 'flex-basis'],
    ...['align-items', 'justify-content', 'justify-items', 'grid-template-columns', 'grid-column'],
    ...['overflow', 'text-overflow', 'white-space'],
    ...['border', 'border-width', 'border-style', 'border-color', 'border-radius'],
    ...['background', 'background-image', 'background-origin', 'background-clip'],
    ...['-webkit-background-clip', 'width', 'min-width', 'max-width', 'height', 'padding'],
  ]);
  return {
    offScaleKeys: [
      ...new Set(
        // A fallback (`, 0`) or a space may follow the name.
        [...recipes.matchAll(/var\(--beckui--(spacing|sizes)-([\w-]+)\s*[,)]/g)]
          .filter(([, scale, key]) => !allowed[scale].has(key))
          .map(([, scale, key]) => `var(--beckui--${scale}-${key})`),
      ),
    ],
    missingTokens: [
      ...new Set(
        [...recipes.matchAll(/var\((--beckui--[\w-]+)\s*[,)]/g)]
          .map(([, name]) => name)
          .filter((name) => !defined.has(name)),
      ),
    ],
    // A utility class can exist and still render nothing when the variable it reads is gone:
    // gap_4 and gap_6 read spacing variables that only Panda's preset declared (MAV-123).
    // A var() with a fallback still renders, so only bare ones count.
    undeclaredInUtilities: [
      ...new Set(
        [...css.slice(utilitiesStart).matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(
          ([, selector, declarations]) =>
            [...declarations.matchAll(/var\((--beckui--[\w-]+)\s*\)/g)]
              .filter(([, name]) => !defined.has(name))
              .map(([, name]) => `${selector.trim()}: ${name}`),
        ),
      ),
    ],
    // Panda's extractor reads JSX props that share a CSS property's name as style props, so
    // Pagination's `page` and SimpleGrid's `columns` once shipped as utilities (MAV-177).
    strayUtilities: [
      ...new Set(
        [...css.slice(utilitiesStart).matchAll(/([^{}]+)\{([^{}]*)\}/g)]
          .filter(([, selector]) => selector.includes('beckui--'))
          .flatMap(([, selector, declarations]) =>
            [...declarations.matchAll(/(?:^|;)\s*([\w-]+)\s*:/g)]
              .map(([, property]) => property)
              .filter((property) => !property.startsWith('--') && !utilityProperties.has(property))
              .map((property) => `${property} (${selector.trim()})`),
          ),
      ),
    ],
    rawLengths: [
      ...new Set(
        [...recipes.matchAll(/([\w-]+):\s*([^;{}]+);/g)]
          .map(([, property, value]) => [property, value.trim()])
          // Borders, rings and shadows are hairlines, not layout. 1px also clips visually hidden text.
          .filter(([property]) => !/^(border|outline|box-shadow|text-decoration|--)/.test(property))
          // WCAG 2.5.8 minimum target size for icon-only buttons.
          .filter(
            ([property, value]) => !/^min-(width|height): 24px$/.test(`${property}: ${value}`),
          )
          // Only a whole 1px, -1px or +1px is a hairline; 21px, 0.1px, +5px, 1e2px or 1e+1px is a
          // raw length. Each dimension is matched whole first, so the exemption can't eat the
          // `1px` at the end of `1e+1px`.
          .filter(([, value]) =>
            [...value.matchAll(/(?<![\w.])[-+]?\d*\.?\d+(e[-+]?\d+)?(r?em|px)\b/gi)].some(
              ([dimension]) => !/^[-+]?1px$/i.test(dimension),
            ),
          )
          .map(([property, value]) => `${property}: ${value}`),
      ),
    ],
    unlinkedSpacing: [
      ...['spacing', 'sizes'].flatMap((scale) =>
        fibonacci
          .slice(1)
          .filter((step) => scale === 'sizes' || step !== '55')
          .map((step) => [
            `--beckui--${scale}-${step}`,
            `calc(var(--beckui--spacing-unit) * ${step})`,
          ]),
      ),
      ...fibonacci
        .slice(1, 7)
        .map((step) => [
          `--beckui--spacing-text-${step}`,
          `calc(var(--beckui--spacing-text-unit) * ${step})`,
        ]),
    ]
      .filter(([name, expected]) => root[name] !== expected)
      .map(([name]) => `${name}: ${root[name]}`),
    unlinkedTypeScale: ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl']
      .map((step) => `--beckui--font-sizes-${step}`)
      .filter(
        (name) => !/^calc\(var\(--beckui--font-sizes-base\) \* [\d.]+\)$/.test(root[name] ?? ''),
      )
      .map((name) => `${name}: ${root[name]}`),
    // Radii are in rem so they follow the text size.
    nonRemRadii: ['sm', 'md', 'lg', 'xl']
      .map((step) => `--beckui--radii-${step}`)
      .filter((name) => !/^[\d.]+rem$/.test(root[name] ?? ''))
      .map((name) => `${name}: ${root[name]}`),
  };
}

// On Node 22.18+ the tests register only when node --test runs this file, not when
// check-tokens.mjs imports it. Node 22.12 to 22.17 have no import.meta.main: `!== false` keeps
// the tests running there, at the cost of them also registering on import.
if (import.meta.main !== false) {
  const problems = findScaleProblems(
    readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'index.css'), 'utf8'),
  );

  test('recipes only use Fibonacci, semantic or named layout keys for spacing and sizes', () => {
    assert.deepEqual(problems.offScaleKeys, []);
  });

  test('every token a recipe references exists', () => {
    assert.deepEqual(problems.missingTokens, []);
  });

  test('recipes use tokens or ratios instead of raw rem, em and px lengths', () => {
    assert.deepEqual(problems.rawLengths, []);
  });

  test('Fibonacci spacing and sizes derive from --beckui--spacing-unit', () => {
    assert.deepEqual(problems.unlinkedSpacing, []);
  });

  test('the type scale derives from --beckui--font-sizes-base', () => {
    assert.deepEqual(problems.unlinkedTypeScale, []);
  });

  test('radii are in rem so they follow the text size', () => {
    assert.deepEqual(problems.nonRemRadii, []);
  });

  test('recipe checks read fallbacks and spaces in var(), and only whole 1px hairlines pass', () => {
    const fixture = findScaleProblems(`:root { --beckui--spacing-6: 0; --beckui--sizes-10: 0; }
@layer recipes {
  .fixture {
    padding: var(--beckui--spacing-6, 0);
    margin: var(--beckui--sizes-10 );
    color: var(--beckui--nope, red);
    width: 21px;
    height: 11px;
    top: 0.1px;
    left: 1px;
    right: calc(100% - -1px);
    bottom: +1px;
    padding-top: +5px;
    max-width: 1e2px;
    min-width: 1e+1px;
    max-height: 1e-1px;
  }
}
@layer utilities {}`);
    assert.deepEqual(fixture.offScaleKeys, ['var(--beckui--spacing-6)', 'var(--beckui--sizes-10)']);
    assert.deepEqual(fixture.missingTokens, ['--beckui--nope']);
    assert.deepEqual(fixture.rawLengths, [
      'width: 21px',
      'height: 11px',
      'top: 0.1px',
      'padding-top: +5px',
      'max-width: 1e2px',
      'min-width: 1e+1px',
      'max-height: 1e-1px',
    ]);
  });

  test('every variable a utility class reads is declared', () => {
    assert.deepEqual(problems.undeclaredInUtilities, []);
  });

  test('utility classes only set the properties Becket styles with', () => {
    assert.deepEqual(problems.strayUtilities, []);
  });

  test('the utility check names a property a component prop leaked into the CSS', () => {
    assert.deepEqual(
      findScaleProblems(`@layer recipes {}
@layer utilities {
  .beckui--gap_sm { gap: var(--beckui--spacing-sm); }
  .beckui--page_5 { page: 5 }
  @media screen and (min-width: 48rem) {
    .md\\:beckui--columns_2 { --beckui-x: 1; columns: 2; }
  }
}`).strayUtilities,
      ['page (.beckui--page_5)', 'columns (.md\\:beckui--columns_2)'],
    );
  });

  test('the utility check names the class whose bare variable is missing', () => {
    assert.deepEqual(
      findScaleProblems(`:root { --beckui--spacing-sm: 1rem; }
@layer recipes {}
@layer utilities {
  .beckui--gap_sm { gap: var(--beckui--spacing-sm); }
  .beckui--gap_4 { gap: var(--beckui--spacing-4); }
  @media screen and (min-width: 48rem) {
    .md\\:beckui--gap_4 { gap: var(--beckui--spacing-4 ); }
  }
  .beckui--with-fallback { gap: var(--beckui--spacing-6, 0); }
}`).undeclaredInUtilities,
      ['.beckui--gap_4: --beckui--spacing-4', '.md\\:beckui--gap_4: --beckui--spacing-4'],
    );
  });

  test('recipe checks refuse CSS without both layer markers instead of passing on nothing', () => {
    const rule = '.fixture { width: 21px; }';
    for (const css of [
      `${rule}\n@layer utilities {}`,
      `@layer recipes { ${rule} }`,
      `@layer utilities {}\n@layer recipes { ${rule} }`,
    ]) {
      assert.throws(() => findScaleProblems(css), /no recipes layer before the utilities layer/);
    }
  });
}
