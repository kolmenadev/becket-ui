import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { figure as figureRecipe } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';

/** @public */
export type FigureProps = ComponentPropsWithoutRef<'figure'> & {
  /** Rendered as <figcaption> after the content. */
  caption?: ReactNode;
};

/**
 * Image, chart or code with a caption.
 * @public
 */
export const Figure = forwardRef<HTMLElement, FigureProps>(({ caption, className, children, ...props }, ref) => {
  const styles = figureRecipe();
  return (
    <figure ref={ref} {...props} className={mergeClassName(styles.root, className)}>
      {children}
      {caption != null && <figcaption className={styles.caption}>{caption}</figcaption>}
    </figure>
  );
});

Figure.displayName = 'Figure';
