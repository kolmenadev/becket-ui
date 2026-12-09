import { forwardRef, type ComponentPropsWithoutRef, type ElementType } from 'react';
import { center as centerRecipe } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';

/** @public */
export type CenterProps = ComponentPropsWithoutRef<'div'> & {
  /** inline-flex instead of flex, e.g. to center an icon inside text. */
  inline?: boolean;
  as?: ElementType;
};

/**
 * Centers its child on both axes (`inline` for an icon in text); to center a page column, use Container.
 * @public
 */
export const Center = forwardRef<HTMLDivElement, CenterProps>(
  ({ inline = false, as: Component = 'div', className, ...props }, ref) => (
    <Component ref={ref} {...props} className={mergeClassName(centerRecipe({ inline }), className)} />
  ),
);

Center.displayName = 'Center';
