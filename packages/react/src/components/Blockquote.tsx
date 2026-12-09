import { Children, forwardRef, isValidElement, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { blockquote as blockquoteRecipe } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';

/** @public */
export type BlockquoteProps = ComponentPropsWithoutRef<'figure'> & {
  /** URL of the source, set on the <blockquote cite> attribute. */
  cite?: string;
  children?: ReactNode;
};

/** @public */
export type BlockquoteCaptionProps = ComponentPropsWithoutRef<'figcaption'>;

/** @public */
export const BlockquoteCaption = forwardRef<HTMLElement, BlockquoteCaptionProps>(({ className, ...props }, ref) => (
  <figcaption ref={ref} {...props} className={mergeClassName(blockquoteRecipe().caption, className)} />
));

BlockquoteCaption.displayName = 'BlockquoteCaption';

/**
 * A quotation.
 * Renders <figure><blockquote/><figcaption/></figure> so the caption (who said it) sits outside the
 * quote, as HTML requires.
 * @public
 */
export const Blockquote = forwardRef<HTMLElement, BlockquoteProps>(({ cite, className, children, ...props }, ref) => {
  const styles = blockquoteRecipe();
  const items = Children.toArray(children);
  return (
    <figure ref={ref} {...props} className={mergeClassName(styles.root, className)}>
      <blockquote cite={cite} className={styles.quote}>
        {items.filter((child) => !(isValidElement(child) && child.type === BlockquoteCaption))}
      </blockquote>
      {items.filter((child) => isValidElement(child) && child.type === BlockquoteCaption)}
    </figure>
  );
});

Blockquote.displayName = 'Blockquote';
