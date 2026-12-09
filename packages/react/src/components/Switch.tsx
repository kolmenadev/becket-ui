'use client';

import {
  forwardRef,
  useId,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from 'react';
import { switchRecipe } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';

/** @public */
export type SwitchProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'role'> & {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  size?: 'sm' | 'md' | 'lg';
  /** Visible name. Prefer this over a control-only `aria-label`. */
  label?: ReactNode;
};

/**
 * Turns a setting on or off and applies it at once; for a choice submitted with a form, use Checkbox.
 * @public
 */
export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(
  (
    {
      checked: checkedProp,
      defaultChecked = false,
      onCheckedChange,
      size = 'md',
      disabled = false,
      className,
      id: idProp,
      label,
      onClick,
      ...props
    },
    ref,
  ) => {
    // style-check keep: a hook can't run conditionally, so the generated id is made on every render and idProp wins after.
    const generatedID = useId();
    const id = idProp ?? generatedID;
    const isControlled = checkedProp !== undefined;
    const [uncontrolled, setUncontrolled] = useState(defaultChecked);
    const checked = isControlled ? Boolean(checkedProp) : uncontrolled;

    const styles = switchRecipe({ size, checked });

    const control = (
      <button
        ref={ref}
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        className={mergeClassName(styles.root, className)}
        {...props}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented || disabled) return;
          if (!isControlled) setUncontrolled(!checked);
          onCheckedChange?.(!checked);
        }}
      >
        <span className={styles.track} aria-hidden="true">
          <span className={styles.thumb} />
        </span>
      </button>
    );

    if (label == null) {
      return control;
    }

    return (
      <span className={styles.wrap}>
        {control}
        <label className={styles.label} htmlFor={id}>
          {label}
        </label>
      </span>
    );
  },
);

Switch.displayName = 'Switch';
