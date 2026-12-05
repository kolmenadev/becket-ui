import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { colorDistance, contrastRatio, formatOklch, parseColor, toGamut } from './color.mjs';
import {
  contrastPairs,
  defaultColors,
  checkBecketThemeContrast,
  resolveBecketColors,
} from './contrast.mjs';

// The checker's defaults are compared with the built index.css first, so the test can't pass
// against stale values.
const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'index.css'), 'utf8');

// style-check keep: used twice; two copies of the brace-matching loop would drift apart.
function block(selector) {
  const start = css.indexOf(selector);
  assert.ok(start >= 0, `index.css has no ${selector} block`);
  const open = css.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    if (css[i] === '}' && --depth === 0) return css.slice(open + 1, i);
  }
  return '';
}

const [cssDark, cssLightOnly] = [':where(:root, :host) {', "[data-theme='light'] {"].map(
  (selector) =>
    Object.fromEntries(
      [...block(selector).matchAll(/(--beckui--[\w-]+):\s*([^;}]+);?/g)].map(([, n, v]) => [
        n,
        v.trim(),
      ]),
    ),
);

function cssColor({ table, name, depth = 0 }) {
  const value = table[`--beckui--colors-${name}`];
  assert.ok(value, `missing --beckui--colors-${name}`);
  const nested = value.match(/^var\(--beckui--colors-([\w-]+)\)$/);
  if (nested && depth < 6) return cssColor({ table, name: nested[1], depth: depth + 1 });
  const mix = value.match(
    /^color-mix\(in oklch, var\(--beckui--colors-([\w-]+)\) (\d+)%, white\)$/,
  );
  if (mix) {
    const base = cssColor({ table, name: mix[1], depth: depth + 1 });
    const amount = Number(mix[2]) / 100;
    return { L: base.L * amount + (1 - amount), C: base.C * amount, h: base.h };
  }
  const color = parseColor(value);
  assert.ok(color, `can't read --beckui--colors-${name}: ${value}`);
  return color;
}

