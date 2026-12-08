import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ESLint } from 'eslint';

// style-check keep: one instance loads and caches the config; inlined, every case would load it again.
const eslint = new ESLint({ overrideConfigFile: 'eslint.config.mjs' });

async function ruleIDs(code, filePath = 'packages/react/src/x.tsx') {
  const [result] = await eslint.lintText(code, { filePath, warnIgnored: false });
  return result?.messages.map((message) => message.ruleId) ?? [];
}

test('an effect that omits a dependency is an error', async () => {
  assert.ok(
    (
      await ruleIDs(`import { useEffect } from 'react';
export function Thing({ id }: { id: string }) {
  useEffect(() => { document.title = id; }, []);
  return null;
}`)
    ).includes('react-hooks/exhaustive-deps'),
  );
});

test('a hook called inside a condition is an error', async () => {
  assert.ok(
    (
      await ruleIDs(`import { useState } from 'react';
export function Thing({ isOpen }: { isOpen: boolean }) {
  if (isOpen) useState(0);
  return null;
}`)
    ).includes('react-hooks/rules-of-hooks'),
  );
});

test('a clickable div is an error', async () => {
  const ids = await ruleIDs(
    'export const Thing = ({ fn }: { fn: () => void }) => <div onClick={fn} />;',
  );
  assert.ok(ids.includes('jsx-a11y/click-events-have-key-events'));
  assert.ok(ids.includes('jsx-a11y/no-static-element-interactions'));
});

test('a native button passes', async () => {
  assert.deepEqual(
    await ruleIDs(
      'export const Thing = ({ fn }: { fn: () => void }) => <button onClick={fn}>Save</button>;',
    ),
    [],
  );
});

test('built output is not linted', async () => {
  assert.deepEqual(
    await ruleIDs(
      'export const Thing = ({ fn }) => <div onClick={fn} />;',
      'packages/react/dist/x.tsx',
    ),
    [],
  );
});
