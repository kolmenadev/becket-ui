import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { mark as markRecipe } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';

/** @public */
export type MarkProps = ComponentPropsWithoutRef<'mark'>;

/**
 * Highlighted text.
 * @public
 */
export const Mark = forwardRef<HTMLElement, MarkProps>(({ className, ...props }, ref) => (
  <mark ref={ref} {...props} className={mergeClassName(markRecipe(), className)} />
));

Mark.displayName = 'Mark';
