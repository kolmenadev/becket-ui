import { forwardRef, type ComponentPropsWithoutRef, type ElementType } from 'react';
import { visuallyHidden as visuallyHiddenRecipe } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';

export type VisuallyHiddenProps = ComponentPropsWithoutRef<'span'> & {
  as?: ElementType;
};

/** Text for screen readers only, e.g. a label for an icon-only control. */
export const VisuallyHidden = forwardRef<HTMLElement, VisuallyHiddenProps>(
  ({ as: Component = 'span', className, ...props }, ref) => (
    <Component ref={ref} {...props} className={mergeClassName(visuallyHiddenRecipe(), className)} />
  ),
);

VisuallyHidden.displayName = 'VisuallyHidden';
