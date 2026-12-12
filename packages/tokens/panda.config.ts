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
  // Tests, stories and the Storybook helpers aren't shipped, so their css() calls shouldn't add CSS
  // to every app's index.css: stories style their demo boxes with `style` and token variables
  // (MAV-396), and stories.classes.test.tsx fails on a story class index.css doesn't ship.
  exclude: [
    '../react/src/**/*.test.{js,ts,jsx,tsx}',
    '../react/src/**/*.stories.tsx',
    '../react/src/helpers/storybook*',
  ],
  prefix: becketPrefix,
  jsxFramework: 'react',
  // Becket's components take props named like CSS properties (Pagination's `page`, SimpleGrid's
  // `columns`), and Panda read them as style props wherever a story or component rendered one, so
  // index.css shipped `page` and `columns` utilities (MAV-177). Every class a Becket component
  // needs comes from staticCss or a css() call, so Panda reads none of the props of a component
  // imported by a relative path. `jsxStyleProps: 'minimal'` would also stop it, but it changes the
  // generated runtime: splitCssProps (Text) and the @becket-ui/tokens/jsx components lose style props.
  jsxMatchTag: [{ from: /^\.{1,2}\//, ignore: true }],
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
  presets: ['@pandacss/preset-base', becketPreset],
  // Every list comes from preset/style-values.ts, so the values the React prop types take and
  // MAV-357 checks are the ones index.css ships.
  staticCss: {
    recipes: '*',
    css: [
      {
        properties: {
          gap: [...gapValues],
          // SimpleGrid's rowGap and columnGap take the gap values too. Until MAV-177 only the one
          // a story used (rowGap sm) reached index.css, because Panda read story JSX.
          rowGap: [...gapValues],
          columnGap: [...gapValues],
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
          flexGrow: [...growValues],
          flexShrink: [...shrinkValues],
          flexBasis: [...basisValues],
          order: [...orderValues],
          fontSize: [...textFontSizeValues],
          // neutral.50 left Text's type in MAV-194 but stays in the CSS (decided 2026-12-08). Until
          // MAV-396 only a story's css() call put it here.
          color: [...textColorValues, 'neutral.50'],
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
