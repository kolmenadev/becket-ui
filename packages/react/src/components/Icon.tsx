import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { icon as iconRecipe } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';

/** @public */
export type IconProps = Omit<ComponentPropsWithoutRef<'span'>, 'children'> & {
  /** sm 1rem, md 1.25rem, lg 1.5rem, xl 2rem. */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** One inline `<svg>`, drawn with `currentColor`. */
  children: ReactNode;
};

/**
 * Sizes your own SVG, named with `aria-label` when it carries meaning; for a common icon, use a built-in glyph.
 * @public
 */
export const Icon = forwardRef<HTMLSpanElement, IconProps>(
  ({ size = 'md', 'aria-label': ariaLabel, className, children, ...props }, ref) => {
    // Without a name the icon is decorative and hidden from assistive tech.
    return (
      <span
        ref={ref}
        {...props}
        {...(ariaLabel ? { role: 'img', 'aria-label': ariaLabel } : { 'aria-hidden': true })}
        className={mergeClassName(iconRecipe({ size }), className)}
      >
        {children}
      </span>
    );
  },
);

Icon.displayName = 'Icon';
