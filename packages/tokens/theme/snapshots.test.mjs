// A token value or a recipe style changes the compiled CSS but not a class name, so DOM snapshots can't see it
// (MAV-75). One snapshot per theme block and per recipe makes each visual-language change a small, reviewable diff.
// After an intended change, rewrite them: UPDATE_SNAPSHOTS=1 pnpm test:token-snapshots
import assert from 'node:assert/strict';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const snapshots = join(dirname(fileURLToPath(import.meta.url)), '__snapshots__');
// Comments are dropped so a reworded comment is not a visual change.
const css = readFileSync(join(snapshots, '..', '..', 'index.css'), 'utf8').replace(
  /\/\*[\s\S]*?\*\//g,
  '',
);

// The `head { body }` rules of a stylesheet, in order. Layers, media, supports and container blocks only group rules, so the
// path says which ones a rule sits in. A `;` ends a statement such as `@layer a, b;`, so it is not part of the next head.
function rules(text, path = []) {
  const found = [];
  let depth = 0;
  let start = 0;
  let head = '';
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '{' && depth++ === 0) {
      head = text.slice(start, i).split(';').pop().trim();
      start = i + 1;
    } else if (text[i] === '}' && --depth === 0) {
      const body = text.slice(start, i);
      if (/^@(layer|media|supports|container)\b/.test(head)) found.push(...rules(body, [...path, head]));
      else found.push({ path, head, body });
      start = i + 1;
    }
  }
  return found;
}

// style-check keep: the recipes layer is found by its marker; a missing one would slice to nothing and every recipe would pass.
const recipesStart = css.lastIndexOf('@layer recipes {');
// style-check keep: as above.
const utilitiesStart = css.indexOf('@layer utilities {');
assert.ok(
  recipesStart !== -1 && utilitiesStart > recipesStart,
  'index.css has no recipes layer before the utilities layer',
);

const files = new Map();
for (const [file, rule] of [
  // `.beckui--button--size_md`, `.beckui--alert__root`: the recipe is the name right after the prefix. Keyframes have none.
  ...rules(css.slice(recipesStart, utilitiesStart)).map((rule) => [
    `recipes/${/\.beckui--(\w+?)(?=--|__|\W|$)/.exec(rule.head)?.[1] ?? 'keyframes'}.css`,
    rule,
  ]),
  ...rules(css)
    .filter(({ path }) => path[0] === '@layer tokens')
    .map((rule) => [`tokens/${rule.head.replace(/\W+/g, '-').replace(/^-|-$/g, '')}.css`, rule]),
]) {
  files.set(
    file,
    `${files.get(file) ?? ''}${rule.path.join(' > ')}\n${rule.head} {\n${rule.body
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => `  ${line}`)
      .join('\n')}\n}\n\n`,
  );
}

if (process.env.UPDATE_SNAPSHOTS === '1') {
  rmSync(snapshots, { recursive: true, force: true });
  for (const [file, text] of files) {
    mkdirSync(dirname(join(snapshots, file)), { recursive: true });
    writeFileSync(join(snapshots, file), text);
  }
}

test('has a snapshot for every theme block and recipe, and none for anything gone', () => {
  assert.deepEqual(
    readdirSync(snapshots, { recursive: true })
      .filter((file) => file.endsWith('.css'))
      .map((file) => file.split(sep).join('/'))
      .toSorted(),
    [...files.keys()].toSorted(),
    'Run UPDATE_SNAPSHOTS=1 pnpm test:token-snapshots and review the new or removed snapshot files.',
  );
});

// A default, because newer Node throws ERR_INVALID_ARG_TYPE, not the failed assertion, when message is undefined.
function assertSnapshot({ actual, expected, message = 'The snapshot differs.' }) {
  assert.equal(actual.replaceAll('\r\n', '\n'), expected.replaceAll('\r\n', '\n'), message);
}

test('snapshots accept CRLF but still detect CSS changes', () => {
  const actual = 'a {\n  color: red;\n}\n';
  assertSnapshot({ actual, expected: 'a {\r\n  color: red;\r\n}\r\n' });
  assert.throws(() => assertSnapshot({ actual, expected: 'a {\r\n  color: blue;\r\n}\r\n' }), {
    code: 'ERR_ASSERTION',
  });
});

for (const [file, text] of files) {
  test(`${file} is unchanged`, () => {
    assertSnapshot({
      actual: text,
      expected: readFileSync(join(snapshots, file), 'utf8'),
      message: `${file} changed. If that is intended, run UPDATE_SNAPSHOTS=1 pnpm test:token-snapshots and commit the diff.`,
    });
  });
}
