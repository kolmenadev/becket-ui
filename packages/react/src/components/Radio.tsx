'use client';

import {
  createContext,
  forwardRef,
  useContext,
  useId,
  useMemo,
  type ChangeEvent,
  type ComponentPropsWithoutRef,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react';
import { field as fieldRecipe, radio as radioRecipe } from '@becket-ui/tokens/recipes';

import { mergeIDs } from '../helpers/mergeIDs';
import { useOptionalField } from './Field';
import { WarningIcon } from './Glyphs';
import { mergeClassName } from '../helpers/mergeClassName';

/** @public */
export type RadioSize = 'sm' | 'md';

const RadioGroupContext = createContext<{
  name: string;
  value?: string;
  defaultValue?: string;
  disabled: boolean;
  invalid: boolean;
  size: RadioSize;
  onValueChange?: (value: string) => void;
} | null>(null);

/** @public */
export type RadioGroupProps = Omit<ComponentPropsWithoutRef<'fieldset'>, 'onChange'> & {
  name?: string;
  value?: string;
  defaultValue?: string;
  disabled?: boolean;
  invalid?: boolean;
  size?: RadioSize;
  legend?: ReactNode;
  /** Hint after the options, read as the group's description. */
  helperText?: ReactNode;
  /** Error message after the options, with the warning glyph; implies `invalid`. */
  errorText?: ReactNode;
  onValueChange?: (value: string) => void;
  children?: ReactNode;
};

/** @public */
export const RadioGroup = forwardRef<HTMLFieldSetElement, RadioGroupProps>(
  (
    {
      name: nameProp,
      value,
      defaultValue,
      disabled = false,
      invalid: invalidProp,
      size: sizeProp,
      legend,
      helperText,
      errorText,
      onValueChange,
      className,
      children,
      'aria-describedby': describedByProp,
      ...props
    },
    ref,
  ) => {
    // style-check keep: a hook can't run conditionally, so the generated id is made on every render; it names the group when nameProp is unset and the messages always.
    const autoID = useId();
    const field = useOptionalField();
    const name = nameProp ?? autoID;
    // false, true and '' render nothing (a `condition && 'message'` value), so they count as no
    // message, as in FieldMessages. Inside a Field the Field's ids, which its missing-message warning
    // looks for, unless the Field already describes with one: then its FieldHelper or FieldError
    // holds that id, and a second element can't share it. A FieldError holds its id in a Field that
    // isn't invalid too, where the Field doesn't describe with it and its warning doesn't look.
    const [helperID, errorID] = [
      { text: helperText, fieldID: field?.helperId, ownID: `${autoID}-helper` },
      {
        text: errorText,
        fieldID: field?.invalid ? field.errorId : undefined,
        ownID: `${autoID}-error`,
      },
    ].map(({ text, fieldID, ownID }) => {
      if (text == null || typeof text === 'boolean' || text === '') return undefined;
      return fieldID == null || field?.describedBy?.split(' ').includes(fieldID) ? ownID : fieldID;
    });
    const invalid = (invalidProp ?? field?.invalid ?? false) || errorID != null;
    // A Field's lg has no radio step, so it maps to md.
    const size = sizeProp ?? (field?.size === 'lg' ? 'md' : field?.size) ?? 'md';
    const styles = radioRecipe({ size });

    return (
      <RadioGroupContext.Provider
        value={useMemo(
          () => ({ name, value, defaultValue, disabled, invalid, size, onValueChange }),
          [defaultValue, disabled, invalid, name, onValueChange, size, value],
        )}
      >
        <fieldset
          ref={ref}
          {...props}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          aria-describedby={mergeIDs(describedByProp, field?.describedBy, helperID, errorID)}
          className={mergeClassName(styles.group, className)}
        >
          {legend != null ? (
            <legend className={mergeClassName(fieldRecipe({ size }).label, styles.legend)}>
              {legend}
            </legend>
          ) : null}
          {children}
          {helperID != null ? (
            <span id={helperID} className={fieldRecipe({ size }).helper}>
              {helperText}
            </span>
          ) : null}
          {/* FieldError's markup, written out: FieldError needs a Field around the group. */}
          {errorID != null ? (
            <span id={errorID} role="alert" className={fieldRecipe({ size }).error}>
              <WarningIcon size="sm" />
              <span>{errorText}</span>
            </span>
          ) : null}
        </fieldset>
      </RadioGroupContext.Provider>
    );
  },
);

RadioGroup.displayName = 'RadioGroup';

/** @public */
export type RadioProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> & {
  value: string;
  label?: ReactNode;
  description?: ReactNode;
  size?: RadioSize;
};

/**
 * Picks one of a few options, all visible (RadioGroup + Radio); for a longer list, use Select.
 * @public
 */
export const Radio = forwardRef<HTMLInputElement, RadioProps>(
  (
    {
      id,
      name: nameProp,
      value,
      label,
      description,
      disabled: disabledProp,
      className,
      size: sizeProp,
      checked: checkedProp,
      defaultChecked: defaultCheckedProp,
      onChange,
      ...props
    },
    ref,
  ) => {
    // style-check keep: a hook can't run conditionally, so the generated id is made on every render and id wins after.
    const autoID = useId();
    const group = useContext(RadioGroupContext);
    const inputID = id ?? autoID;
    const descriptionID = description != null ? `${inputID}-desc` : undefined;
    const labelID = label != null ? `${inputID}-label` : undefined;
    const disabled = Boolean(disabledProp || group?.disabled);
    const groupControlled = group != null && group.value !== undefined;
    const checked = groupControlled ? group.value === value : checkedProp;
    const defaultChecked = groupControlled
      ? undefined
      : group?.defaultValue != null
        ? group.defaultValue === value
        : defaultCheckedProp;
    const styles = radioRecipe({ size: sizeProp ?? group?.size ?? 'md' });

    return (
      <label
        className={mergeClassName(styles.root, className)}
        htmlFor={inputID}
        data-disabled={disabled ? '' : undefined}
      >
        <input
          ref={ref}
          id={inputID}
          type="radio"
          name={group?.name ?? nameProp}
          value={value}
          disabled={disabled}
          aria-invalid={group?.invalid || undefined}
          {...props}
          // The name is the label text only; the description is read once, through aria-describedby. A consumer aria-label stays the name.
          aria-labelledby={
            props['aria-label'] && !props['aria-labelledby']
              ? undefined
              : mergeIDs(props['aria-labelledby'], labelID)
          }
          aria-describedby={mergeIDs(props['aria-describedby'], descriptionID)}
          {...(checked !== undefined ? { checked } : {})}
          {...(checked === undefined && defaultChecked !== undefined ? { defaultChecked } : {})}
          className={styles.control}
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            onChange?.(event);
            if (event.target.checked) {
              group?.onValueChange?.(event.target.value);
            }
          }}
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

Radio.displayName = 'Radio';
