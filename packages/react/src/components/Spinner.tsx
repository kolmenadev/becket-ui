import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { spinner as spinnerRecipe } from '@becket-ui/tokens/recipes';

import { VisuallyHidden } from './VisuallyHidden';
import { mergeClassName } from '../helpers/mergeClassName';

/** @public */
export type SpinnerProps = Omit<ComponentPropsWithoutRef<'span'>, 'children'> & {
  size?: 'sm' | 'md' | 'lg';
  /** Text a screen reader reads from the status region. Default "Loading". Defaults are English. */
  label?: ReactNode;
};

/**
 * Shows that something is loading; screen readers hear "Loading" unless you pass `label`. To report the result, use Alert or a toast.
 * @public
 */
export const Spinner = forwardRef<HTMLSpanElement, SpinnerProps>(
  ({ size = 'md', label = 'Loading', className, ...props }, ref) => {
    return (
      <span
        ref={ref}
        role="status"
        {...props}
        className={mergeClassName(spinnerRecipe({ size }), className)}
      >
        <VisuallyHidden>{label}</VisuallyHidden>
      </span>
    );
  },
);

Spinner.displayName = 'Spinner';
