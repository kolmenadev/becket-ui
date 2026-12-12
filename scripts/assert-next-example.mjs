#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const nextDir = join(root, 'apps/next-example/.next');
const exampleDir = join(root, 'apps/next-example');

function walkFiles(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(path, acc);
    else acc.push(path);
  }
  return acc;
}

const files = walkFiles(join(nextDir, 'server')).concat(walkFiles(join(nextDir, 'static')));
if (!files.length) {
  throw new Error('apps/next-example/.next is empty — run pnpm example:build first');
}

const haystack = files
  .filter((f) => /\.(html|js|css|rsc)$/.test(f))
  .map((f) => readFileSync(f, 'utf8'))
  .join('\n');

// The page renders per request (`?page=` picks the current page), so the build has no HTML to read.
// Serve the build on a free port and check what a request gets. Searching the build's files can't
// tell server-rendered HTML from class names that only sit in a JS bundle.
const port = await new Promise((resolvePort) => {
  const probe = createServer().listen(0, () => {
    const { port: free } = probe.address();
    probe.close(() => resolvePort(free));
  });
});
// style-check keep: evaluation order; the server starts before the requests and is stopped after them.
const server = spawn(
  join(exampleDir, 'node_modules/.bin/next'),
  ['start', '--port', String(port)],
  {
    cwd: exampleDir,
    stdio: 'ignore',
  },
);
const pages = {};
try {
  for (const path of ['/', '/?page=5', '/?page=abc']) {
    for (let attempt = 0; pages[path] === undefined; attempt += 1) {
      try {
        pages[path] = await (await fetch(`http://localhost:${port}${path}`)).text();
      } catch (error) {
        if (attempt === 60) throw new Error(`next start never answered ${path}: ${error.message}`);
        await new Promise((wait) => setTimeout(wait, 500));
      }
    }
  }
} finally {
  server.kill();
}

const missing = [
  'beckui--button',
  'beckui--heading',
  'beckui--d_flex',
  'beckui--card__root',
  'beckui--gap_md',
  'beckui--pagination__link',
  'beckui--prose',
].filter((needle) => !pages['/'].includes(needle));
if (missing.length) {
  throw new Error(`Server-rendered HTML missing recipe classes: ${missing.join(', ')}`);
}

// The current page is the one link with aria-current="page"; an invalid `?page=` falls back to 1.
for (const [path, expected] of [
  ['/', 'Page 1'],
  ['/?page=5', 'Page 5'],
  ['/?page=abc', 'Page 1'],
]) {
  const current = [...pages[path].matchAll(/<a\b[^>]*aria-current="page"[^>]*>/g)].map(
    ([tag]) => tag.match(/aria-label="([^"]*)"/)?.[1],
  );
  if (current.length !== 1 || current[0] !== expected) {
    throw new Error(
      `${path}: expected only "${expected}" as the current page, got ${JSON.stringify(current)}`,
    );
  }
}
// Read the href off the rel="prev" anchor itself: the numbered Page 4 link has the same href, so
// finding it anywhere in the page would pass with Previous missing.
const previous = pages['/?page=5']
  .match(/<a\b[^>]*\brel="prev"[^>]*>/)?.[0]
  .match(/\bhref="([^"]*)"/)?.[1];
if (previous !== '/?page=4') {
  throw new Error(`/?page=5: Previous should link to /?page=4, got ${JSON.stringify(previous)}`);
}

if (
  !(
    haystack.includes('beckui--colors-background') ||
    files.some((f) => f.endsWith('.css') && readFileSync(f, 'utf8').includes('--beckui--'))
  )
) {
  throw new Error('Prerendered Next output has no Becket CSS (FOUC / missing index.css)');
}

if (!/--beckui--colors-primary:\s*oklch\(0\.82 0\.14 280\)/.test(haystack)) {
  throw new Error(
    'Prerendered Next output missing brand primary override (defineBecketTheme / CSS vars)',
  );
}

const packedCSSPath = join(exampleDir, 'node_modules/@becket-ui/tokens/index.css');
if (!existsSync(packedCSSPath)) {
  throw new Error('Packed @becket-ui/tokens/index.css missing — run pnpm example:prepare first');
}
const packedCSS = readFileSync(packedCSSPath, 'utf8');
if (
  !/--beckui--colors-primary-hover:\s*color-mix\(in oklch, var\(--beckui--colors-primary\)/.test(
    packedCSS,
  )
) {
  throw new Error('Packed tokens CSS alias graph still points hover at brand yellow, not primary');
}
if (/--beckui--colors-primary-hover:[^;]*brand-becket-yellow/.test(packedCSS)) {
  throw new Error('Packed tokens CSS primary-hover still references brand-becket-yellow');
}

// The README's font step: without these faces the example renders the system font, not what
// Storybook shows.
const missingFonts = ['Inter', 'JetBrains Mono'].filter(
  (family) =>
    !files.some(
      (f) =>
        f.endsWith('.css') &&
        new RegExp(`@font-face\\s*\\{[^}]*font-family:\\s*["']?${family}["']?\\s*;`).test(
          readFileSync(f, 'utf8'),
        ),
    ),
);
if (missingFonts.length) {
  throw new Error(`Next output loads no @font-face for ${missingFonts.join(' or ')}`);
}
// @becket-ui/tokens/fonts.css (MAV-391): each face Becket uses, and every file a face names is in the build.
const faces = files
  .filter((f) => f.endsWith('.css'))
  .flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/@font-face\s*\{([^}]*)\}/g)])
  .map(([, body]) => ({
    face: `${body.match(/font-family:\s*["']?([^"';]+)/)?.[1]} ${body.match(/font-weight:\s*(\d+)/)?.[1]}`,
    urls: [...body.matchAll(/url\(["']?([^"')]+)/g)].map(([, url]) => url),
  }));
const missingFaces = ['Inter 400', 'Inter 500', 'Inter 700', 'JetBrains Mono 400'].filter(
  (face) => !faces.some((f) => f.face === face),
);
// style-check keep: built once; inlined, the filter below would rebuild it for every url().
const emitted = new Set(files.map((f) => f.split(/[\\/]/).pop()));
const unresolved = faces
  .flatMap((f) => f.urls)
  .filter((url) => !url.startsWith('data:') && !emitted.has(url.split('/').pop()));
if (missingFaces.length || unresolved.length) {
  throw new Error(
    `Next output: ${missingFaces.length ? `no @font-face for ${missingFaces.join(', ')}` : ''}${missingFaces.length && unresolved.length ? '; ' : ''}${unresolved.length ? `${unresolved.length} font url()s name no file in .next (${unresolved.slice(0, 3).join(', ')})` : ''}`,
  );
}

for (const name of ['panda.config.ts', 'panda.config.js', 'panda.config.mjs']) {
  if (existsSync(join(exampleDir, name))) {
    throw new Error(`next-example must not ship ${name} (no-Panda consume path)`);
  }
}

console.log('next-example server HTML includes Becket recipe classes + ?page= + CSS + brand theme');