const defaults = resolveBecketColors();
for (const [mode, table] of [
  ['dark', cssDark],
  ['light', { ...cssDark, ...cssLightOnly }],
]) {
  test(`${mode}: the checker's default colors match index.css`, () => {
    for (const key of Object.keys(defaultColors.dark)) {
      const fromCSS = cssColor({
        table,
        name: key.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`).replace('.', '-'),
      });
      assert.ok(
        colorDistance(defaults[mode][key], fromCSS) < 1e-6,
        `${key}: checker ${formatOklch(defaults[mode][key])}, index.css ${formatOklch(fromCSS)}`,
      );
    }
  });
}

const report = checkBecketThemeContrast();
for (const result of report.results.filter((each) => each.level === 'required')) {
  test(`${result.theme}: ${result.foreground} on ${result.background} is at least ${result.minimum}:1`, () => {
    assert.ok(result.passes, `${result.use} (${result.theme}) is ${result.ratio}:1`);
  });
}

test('FileUpload drag state: the border is at least 3:1 on its fill in both themes, as index.css ships it', () => {
  // The border tells a drop target apart while dragging (WCAG 1.4.11). Each theme sets its own
  // border and fill, so the tokens are read from the built rules, not restated here.
  // style-check keep: resolved once; inlined, every theme and property would resolve all colors again.
  const colors = resolveBecketColors();
  const dragging = '.beckui--fileUpload__dropzone[data-dragging] {';
  for (const [mode, selector] of [
    ['dark', dragging],
    ['light', `[data-theme='light'] ${dragging}`],
  ]) {
    const [border, fill] = ['border-color', 'background-color'].map((property) => {
      const name = block(selector).match(
        new RegExp(`${property}: var\\(--beckui--colors-([\\w-]+)\\)`),
      )?.[1];
      assert.ok(name, `${selector} sets no ${property} token`);
      return colors[mode][name.replace(/-(\d+)$/, '.$1')];
    });
    const ratio = contrastRatio(border, fill);
    assert.ok(ratio >= 3, `${mode}: the drag border is ${ratio.toFixed(2)}:1 on its fill`);
  }
});

test('the default theme has no known gaps left', () => {
  assert.deepEqual(report.knownGaps, []);
  assert.deepEqual(report.advisories, report.knownGaps);
  assert.equal(report.passes, true);
});

test('every known-gap pair names its MAV issue and the version it must be fixed by', () => {
  for (const pair of contrastPairs.filter((each) => each.level === 'known-gap')) {
    assert.match(pair.issue, /^MAV-\d+$/, `${pair.foreground}/${pair.background}`);
    assert.match(pair.until, /^\d+\.\d+\.\d+$/, `${pair.foreground}/${pair.background}`);
  }
});

test('a known gap fails like a required pair once the version reaches its until', async () => {
  // The default theme has no gap left to expire, so a copy of the checker gets one that fails in
  // both themes: no canvas text reaches 21:1.
  const copy = mkdtempSync(join(tmpdir(), 'becket-contrast-'));
  try {
    cpSync(new URL('./color.mjs', import.meta.url), join(copy, 'color.mjs'));
    writeFileSync(
      join(copy, 'contrast.mjs'),
      readFileSync(new URL('./contrast.mjs', import.meta.url), 'utf8').replace(
        'export const contrastPairs = [\n',
        "export const contrastPairs = [\n  { foreground: 'text', background: 'background', minimum: 21, level: 'known-gap', issue: 'MAV-1', until: '0.10.0', use: 'synthetic gap' },\n",
      ),
    );
    const { checkBecketThemeContrast: checkWithGap } = await import(
      pathToFileURL(join(copy, 'contrast.mjs')).href
    );
    for (const version of ['0.8.1', '0.9.0', '0.9.99']) {
      const tolerated = checkWithGap({}, { version });
      assert.equal(tolerated.passes, true, version);
      assert.equal(tolerated.knownGaps.length, 2, version);
    }
    for (const version of ['0.10.0-rc.1', '0.10.0', '0.11.0', '1.0.0']) {
      const expired = checkWithGap({}, { version });
      assert.equal(expired.passes, false, version);
      assert.deepEqual(expired.knownGaps, [], version);
      assert.equal(expired.failures.length, 2, version);
    }
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
});

test('focus ring and indicator pairs are required and pass 3:1 in dark and in light', () => {
  const results = report.results.filter((result) =>
    [
      'focusRing/background',
      'focusRing/surface',
      'indicator/background',
      'indicator/surface',
      'textOnIndicator/indicator',
    ].includes(`${result.foreground}/${result.background}`),
  );
  assert.equal(results.length, 10);
  for (const result of results) {
    assert.equal(result.level, 'required');
    assert.ok(result.minimum === 3 && result.passes, `${result.foreground} ${result.theme}`);
  }
  assert.deepEqual(
    report.knownGaps.filter((result) => result.foreground === 'primary'),
    [],
  );
});

test('a focus ring too light for the light canvas fails the check', () => {
  const lowered = checkBecketThemeContrast({ colors: { focusRing: 'oklch(0.75 0.15 78)' } });
  assert.equal(lowered.passes, false);
  assert.deepEqual(
    lowered.failures.map((result) => `${result.theme}:${result.foreground}/${result.background}`),
    ['light:focusRing/background', 'light:focusRing/surface'],
  );
});

test('every pair names tokens the resolver knows', () => {
  for (const pair of contrastPairs) {
    assert.ok(
      defaults.dark[pair.foreground] && defaults.dark[pair.background],
      `${pair.foreground}/${pair.background}`,
    );
  }
});

test('contrastRatio: black on white is 21:1, a color on itself is 1:1', () => {
  assert.equal(Number(contrastRatio('#000', '#fff').toFixed(2)), 21);
  assert.equal(contrastRatio('#777777', '#777777'), 1);
  // WebAIM reference: #767676 on white is 4.54:1.
  assert.equal(Number(contrastRatio('#767676', '#ffffff').toFixed(2)), 4.54);
});

test('parseColor: hex, rgb(), hsl() and oklch() give the same ratio for the same color', () => {
  const ratios = [
    '#0a3d91',
    '#0A3D91',
    'rgb(10, 61, 145)',
    'rgb(10 61 145 / 50%)',
    'hsl(217.33 87.1% 30.39%)',
    formatOklch(parseColor('#0a3d91')),
  ].map((format) => contrastRatio(format, '#ffffff'));
  for (const ratio of ratios) assert.ok(Math.abs(ratio - ratios[0]) < 0.01, `${ratios.join(', ')}`);
});

test('parseColor: unsupported input returns null, and contrastRatio says what it accepts', () => {
  assert.equal(parseColor('papayawhip'), null);
  assert.equal(parseColor('#12345'), null);
  assert.throws(() => contrastRatio('brand-blue', '#fff'), /hex, rgb\(\), hsl\(\) or oklch\(\)/);
});

test('toGamut lowers chroma only, and out-of-gamut colors still get a ratio', () => {
  const wild = parseColor('oklch(0.7 0.4 150)');
  const mapped = toGamut(wild);
  assert.equal(mapped.L, wild.L);
  assert.equal(mapped.h, wild.h);
  assert.ok(mapped.C < wild.C);
  assert.ok(contrastRatio(wild, '#000') > 1);
});

test('a theme that fails says which pair and by how much', () => {
  const failing = checkBecketThemeContrast({ colors: { primary: '#0a3d91' } });
  assert.equal(failing.passes, false);
  const label = failing.failures.find(
    (result) => result.background === 'primary' && result.theme === 'dark',
  );
  assert.ok(label && label.ratio < 4.5, JSON.stringify(failing.failures));
});
