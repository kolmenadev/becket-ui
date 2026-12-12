/** Shared Storybook knob values. ConditionalValue props infer as object controls — always override. */

export const gapOptions = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'];

export const flexDirectionOptions = [
  'row',
  'column',
  'row-reverse',
  'column-reverse',
];

export const stackDirectionOptions = ['row', 'column'];

export const alignOptions = ['start', 'center', 'end', 'stretch', 'baseline'];

export const justifyOptions = ['start', 'center', 'end', 'between', 'around', 'evenly'];

export const flexWrapOptions = ['wrap', 'nowrap', 'wrap-reverse'];

// The basis values index.css ships a class for; the others rendered nothing without Panda (MAV-194).
export const flexBasisOptions = ['auto', '0', 'full'];

// as const: Stack and Flex `border` takes these literals only, not any string.
export const gradientBorderOptions = ['primary', 'secondary', 'neutral'] as const;

export const breakpointOptions = ['sm', 'md', 'lg', 'xl', '2xl'];

export function knobs(include: string[]) {
  return { controls: { include } };
}
