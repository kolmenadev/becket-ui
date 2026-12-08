// The prebuilt index.css ships a class for each value below (staticCss in panda.config.ts is built
// from these lists), so style props work in apps that don't run Panda. Each `as const` keeps the
// literal values: MAV-194 derives the prop unions from them, and MAV-357 reads them.

/** `gap` values: Fibonacci steps and semantic sizes. @public */
export const gapValues = [
  '0',
  '1',
  '2',
  '3',
  '5',
  '8',
  '13',
  '21',
  '34',
  'xs',
  'sm',
  'md',
  'lg',
  'xl',
  '2xl',
] as const;

/** Off-scale `gap` values that still work at base only; they leave in rc.1 (MAV-194). Use `3` or `5`. @public */
export const offScaleGapValues = ['4', '6'] as const;

/** `flexDirection` values (Stack and Flex `direction`). @public */
export const directionValues = ['row', 'column', 'row-reverse', 'column-reverse'] as const;

/** `alignItems` values (Stack and Flex `align`). @public */
export const alignValues = ['start', 'center', 'end', 'stretch', 'baseline'] as const;

/** `justifyContent` values; Stack and Flex `justify` says `between`, `around` and `evenly`. @public */
export const justifyValues = [
  'start',
  'center',
  'end',
  'space-between',
  'space-around',
  'space-evenly',
] as const;

/** `flexWrap` values (Flex `wrap`). @public */
export const wrapValues = ['wrap', 'nowrap', 'wrap-reverse'] as const;

/** `flexGrow` values (Flex `grow`). @public */
export const growValues = ['0', '1'] as const;

/** `flexShrink` values (Flex `shrink`). @public */
export const shrinkValues = ['0', '1'] as const;

/** `flexBasis` values (Flex `basis`). @public */
export const basisValues = ['auto', '0', 'full'] as const;

/** `order` values (Stack and Flex `order`). @public */
export const orderValues = ['-1', '0', '1'] as const;

/** SimpleGrid `minChildWidth` values. @public */
export const minChildWidthValues = ['8rem', '10rem', '12rem', '16rem'] as const;

/** Text `fontSize` values; larger sizes are Heading's. @public */
export const textFontSizeValues = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const;

/** Text `color` values; another color needs its own contrast check first. @public */
export const textColorValues = ['muted'] as const;

/** `display` values Hide and Show switch between. @public */
export const displayValues = ['none', 'contents', 'block'] as const;
