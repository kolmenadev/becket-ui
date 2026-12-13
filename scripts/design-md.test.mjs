import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

import { becketPreset } from '../packages/tokens/dist/preset.js';
import { formatOklch, parseColor } from '../packages/tokens/theme/color.mjs';
import { resolveBecketColors } from '../packages/tokens/theme/contrast.mjs';
import { generateDesignFiles } from './design-md.mjs';

// Copies in memory, so no test writes to the repo's own files.
const fixtures = {
  design: readFileSync(new URL('../DESIGN.md', import.meta.url), 'utf8'),
  sidecar: readFileSync(new URL('../.impeccable/design.json', import.meta.url), 'utf8'),
};
const colors = resolveBecketColors();
// style-check keep: the baseline every test compares a changed run with.
const generated = generateDesignFiles({ ...fixtures, preset: becketPreset, colors });

// style-check keep: read by the retune, the parse and the stale-input tests.
const frontmatter = (design) => parse(design.split('\n---\n')[0].slice('---\n'.length));

// style-check keep: it calls itself.
const keyTree = (value) =>
  value && typeof value === 'object'
    ? Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, keyTree(inner)]))
    : null;

// style-check keep: builds the four stale copies in the stale-input and --check tests.
// Each target comes from the baseline, so a retune moves it too; an edit that still changes nothing
// would leave its test checking nothing, so it fails here instead.
const replaceEach = (text, edits) =>
  edits.reduce((edited, [from, to]) => {
    // style-check keep: compared with the text before the edit, then returned.
    const next = edited.replace(from, to);
    assert.notEqual(next, edited, `${from} changed nothing`);
    return next;
  }, text);

// Blanks every generated value, so what's left is the hand-written part of each file.
const handWritten = ({ design, sidecar }) => {
  const json = JSON.parse(sidecar);
  return {
    design: design.replace(/^(colors|typography|rounded|spacing):\n(?: {2}.*\n)*/gm, '$1:\n'),
    sidecar: {
      ...json,
      extensions: {
        ...json.extensions,
        colorMeta: Object.fromEntries(
          Object.entries(json.extensions.colorMeta).map(([token, meta]) => [
            token,
            { ...meta, canonical: null },
          ]),
        ),
        shadows: json.extensions.shadows.map((shadow) =>
          shadow.name === 'focus-ring'
            ? shadow
            : {
                ...shadow,
                value: null,
                purpose: shadow.purpose.replace(/(Light theme: ).*\.$/, '$1.'),
              },
        ),
        breakpoints: null,
      },
      components: json.components.map((component) => ({
        ...component,
        css: component.css.replace(
          /(var\(--beckui--colors-[a-z0-9-]+, )[^()]*(?:\([^()]*\))?\)/g,
          '$1)',
        ),
      })),
    },
  };
};

test('a second run changes nothing', () => {
  assert.deepEqual(generateDesignFiles({ ...generated, preset: becketPreset, colors }), generated);
});

test('retuning primary changes only its color, its canonical value and the fallbacks that quote it', () => {
  const retuned = parseColor('oklch(0.7 0.2 30)');
  const out = generateDesignFiles({
    ...generated,
    preset: becketPreset,
    colors: {
      dark: { ...colors.dark, primary: retuned },
      light: { ...colors.light, primary: retuned },
    },
  });
  assert.deepEqual(frontmatter(out.design), {
    ...frontmatter(generated.design),
    colors: { ...frontmatter(generated.design).colors, primary: 'oklch(0.7 0.2 30)' },
  });
  assert.equal(handWritten(out).design, handWritten(generated).design);
  // style-check keep: read for the colorMeta entry and for every component.
  const before = JSON.parse(generated.sidecar);
  assert.match(out.sidecar, /var\(--beckui--colors-primary, oklch\(0\.7 0\.2 30\)\)/);
  assert.deepEqual(JSON.parse(out.sidecar), {
    ...before,
    extensions: {
      ...before.extensions,
      colorMeta: {
        ...before.extensions.colorMeta,
        primary: { ...before.extensions.colorMeta.primary, canonical: 'oklch(0.7 0.2 30)' },
      },
    },
    components: before.components.map((component) => ({
      ...component,
      css: component.css.replaceAll(
        `var(--beckui--colors-primary, ${before.extensions.colorMeta.primary.canonical})`,
        'var(--beckui--colors-primary, oklch(0.7 0.2 30))',
      ),
    })),
  });
});

test('retuning the md shadow changes its value and the light value quoted in raised', () => {
  const { extend } = becketPreset.theme;
  const out = generateDesignFiles({
    ...generated,
    preset: {
      theme: {
        extend: {
          ...extend,
          tokens: {
            ...extend.tokens,
            shadows: { ...extend.tokens.shadows, md: { value: '0 2px 4px 0 oklch(0% 0 0 / 0.2)' } },
          },
        },
      },
    },
    colors,
  });
  assert.equal(out.design, generated.design);
  // style-check keep: read for the shadows list and for the rest of the file.
  const before = JSON.parse(generated.sidecar);
  assert.deepEqual(JSON.parse(out.sidecar), {
    ...before,
    extensions: {
      ...before.extensions,
      shadows: before.extensions.shadows.map((shadow) => {
        if (shadow.name === 'md') return { ...shadow, value: '0 2px 4px 0 oklch(0% 0 0 / 0.2)' };
        if (shadow.name === 'raised')
          return {
            ...shadow,
            purpose: shadow.purpose.replace(
              /Light theme: .*\.$/,
              'Light theme: 0 2px 4px 0 oklch(0% 0 0 / 0.2).',
            ),
          };
        return shadow;
      }),
    },
  });
});

