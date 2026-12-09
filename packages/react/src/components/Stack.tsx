import { forwardRef, type ComponentPropsWithoutRef, type ElementType } from 'react';
import { css } from '@becket-ui/tokens/css';
import { stack } from '@becket-ui/tokens/patterns';
import {
  selectGradientBorderClassName,
  isGradientBorderToken,
  type GradientBorderToken,
} from '../helpers/gradientBorder';
import { normalizeGapValue, normalizeResponsiveValue, type GapValue, type ResponsiveValue } from '../helpers/responsive';

/** @public */
type StackOptions = NonNullable<Parameters<typeof stack>[0]>;

/** @public */
export type StackProps = ComponentPropsWithoutRef<'div'> & {
  direction?: StackOptions['direction'];
  gap?: GapValue;
  align?: 'start' | 'center' | 'end' | 'stretch' | 'baseline';
  justify?: 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly';
  border?: StackOptions['border'] | GradientBorderToken;
  /** Flex/grid order — responsive object supported. */
  order?: ResponsiveValue<number>;
  as?: ElementType;
};

/**
 * Lays children out in a row (HStack) or column (VStack) with a token gap; for wrapping or grow, use Flex.
 * @public
 */
export const Stack = forwardRef<HTMLDivElement, StackProps>(
  (
    {
      direction = 'column',
      gap = 'md',
      align,
      justify,
      border,
      order,
      as: Component = 'div',
      className,
      style,
      ...props
    },
    ref,
  ) => {
    const isGradientBorder = isGradientBorderToken(border);
    const resolvedOrder = order != null ? normalizeResponsiveValue(order) : undefined;

    return (
      <Component
        ref={ref}
        {...props}
        style={style}
        className={[
          css({
            ...stack.raw({
              // as: normalizeResponsiveValue returns a loose type; the pattern wants its own union.
              direction: normalizeResponsiveValue(direction) as StackOptions['direction'],
              // as: normalizeGapValue returns a loose type; the pattern wants its own union.
              gap: normalizeGapValue(gap) as StackOptions['gap'],
              ...(align && { align }),
              // The prop says between, around and evenly; the CSS value is space-between, space-around and space-evenly.
              ...(justify && {
                justify: {
                  start: 'start',
                  center: 'center',
                  end: 'end',
                  between: 'space-between',
                  around: 'space-around',
                  evenly: 'space-evenly',
                }[justify],
              }),
              ...(border && !isGradientBorder && { border }),
            }),
            ...(resolvedOrder != null && { order: resolvedOrder }),
          }),
          isGradientBorder ? selectGradientBorderClassName(border) : undefined,
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      />
    );
  },
);

Stack.displayName = 'Stack';

/** @public */
export const HStack = forwardRef<HTMLDivElement, Omit<StackProps, 'direction'>>((props, ref) => (
  <Stack ref={ref} direction="row" {...props} />
));
HStack.displayName = 'HStack';

/** @public */
export const VStack = forwardRef<HTMLDivElement, Omit<StackProps, 'direction'>>((props, ref) => (
  <Stack ref={ref} direction="column" {...props} />
));
VStack.displayName = 'VStack';
