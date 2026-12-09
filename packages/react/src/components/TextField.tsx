'use client';

import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import {
  Field,
  FieldInput,
  FieldLabel,
  FieldMessages,
  type FieldSize,
} from './Field';

/** @public */
export type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> & {
  label?: ReactNode;
  /** Hint under the control. When `invalid` and no `errorText`, it is shown as the error. */
  helperText?: ReactNode;
  /** Error message shown with the warning glyph when `invalid`; `helperText` then stays as the hint. */
  errorText?: ReactNode;
  size?: FieldSize;
  invalid?: boolean;
  /** Stretch to the parent width. Default is token `sizes.field` (12.5rem). */
  fullWidth?: boolean;
};

/**
 * A labelled one-line input with helper and error text; to lay out the parts yourself, use Field.
 * @public
 */
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  (
    {
      label,
      helperText,
      errorText,
      size = 'md',
      invalid = false,
      fullWidth = false,
      id,
      ...props
    },
    ref,
  ) => {
    return (
      <Field id={id} size={size} invalid={invalid} fullWidth={fullWidth}>
        {label != null ? <FieldLabel>{label}</FieldLabel> : null}
        <FieldInput ref={ref} {...props} />
        <FieldMessages helperText={helperText} errorText={errorText} />
      </Field>
    );
  },
);

TextField.displayName = 'TextField';
