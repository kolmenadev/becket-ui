import { contrastRatio, formatOklch, parseColor, toGamut } from './color.mjs';
import { checkBecketThemeContrast, resolveBecketColors } from './contrast.mjs';

// Aim slightly above 4.5:1 so values rounded for CSS still pass.
const textTarget = 4.6;

function fitLightness({ color, against, minimum, direction }) {
  for (let L = color.L; L >= 0 && L <= 1; L += direction === 'lighter' ? 0.005 : -0.005) {
    const candidate = toGamut({ ...color, L });
    if (against.every((other) => contrastRatio(candidate, other) >= minimum)) return candidate;
  }
  return null;
}

function describe(color) {
  return `L ${color.L.toFixed(2)}`;
}

/**
 * @param {import('./index.d.ts').DeriveBecketThemeInput} input
 * @returns {import('./index.d.ts').DerivedBecketTheme}
 */
export function deriveBecketTheme({ brand, pinned = {} }) {
  if (!Array.isArray(brand) || brand.length === 0 || brand.length > 3) {
    throw new Error('Pass one to three brand colors, most important first.');
  }
  const seeds = brand.map((value) => {
    const color = parseColor(value);
    if (!color)
      throw new Error(`Can't read the brand color "${value}". Use hex, rgb(), hsl() or oklch().`);
    return color;
  });
  const [primarySeed] = seeds;
  // With fewer than three colors, follow the default theme's shape: secondary is the brand hue
  // turned ~45° and tertiary ~30° the other way, at the same lightness and chroma.
  const secondarySeed = seeds[1] ?? { ...primarySeed, h: (primarySeed.h + 45) % 360 };

  const notes = [];
  const colors = {};
  const note = (token, reason) => notes.push({ token, reason });

  // A whisper of the brand hue in the grays, like the default theme's warm neutrals. Below 0.012
  // the tint is invisible; above it grays start to read as a color.
  const tint = primarySeed.C < 0.02 ? 0 : 0.012;
  colors.neutral = Object.fromEntries(
    // The default theme's lightness ladder, so text and canvases keep their contrast.
    Object.entries({
      50: 0.96,
      100: 0.94,
      200: 0.89,
      300: 0.84,
      400: 0.75,
      500: 0.65,
      600: 0.55,
      700: 0.45,
      800: 0.35,
      900: 0.22,
    }).map(([step, L]) => [step, formatOklch({ L, C: tint, h: tint ? primarySeed.h : 0 })]),
  );
  colors.muted = { light: formatOklch({ L: 0.53, C: tint, h: tint ? primarySeed.h : 0 }) };
  note(
    'neutral',
    tint
      ? `Grays tinted toward the brand hue (${primarySeed.h.toFixed(0)}°), lightness unchanged.`
      : 'The brand is near-gray, so neutrals stay untinted.',
  );

  // Fit everything against the canvases the user will actually see, pinned ones included.
  const canvases = resolveBecketColors({ colors: { ...colors, ...pinned } });
  const light = [canvases.light.background, canvases.light.surface];

  const fill = ({ token, seed, label }) => {
    const fitted = fitLightness({
      color: seed,
      against: [canvases.dark.textOnBrand],
      minimum: textTarget,
      direction: 'lighter',
    });
    colors[token] = formatOklch(fitted);
    if (fitted.L !== seed.L)
      note(
        token,
        `${label} lightened from ${describe(seed)} to ${describe(fitted)} so dark button labels reach 4.5:1.`,
      );
    else note(token, `${label} used as is.`);
  };
  fill({ token: 'primary', seed: primarySeed, label: 'Brand color 1' });
  fill({
    token: 'secondary',
    seed: secondarySeed,
    label: seeds[1] ? 'Brand color 2' : 'Derived from brand color 1 (hue +45°)',
  });
  fill({
    token: 'tertiary',
    seed: seeds[2] ?? { ...primarySeed, h: (primarySeed.h + 330) % 360 },
    label: seeds[2] ? 'Brand color 3' : 'Derived from brand color 1 (hue −30°)',
  });

  // The gradient Heading ends on tertiary over the light background (3:1 for large text), while
  // tertiary is also a fill under textOnBrand labels, so it can only move down to where both hold.
  const tertiary = parseColor(colors.tertiary);
  const headingFit = fitLightness({
    color: tertiary,
    against: [canvases.light.background],
    minimum: 3.1,
    direction: 'darker',
  });
  if (
    headingFit &&
    headingFit.L !== tertiary.L &&
    contrastRatio(headingFit, canvases.dark.textOnBrand) >= textTarget
  ) {
    colors.tertiary = formatOklch(headingFit);
    note(
      'tertiary',
      `Darkened to ${describe(headingFit)} so a gradient Heading ends at 3:1 on the light background.`,
    );
  }

  // `goal` is 4.5 for text and 3 for non-text marks (WCAG 1.4.11); the fit aims 0.1 above it, as textTarget does.
  const onCanvas = ({ token, seed, label, goal = 4.5 }) => {
    const darkFit = fitLightness({
      color: seed,
      against: [canvases.dark.background, canvases.dark.surface],
      minimum: goal + 0.1,
      direction: 'lighter',
    });
    const lightFit = fitLightness({
      color: seed,
      against: light,
      minimum: goal + 0.1,
      direction: 'darker',
    });
    if (!darkFit || !lightFit) {
      note(
        token,
        `${label} can't reach ${goal}:1 on your pinned canvas in ${darkFit ? 'light' : 'dark'}; left at the Becket default.`,
      );
      return null;
    }
    colors[token] = { dark: formatOklch(darkFit), light: formatOklch(lightFit) };
    const exact = [darkFit.L === seed.L && 'dark', lightFit.L === seed.L && 'light'].filter(
      Boolean,
    );
    note(
      token,
      exact.length === 2
        ? `${label} used as is in both themes.`
        : exact.length === 1
          ? `${label} used as is in ${exact[0]}; a ${exact[0] === 'dark' ? 'darker' : 'lighter'} shade (${describe(exact[0] === 'dark' ? lightFit : darkFit)}) in ${exact[0] === 'dark' ? 'light' : 'dark'} for ${goal}:1 on the canvas.`
          : `${label} shaded per theme (dark ${describe(darkFit)}, light ${describe(lightFit)}) for ${goal}:1 on the canvas.`,
    );
    return { dark: darkFit, light: lightFit };
  };
  const link = onCanvas({ token: 'link', seed: primarySeed, label: 'Brand color 1' });
  onCanvas({
    token: 'linkVisited',
    seed: secondarySeed,
    label: seeds[1] ? 'Brand color 2' : 'The derived secondary',
  });
  onCanvas({
    token: 'accent',
    seed: secondarySeed,
    label: seeds[1] ? 'Brand color 2' : 'The derived secondary',
  });
  // The ring and the checked mark follow the brand, as link does; without this a purple brand would keep
  // Becket's amber ring in light. The checked fill also carries text (Pagination's current page number),
  // so textOnIndicator needs 4.5:1 on it (contrast.mjs). Its ink is white in light, lighter than either
  // canvas, and neutral.900 in dark, no lighter than either canvas, so moving the fill away from its ink
  // moves it away from the canvases too and keeps their 3:1.
  if (onCanvas({ token: 'focusRing', seed: primarySeed, label: 'Brand color 1', goal: 3 })) {
    colors.indicator = Object.fromEntries(
      ['dark', 'light'].map((mode) => [
        mode,
        formatOklch(
          fitLightness({
            color: parseColor(colors.focusRing[mode]),
            against: [canvases[mode].textOnIndicator],
            minimum: textTarget,
            direction: mode === 'dark' ? 'lighter' : 'darker',
          }) ?? parseColor(colors.focusRing[mode]),
        ),
      ]),
    );
    note(
      'indicator',
      'The focus ring color, shaded where its ink needs 4.5:1, so checked marks and the focus ring match.',
    );
  }
  if (link) {
    // Hover moves away from the canvas, so it keeps (and gains) contrast.
    colors.linkHover = {
      dark: formatOklch(toGamut({ ...link.dark, L: Math.min(1, link.dark.L + 0.06) })),
      light: formatOklch(
        fitLightness({
          color: { ...link.light, L: Math.max(0, link.light.L - 0.08) },
          against: light,
          minimum: textTarget,
          direction: 'darker',
        }),
      ),
    };
    note('linkHover', 'The link color a step lighter on dark and a step darker on light.');
  }

  // These keep their Becket default unless it misses on the canvases or fills this theme makes; the
  // neutral ladder is unchanged, so usually only a pinned canvas moves them. Dark ink and marks get
  // lighter to gain contrast, light ones darker.
  for (const { token, goal, on } of [
    { token: 'text', goal: 4.5, on: ['background', 'surface'] },
    { token: 'muted', goal: 4.5, on: ['background', 'surface'] },
    { token: 'warning', goal: 4.5, on: ['background', 'surface'] },
    { token: 'success', goal: 4.5, on: ['background', 'surface'] },
    {
      token: 'borderControl',
      goal: 3,
      on: ['background', 'surface', 'surfaceRaised', 'surfaceSubtle'],
    },
    { token: 'textOnNeutral', goal: 4.5, on: ['fillNeutral', 'fillNeutralHover'] },
  ]) {
    if (pinned[token]) continue;
    const current = resolveBecketColors({ colors: { ...colors, ...pinned } });
    const [darkFit, lightFit] = [
      ['dark', 'lighter'],
      ['light', 'darker'],
    ].map(([mode, direction]) =>
      fitLightness({
        color: current[mode][token],
        against: on.map((key) => current[mode][key]),
        minimum: goal + 0.1,
        direction,
      }),
    );
    if (!darkFit || !lightFit) {
      note(
        token,
        `Can't reach ${goal}:1 on ${on.join(' and ')} in ${darkFit ? 'light' : 'dark'}; left at the Becket default.`,
      );
      continue;
    }
    if (darkFit.L === current.dark[token].L && lightFit.L === current.light[token].L) continue;
    colors[token] = { dark: formatOklch(darkFit), light: formatOklch(lightFit) };
    note(token, `Adjusted so it stays at ${goal}:1 on ${on.join(' and ')}.`);
  }

  // Within 20° of Becket's danger hue (25°).
  const fromDanger = Math.abs(primarySeed.h - 25);
  if (primarySeed.C >= 0.08 && Math.min(fromDanger, 360 - fromDanger) < 20) {
    note(
      'danger',
      'Your brand is red, like error text. Danger stays Becket red; make sure errors also carry an icon or text, not color alone.',
    );
  }

  for (const [token, value] of Object.entries(pinned)) {
    if (token === 'neutral') colors.neutral = { ...colors.neutral, ...value };
    else colors[token] = value;
    note(token, 'Pinned by you, kept exactly.');
  }

  const theme = { colors };
  return { theme, notes, contrast: checkBecketThemeContrast(theme) };
}
