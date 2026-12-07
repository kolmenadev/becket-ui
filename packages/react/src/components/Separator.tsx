import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { separator as separatorRecipe } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';

export type SeparatorProps = ComponentPropsWithoutRef<'hr'> & {
  orientation?: 'horizontal' | 'vertical';
  /** When true, hide from the accessibility tree (decorative). */
  decorative?: boolean;
};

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
