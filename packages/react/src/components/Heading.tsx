import { forwardRef, type ElementType } from 'react';
import { heading as headingRecipe } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';

/** @public */
export type HeadingProps = React.ComponentPropsWithoutRef<'h2'> & {
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl';
  gradient?: boolean;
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
      as: HeadingComponent = 'h2',
      className,
      ...props
    },
    ref,
  ) => {
    return (
      <HeadingComponent
        ref={ref}
        {...props}
        className={mergeClassName(
          headingRecipe({ size, gradient: gradient ?? false }),
          className,
        )}
      />
    );
  },
);

Heading.displayName = 'Heading';
