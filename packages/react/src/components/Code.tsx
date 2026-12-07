import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { code as codeRecipe } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';

/** @public */
export type CodeProps = ComponentPropsWithoutRef<'code'>;

/**
 * Inline code. Use CodeBlock (MAV-114) for multi-line code.
 * @public
 */
export const Code = forwardRef<HTMLElement, CodeProps>(({ className, ...props }, ref) => (
  <code ref={ref} {...props} className={mergeClassName(codeRecipe(), className)} />
));

Code.displayName = 'Code';
