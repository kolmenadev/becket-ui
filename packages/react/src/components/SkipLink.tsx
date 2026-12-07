import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { skipLink as skipLinkRecipe } from '@becket-ui/tokens/recipes';

import { warnDeprecated } from '../helpers/deprecate';

export type SkipLinkProps = ComponentPropsWithoutRef<'a'>;

function mergeClassName(...classes: (string | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

/**
 * First focusable element on the page: lets keyboard users jump past the
 * navigation. Hidden until focused. Point `href` at the main landmark's id; the target needs `tabIndex={-1}` so focus can move into it.
 */
export const SkipLink = forwardRef<HTMLAnchorElement, SkipLinkProps>(
  ({ href = '#main', children = 'Skip to content', className, onClick, ...props }, ref) => (
    <a
      ref={ref}
      href={href}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (!href.startsWith('#')) return;
        // The browser moves focus after this handler returns, so look once it has.
        setTimeout(() => {
          const target = document.getElementById(href.slice(1));
          if (target && !target.contains(document.activeElement))
            warnDeprecated(
              'skiplink-target-focus',
              `SkipLink: focus did not move into ${href}. Give the target tabIndex={-1} so it can take focus.`,
            );
        });
      }}
      className={mergeClassName(skipLinkRecipe(), className)}
    >
      {children}
    </a>
  ),
);

SkipLink.displayName = 'SkipLink';