test('hand-copied values are corrected, and everything else stays byte for byte', () => {
  const stale = {
    design: replaceEach(fixtures.design, [[/^ {2}primary: .*$/m, '  primary: "#ffcc00"']]),
    sidecar: replaceEach(fixtures.sidecar, [
      [
        `"canonical": "${JSON.parse(generated.sidecar).extensions.colorMeta.primary.canonical}"`,
        '"canonical": "#ffcc00"',
      ],
      [
        `var(--beckui--colors-accent, ${formatOklch(colors.dark.accent)})`,
        'var(--beckui--colors-accent, #00ff00)',
      ],
      // Each stale value is built from the baseline it replaces and can't equal it, so no retune
      // turns these edits into no-ops: the length goes up by one, and the shadow gains a layer.
      [
        `"value": "${becketPreset.theme.extend.breakpoints.md}"`,
        (baseline) => baseline.replace(/[\d.]+/, (amount) => `${Number(amount) + 1}`),
      ],
      [
        JSON.parse(generated.sidecar)
          .extensions.shadows.find(({ name }) => name === 'raised')
          .purpose.match(/Light theme: .*\.$/)[0],
        (baseline) => baseline.replace(/\.$/, ', 0 0 0 1px oklch(0% 0 0 / 0.1).'),
      ],
    ]),
  };
  const out = generateDesignFiles({ ...stale, preset: becketPreset, colors });
  assert.deepEqual(out, generated);
  assert.deepEqual(handWritten(out), handWritten(stale));
  assert.deepEqual(
    Object.values(JSON.parse(out.sidecar).extensions.colorMeta).map(({ tonalRamp }) => tonalRamp),
    Object.values(JSON.parse(stale.sidecar).extensions.colorMeta).map(({ tonalRamp }) => tonalRamp),
  );
  // Both files are in JSON.stringify's layout, so a field that parses the same has the same bytes.
  assert.equal(stale.sidecar, `${JSON.stringify(JSON.parse(stale.sidecar), null, 2)}\n`);
});

test('the generated frontmatter is YAML and the sidecar JSON, with the input keys', () => {
  assert.deepEqual(keyTree(frontmatter(generated.design)), keyTree(frontmatter(fixtures.design)));
  assert.deepEqual(keyTree(JSON.parse(generated.sidecar)), keyTree(JSON.parse(fixtures.sidecar)));
});

test('--check accepts CRLF, and names a stale DESIGN.md or sidecar', (test) => {
  const repo = mkdtempSync(join(tmpdir(), 'becket-design-md-'));
  // style-check keep: the link's folder is created, linked into and removed.
  const links = mkdtempSync(join(tmpdir(), 'becket-design-md-link-'));
  test.after(() => {
    rmSync(links, { recursive: true, force: true });
    rmSync(repo, { recursive: true, force: true });
  });
  // The script runs through a link on purpose, so argv[1] is never its resolved path on any platform:
  // with a guard that compares unresolved paths, --check would exit 0 without checking.
  symlinkSync(repo, join(links, 'repo'), 'junction');
  mkdirSync(join(repo, 'scripts'));
  mkdirSync(join(repo, '.impeccable'));
  // A junction, so Windows needs no admin rights; the preset resolves its imports from the real tree.
  symlinkSync(
    fileURLToPath(new URL('../packages', import.meta.url)),
    join(repo, 'packages'),
    'junction',
  );
  copyFileSync(new URL('./design-md.mjs', import.meta.url), join(repo, 'scripts', 'design-md.mjs'));
  writeFileSync(join(repo, 'DESIGN.md'), generated.design.replaceAll('\n', '\r\n'));
  writeFileSync(join(repo, '.impeccable', 'design.json'), generated.sidecar);
  // style-check keep: run once per file state below.
  const check = () =>
    spawnSync(process.execPath, [join(links, 'repo', 'scripts', 'design-md.mjs'), '--check'], {
      encoding: 'utf8',
    });
  assert.equal(check().status, 0);

  writeFileSync(
    join(repo, 'DESIGN.md'),
    replaceEach(generated.design, [[/^ {2}primary: .*$/m, '  primary: "#ffcc00"']]),
  );
  // style-check keep: its status and its message are both asserted.
  const staleDesign = check();
  assert.equal(staleDesign.status, 1);
  assert.match(staleDesign.stderr, /^DESIGN\.md is out of date/m);
  assert.doesNotMatch(staleDesign.stderr, /design\.json/);

  writeFileSync(join(repo, 'DESIGN.md'), generated.design);
  writeFileSync(
    join(repo, '.impeccable', 'design.json'),
    replaceEach(generated.sidecar, [
      [
        `"value": "${becketPreset.theme.extend.breakpoints.md}"`,
        // One more than the baseline's length, so a retune can't make the two equal.
        (baseline) => baseline.replace(/[\d.]+/, (amount) => `${Number(amount) + 1}`),
      ],
    ]),
  );
  // style-check keep: its status, its message and its diff are all asserted.
  const staleSidecar = check();
  assert.equal(staleSidecar.status, 1);
  assert.match(staleSidecar.stderr, /^\.impeccable\/design\.json is out of date/m);
  // A CSS length holds no regex characters but ".", and a "." that matches any character still
  // matches itself.
  assert.match(
    staleSidecar.stdout,
    new RegExp(`^\\+\\s+"value": "${becketPreset.theme.extend.breakpoints.md}"$`, 'm'),
  );
});
