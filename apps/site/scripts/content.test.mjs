import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fill, selectBlocks, selectRelease } from './content.mjs';

test('rc1 falls back to the pre-rc text, block by block', () => {
  const page =
    '<!-- block heading -->\n# Title\n<!-- block lead -->\nOld lead\n<!-- block lead rc1 -->\nNew lead\n';
  assert.deepEqual(selectBlocks(page, 'pre-rc'), [
    { key: 'heading', markdown: '# Title' },
    { key: 'lead', markdown: 'Old lead' },
  ]);
  assert.deepEqual(selectBlocks(page, 'rc1'), [
    { key: 'heading', markdown: '# Title' },
    { key: 'lead', markdown: 'New lead' },
  ]);
});

test('an empty rc1 text is not written yet, so it falls back too', () => {
  assert.deepEqual(
    selectBlocks(
      '<!-- block lead -->\nOld lead\n<!-- block lead rc1 -->\n<!-- TODO(miguel): write it -->\n',
      'rc1',
    ),
    [{ key: 'lead', markdown: 'Old lead' }],
  );
  assert.deepEqual(selectRelease({ 'pre-rc': [] }, 'rc1'), []);
});

test('text with no marker is one block, and a TODO(miguel) note is left out of it', () => {
  assert.deepEqual(selectBlocks('# Title\n\n<!-- TODO(miguel): confirm\nthis -->\nText\n', 'rc1'), [
    { key: 'body', markdown: '# Title\n\n\nText' },
  ]);
});

for (const [mistake, page, message] of [
  ['an unknown release', '<!-- block lead rc2 -->\nText\n', /unknown release: rc2/],
  ['rc1 text with no pre-rc text', '<!-- block lead rc1 -->\nText\n', /no pre-rc text/],
  ['a block written twice', '<!-- block a -->\n1\n<!-- block a -->\n2\n', /twice/],
  ['a marker with a typo', '<!-- block a -->\n1\n<!-- block  b -->\n2\n', /can't be read/],
]) {
  test(`${mistake} stops the build`, () => {
    assert.throws(() => selectBlocks(page, 'pre-rc'), message);
  });
}

test('fill replaces {{name}}, leaves JSX braces alone and stops on an unknown name', () => {
  assert.equal(
    fill('{{count}} parts, `columns={{ base: 1 }}`', { count: 7 }),
    '7 parts, `columns={{ base: 1 }}`',
  );
  // A value that holds a placeholder or a `$&` is text, not another thing to fill.
  assert.equal(fill('{{a}}', { a: '{{b}} $&' }), '{{b}} $&');
  assert.throws(() => fill('{{cuont}}', { count: 7 }), /No value for \{\{cuont\}\}/);
});
