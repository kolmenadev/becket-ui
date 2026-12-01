import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'index.css'), 'utf8');

// The selector sits alone on its line, so a `[data-theme='light'] .beckui--…` rule never matches.
function declarations(selector) {
  const start = css.indexOf(`\n  ${selector} {\n`);
  assert.ok(start >= 0, `index.css has no ${selector} block`);
  return Object.fromEntries(
    [
      ...css.slice(start, css.indexOf('\n  }', start)).matchAll(/(--beckui--[\w-]+):\s*([^;]+);/g),
    ].map(([, name, value]) => [name, value.trim()]),
  );
}

// style-check keep: read on every pass of the loop below; inlined, the block would be parsed once per property.
const base = declarations(':where(:root, :host)');
const light = declarations("[data-theme='light']");
const dark = declarations("[data-theme='dark']");

test('every property the light block sets is also set in the dark block, to its base value', () => {
  assert.ok(Object.keys(light).length > 0, 'the light block declares nothing');
  for (const name of Object.keys(light)) {
    assert.equal(dark[name], base[name], `${name} in [data-theme='dark']`);
  }
});

test('the dark block sets nothing the light block does not', () => {
  assert.deepEqual(Object.keys(dark).toSorted(), Object.keys(light).toSorted());
});
