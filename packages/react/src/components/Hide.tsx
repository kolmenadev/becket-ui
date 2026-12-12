import { forwardRef, type ComponentPropsWithoutRef, type ElementType } from 'react';
import { hide } from '@becket-ui/tokens/recipes';

import type { Breakpoint } from '../helpers/responsive';
import { mergeClassName } from '../helpers/mergeClassName';

/** @public */
export type HideProps = ComponentPropsWithoutRef<'div'> & {
  /** Hide when viewport is **below** this breakpoint (show from breakpoint up). */
  below?: Breakpoint;
  /** Hide from this breakpoint **and up** (show only below). */
  from?: Breakpoint;
  /** When visible, use `display: contents` so the wrapper doesn't affect flex/grid. Set `false` for a real block box. */
  contents?: boolean;
  as?: ElementType;
};

/**
 * Conditionally hide children by breakpoint.
 * Prefer over duplicating trees for mobile/desktop — keeps `data-testid` stable.
 *
 * @example
 * <Hide below="lg">{sidebar}</Hide>
 * <Hide from="lg">{mobileOnlyNav}</Hide>
 * @public
 */
export const Hide = forwardRef<HTMLDivElement, HideProps>(
  (
    {
      below,
      from,
      contents,
      as: Component = 'div',
      className,
      style,
      children,
      ...props
    },
    ref,
  ) => {
    if ((below && from) || (!below && !from)) {
      console.warn('Hide: pass exactly one of `below` or `from`.');
    }

    return (
      <Component
        ref={ref}
        {...props}
        style={style}
        className={mergeClassName(
          hide({
            // The recipe has no `base` variant: hiding below or from the smallest width means nothing.
            ...(below && below !== 'base' && { below }),
            ...(from && from !== 'base' && { from }),
            asContents: contents ?? true,
          }),
          className,
        )}
      >
        {children}
      </Component>
    );
  },
);

Hide.displayName = 'Hide';
