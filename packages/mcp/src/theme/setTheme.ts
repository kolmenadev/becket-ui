import {
  becketPublicColorKeys,
  checkBecketThemeContrast,
  defineBecketTheme,
  deriveBecketTheme,
  formatOklch,
  resolveBecketColors,
  type BecketColorToken,
  type BecketContrastReport,
  type BecketTheme,
  type BecketThemeColors,
} from '@becket-ui/tokens/theme';

import type { Data } from '../data';

export type SetThemeInput = {
  brand?: string[];
  colors?: Record<string, string | Record<string, string>>;
  fonts?: Record<string, string>;
  radii?: Record<string, string>;
  fontSizes?: Record<string, string>;
  spacing?: Record<string, string>;
  sizes?: Record<string, string>;
  density?: Record<string, Record<string, { px?: string; py?: string }>>;
};

// as const: literal group names, so `input[group]` type-checks against SetThemeInput.
const groups = ['colors', 'fonts', 'radii', 'fontSizes', 'spacing', 'sizes', 'density'] as const;

export function setTheme({ input, data }: { input: SetThemeInput; data: Data }): string {
  const notes: { token: string; reason: string }[] = [];
  const theme: BecketTheme = {};

  // px → rem (em for the text unit), so browser text-size settings still scale it (WCAG 1.4.4).
  // as const: literal group names, so `input[group]` type-checks.
  for (const group of ['spacing', 'fontSizes', 'radii'] as const) {
    if (!input[group]) continue;
    const cleaned: Record<string, string> = {};
    for (const [key, value] of Object.entries(input[group])) {
      const px = value.trim().match(/^(-?\d*\.?\d+)px$/);
      cleaned[key] = px
        ? `${Number((Number(px[1]) / 16).toFixed(4))}${group === 'spacing' && key === 'textUnit' ? 'em' : 'rem'}`
        : value;
      if (px) {
        notes.push({
          token: `${group}.${key}`,
          reason: `${value} written as ${cleaned[key]} so browser text-size settings still scale it (WCAG 1.4.4).`,
        });
      }
    }
    theme[group] = cleaned;
  }

  if (input.fonts) {
    const generic = [
      'sans-serif',
      'serif',
      'monospace',
      'system-ui',
      'ui-sans-serif',
      'ui-monospace',
      'ui-serif',
      'cursive',
      'fantasy',
    ];
    const fonts: Record<string, string> = {};
    for (const [key, family] of Object.entries(input.fonts)) {
      const names = family
        .split(',')
        .map((name) => name.trim())
        .filter(Boolean);
      // Multi-word family names need quotes in CSS; generic families must not have them.
      const quoted = names.map((name) =>
        /^['"]/.test(name) || !/\s/.test(name) || generic.includes(name) ? name : `'${name}'`,
      );
      if (
        (key !== 'sans' && key !== 'mono') ||
        names.some((name) => generic.includes(name.toLowerCase()))
      ) {
        fonts[key] = quoted.join(', ');
        continue;
      }
      fonts[key] = [
        ...quoted,
        key === 'sans'
          ? "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
          : "ui-monospace, 'SF Mono', Menlo, Consolas, monospace",
      ].join(', ');
      notes.push({
        token: `fonts.${key}`,
        reason: `System fallbacks added after ${family}, so text renders before (or without) the webfont.`,
      });
    }
    theme.fonts = fonts;
    notes.push({
      token: 'fonts',
      reason:
        'Becket only names the font. Load the webfont in your app (@font-face or your font host) and check its license covers the web.',
    });
  }

  if (input.sizes) theme.sizes = input.sizes;
  // Zod already checked the shape; defineBecketTheme below rejects unknown component or size keys.
  if (input.density) theme.density = input.density as BecketTheme['density'];

  let contrast: BecketContrastReport;
  try {
    if (input.brand?.length) {
      const derived = deriveBecketTheme({
        brand: input.brand,
        // Same as above: defineBecketTheme validates the color keys.
        pinned: input.colors as BecketThemeColors | undefined,
      });
      theme.colors = derived.theme.colors;
      notes.unshift(...derived.notes);
    } else if (input.colors) {
      // Same as above: defineBecketTheme validates the color keys.
      theme.colors = input.colors as BecketThemeColors;
    }
    // defineBecketTheme validates every key; run it before the contrast check so typos come first.
    defineBecketTheme(theme);
    contrast = checkBecketThemeContrast(theme);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const path = message.match(/Unknown Becket theme key "(?:theme\.)?([^"]+)"/)?.[1];
    if (!path) return `${message} Nothing was generated.`;
    const [group] = path.split('.');
    const keys: Record<string, readonly string[]> = {
      colors: [...becketPublicColorKeys, 'neutral'],
      fonts: ['sans', 'mono'],
      radii: ['none', 'sm', 'md', 'lg', 'xl', 'full'],
      fontSizes: ['base', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl'],
      spacing: ['unit', 'textUnit', 'xs', 'sm', 'md', 'lg', 'xl'],
      sizes: ['field'],
    };
    return `${message}. Did you mean ${
      // What people call Becket tokens, mapped to the real key; otherwise list the group's keys.
      new Map([
        ['colors.brand', 'brand (a top-level list of one to three colors)'],
        ['colors.main', 'colors.primary'],
        ['colors.primaryColor', 'colors.primary'],
        ['colors.secondaryColor', 'colors.secondary'],
        ['colors.bg', 'colors.background'],
        ['colors.backgroundColor', 'colors.background'],
        ['colors.foreground', 'colors.text'],
        ['colors.textColor', 'colors.text'],
        // The keys removed before 1.0 (MAV-288), still in older themes.
        ['colors.lightBackground', 'colors.background: { light }'],
        ['colors.lightText', 'colors.text: { light }'],
        ['colors.error', 'colors.danger'],
        ['colors.gray', 'colors.neutral'],
        ['colors.grey', 'colors.neutral'],
        ['fonts.body', 'fonts.sans'],
        ['fonts.heading', 'fonts.sans (Becket uses one sans family for headings and body)'],
        ['fonts.code', 'fonts.mono'],
        ['radii.default', 'radii.md'],
        ['fontSizes.root', 'fontSizes.base'],
        ['spacing.base', 'spacing.unit'],
      ]).get(path) ??
      `one of ${(keys[group] ?? groups).map((key) => (keys[group] ? `${group}.${key}` : key)).join(', ')}`
    }? Nothing was generated.`;
  }

  const required = contrast.results.filter((result) => result.level === 'required');
  // style-check keep: resolved once for every color token below; inlined, each token would resolve the whole theme.
  const resolved = resolveBecketColors(theme);
  // style-check keep: the DESIGN.md frontmatter and its sections both read every group.
  const design: {
    colors: { token: string; dark: string; light: string }[];
    typography: [string, string][];
    spacing: [string, string][];
    rounded: [string, string][];
    shadows: [string, string][];
  } = {
    // A new theme shouldn't reach for a deprecated token, so those are left out (MAV-364).
    colors: data.theme.colors
      .filter(({ deprecated }) => !deprecated)
      .map(({ token }) => {
        // as: the rest of data.theme's colors are Becket's own tokens, all of which resolveBecketColors covers.
        const key = token.replace(/-(\w)/g, (_, letter: string) =>
          letter.toUpperCase(),
        ) as BecketColorToken;
        return {
          token,
          dark: formatOklch(resolved.dark[key]),
          light: formatOklch(resolved.light[key]),
        };
      }),
    typography: [],
    spacing: [],
    rounded: [],
    shadows: [],
  };
  // as const: each row's label indexes `design` and its key indexes `theme`.
  for (const [label, key, defaults = [], base] of [
    ['typography', 'fonts', data.theme.fonts, undefined],
    ['typography', 'fontSizes', data.theme['font-sizes'], 'base'],
    ['spacing', 'spacing', data.theme.spacing, 'unit'],
    ['rounded', 'radii', data.theme.radii, undefined],
    ['shadows', undefined, data.theme.shadows, undefined],
  ] as const) {
    const overrides: Record<string, string> = (key && theme[key]) || {};
    for (const { token, value, deprecated } of defaults) {
      // The named steps only: the numeric scale and the text-* steps follow from them. A deprecated
      // step is left out like the deprecated colors; get_theme still shows it.
      if (/^\d+$|^text-(?!unit$)/.test(token) || deprecated) continue;
      const camel = token.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase());
      // In index.css each step is a multiple of its base, so a step the input leaves alone scales with it.
      const ratio = Number(
        (
          parseFloat(value) / parseFloat(defaults.find((step) => step.token === base)?.value ?? '')
        ).toFixed(4),
      );
      design[label].push([
        camel,
        overrides[camel] ??
          (!base || !overrides[base] || token === 'text-unit'
            ? value
            : /^[\d.]+rem$/.test(overrides[base])
              ? `${Number((parseFloat(overrides[base]) * ratio).toFixed(4))}rem`
              : `calc(${overrides[base]} * ${ratio})`),
      ]);
    }
  }
  return [
    ...(!input.brand?.length &&
    !groups.some((group) => input[group] && Object.keys(input[group]).length > 0)
      ? [
          `Nothing to set. Pass brand colors (\`brand: ["#0a3d91"]\`) and/or exact tokens: ${groups.join(', ')}. To start from a logo, image URL or brand manual, call suggest_theme first. The DESIGN.md below describes Becket's default theme.`,
        ]
      : [
          `# Becket theme${contrast.passes ? '' : ' (contrast failures, see below)'}`,
          '## Contrast',
          [
            contrast.passes
              ? `All ${required.length} required pairs reach their threshold in dark and light.`
              : `${contrast.failures.length} of ${required.length} required pairs below threshold. Don't ship this theme as is.`,
            // Failures and known gaps together are every failing result.
            contrast.results.some((result) => !result.passes)
              ? [
                  '| theme | where | ratio | needs | result |',
                  '| --- | --- | --- | --- | --- |',
                  ...[
                    ...contrast.failures.map((result) => ({ result, label: '**FAIL**' })),
                    ...contrast.knownGaps.map((result) => ({ result, label: 'known gap' })),
                  ].map(
                    ({ result, label }) =>
                      `| ${result.theme} | ${result.use} | ${result.ratio}:1 | ${result.minimum}:1 | ${label} |`,
                  ),
                ].join('\n')
              : null,
            contrast.knownGaps.length
              ? `Known gaps aren't enforced yet because Becket's own default theme misses them too, but fix them when you can. Each names the Becket issue that fixes it and the release it's due in: ${[
                  ...new Set(
                    contrast.knownGaps.map(
                      (result) => `${result.note} (${result.issue}, due in ${result.until})`,
                    ),
                  ),
                ].join(' ')}`
              : null,
          ]
            .filter(Boolean)
            .join('\n\n'),
          '## Theme CSS',
          `Write this to a file such as \`src/becket-theme.css\` and import it right after \`@becket-ui/tokens/index.css\`. It's unlayered, so it wins over Becket's defaults. Keep \`data-theme\` on <html>.\n\n\`\`\`css\n${defineBecketTheme(theme)}\`\`\``,
          '## Same theme in code',
          `\`\`\`ts\nimport { defineBecketTheme } from '@becket-ui/tokens/theme';\n\nexport const becketTheme = defineBecketTheme(${JSON.stringify(theme, null, 2)});\n\`\`\`\nPrefer the CSS file above; injecting \`becketTheme\` in a <style> tag after index.css works too. Use one, not both.`,
          notes.length
            ? `## Why each value\n${notes.map((note) => `- ${note.token}: ${note.reason}`).join('\n')}`
            : null,
          '## Next',
          contrast.passes
            ? "Show the user the brand colors and any value that was shaded for contrast, then write the CSS file. Don't hand-edit colors afterwards; call set_theme again so they stay checked."
            : `Tell the user which pairs fail and why. ${input.brand?.length ? 'Offer to unpin the failing color so Becket shades it,' : 'Offer to pass the color as `brand` instead of an exact token, so Becket shades it,'} or to pick another value, then call set_theme again. Don't write a failing theme without the user's say-so.`,
        ]),
    '## DESIGN.md',
    `For design tools that read a DESIGN.md (such as Impeccable), write this to \`DESIGN.md\` at the app root, so they check the app against Becket's values instead of reporting them as drift. Call set_theme again after changing the theme.\n\n\`\`\`md\n${[
      '---',
      'name: Becket UI theme',
      'colors:',
      ...design.colors.map(({ token, dark, light }) =>
        dark === light
          ? `  ${token}: ${JSON.stringify(dark)}`
          : `  ${token}: { dark: ${JSON.stringify(dark)}, light: ${JSON.stringify(light)} }`,
      ),
      // as const: each label indexes `design`.
      ...(['typography', 'spacing', 'rounded', 'shadows'] as const).flatMap((label) => [
        `${label}:`,
        ...design[label].map(([token, value]) => `  ${token}: ${JSON.stringify(value)}`),
      ]),
      '---',
      '',
      '## Overview',
      '',
      'Becket UI theme for a React app built with @becket-ui/react, in dark and light. Every value is a Becket token; components take token names as props (gap="md", color="muted"), never literal values.',
      '',
      '## Colors',
      '',
      '| token | dark | light | meaning |',
      '| --- | --- | --- | --- |',
      ...design.colors.map(
        ({ token, dark, light }) =>
          `| ${token} | ${dark} | ${light} | ${
            new Map([
              ['primary', 'brand, main actions'],
              ['danger', 'errors, destructive actions'],
              ['warning', 'caution'],
              ['success', 'success, confirmation'],
              ['info', 'neutral information'],
              ['link', 'links'],
            ]).get(token) ?? ''
          } |`,
      ),
      '',
      '## Typography',
      '',
      ...design.typography.map(([token, value]) => `- ${token}: ${value}`),
      '',
      '## Layout',
      '',
      'Spacing scale; gap, padding and margin props take these names.',
      '',
      ...design.spacing.map(([token, value]) => `- ${token}: ${value}`),
      '',
      '## Elevation & Depth',
      '',
      ...design.shadows.map(([token, value]) => `- ${token}: ${value}`),
      '',
      '## Shapes',
      '',
      ...design.rounded.map(([token, value]) => `- ${token}: ${value}`),
      '',
      '## Components',
      '',
      'Use @becket-ui/react components; call list_components for the set.',
      '',
      "## Do's and Don'ts",
      '',
      '- Do use Becket components (Stack, Text, Button, TextField…) instead of raw elements.',
      "- Don't style with literal colors, pixel values or `.beckui--*` classes; use props and token names.",
      '- Do use color for meaning (danger, warning, success, info), never as decoration.',
    ].join('\n')}\n\`\`\``,
  ]
    .filter(Boolean)
    .join('\n\n');
}
