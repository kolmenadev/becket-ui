'use client';

import { forwardRef, useRef, type ComponentPropsWithoutRef } from 'react';
import { skipLink as skipLinkRecipe } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';

/** @public */
export type SkipLinkProps = ComponentPropsWithoutRef<'a'>;

// The component tsconfig does not load @types/node, and tsc fails on a bare process name.
declare const process: { env: { NODE_ENV?: string } };

/**
 * First focusable element on the page: lets keyboard users jump past the navigation.
 * Hidden until focused. Point `href` at the main landmark's id; the target needs `tabIndex={-1}` so
 * focus can move into it.
 * @public
 */
export const SkipLink = forwardRef<HTMLAnchorElement, SkipLinkProps>(
  ({ href = '#main', children = 'Skip to content', className, onClick, ...props }, ref) => {
    const hasWarnedRef = useRef(false);
    return (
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
            if (hasWarnedRef.current || !target || target.contains(document.activeElement)) return;
            // Read inside try rather than behind typeof process: unbundled ESM in a browser has no process.
            try {
              if (process.env.NODE_ENV === 'production') return;
            } catch {
              return;
            }
            hasWarnedRef.current = true;
            console.warn(
              `Becket UI: SkipLink focus did not move into ${href}. Give the target tabIndex={-1} so it can take focus.`,
            );
          });
        }}
        className={mergeClassName(skipLinkRecipe(), className)}
      >
        {children}
      </a>
    );
  },
);

SkipLink.displayName = 'SkipLink';
