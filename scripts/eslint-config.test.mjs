import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ESLint } from 'eslint';

// style-check keep: one instance loads and caches the config; inlined, every case would load it again.
const eslint = new ESLint({ overrideConfigFile: 'eslint.config.mjs' });

// Severity is part of each entry: a rule turned down to a warning would not fail `pnpm lint`.
async function findings(code, filePath = 'packages/react/src/x.tsx') {
  const [result] = await eslint.lintText(code, { filePath, warnIgnored: false });
  return (
    result?.messages.map(
      (message) => `${message.ruleId} ${message.severity === 2 ? 'error' : 'warning'}`,
    ) ?? []
  );
}

test('an effect that omits a dependency is an error', async () => {
  assert.ok(
    (
      await findings(`import { useEffect } from 'react';
export function Thing({ id }: { id: string }) {
  useEffect(() => { document.title = id; }, []);
  return null;
}`)
    ).includes('react-hooks/exhaustive-deps error'),
  );
});

test('a hook called inside a condition is an error', async () => {
  assert.ok(
    (
      await findings(`import { useState } from 'react';
export function Thing({ isOpen }: { isOpen: boolean }) {
  if (isOpen) useState(0);
  return null;
}`)
    ).includes('react-hooks/rules-of-hooks error'),
  );
});

test('a clickable div is an error', async () => {
  const ids = await findings(
    'export const Thing = ({ fn }: { fn: () => void }) => <div onClick={fn} />;',
  );
  assert.ok(ids.includes('jsx-a11y-x/click-events-have-key-events error'));
  assert.ok(ids.includes('jsx-a11y-x/no-static-element-interactions error'));
});

test('a native button passes', async () => {
  assert.deepEqual(
    await findings(
      'export const Thing = ({ fn }: { fn: () => void }) => <button onClick={fn}>Save</button>;',
    ),
    [],
  );
});

test('built output is not linted', async () => {
  assert.deepEqual(
    await findings(
      'export const Thing = ({ fn }) => <div onClick={fn} />;',
      'packages/react/dist/x.tsx',
    ),
    [],
  );
});
