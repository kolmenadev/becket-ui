import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { checkbox as checkboxRecipe, field as fieldRecipe } from '@becket-ui/tokens/recipes';

import { mergeIDs } from '../helpers/mergeIDs';
import { mergeClassName } from '../helpers/mergeClassName';
import { WarningIcon } from './Glyphs';

/** @public */
export type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> & {
  label?: ReactNode;
  description?: ReactNode;
  /** Sets `aria-invalid` and a danger edge on the box; `errorText` implies it. */
  invalid?: boolean;
  /** Error message under the label and description, with the warning glyph; implies `invalid`. */
  errorText?: ReactNode;
  size?: 'sm' | 'md';
};

/**
 * Toggles one option, or picks several from a list; for a setting that applies at once, use Switch.
 * For a partial selection, set `indeterminate` on the input through `ref`, and the box shows a dash.
 * @public
 */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  (
    {
      id,
      label,
      description,
      invalid = false,
      errorText,
      disabled,
      className,
      size = 'md',
      ...props
    },
    ref,
  ) => {
    // style-check keep: a hook can't run conditionally, so the generated id is made on every render and id wins after.
    const autoID = useId();
    const inputID = id ?? autoID;
    const descriptionID = description != null ? `${inputID}-desc` : undefined;
    const labelID = label != null ? `${inputID}-label` : undefined;
    // false, true and '' render nothing (a `condition && 'message'` value), so they count as no
    // error, as in FieldMessages.
    const errorID =
      errorText == null || typeof errorText === 'boolean' || errorText === ''
        ? undefined
        : `${inputID}-error`;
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
          // After the spread, so a caller's aria-invalid can't hide an error that invalid or errorText sets.
          aria-invalid={invalid || errorID != null || props['aria-invalid']}
          // The name is the label text only; the description is read once, through aria-describedby. A consumer aria-label stays the name.
          aria-labelledby={
            props['aria-label'] && !props['aria-labelledby']
              ? undefined
              : mergeIDs(props['aria-labelledby'], labelID)
          }
          aria-describedby={mergeIDs(props['aria-describedby'], descriptionID, errorID)}
          className={styles.control}
        />
        <span className={styles.indicator} aria-hidden="true" />
        {label != null || description != null || errorID != null ? (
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
            {/* FieldError's markup, written out: FieldError needs a Field around it and client
                code, and Checkbox renders without JavaScript. */}
            {errorID != null ? (
              <span id={errorID} role="alert" className={fieldRecipe({ size }).error}>
                <WarningIcon size="sm" />
                <span>{errorText}</span>
              </span>
            ) : null}
          </span>
        ) : null}
      </label>
    );
  },
);

Checkbox.displayName = 'Checkbox';
