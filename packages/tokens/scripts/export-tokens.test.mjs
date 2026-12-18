import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const script = fileURLToPath(new URL('./export-tokens.mjs', import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), 'export-tokens-'));
after(() => rmSync(scratch, { recursive: true, force: true }));

const run = spawnSync(
  process.execPath,
  [
    script,
    '--manifest',
    join(scratch, 'manifest.json'),
    '--tokens-json',
    join(scratch, 'tokens.json'),
    '--dtcg',
    join(scratch, 'figma'),
    '--module',
    join(scratch, 'tokens.generated.mjs'),
  ],
  { encoding: 'utf8' },
);
assert.equal(run.status, 0, run.stderr);
const { becketPreset } = await import('@becket-ui/tokens/preset');
const manifest = JSON.parse(readFileSync(join(scratch, 'manifest.json'), 'utf8'));

// Fixtures write to their own paths, so a gate that lets one through can't overwrite the files the
// other tests read.
function exportFixture(extend) {
  const preset = join(scratch, 'fixture.mjs');
  writeFileSync(
    preset,
    `export const becketPreset = { theme: { extend: ${JSON.stringify(extend)} } };`,
  );
  return spawnSync(
    process.execPath,
    [
      script,
      '--preset',
      preset,
      '--manifest',
      join(scratch, 'fixture-manifest.json'),
      '--tokens-json',
      join(scratch, 'fixture-tokens.json'),
    ],
    { encoding: 'utf8' },
  );
}

test('ten sample tokens map to the expected Panda, CSS, Figma and artifact names', () => {
  for (const [panda, css, figma, artifact] of [
    ['colors.neutral.50', '--beckui--colors-neutral-50', 'colors/neutral/50', 'neutral-50'],
    [
      'colors.brand.becketYellow',
      '--beckui--colors-brand-becket-yellow',
      'colors/brand/becketYellow',
      'brand-becketYellow',
    ],
    ['colors.primary', '--beckui--colors-primary', 'colors/primary', 'primary'],
    ['colors.background', '--beckui--colors-background', 'colors/background', 'background'],
    ['spacing.3', '--beckui--spacing-3', 'spacing/3', 'space-3'],
    ['spacing.md', '--beckui--spacing-md', 'spacing/md', 'space-md'],
    ['sizes.13', '--beckui--sizes-13', 'sizes/13', 'size-13'],
    ['radii.md', '--beckui--radii-md', 'radii/md', 'radius-md'],
    ['shadows.elevated', '--beckui--shadows-elevated', 'shadows/elevated', 'shadow-elevated'],
    ['breakpoints.md', '--beckui--breakpoints-md', 'breakpoints/md', 'breakpoint-md'],
  ]) {
    const entry = manifest.find((candidate) => candidate.panda === panda);
    assert.deepEqual(
      { panda: entry.panda, css: entry.css, figma: entry.figma, artifact: entry.artifact },
      { panda, css, figma, artifact },
    );
  }
});

test('tokens a target cannot hold have no name there', () => {
  for (const [panda, figma, artifact] of [
    // Type-scale steps reach the artifact as type styles, not as flat tokens.
    ['fontSizes.lg', 'fontSizes/lg', null],
    ['fontSizes.text-lg', null, null],
    ['spacing.text-3', null, 'space-text-3'],
    ['sizes.prose', null, 'size-prose'],
  ]) {
    const entry = manifest.find((candidate) => candidate.panda === panda);
    assert.deepEqual({ figma: entry.figma, artifact: entry.artifact }, { figma, artifact }, panda);
  }
});

test('the off-scale spacing steps gap took until 0.12 reach no target', () => {
  assert.deepEqual(
    manifest.filter(({ panda }) => panda === 'spacing.4' || panda === 'spacing.6'),
    [],
  );
});

