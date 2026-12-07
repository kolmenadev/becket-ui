import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { kbd as kbdRecipe } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';

/** @public */
export type KbdProps = ComponentPropsWithoutRef<'kbd'>;

/**
 * A keyboard key or shortcut, e.g. <Kbd>⌘</Kbd> <Kbd>K</Kbd>.
 * @public
 */
export const Kbd = forwardRef<HTMLElement, KbdProps>(({ className, ...props }, ref) => (
  <kbd ref={ref} {...props} className={mergeClassName(kbdRecipe(), className)} />
));

Kbd.displayName = 'Kbd';
