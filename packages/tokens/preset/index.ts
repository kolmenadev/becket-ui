import { definePreset, type Preset } from '@pandacss/dev';
import {
  alert,
  aspectRatio,
  avatar,
  blockquote,
  breadcrumb,
  center,
  code,
  fileUpload,
  combobox,
  figure,
  image,
  kbd,
  list,
  mark,
  skipLink,
  visuallyHidden,
  badge,
  box,
  button,
  container,
  card,
  checkbox,
  dialog,
  drawer,
  field,
  heading,
  hide,
  icon,
  link,
  radio,
  menu,
  pagination,
  prose,
  selectRecipe,
  separator,
  spinner,
  steps,
  switchRecipe,
  table,
  tabs,
  tag,
  textareaRecipe,
  textFieldRecipe,
  toast,
  tooltip,
} from '../recipes';
import {
  breakpoints,
  colors,
  fonts,
  fontSizes,
  fontWeights,
  gradients,
  keyframes,
  letterSpacings,
  lineHeights,
  radii,
  semanticColors,
  semanticShadows,
  shadows,
  sizes,
  spacing,
} from './theme-tokens';

export * from './style-values';

/**
 * Class / CSS-variable prefix. Set `prefix` on the consumer `defineConfig` to match.
 * @public
 */
export const becketPrefix = 'beckui-';

/**
 * @deprecated Use `becketPrefix`. Removed in 1.0.
 * @public
 */
// style-check keep: public API, deprecated alias removed in MAV-288 (D19 B)
export const BECKET_PREFIX = becketPrefix;

// Typed as Preset: Panda 2's definePreset infers the whole literal config, which references Panda's
// internal RecipeConfig type, so the published declaration can't name it (MAV-156).
/** @public */
export const becketPreset: Preset = definePreset({
  name: '@becket-ui/tokens',
  conditions: {
    extend: {
      light: "[data-theme='light'] &",
      dark: "[data-theme='dark'] &",
    },
  },
  theme: {
    extend: {
      tokens: {
        colors,
        gradients,
        spacing,
        sizes,
        radii,
        fonts,
        fontSizes,
        fontWeights,
        letterSpacings,
        lineHeights,
        shadows,
      },
      semanticTokens: {
        colors: semanticColors,
        shadows: semanticShadows,
      },
      keyframes,
      breakpoints,
      recipes: {
        button,
        heading,
        hide,
        tag,
        badge,
        textFieldRecipe,
        selectRecipe,
        textareaRecipe,
        spinner,
        link,
        separator,
        tooltip,
        container,
        box,
        icon,
        prose,
        list,
        code,
        kbd,
        mark,
        image,
        visuallyHidden,
        skipLink,
        center,
        aspectRatio,
      },
      slotRecipes: {
        card,
        field,
        switchRecipe,
        checkbox,
        radio,
        dialog,
        drawer,
        menu,
        tabs,
        table,
        blockquote,
        figure,
        avatar,
        pagination,
        breadcrumb,
        steps,
        fileUpload,
        alert,
        toast,
        combobox,
      },
    },
  },
});
