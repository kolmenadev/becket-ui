import { forwardRef, type ComponentPropsWithoutRef, type ElementType } from 'react';
import { prose as proseRecipe } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';

/** @public */
export type ProseProps = ComponentPropsWithoutRef<'div'> & {
  /** Base text size; headings, spacing and code scale with it. */
  size?: 'sm' | 'md' | 'lg';
  /** Usually `article` for a blog post. */
  as?: ElementType;
};

/**
 * Styles HTML from Markdown or MDX with Becket tokens. CSS only, no JS.
 * Embedded Becket components keep their own styles, markup inside them included. Wrap markup
 * from anywhere else in `data-not-prose` to leave it unstyled.
 * @public
 */
export const Prose = forwardRef<HTMLDivElement, ProseProps>(
  ({ size = 'md', as: Component = 'div', className, ...props }, ref) => (
    <Component ref={ref} {...props} className={mergeClassName(proseRecipe({ size }), className)} />
  ),
);

Prose.displayName = 'Prose';
