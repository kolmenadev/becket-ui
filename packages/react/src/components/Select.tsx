'use client';

import { forwardRef, type ReactNode, type SelectHTMLAttributes } from 'react';
import {
  Field,
  FieldLabel,
  FieldMessages,
  FieldSelect,
  type FieldSize,
} from './Field';

/** @public */
export type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> & {
  label?: ReactNode;
  /** Hint under the control. When `invalid` and no `errorText`, it is shown as the error. */
  helperText?: ReactNode;
  /** Error message shown with the warning glyph when `invalid`; `helperText` then stays as the hint. */
  errorText?: ReactNode;
  size?: FieldSize;
  invalid?: boolean;
  fullWidth?: boolean;
};

/**
 * Picks one option from a native list; for a long or searchable list, use Combobox.
 * @public
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      label,
      helperText,
      errorText,
      size = 'md',
      invalid = false,
      fullWidth = false,
      id,
      children,
      ...props
    },
    ref,
  ) => {
    return (
      <Field id={id} size={size} invalid={invalid} fullWidth={fullWidth}>
        {label != null ? <FieldLabel>{label}</FieldLabel> : null}
        <FieldSelect ref={ref} {...props}>
          {children}
        </FieldSelect>
        <FieldMessages helperText={helperText} errorText={errorText} />
      </Field>
    );
  },
);

Select.displayName = 'Select';
