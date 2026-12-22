import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
const faces = [
  ...readFileSync(new URL('../fonts.css', import.meta.url), 'utf8').matchAll(
    /@font-face\s*\{([^}]*)\}/g,
  ),
].map(([, body]) => ({
  family: body.match(/font-family:\s*'([^']+)'/)[1],
  weight: Number(body.match(/font-weight:\s*(\d+)/)[1]),
}));

test('fonts.css has an Inter face for exactly the weights index.css sets, so a new weight fails until it has one', () => {
  // style-check keep: built once; inlined, the callback below would rebuild it for every declaration.
  const tokens = Object.fromEntries(
    [...css.matchAll(/--beckui--font-weights-([\w-]+):\s*(\d+)/g)].map(([, name, value]) => [
      name,
      Number(value),
    ]),
  );
  // Keywords such as inherit or bolder pick a weight relative to the parent, which is one of these.
  const used = [...css.matchAll(/font-weight:\s*([^;}]+)/g)]
    .map(([, value]) => value.trim())
    .flatMap((value) => {
      const token = value.match(/^var\(--beckui--font-weights-([\w-]+)\)$/)?.[1];
      if (token) return [tokens[token]];
      if (value === 'normal' || value === 'bold') return [value === 'bold' ? 700 : 400];
      return /^\d+$/.test(value) ? [Number(value)] : [];
    });
  assert.ok(used.length > 0, 'index.css sets no font-weight: the parse is broken');
  assert.deepEqual(
    [
      ...new Set(faces.filter((face) => face.family === 'Inter').map((face) => face.weight)),
    ].toSorted(),
    // Body text sets no weight: it renders at the initial `normal`, 400.
    [...new Set([400, ...used])].toSorted(),
  );
});

test('fonts.css has JetBrains Mono at 400 only: Code, Kbd and Prose code set no weight of their own', () => {
  assert.deepEqual(
    [
      ...new Set(
        faces.filter((face) => face.family === 'JetBrains Mono').map((face) => face.weight),
      ),
    ],
    [400],
  );
});

test("index.css sets the reset's body and mono font variables to the font tokens, so plain text and code use the theme's fonts", () => {
  // style-check keep: tested twice; inlined, the block would be matched once per assertion.
  const root = css.match(/:root, :host \{([^}]*)\}/)?.[1] ?? '';
  assert.match(root, /--global-font-body: var\(--beckui--fonts-sans\);/);
  assert.match(root, /--global-font-mono: var\(--beckui--fonts-mono\);/);
});

test('the font tokens end in an unquoted generic family, so text without the named fonts keeps the right kind of font', () => {
  // A quoted 'monospace' names a font called monospace, not the generic family.
  assert.match(css, /--beckui--fonts-sans: [^;]*, sans-serif;/);
  assert.match(css, /--beckui--fonts-mono: [^;]*, monospace;/);
});

test('index.css loads no font file, so an app that skips fonts.css downloads none', () => {
  assert.doesNotMatch(css, /@font-face|\.woff2?\b/);
});

test('fonts.css and fonts/ match the pinned @fontsource packages', () => {
  execFileSync(
    process.execPath,
    [fileURLToPath(new URL('../scripts/copy-fonts.mjs', import.meta.url)), '--check'],
    {
      stdio: 'pipe',
    },
  );
});
