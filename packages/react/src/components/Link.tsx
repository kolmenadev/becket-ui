import { forwardRef, type ComponentPropsWithoutRef, type ElementType } from 'react';
import { link as linkRecipe } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';

// style-check keep: public API, the prop type is named in the published .d.ts
/** @public */
export type LinkVariant = 'default' | 'muted';

/** @public */
export type LinkProps = ComponentPropsWithoutRef<'a'> & {
  variant?: LinkVariant;
  visited?: boolean;
  as?: ElementType;
};

/**
 * Navigates, in running text or on its own; for a call to action that navigates, use `Button as="a"`.
 * @public
 */
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(
  ({ variant, visited = false, as: Comp = 'a', className, ...props }, ref) => {
    return (
      <Comp
        ref={ref}
        {...props}
        className={mergeClassName(
          linkRecipe({ variant: variant ?? 'default', visited }),
          className,
        )}
      />
    );
  },
);

Link.displayName = 'Link';
