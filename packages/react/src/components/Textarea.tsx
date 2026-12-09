'use client';

import { forwardRef, type ReactNode, type TextareaHTMLAttributes } from 'react';
import {
  Field,
  FieldLabel,
  FieldMessages,
  FieldTextarea,
  type FieldSize,
} from './Field';

/** @public */
export type TextareaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'size'> & {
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
 * A labelled multi-line input; for one line, use TextField.
 * @public
 */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      label,
      helperText,
      errorText,
      size = 'md',
      invalid = false,
      fullWidth = false,
      id,
      rows,
      ...props
    },
    ref,
  ) => {
    return (
      <Field id={id} size={size} invalid={invalid} fullWidth={fullWidth}>
        {label != null ? <FieldLabel>{label}</FieldLabel> : null}
        <FieldTextarea ref={ref} rows={rows ?? (size === 'sm' ? 2 : size === 'lg' ? 6 : 4)} {...props} />
        <FieldMessages helperText={helperText} errorText={errorText} />
      </Field>
    );
  },
);

Textarea.displayName = 'Textarea';
