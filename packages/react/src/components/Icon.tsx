import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { icon as iconRecipe } from '@becket-ui/tokens/recipes';

import { warnDeprecated } from '../helpers/deprecate';

type IconSize = 'sm' | 'md' | 'lg' | 'xl';

export type IconProps = Omit<ComponentPropsWithoutRef<'span'>, 'children'> & {
  /** sm 1rem, md 1.25rem, lg 1.5rem, xl 2rem. */
  size?: IconSize;
  /** @deprecated Use `aria-label`. Removed in 1.0. */
  // style-check keep: public API alias, removed in MAV-288
  label?: string;
  /** One inline `<svg>`, drawn with `currentColor`. */
  children: ReactNode;
};

function mergeClassName(...classes: (string | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

export const Icon = forwardRef<HTMLSpanElement, IconProps>(
  ({ size = 'md', label, 'aria-label': ariaLabel, className, children, ...props }, ref) => {
    if (label !== undefined) {
      warnDeprecated(
        'Icon.label',
        '`Icon` prop `label` is deprecated; use `aria-label`. Removed in 1.0.',
      );
    }
    // A consumer's aria-label wins over the deprecated label (WEB-16). Without a name the icon is
    // decorative and hidden from assistive tech.
    return (
      <span
        ref={ref}
        {...props}
        {...((ariaLabel ?? label)
          ? { role: 'img', 'aria-label': ariaLabel ?? label }
          : { 'aria-hidden': true })}
        className={mergeClassName(iconRecipe({ size }), className)}
      >
        {children}
      </span>
    );
  },
);

Icon.displayName = 'Icon';
