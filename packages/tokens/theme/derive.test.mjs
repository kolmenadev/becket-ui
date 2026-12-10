import assert from 'node:assert/strict';
import { test } from 'node:test';

import { colorDistance, parseColor } from './color.mjs';
import { checkBecketThemeContrast } from './contrast.mjs';
import { deriveBecketTheme } from './derive.mjs';
import { defineBecketTheme } from './index.mjs';

for (const [name, brand] of Object.entries({
  'dark navy': ['#0a3d91'],
  neon: ['#39ff14', '#ff00ff'],
  pastel: ['#ffd1dc', '#c1e1c1', '#aec6cf'],
  'near-black': ['#111111'],
  'near-white': ['#fafafa'],
  'red as primary': ['#d0021b', '#222222'],
  mono: ['#808080'],
  'deep purple': ['oklch(0.35 0.18 300)'],
  'bright yellow': ['#ffcc00', '#003366'],
  'teal and coral': ['rgb(0 128 128)', 'hsl(16 100% 66%)', '#2f4858'],
  'forest green': ['#228b22'],
  'out of gamut': ['oklch(0.7 0.4 150)'],
})) {
  test(`${name}: required pairs reach their threshold in both themes`, () => {
    const { theme, contrast, notes } = deriveBecketTheme({ brand });
    assert.equal(
      contrast.passes,
      true,
      contrast.failures
        .map((failure) => `${failure.theme} ${failure.use}: ${failure.ratio}`)
        .join('\n'),
    );
    // The report is the checker's own verdict, not a copy.
    assert.deepEqual(checkBecketThemeContrast(theme), contrast);
    assert.ok(notes.some((note) => note.token === 'primary'));
  });
}

test('the brand hue never changes, only lightness and chroma', () => {
  const { theme } = deriveBecketTheme({ brand: ['#0a3d91'] });
  for (const value of [theme.colors.primary, theme.colors.link.dark, theme.colors.link.light]) {
    assert.ok(Math.abs(parseColor(value).h - parseColor('#0a3d91').h) < 0.5, value);
  }
});

test('a brand color that already passes is used exactly', () => {
  const { theme, notes } = deriveBecketTheme({ brand: ['#0a3d91'] });
  assert.ok(colorDistance(parseColor(theme.colors.link.light), parseColor('#0a3d91')) < 0.001);
  assert.match(notes.find((note) => note.token === 'link').reason, /used as is in light/);
  assert.ok(
    colorDistance(
      parseColor(deriveBecketTheme({ brand: ['#ffcc00'] }).theme.colors.primary),
      parseColor('#ffcc00'),
    ) < 0.001,
  );
});

test('pinned values are kept exactly, and a failing one is reported with its ratio', () => {
  const { theme, contrast, notes } = deriveBecketTheme({
    brand: ['#0a3d91'],
    pinned: { primary: '#0a3d91' },
  });
  assert.equal(theme.colors.primary, '#0a3d91');
  assert.match(
    notes.find((note) => note.token === 'primary' && /Pinned/.test(note.reason)).reason,
    /kept exactly/,
  );
  assert.equal(contrast.passes, false);
  // The label on the pinned primary.
  assert.ok(contrast.failures.find((failure) => failure.background === 'primary').ratio < 4.5);
});

test('a pinned canvas moves the colors on it, not the canvas', () => {
  const pinned = { background: { dark: 'oklch(0.3 0.05 260)', light: 'oklch(0.99 0.01 260)' } };
  const { theme, contrast } = deriveBecketTheme({ brand: ['#3366ff'], pinned });
  assert.deepEqual(theme.colors.background, pinned.background);
  assert.equal(contrast.passes, true, JSON.stringify(contrast.failures));
});

test('the output passes straight to defineBecketTheme', () => {
  const { theme } = deriveBecketTheme({ brand: ['#0a3d91', '#f5a623'] });
  const css = defineBecketTheme(theme);
  assert.match(css, /--beckui--colors-primary: oklch\(/);
  assert.match(css, /\[data-theme='light'\] \{[\s\S]*--beckui--colors-link: oklch\(/);
});

test('same input, same output', () => {
  assert.deepEqual(
    deriveBecketTheme({ brand: ['#0a3d91', '#f5a623'] }),
    deriveBecketTheme({ brand: ['#0a3d91', '#f5a623'] }),
  );
});

test('bad input says what to pass', () => {
  assert.throws(() => deriveBecketTheme({ brand: [] }), /one to three brand colors/);
  assert.throws(() => deriveBecketTheme({ brand: ['a', 'b', 'c', 'd'] }), /one to three/);
  assert.throws(
    () => deriveBecketTheme({ brand: ['brand blue'] }),
    /Can't read the brand color "brand blue"/,
  );
});

test('a red brand gets a note about danger', () => {
  const { notes } = deriveBecketTheme({ brand: ['#d0021b'] });
  assert.ok(notes.some((note) => note.token === 'danger'));
});

test('a violet brand gets a violet focus ring and checked mark, and every tier 2 pair passes in both themes', () => {
  const { theme, contrast } = deriveBecketTheme({ brand: ['#7c3aed'] });
  for (const value of [
    theme.colors.focusRing.dark,
    theme.colors.focusRing.light,
    theme.colors.indicator.light,
  ]) {
    assert.ok(Math.abs(parseColor(value).h - parseColor('#7c3aed').h) < 0.5, value);
  }
  assert.deepEqual(
    contrast.results
      .filter((result) =>
        /\b(borderControl|focusRing|indicator|surfaceRaised|surfaceSubtle|surfaceHover|fillNeutral|fillNeutralHover|textOnNeutral|textOnBrand|warning|success)\b/.test(
          `${result.foreground} ${result.background}`,
        ),
      )
      // MAV-72 tracks the neutral fill on surface: in dark the fill is the surface color.
      .filter((result) => result.level !== 'known-gap')
      .filter((result) => result.level !== 'required' || !result.passes)
      .map((result) => `${result.theme} ${result.use}: ${result.ratio}`),
    [],
  );
});

test('a pinned canvas that breaks the control border moves it, and says so', () => {
  const { theme, contrast, notes } = deriveBecketTheme({
    brand: ['#0a3d91'],
    pinned: { surface: { dark: 'oklch(0.55 0.01 60)', light: 'oklch(0.99 0 0)' } },
  });
  assert.match(
    notes.find((note) => note.token === 'borderControl').reason,
    /3:1 on background and surface/,
  );
  assert.ok(parseColor(theme.colors.borderControl.dark).L > 0.65, theme.colors.borderControl.dark);
  assert.ok(
    contrast.results
      .filter((result) => result.foreground === 'borderControl')
      .every((result) => result.passes),
  );
});
