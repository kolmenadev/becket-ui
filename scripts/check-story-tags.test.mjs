import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { checkStoryTags } from './check-story-tags.mjs';

function check({ tags, storyTags = "['no-screenshot']", component = "export const Thing = () => null;\n" }) {
  const folder = mkdtempSync(join(tmpdir(), 'becket-tags-fixture-'));
  try {
    writeFileSync(join(folder, 'Thing.stories.tsx'), `const meta = {\n  title: 'Thing',\n  ${tags}\n};\nexport default meta;\nexport const Default = { tags: ${storyTags} };\n`);
    writeFileSync(join(folder, 'Thing.tsx'), component);
    return checkStoryTags(folder);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

test('passes for the repo as it is', () => {
  assert.equal(spawnSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), 'check-story-tags.mjs')], { encoding: 'utf8' }).status, 0);
});

test('accepts a status and a runtime tag that match the component', () => {
  assert.deepEqual(check({ tags: "tags: ['status:beta', 'runtime:none'],", component: 'export const Thing = () => null;\n' }), []);
});

test('names the file when the status tag is missing, even if a story carries other tags', () => {
  assert.match(check({ tags: "tags: ['runtime:none'],", component: '' })[0], /Thing\.stories\.tsx: needs exactly one status: tag/);
});

test('rejects an unknown tag value', () => {
  assert.match(check({ tags: "tags: ['status:beta', 'runtime:a']," })[0], /unknown tag runtime:a/);
  assert.match(check({ tags: "tags: ['status:ready', 'runtime:none']," })[0], /unknown tag status:ready/);
});

test('rejects runtime:none when the component has use client or calls a client hook', () => {
  const tags = "tags: ['status:beta', 'runtime:none'],";
  assert.match(check({ tags, component: "'use client';\nexport const Thing = () => null;\n" })[0], /runtime:none, but Thing\.tsx/);
  assert.match(check({ tags, component: "import { useState } from 'react';\nexport const Thing = () => useState(0);\n" })[0], /runtime:none, but Thing\.tsx/);
});

test('rejects a client tier on a component with no client code', () => {
  assert.match(check({ tags: "tags: ['status:beta', 'runtime:optional']," })[0], /ships no client code; use runtime:none/);
});

test('reads double-quoted tags', () => {
  assert.deepEqual(check({ tags: 'tags: ["status:beta", "runtime:none"],' }), []);
});

test('ignores a commented-out tags line', () => {
  assert.match(check({ tags: "/* tags: ['status:beta', 'runtime:none'], */" })[0], /needs exactly one status: tag/);
});

test('does not read a hook call written as text as client code', () => {
  assert.deepEqual(check({ tags: "tags: ['status:beta', 'runtime:none'],", component: 'export const Thing = () => <code>useState(0)</code>;\n' }), []);
});

test('reads the meta own tags, not args.tags or story tags', () => {
  assert.match(check({ tags: "args: { tags: ['status:beta', 'runtime:none'] }," })[0], /needs exactly one status: tag/);
});

test('does not count a story-level status or runtime tag as the meta tag', () => {
  assert.match(check({ tags: '', storyTags: "['status:beta', 'runtime:none']" })[0], /needs exactly one status: tag, found 0/);
});

test('recognizes a double-quoted use client directive', () => {
  assert.match(
    check({ tags: "tags: ['status:beta', 'runtime:none'],", component: '"use client";\nexport const Thing = () => null;\n' })[0],
    /runtime:none, but Thing\.tsx/,
  );
});
