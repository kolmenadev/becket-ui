import { forwardRef, type ComponentPropsWithoutRef, type ElementType } from 'react';
import { container as containerRecipe } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';

/** @public */
export type ContainerProps = ComponentPropsWithoutRef<'div'> & {
  /** Max width from the size scale: sm 48rem, md 64rem, lg 72rem, xl 80rem, full none. */
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  /** Inline (start and end) page gutter. Vertical spacing belongs to Stack. */
  padding?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  /** Render as a landmark, e.g. `main` or `section`. */
  as?: ElementType;
};

/**
 * Centers page content and caps its width, usually `as="main"`; for a padded block inside the page, use Box.
 * @public
 */
export const Container = forwardRef<HTMLDivElement, ContainerProps>(
  ({ size = 'lg', padding = 'md', as: Component = 'div', className, ...props }, ref) => (
    <Component
      ref={ref}
      {...props}
      className={mergeClassName(containerRecipe({ size, padding }), className)}
    />
  ),
);

Container.displayName = 'Container';
