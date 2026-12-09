import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { separator as separatorRecipe } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';

/** @public */
export type SeparatorProps = ComponentPropsWithoutRef<'hr'> & {
  orientation?: 'horizontal' | 'vertical';
  /** When true, hide from the accessibility tree (decorative). */
  decorative?: boolean;
};

/**
 * A line between sections or items (`orientation="vertical"` inside a row); for space alone, use a layout gap.
 * @public
 */
export const Separator = forwardRef<HTMLHRElement, SeparatorProps>(
  ({ orientation = 'horizontal', decorative = false, className, ...props }, ref) => {
    return (
      <hr
        ref={ref}
        {...props}
        className={mergeClassName(separatorRecipe({ orientation }), className)}
        aria-orientation={orientation}
        aria-hidden={decorative ? true : undefined}
      />
    );
  },
);

Separator.displayName = 'Separator';
