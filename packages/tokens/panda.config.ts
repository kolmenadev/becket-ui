import { defineConfig } from '@pandacss/dev';
import {
  alignValues,
  basisValues,
  becketPrefix,
  becketPreset,
  directionValues,
  displayValues,
  gapValues,
  growValues,
  justifyValues,
  minChildWidthValues,
  offScaleGapValues,
  orderValues,
  shrinkValues,
  textColorValues,
  textFontSizeValues,
  wrapValues,
} from './preset';
import { breakpoints } from './preset/theme-tokens';

export default defineConfig({
  preflight: true,
  include: ['../react/src/**/*.{js,ts,jsx,tsx}'],
  // Tests aren't shipped, so their JSX shouldn't add CSS: the extractor reads component props
  // such as Tooltip's `content` as style props and emits empty or test-only rules.
  exclude: ['../react/src/**/*.test.{js,ts,jsx,tsx}'],
  prefix: becketPrefix,
  jsxFramework: 'react',
  // Becket exports its own Box and Container components. Rename Panda's built-in
  // patterns so the extractor doesn't read their props as style props.
  patterns: {
    extend: {
      box: { jsxName: 'PandaBox' },
      container: { jsxName: 'PandaContainer' },
    },
  },
  outdir: 'styled-system',
  // The React package imports the generated system as @becket-ui/tokens/* (and css from the root
  // entry). Panda 2 only extracts calls from the modules listed here; without this, css() and
  // pattern styles in components (SimpleGrid's child rules, say) never reach index.css.
  importMap: ['@becket-ui/tokens', { css: '@becket-ui/tokens' }],
  // Relative imports in the generated runtime and declarations end in .js, which TypeScript's
  // nodenext resolution requires (MAV-121).
  forceImportExtension: true,
  // Panda 2 no longer adds preset-base on its own once `presets` is set: without it, every
  // pattern except box and container (stack, flex, grid…) and the base utilities go missing.
  presets: ['@pandacss/preset-base', '@pandacss/preset-panda', becketPreset],
  // Every list comes from preset/style-values.ts, so the values MAV-194 types and MAV-357 checks
  // are the ones index.css ships.
  staticCss: {
    recipes: '*',
    css: [
      {
        properties: {
          gap: [...gapValues],
          flexDirection: [...directionValues],
          alignItems: [...alignValues],
          justifyContent: [...justifyValues],
          flexWrap: [...wrapValues],
          display: [...displayValues],
        },
        conditions: ['base', ...Object.keys(breakpoints)],
      },
      {
        properties: {
          // Base only, as before: these leave in rc.1 (MAV-194), so they get no new responsive classes.
          gap: [...offScaleGapValues],
          flexGrow: [...growValues],
          flexShrink: [...shrinkValues],
          flexBasis: [...basisValues],
          order: [...orderValues],
          fontSize: [...textFontSizeValues],
          color: [...textColorValues],
          // A boolean utility: its one value is "on", not a list to keep in style-values.ts.
          truncate: ['true'],
          // SimpleGrid's minChildWidth becomes this template (Panda's grid pattern).
          gridTemplateColumns: minChildWidthValues.map((width) => `repeat(auto-fit, minmax(${width}, 1fr))`),
        },
      },
      // Grid / GridItem (12-column layout): every count and span, at every breakpoint.
      {
        properties: {
          gridTemplateColumns: Array.from({ length: 12 }, (_, i) => `repeat(${i + 1}, minmax(0, 1fr))`),
          gridColumn: [...Array.from({ length: 12 }, (_, i) => `span ${i + 1} / span ${i + 1}`), '1 / -1'],
        },
        conditions: ['base', ...Object.keys(breakpoints)],
      },
    ],
  },
});
