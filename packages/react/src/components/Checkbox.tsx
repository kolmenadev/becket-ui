import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { checkbox as checkboxRecipe } from '@becket-ui/tokens/recipes';

import { mergeIDs } from '../helpers/mergeIDs';
import { mergeClassName } from '../helpers/mergeClassName';

/** @public */
export type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> & {
  label?: ReactNode;
  description?: ReactNode;
  size?: 'sm' | 'md';
};

/**
 * Toggles one option, or picks several from a list; for a setting that applies at once, use Switch.
 * @public
 */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ id, label, description, disabled, className, size = 'md', ...props }, ref) => {
    // style-check keep: a hook can't run conditionally, so the generated id is made on every render and id wins after.
    const autoID = useId();
    const inputID = id ?? autoID;
    const descriptionID = description != null ? `${inputID}-desc` : undefined;
    const labelID = label != null ? `${inputID}-label` : undefined;
    const styles = checkboxRecipe({ size });

    return (
      <label
        className={mergeClassName(styles.root, className)}
        htmlFor={inputID}
        data-disabled={disabled ? '' : undefined}
      >
        <input
          ref={ref}
          id={inputID}
          type="checkbox"
          disabled={disabled}
          {...props}
          // The name is the label text only; the description is read once, through aria-describedby. A consumer aria-label stays the name.
          aria-labelledby={
            props['aria-label'] && !props['aria-labelledby']
              ? undefined
              : mergeIDs(props['aria-labelledby'], labelID)
          }
          aria-describedby={mergeIDs(props['aria-describedby'], descriptionID)}
          className={styles.control}
        />
        <span className={styles.indicator} aria-hidden="true" />
        {label != null || description != null ? (
          <span className={styles.text}>
            {label != null ? (
              <span id={labelID} className={styles.label}>
                {label}
              </span>
            ) : null}
            {description != null ? (
              <span id={descriptionID} className={styles.description}>
                {description}
              </span>
            ) : null}
          </span>
        ) : null}
      </label>
    );
  },
);

Checkbox.displayName = 'Checkbox';
