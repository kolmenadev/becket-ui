import { forwardRef, type ComponentPropsWithoutRef, type ElementType } from 'react';
import { hide } from '@becket-ui/tokens/recipes';

import { warnDeprecated } from '../helpers/deprecate';
import {
  resolveBreakpointAlias,
  type Breakpoint,
  type SemanticBreakpoint,
} from '../helpers/responsive';
import { mergeClassName } from '../helpers/mergeClassName';

/** @public */
export type HideProps = ComponentPropsWithoutRef<'div'> & {
  /** Hide when viewport is **below** this breakpoint (show from breakpoint up). */
  below?: Breakpoint | SemanticBreakpoint;
  /** Hide from this breakpoint **and up** (show only below). */
  from?: Breakpoint | SemanticBreakpoint;
  /** When visible, use `display: contents` so the wrapper doesn't affect flex/grid. Set `false` for a real block box. */
  contents?: boolean;
  /** @deprecated Use `contents`. Removed in 1.0. */
  // style-check keep: public API alias, removed in MAV-288
  asContents?: boolean;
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
      asContents,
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

    if (asContents !== undefined) {
      warnDeprecated(
        'Hide.asContents',
        '`Hide` prop `asContents` is deprecated; use `contents`. Removed in 1.0.',
      );
    }

    // Only a token breakpoint reaches the recipe: an unknown key resolves to nothing, as before.
    const belowBp = below ? resolveBreakpointAlias(below) : undefined;
    const fromBp = from ? resolveBreakpointAlias(from) : undefined;

    return (
      <Component
        ref={ref}
        {...props}
        style={style}
        className={mergeClassName(
          hide({
            ...((belowBp === 'sm' ||
              belowBp === 'md' ||
              belowBp === 'lg' ||
              belowBp === 'xl' ||
              belowBp === '2xl') && { below: belowBp }),
            ...((fromBp === 'sm' ||
              fromBp === 'md' ||
              fromBp === 'lg' ||
              fromBp === 'xl' ||
              fromBp === '2xl') && { from: fromBp }),
            asContents: contents ?? asContents ?? true,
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