test('calc and color-mix values are resolved', () => {
  const spacing = manifest.find((entry) => entry.panda === 'spacing.3');
  assert.deepEqual([spacing.dark, spacing.source], ['0.75rem', 'calc({spacing.unit} * 3)']);
  assert.equal(
    manifest.find((entry) => entry.panda === 'colors.primaryHover').dark,
    'oklch(0.78 0.132 78)',
  );
});

test('primaryHover passes the self-test against linkHover.base', () => {
  assert.match(
    run.stdout,
    /self-test: primaryHover oklch\(0\.78 0\.132 78\) vs linkHover\.base oklch\(0\.78 0\.13 78\)/,
  );
});

test('every manifest CSS name is declared in index.css and artifact names are unique', () => {
  // style-check keep: inlining would read index.css again for every manifest entry.
  const css = readFileSync(fileURLToPath(new URL('../index.css', import.meta.url)), 'utf8');
  assert.deepEqual(
    manifest.filter((entry) => !css.includes(`${entry.css}:`)).map((entry) => entry.panda),
    [],
  );
  const names = manifest.flatMap((entry) => (entry.artifact ? [entry.artifact] : []));
  assert.equal(new Set(names).size, names.length);
});

test('the artifact list stays inside the artifact grammar', () => {
  const list = JSON.parse(readFileSync(join(scratch, 'tokens.json'), 'utf8'));
  for (const token of [
    list.color,
    list.spacing,
    list.size,
    list.radius,
    list.shadow,
    list.breakpoint,
  ].flatMap((family) => family.tokens)) {
    assert.match(token.name, /^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/);
    assert.ok(token.usage, `${token.name} has a usage line`);
    assert.doesNotMatch(JSON.stringify(token.value), /var\(|calc\(|color-mix\(/);
  }
  assert.deepEqual(list.color.tokens.find((token) => token.name === 'background').value, {
    dark: '{neutral-900}',
    light: '{neutral-50}',
  });
});

test('a fixture with a broken alias exits 1 and names the token', () => {
  const fixture = exportFixture({
    tokens: { colors: { primary: { value: '{colors.missing}' } } },
    semanticTokens: {},
    breakpoints: {},
  });
  assert.equal(fixture.status, 1);
  assert.match(fixture.stderr, /colors\.primary: alias \{colors\.missing\} does not resolve/);
});

test('an expression the resolver does not understand exits 1 and names the token', () => {
  for (const expression of ['calc({spacing.unit} * -1)', 'calc({spacing.unit} + 2px)']) {
    const fixture = exportFixture({
      tokens: { spacing: { unit: { value: '0.25rem' }, odd: { value: expression } } },
      semanticTokens: {},
      breakpoints: {},
    });
    assert.equal(fixture.status, 1, expression);
    assert.match(fixture.stderr, /spacing\.odd: unsupported expression/, expression);
  }
});

test('a calc that scales something other than a length exits 1 and names the token', () => {
  const fixture = exportFixture({
    tokens: {
      colors: { primary: { value: '#000000' } },
      spacing: { odd: { value: 'calc({colors.primary} * 2)' } },
    },
    semanticTokens: {},
    breakpoints: {},
  });
  assert.equal(fixture.status, 1);
  assert.match(fixture.stderr, /spacing\.odd: calc\(\) can only scale a length/);
});

test('a primaryHover that drifts from linkHover.base fails the self-test', () => {
  const fixture = exportFixture({
    tokens: {
      colors: {
        primary: { value: 'oklch(0.75 0.15 78)' },
        primaryHover: { value: 'color-mix(in oklch, {colors.primary} 50%, white)' },
      },
    },
    semanticTokens: {
      colors: {
        linkHover: { value: { base: 'oklch(0.78 0.13 78)', _light: 'oklch(0.46 0.11 70)' } },
      },
    },
    breakpoints: {},
  });
  assert.equal(fixture.status, 1);
  assert.match(fixture.stderr, /self-test failed: primaryHover resolves to/);
});

test('an artifact name over 64 characters exits 1 and names the token', () => {
  const key = 'a'.repeat(64);
  const { tokens } = becketPreset.theme.extend;
  const fixture = exportFixture({
    ...becketPreset.theme.extend,
    tokens: { ...tokens, spacing: { ...tokens.spacing, [key]: { value: '1px' } } },
  });
  assert.equal(fixture.status, 1);
  assert.match(fixture.stderr, new RegExp(`spacing\\.${key}: artifact name "space-${key}" is not`));
});

test('a color whose value differs by theme keeps both values in the artifact list', () => {
  const { tokens } = becketPreset.theme.extend;
  const fixture = exportFixture({
    ...becketPreset.theme.extend,
    tokens: {
      ...tokens,
      colors: {
        ...tokens.colors,
        neutral: {
          ...tokens.colors.neutral,
          fade: { value: 'color-mix(in oklch, {colors.background} 88%, white)' },
        },
      },
    },
  });
  assert.equal(fixture.status, 0, fixture.stderr);
  const { value } = JSON.parse(
    readFileSync(join(scratch, 'fixture-tokens.json'), 'utf8'),
  ).color.tokens.find((token) => token.name === 'neutral-fade');
  assert.ok(value.dark && value.light && value.dark !== value.light, JSON.stringify(value));
});

test('colors/background has a dark and a light value in the DTCG sets, as aliases', () => {
  const [dark, light] = ['dark', 'light'].map(
    (mode) =>
      JSON.parse(readFileSync(join(scratch, 'figma', `semantic.${mode}.json`), 'utf8')).colors
        .background,
  );
  assert.deepEqual(dark, { $type: 'color', $value: '{colors.neutral.900}' });
  assert.deepEqual(light, { $type: 'color', $value: '{colors.neutral.50}' });
  const primitives = JSON.parse(readFileSync(join(scratch, 'figma', 'primitives.json'), 'utf8'));
  assert.deepEqual(primitives.colors.neutral['900'], {
    $type: 'color',
    $value: '#201914',
    $extensions: { 'com.becket': { oklch: 'oklch(0.22 0.015 60)' } },
  });
  // An em value has no Figma unit, so it is listed as skipped instead.
  assert.equal(primitives.spacing['text-3'], undefined);
  assert.ok(
    JSON.parse(readFileSync(join(scratch, 'figma', '$metadata.json'), 'utf8')).$extensions[
      'com.becket'
    ].skipped.includes('spacing.text-3'),
  );
});

test('the backdrop keeps its alpha in the manifest and the DTCG sets', () => {
  assert.equal(
    manifest.find((entry) => entry.panda === 'colors.backdrop').dark,
    'oklch(0 0 0 / 0.55)',
  );
  assert.equal(
    JSON.parse(readFileSync(join(scratch, 'figma', 'semantic.dark.json'), 'utf8')).colors.backdrop
      .$value,
    '#0000008c',
  );
});

test('tokens.generated.mjs holds the default colors and the public key lists', async () => {
  const generated = await import(pathToFileURL(join(scratch, 'tokens.generated.mjs')).href);
  assert.deepEqual(generated.defaultColors.dark.primaryHover, {
    mixWithWhite: 'primary',
    amount: 0.88,
  });
  // The brand hue behind primary isn't a theme key, so it's written out.
  assert.equal(generated.defaultColors.dark.primary, 'oklch(0.75 0.15 78)');
  assert.equal(generated.defaultColors.light.surface, '{white}');
  assert.equal(generated.defaultColors.dark.white, 'oklch(99% 0 0)');
  assert.equal('textOnBrand' in generated.defaultColors.light, false);
  assert.ok(generated.colorThemed.includes('borderControl'));
  assert.equal(generated.colorThemed.includes('textOnIndicator'), false);
  assert.deepEqual(generated.colorFlat, [
    'primary',
    'secondary',
    'tertiary',
    'primaryHover',
    'secondaryHover',
  ]);
});

function check({ preset, root } = {}) {
  return spawnSync(
    process.execPath,
    [script, '--check', ...(preset ? ['--preset', preset] : []), ...(root ? ['--root', root] : [])],
    { encoding: 'utf8' },
  );
}

test('--check passes on the committed outputs and writes nothing', () => {
  const result = check();
  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stdout, /wrote /);
});

test('--check fails and names the drifted files when the preset changes without a rebuild', () => {
  const { tokens } = becketPreset.theme.extend;
  const preset = join(scratch, 'drifted-preset.mjs');
  writeFileSync(
    preset,
    `export const becketPreset = { theme: { extend: ${JSON.stringify({
      ...becketPreset.theme.extend,
      tokens: {
        ...tokens,
        colors: {
          ...tokens.colors,
          neutral: { ...tokens.colors.neutral, 500: { value: 'oklch(0.66 0.012 65)' } },
        },
      },
    })} } };`,
  );
  const result = check({ preset });
  assert.equal(result.status, 1);
  for (const drift of [
    /figma\/manifest\.json differs at colors\.neutral\.500\.dark/,
    /figma\/primitives\.json differs at colors\.neutral\.500\.\$value/,
    /theme\/tokens\.generated\.mjs differs/,
    /index\.css: colors\.neutral\.500 \(--beckui--colors-neutral-500\) is oklch\(0\.65 0\.012 65\) in dark/,
  ])
    assert.match(result.stderr, drift);
});

test('--check fails and names the token when index.css is edited by hand', () => {
  const root = join(scratch, 'root');
  mkdirSync(join(root, 'theme'), { recursive: true });
  for (const file of ['figma', 'theme/tokens.generated.mjs'])
    cpSync(fileURLToPath(new URL(`../${file}`, import.meta.url)), join(root, file), {
      recursive: true,
    });
  writeFileSync(
    join(root, 'index.css'),
    readFileSync(fileURLToPath(new URL('../index.css', import.meta.url)), 'utf8').replace(
      '--beckui--colors-danger: oklch(0.48 0.20 25);',
      '--beckui--colors-danger: oklch(0.50 0.20 25);',
    ),
  );
  const result = check({ root });
  assert.equal(result.status, 1);
  assert.match(
    result.stderr,
    /index\.css: colors\.danger \(--beckui--colors-danger\) is oklch\(0\.50 0\.20 25\) in light; the preset gives oklch\(0\.48 0\.20 25\)/,
  );
  assert.doesNotMatch(result.stderr, /figma\//);
});

test('--check fails when the dark block drops a value the preset sets for _dark', () => {
  const root = join(scratch, 'no-dark');
  mkdirSync(join(root, 'theme'), { recursive: true });
  for (const file of ['figma', 'theme/tokens.generated.mjs'])
    cpSync(fileURLToPath(new URL(`../${file}`, import.meta.url)), join(root, file), {
      recursive: true,
    });
  writeFileSync(
    join(root, 'index.css'),
    readFileSync(fileURLToPath(new URL('../index.css', import.meta.url)), 'utf8').replace(
      /(\[data-theme='dark'\] \{[^}]*?)\n\s*--beckui--colors-background: [^;]+;/,
      '$1',
    ),
  );
  const result = check({ root });
  assert.equal(result.status, 1);
  assert.match(
    result.stderr,
    /index\.css: colors\.background \(--beckui--colors-background\) is not declared in \[data-theme='dark'\]/,
  );
});

test('--check reads a CRLF checkout as no drift', () => {
  const root = join(scratch, 'crlf');
  mkdirSync(join(root, 'theme'), { recursive: true });
  cpSync(fileURLToPath(new URL('../figma', import.meta.url)), join(root, 'figma'), {
    recursive: true,
  });
  for (const file of ['figma/manifest.json', 'theme/tokens.generated.mjs', 'index.css'])
    writeFileSync(
      join(root, file),
      readFileSync(fileURLToPath(new URL(`../${file}`, import.meta.url)), 'utf8').replaceAll(
        '\n',
        '\r\n',
      ),
    );
  const result = check({ root });
  assert.equal(result.status, 0, result.stderr);
});
