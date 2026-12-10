import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';

// MAV-212: recipes theme through the semantic tier, so a light or nested theme reaches every component
// by changing tokens alone. A primitive in a recipe is either a hard-coded dark value or a light-only
// block, and both break `[data-theme]` nesting (MAV-198).
// An entry covers one finding by file and value, so editing a recipe above it doesn't break the test.
// style-check keep: the list a contributor edits; the filter and the stale-entry check both read it.
const allowed = [
  {
    file: 'button.recipe.ts',
    value: 'neutral.900',
    reason:
      'The neutral gradient is a fixed light gray in both themes, so its label ink is fixed too.',
  },
];

test('recipe colors reference semantic tokens, not neutral, white, black or brand primitives', () => {
  // style-check keep: inlined, the recipes would be read and scanned a second time for the stale-entry check.
  const findings = readdirSync(new URL('../recipes/', import.meta.url))
    .filter((name) => name.endsWith('.ts'))
    .flatMap((file) =>
      readFileSync(new URL(`../recipes/${file}`, import.meta.url), 'utf8')
        // Comments are blanked, keeping their newlines, so a finding keeps its line and prose isn't read.
        .replace(
          /('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`)|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,
          (all, quoted) => quoted ?? all.replace(/[^\n]/g, ' '),
        )
        .split('\n')
        .flatMap((text, index, lines) =>
          [
            // Prettier moves a long value to the line after its key, so the key is read with that line.
            ...(/:\s*$/.test(text) ? `${text} ${lines[index + 1] ?? ''}` : text).matchAll(
              /\b(color|bg|background|backgroundColor|border(?:Top|Bottom|Inline|Block|Left|Right)?(?:Start|End)?(?:Color)?|outline(?:Color)?|boxShadow|fill|stroke|accentColor|caretColor|textDecorationColor)['"]?\s*:\s*(['"`])([^'"`]*)\2/g,
            ),
          ]
            // A token path (`neutral.700`, `{colors.white}`) or its CSS variable (`var(--beckui--colors-neutral-700)`).
            .filter(([, , , value]) =>
              /(?:^|[\s{(,])(?:colors\.)?(?:neutral\.\d+|white|black|brand\.\w+)(?=$|[\s}),])|--beckui--colors-(?:neutral-\d|white\b|black\b|brand-)/.test(
                value,
              ),
            )
            .map(([, property, , value]) => ({ file, line: index + 1, property, value })),
        ),
    );
  assert.deepEqual(
    findings
      .filter(
        ({ file, value }) => !allowed.some((entry) => entry.file === file && entry.value === value),
      )
      .map(({ file, line, property, value }) => `${file}:${line} ${property}: '${value}'`),
    [],
    'Use a semantic color (border, surfaceRaised, fillNeutral, textOnBrand…), or add an allowed entry with a reason.',
  );
  for (const entry of allowed) {
    assert.ok(entry.reason, `${entry.file} '${entry.value}' needs a reason`);
    assert.ok(
      findings.some(({ file, value }) => file === entry.file && value === entry.value),
      `${entry.file} '${entry.value}' is allowed but no longer used: remove the entry`,
    );
  }
});

test('no recipe rule is scoped to the light theme', () => {
  // A `[data-theme='light'] .class` rule outranks a nested `[data-theme='dark']` region's tokens, so
  // a dark panel inside a light page keeps the light colors (MAV-198). Tokens alone carry the theme.
  assert.deepEqual(
    [
      ...readFileSync(new URL('../index.css', import.meta.url), 'utf8').matchAll(
        /(?:^|[{},;])\s*(\[data-theme='light'\] \.[^{]+)\{/g,
      ),
    ].map(([, selector]) => selector.trim()),
    [],
  );
});
