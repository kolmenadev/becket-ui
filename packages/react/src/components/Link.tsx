import { forwardRef, type ComponentPropsWithoutRef, type ElementType } from 'react';
import { link as linkRecipe } from '@becket-ui/tokens/recipes';

import { warnDeprecated } from '../helpers/deprecate';

// style-check keep: public API, the prop type is named in the published .d.ts
type LinkVariant = 'default' | 'muted';

export type LinkProps = ComponentPropsWithoutRef<'a'> & {
  variant?: LinkVariant;
  /** @deprecated Use `variant`. Removed in 1.0. */
  // style-check keep: public API alias, removed in MAV-288
  visual?: LinkVariant;
  visited?: boolean;
  as?: ElementType;
};

function mergeClassName(...classes: (string | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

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
