import { forwardRef, type ComponentPropsWithoutRef, type ElementType } from 'react';
import { box as boxRecipe } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';
import type { Radius } from '../helpers/radius';

/** @public */
export type BoxProps = ComponentPropsWithoutRef<'div'> & {
  padding?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  /** Token surfaces only; text color follows the theme. */
  background?: 'none' | 'background' | 'surface' | 'subtle';
  radius?: Radius;
  as?: ElementType;
};

/**
 * A plain block with token padding, background and radius; for grouped content with a header, use Card.
 * @public
 */
export const Box = forwardRef<HTMLDivElement, BoxProps>(
  (
    { padding = 'none', background = 'none', radius = 'none', as: Component = 'div', className, ...props },
    ref,
  ) => (
    <Component
      ref={ref}
      {...props}
      className={mergeClassName(boxRecipe({ padding, background, radius }), className)}
    />
  ),
);

Box.displayName = 'Box';
