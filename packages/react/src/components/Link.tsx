import { forwardRef, type ComponentPropsWithoutRef, type ElementType } from 'react';
import { link as linkRecipe } from '@becket-ui/tokens/recipes';

import { warnDeprecated } from '../helpers/deprecate';
import { mergeClassName } from '../helpers/mergeClassName';

// style-check keep: public API, the prop type is named in the published .d.ts
/** @public */
export type LinkVariant = 'default' | 'muted';

/** @public */
export type LinkProps = ComponentPropsWithoutRef<'a'> & {
  variant?: LinkVariant;
  /** @deprecated Use `variant`. Removed in 1.0. */
  // style-check keep: public API alias, removed in MAV-288
  visual?: LinkVariant;
  visited?: boolean;
  as?: ElementType;
};

/**
 * Navigates, in running text or on its own; for a call to action that navigates, use `Button as="a"`.
 * @public
 */
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(
  ({ variant, visual, visited = false, as: Comp = 'a', className, ...props }, ref) => {
    if (visual !== undefined) {
      warnDeprecated(
        'Link.visual',
        '`Link` prop `visual` is deprecated; use `variant`. Removed in 1.0.',
      );
    }
    return (
      <Comp
        ref={ref}
        {...props}
        className={mergeClassName(
          linkRecipe({ variant: variant ?? visual ?? 'default', visited }),
          className,
        )}
      />
    );
  },
);

Link.displayName = 'Link';
