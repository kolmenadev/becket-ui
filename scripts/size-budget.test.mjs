import assert from 'node:assert/strict';
import { test } from 'node:test';

import { compareSizes } from './size-budget.mjs';

test('a size at its budget passes with no headroom', () => {
  const [row] = compareSizes({ 'index.css gzip': 1000 }, { 'index.css gzip': 1000 });
  assert.equal(row.isOver, false);
  assert.equal(row.headroom, 0);
});

test('a size under its budget reports the headroom as a percentage of the budget', () => {
  const [row] = compareSizes({ 'react tarball': 900 }, { 'react tarball': 1000 });
  assert.equal(row.isOver, false);
  assert.equal(row.headroom, 10);
});

test('a size over its budget fails', () => {
  const [row] = compareSizes({ 'index.css raw': 1001 }, { 'index.css raw': 1000 });
  assert.equal(row.isOver, true);
  assert.equal(row.bytes - row.budget, 1);
});

test('a budgeted measure with no measurement fails', () => {
  const [row] = compareSizes({}, { 'mcp tarball': 1000 });
  assert.equal(row.isOver, true);
  assert.equal(row.headroom, undefined);
});
