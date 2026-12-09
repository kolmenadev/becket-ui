import { forwardRef, type ComponentPropsWithoutRef, type ElementType } from 'react';
import { css } from '@becket-ui/tokens/css';
import { flex } from '@becket-ui/tokens/patterns';
import {
  selectGradientBorderClassName,
  isGradientBorderToken,
  type GradientBorderToken,
} from '../helpers/gradientBorder';
import { normalizeGapValue, normalizeResponsiveValue, type GapValue, type ResponsiveValue } from '../helpers/responsive';

/** @public */
type FlexOptions = NonNullable<Parameters<typeof flex>[0]>;

/** @public */
export type FlexProps = ComponentPropsWithoutRef<'div'> & {
  direction?: FlexOptions['direction'];
  gap?: GapValue;
  align?: 'start' | 'center' | 'end' | 'stretch' | 'baseline';
  justify?: 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly';
  wrap?: FlexOptions['wrap'];
  basis?: FlexOptions['basis'];
  grow?: FlexOptions['grow'];
  shrink?: FlexOptions['shrink'];
  inline?: boolean;
  border?: FlexOptions['border'] | GradientBorderToken;
  order?: ResponsiveValue<number>;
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
