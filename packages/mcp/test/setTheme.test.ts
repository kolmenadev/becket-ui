import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { formatOklch, parseColor } from '@becket-ui/tokens/theme';
import { beforeAll, describe, expect, it } from 'vitest';

import { loadData, type Data } from '../src/data';
import { setTheme as setThemeWith, type SetThemeInput } from '../src/theme/setTheme';

const dataDir = join(__dirname, '..', 'dist', 'data');
let data: Data;

beforeAll(() => {
  if (!existsSync(dataDir))
    throw new Error('Run `pnpm -F @becket-ui/mcp build` first (generates dist/data).');
  data = loadData(dataDir);
});

// style-check keep: every case calls it; the data is the same built catalog each time.
const setTheme = (input: SetThemeInput) => setThemeWith({ input, data });

// style-check keep: the DESIGN.md cases below each read the file out of the result.
const designOf = (text: string) =>
  text.match(/## DESIGN\.md[\s\S]*?```md\n([\s\S]*?)\n```/)?.[1] ?? '';

describe('set_theme', () => {
  it('builds a full theme from one brand color and explains the shaded values', () => {
    const text = setTheme({ brand: ['#0a3d91'] });
    expect(text).toContain('All 104 required pairs reach their threshold in dark and light.');
    expect(text).toMatch(
      /```css\n:root, \[data-theme\] \{\n[\s\S]*--beckui--colors-primary: oklch\(/,
    );
    expect(text).toContain(":root, [data-theme='dark'] {");
    expect(text).toContain("\n[data-theme='light'] {");
    expect(text).toContain('Keep `data-theme` on <html>.');
    expect(text).toContain("import { defineBecketTheme } from '@becket-ui/tokens/theme';");
    expect(text).toMatch(/- primary: Brand color 1 lightened from L 0\.39/);
    expect(text).toMatch(/- link: Brand color 1 used as is in light/);
  });

  it('takes the tier 2 color keys and checks them like the rest', () => {
    const text = setTheme({
      colors: { borderControl: { dark: 'oklch(0.4 0.01 60)', light: 'oklch(0.6 0.01 60)' } },
    });
    expect(text).toContain('--beckui--colors-border-control: oklch(0.4 0.01 60);');
    expect(text).toMatch(
      /\| dark \| control border \(input, select, checkbox, radio, switch track\) on background \| \d\.\d+:1 \| 3:1 \| \*\*FAIL\*\* \|/,
    );
  });

  it('enforces the label over the tertiary end of a gradient', () => {
    // The tertiary Becket shipped before MAV-166 raised it.
    const text = setTheme({ colors: { tertiary: 'oklch(0.60 0.16 48)' } });
    expect(text).toMatch(
      /\| light \| label over the tertiary end of a gradient fill \| 4\.13:1 \| 4\.5:1 \| \*\*FAIL\*\* \|/,
    );
  });

  it('keeps exact tokens and reports the pairs they fail, without calling it shippable', () => {
    const text = setTheme({ colors: { primary: '#0a3d91' } });
    // Re-serialised: #0a3d91 in OKLCH.
    expect(text).toContain('--beckui--colors-primary: oklch(0.3856 0.1483 260.54);');
    expect(text).toMatch(/\d+ of 104 required pairs below threshold/);
    expect(text).toMatch(
      /\| dark \| label on a filled primary control \| 1\.\d+:1 \| 4\.5:1 \| \*\*FAIL\*\* \|/,
    );
    expect(text).toContain('pass the color as `brand`');
  });

  it('pins exact colors next to brand colors', () => {
    const text = setTheme({
      brand: ['#0a3d91'],
      colors: { background: { dark: 'oklch(0.18 0.03 260)', light: '#ffffff' } },
    });
    expect(text).toContain('--beckui--colors-background: oklch(0.18 0.03 260);');
    expect(text).toContain('--beckui--colors-background: oklch(1 0 0);');
    expect(text).toContain('- background: Pinned by you, kept exactly.');
    expect(text).toContain('required pairs reach their threshold');
  });

  it('writes px lengths as rem (and the text unit as em)', () => {
    const text = setTheme({
      spacing: { unit: '4px', textUnit: '4px' },
      fontSizes: { base: '15px' },
      radii: { md: '4px' },
    });
    expect(text).toContain('--beckui--spacing-unit: 0.25rem;');
    expect(text).toContain('--beckui--spacing-text-unit: 0.25em;');
    expect(text).toContain('--beckui--font-sizes-base: 0.9375rem;');
    expect(text).toContain('--beckui--radii-md: 0.25rem;');
    expect(text).toContain('4px written as 0.25rem');
  });

  it('adds system fallbacks to a brand font and says the app loads it', () => {
    const text = setTheme({
      fonts: { sans: 'Neue Haas Grotesk', mono: 'JetBrains Mono, monospace' },
    });
    expect(text).toContain("--beckui--fonts-sans: 'Neue Haas Grotesk', system-ui");
    expect(text).toContain("--beckui--fonts-mono: 'JetBrains Mono', monospace;");
    expect(text).toContain('Load the webfont in your app');
  });

  it('names the right key for common near-misses and generates nothing', () => {
    expect(setTheme({ colors: { brand: '#fff' } })).toBe(
      'Unknown Becket theme key "colors.brand". Did you mean brand (a top-level list of one to three colors)? Nothing was generated.',
    );
    expect(setTheme({ colors: { bg: '#fff' } })).toContain('Did you mean colors.background?');
    expect(setTheme({ colors: { lightBackground: '#fff' } })).toBe(
      'Unknown Becket theme key "colors.lightBackground". Did you mean colors.background: { light }? Nothing was generated.',
    );
    expect(setTheme({ colors: { lightText: '#000' } })).toContain(
      'Did you mean colors.text: { light }?',
    );
    expect(setTheme({ fonts: { display: 'Inter' } })).toContain(
      'Did you mean one of fonts.sans, fonts.mono?',
    );
  });

  it('says what to pass when a color or the input is unreadable', () => {
    expect(setTheme({ brand: ['corporate blue'] })).toContain(
      'Can\'t read the brand color "corporate blue"',
    );
    expect(setTheme({ colors: { primary: 'corporate blue' } })).toContain(
      'Use hex, rgb(), hsl() or oklch().',
    );
    expect(setTheme({})).toContain('Nothing to set.');
  });

  it('returns a DESIGN.md whose sections come in order and whose colors match the theme CSS', () => {
    const text = setTheme({ brand: ['#0a3d91'] });
    const design = designOf(text);
    expect(design.startsWith('---\nname: Becket UI theme\ncolors:\n')).toBe(true);
    const headings = [
      '## Overview',
      '## Colors',
      '## Typography',
      '## Layout',
      '## Elevation & Depth',
      '## Shapes',
      '## Components',
      "## Do's and Don'ts",
    ];
    expect(headings.map((heading) => design.indexOf(heading))).toEqual(
      headings.map((heading) => design.indexOf(heading)).toSorted((a, b) => a - b),
    );
    expect(headings.every((heading) => design.includes(`\n${heading}\n`))).toBe(true);
    // !: the theme CSS writes primary as a color set_theme already parsed.
    expect(design).toContain(
      `  primary: ${JSON.stringify(formatOklch(parseColor(text.match(/```css\n[\s\S]*?--beckui--colors-primary: ([^;]+);/)?.[1] ?? '')!))}`,
    );
  });

  it('records overridden fonts and radii in DESIGN.md, and scales the steps of an overridden base', () => {
    const design = designOf(
      setTheme({ fonts: { sans: 'Inter' }, radii: { md: '4px' }, fontSizes: { base: '18px' } }),
    );
    expect(design).toContain(
      `  sans: ${JSON.stringify("Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif")}`,
    );
    expect(design).toContain('  md: "0.25rem"');
    expect(design).toContain('  base: "1.125rem"');
    // xs is base × 0.75 in index.css.
    expect(design).toContain('- xs: 0.8438rem');
  });

  it('describes the default theme when there is nothing to set', () => {
    const text = setTheme({});
    expect(text).toContain('Nothing to set.');
    const design = designOf(text);
    for (const { token, value, light } of data.theme.colors.filter(
      ({ deprecated }) => !deprecated,
    )) {
      // Same color, written the same way: index.css writes 0.70 and 99% where formatOklch writes 0.7 and 0.99.
      // !: every default in theme.json is a color index.css declares.
      const [dark, lightValue] = [value, light ?? value].map((color) =>
        formatOklch(parseColor(color)!),
      );
      expect(design).toContain(
        dark === lightValue
          ? `  ${token}: ${JSON.stringify(dark)}`
          : `  ${token}: { dark: ${JSON.stringify(dark)}, light: ${JSON.stringify(lightValue)} }`,
      );
    }
    for (const { token, value } of [
      ...data.theme['font-sizes'].filter(({ token }) => !token.startsWith('text-')),
      ...data.theme.radii,
    ]) {
      expect(design).toContain(`  ${token}: ${JSON.stringify(value)}`);
    }
    expect(design).toContain(
      `  sans: ${JSON.stringify(data.theme.fonts.find(({ token }) => token === 'sans')?.value)}`,
    );
    // The tokens removed before 1.0 (MAV-288) don't come back through DESIGN.md.
    expect(design).not.toMatch(/light-background|light-text/);
    expect(design).not.toMatch(/^ {2}outline:|^- outline:/m);
    expect(design).toMatch(/^- raised:/m);
  });

  it.each<SetThemeInput>([
    { colors: { primary: 'red; background: url(//x)' } },
    { brand: ['#0a3d91'], colors: { background: '#fff}</style><script>' } },
    { fonts: { sans: 'Inter}</style><script>' } },
    { radii: { md: '4px; x:y' } },
    { density: { button: { md: { px: '1rem;color:red' } } } },
  ])('refuses a value that would write more than the token, and generates nothing: %j', (input) => {
    const text = setTheme(input);
    expect(text).toMatch(/^(Not a CSS|Can't read)/);
    expect(text).toContain('Nothing was generated.');
    expect(text).not.toContain('```css');
  });
});
