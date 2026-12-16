import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { switchRecipe } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';

/** @public */
export type SwitchProps = Omit<
  ComponentPropsWithoutRef<'input'>,
  'type' | 'role' | 'size' | 'checked' | 'defaultChecked'
> & {
  checked?: boolean;
  defaultChecked?: boolean;
  /** Called with the new state; native `onChange` still fires before it. */
  onCheckedChange?: (checked: boolean) => void;
  size?: 'sm' | 'md' | 'lg';
  /** Visible name. Prefer this over a control-only `aria-label`. */
  label?: ReactNode;
};

/**
 * Turns a setting on or off and applies it at once; for a choice submitted with a form, use Checkbox.
 * @public
 */
export const Switch = forwardRef<HTMLInputElement, SwitchProps>(
  ({ size = 'md', className, style, label, onChange, onCheckedChange, ...props }, ref) => {
    const styles = switchRecipe({ size });

    return (
      // style with className: on the input it would move the hit area off the track.
      <label className={mergeClassName(styles.root, className)} style={style}>
        <input
          ref={ref}
          {...props}
          type="checkbox"
          role="switch"
          className={styles.control}
          // Only with a callback: a handler can't cross from a Server Component, and with none the
          // checkbox toggles on its own, with or without JS (runtime tier none).
          onChange={
            onChange || onCheckedChange
              ? (event) => {
                  onChange?.(event);
                  onCheckedChange?.(event.currentTarget.checked);
                }
              : undefined
          }
        />
        <span className={styles.track} aria-hidden="true">
          <span className={styles.thumb} />
        </span>
        {label != null ? <span className={styles.label}>{label}</span> : null}
      </label>
    );
  },
);

Switch.displayName = 'Switch';
