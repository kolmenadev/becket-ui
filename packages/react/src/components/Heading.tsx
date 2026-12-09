import { forwardRef, type ElementType } from 'react';
import { heading as headingRecipe } from '@becket-ui/tokens/recipes';

import { warnDeprecated } from '../helpers/deprecate';
import { mergeClassName } from '../helpers/mergeClassName';

/** @public */
export type HeadingProps = React.ComponentPropsWithoutRef<'h2'> & {
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl';
  gradient?: boolean;
  /** @deprecated Use `gradient`. Removed in 1.0. */
  // style-check keep: public API alias, removed in MAV-288
  withGradient?: boolean;
  as?: ElementType;
};

/**
 * A section title; `as` sets the level (`h2` by default) and `size` only the font size, so pick them separately; for body text, use Text.
 * @public
 */
export const Heading = forwardRef<HTMLHeadingElement, HeadingProps>(
  (
    {
      size = 'xl',
      gradient,
      withGradient,
      as: HeadingComponent = 'h2',
      className,
      ...props
    },
    ref,
  ) => {
    if (withGradient !== undefined) {
      warnDeprecated(
        'Heading.withGradient',
        '`Heading` prop `withGradient` is deprecated; use `gradient`. Removed in 1.0.',
      );
    }
    return (
      <HeadingComponent
        ref={ref}
        {...props}
        className={mergeClassName(
          headingRecipe({ size, gradient: gradient ?? withGradient ?? false }),
          className,
        )}
      />
    );
  },
);

Heading.displayName = 'Heading';
