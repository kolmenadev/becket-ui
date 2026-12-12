import { forwardRef, type ComponentPropsWithoutRef, type ElementType } from 'react';
import { css } from '@becket-ui/tokens/css';
import { flex } from '@becket-ui/tokens/patterns';
import type {
  alignValues,
  basisValues,
  directionValues,
  growValues,
  justifyValues,
  orderValues,
  shrinkValues,
  wrapValues,
} from '@becket-ui/tokens/style-values';
import {
  selectGradientBorderClassName,
  isGradientBorderToken,
  type GradientBorderToken,
} from '../helpers/gradientBorder';
import {
  normalizeGapValue,
  normalizeResponsiveValue,
  type GapValue,
  type NumericForm,
  type ResponsiveValue,
} from '../helpers/responsive';

/** @public */
type FlexOptions = NonNullable<Parameters<typeof flex>[0]>;

// Each value type comes from the list index.css ships classes for: a value off the list would
// typecheck and render nothing in an app without Panda (MAV-194). Lists that ship at base only
// take no breakpoint object.
/** @public */
export type FlexProps = ComponentPropsWithoutRef<'div'> & {
  direction?: ResponsiveValue<(typeof directionValues)[number]>;
  gap?: GapValue;
  align?: (typeof alignValues)[number];
  // The CSS values space-between, space-around and space-evenly read as between, around and evenly.
  justify?: (typeof justifyValues)[number] extends infer Value
    ? Value extends `space-${infer Short}`
      ? Short
      : Value
    : never;
  wrap?: ResponsiveValue<(typeof wrapValues)[number]>;
  basis?: (typeof basisValues)[number] | NumericForm<(typeof basisValues)[number]>;
  grow?: (typeof growValues)[number] | NumericForm<(typeof growValues)[number]>;
  shrink?: (typeof shrinkValues)[number] | NumericForm<(typeof shrinkValues)[number]>;
  inline?: boolean;
  border?: GradientBorderToken;
  order?: (typeof orderValues)[number] | NumericForm<(typeof orderValues)[number]>;
  as?: ElementType;
};

/**
 * A flex row or column with wrap, grow and basis; for a plain row or column with a gap, use Stack.
 * @public
 */
export const Flex = forwardRef<HTMLDivElement, FlexProps>(
  (
    {
      direction = 'row',
      gap = 'md',
      align,
      justify,
      wrap,
      basis,
      grow,
      shrink,
      inline = false,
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
            ...flex.raw({
              // as: normalizeResponsiveValue returns a loose type; the pattern wants its own union.
              direction: normalizeResponsiveValue(direction) as FlexOptions['direction'],
              // as: normalizeGapValue returns a loose type; the pattern wants its own union.
              gap: normalizeGapValue(gap) as FlexOptions['gap'],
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
              ...(wrap != null && { wrap }),
              ...(basis != null && { basis }),
              ...(grow != null && { grow }),
              ...(shrink != null && { shrink }),
              // The type takes gradient tokens only; a JavaScript caller on Panda still gets a plain border.
              ...(border && !isGradientBorder && { border }),
              ...(inline && { display: 'inline-flex' }),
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

Flex.displayName = 'Flex';
