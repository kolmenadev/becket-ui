'use client';

import {
  Children,
  createContext,
  forwardRef,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type InputHTMLAttributes,
  type LabelHTMLAttributes,
  type ReactNode,
} from 'react';
import { field, selectRecipe, textFieldRecipe, textareaRecipe } from '@becket-ui/tokens/recipes';

import { warnDeprecated } from '../helpers/deprecate';
import { mergeIDs } from '../helpers/mergeIDs';
import { WarningIcon } from './Glyphs';
import { mergeClassName } from '../helpers/mergeClassName';

// The component tsconfig does not load @types/node, and tsc fails on a bare process name
// (seen on MAV-190).
declare const process: { env: { NODE_ENV?: string } };

/** @public */
export type FieldSize = 'sm' | 'md' | 'lg';

/** @public */
export type FieldContextValue = {
  id: string;
  invalid: boolean;
  size: FieldSize;
  // style-check keep: public API, part of what useField returns; renaming it would break consumers.
  helperId: string;
  // style-check keep: public API, part of what useField returns; renaming it would break consumers.
  errorId: string;
  describedBy?: string;
};

const FieldContext = createContext<
  | (FieldContextValue & {
      registerDescribedBy: (slot: 'helper' | 'error', present: boolean) => void;
    })
  | null
>(null);

/** @public */
export function useField(): FieldContextValue {
  const ctx = useContext(FieldContext);
  if (!ctx) {
    throw new Error('useField must be used within Field');
  }
  // The registration callback is internal; consumers get the rest.
  const { registerDescribedBy: _register, ...publicCtx } = ctx;
  return publicCtx;
}

export function useOptionalField(): FieldContextValue | null {
  const ctx = useContext(FieldContext);
  if (!ctx) return null;
  const { registerDescribedBy: _register, ...publicCtx } = ctx;
  return publicCtx;
}

/** @public */
export type FieldProps = ComponentPropsWithoutRef<'div'> & {
  size?: FieldSize;
  invalid?: boolean;
  fullWidth?: boolean;
  children?: ReactNode;
};

/**
 * Composes a label, control, helper and error text linked for screen readers; for a standard input, use TextField.
 * `FieldHelper` and `FieldError` as direct children are linked in server HTML; deeper nesting links after hydration.
 * @public
 */
export const Field = forwardRef<HTMLDivElement, FieldProps>(
  (
    {
      size = 'md',
      invalid = false,
      fullWidth = false,
      id: idProp,
      className,
      children,
      ...props
    },
    ref,
  ) => {
    // style-check keep: a hook can't run conditionally, so the generated id is made on every render and idProp wins after.
    const autoID = useId();
    const id = idProp ?? autoID;
    const helperID = `${id}-helper`;
    const errorID = `${id}-error`;
    const [slots, setSlots] = useState({ helper: false, error: false });
    const hasWarnedRef = useRef(false);

    // Found during render so server HTML carries aria-describedby before any JS runs. Direct children
    // only, the documented composition; a helper nested deeper registers in a layout effect and links
    // after hydration.
    let hasHelper = false;
    let hasError = false;
    for (const child of Children.toArray(children)) {
      if (!isValidElement<{ helperText?: ReactNode; errorText?: ReactNode }>(child)) continue;
      if (child.type === FieldHelper) hasHelper = true;
      if (child.type === FieldError) hasError = true;
      if (child.type !== FieldMessages) continue;
      // The rule FieldMessages renders by, written out again here: two uses, below the Rule of 3.
      // A drift would make the server and client ids differ, and the hydration test fails.
      const [hint, errorMessage] = [child.props.helperText, child.props.errorText].map((text) =>
        text == null || typeof text === 'boolean' || text === '' ? undefined : text,
      );
      if (hint != null && (!invalid || errorMessage != null)) hasHelper = true;
      if (invalid && (errorMessage ?? hint) != null) hasError = true;
    }

    // Reads the committed DOM, not `slots`: FieldHelper and FieldError register in layout effects,
    // and React runs this effect from the first render, with no slots yet, before re-rendering.
    // style-check keep: syncs with the committed DOM after mount to warn; not derived state.
    useEffect(() => {
      if (hasWarnedRef.current || !invalid) return;
      // Read inside try rather than behind typeof process: bundlers replace process.env.NODE_ENV
      // but don't define process, and unbundled ESM in a browser has no process at all.
      try {
        if (process.env.NODE_ENV === 'production') return;
      } catch {
        return;
      }
      if (document.getElementById(errorID) || document.getElementById(helperID)) return;
      hasWarnedRef.current = true;
      console.warn(
        'Becket UI: invalid field has no error message. Pass `errorText` (or `helperText`), or ' +
          'render a FieldError, so the error is not shown by color alone.',
      );
    }, [invalid, errorID, helperID]);

    return (
      <FieldContext.Provider
        value={{
          id,
          invalid,
          size,
          helperId: helperID,
          errorId: errorID,
          // Error first: a screen reader reads what to fix before the hint.
          describedBy:
            [invalid && (hasError || slots.error) && errorID, (hasHelper || slots.helper) && helperID]
              .filter(Boolean)
              .join(' ') || undefined,
          registerDescribedBy: useCallback(
            (slot: 'helper' | 'error', present: boolean) => {
              setSlots((prev) => (prev[slot] === present ? prev : { ...prev, [slot]: present }));
            },
            [],
          ),
        }}
      >
        <div ref={ref} {...props} className={mergeClassName(field({ size, fullWidth }).root, className)}>
          {children}
        </div>
      </FieldContext.Provider>
    );
  },
);

Field.displayName = 'Field';

/** @public */
export const FieldLabel = forwardRef<HTMLLabelElement, LabelHTMLAttributes<HTMLLabelElement>>(
  ({ className, ...props }, ref) => {
    const { id, size } = useField();
    return (
      <label
        ref={ref}
        htmlFor={id}
        {...props}
        className={mergeClassName(field({ size }).label, className)}
      />
    );
  },
);

FieldLabel.displayName = 'FieldLabel';

/** @public */
export const FieldHelper = forwardRef<HTMLSpanElement, ComponentPropsWithoutRef<'span'>>(
  ({ className, ...props }, ref) => {
    const ctx = useContext(FieldContext);
    if (!ctx) {
      throw new Error('useField must be used within Field');
    }
    const { size, helperId, registerDescribedBy } = ctx;
    useLayoutEffect(() => {
      registerDescribedBy('helper', true);
      return () => registerDescribedBy('helper', false);
    }, [registerDescribedBy]);
    return (
      <span
        ref={ref}
        id={helperId}
        {...props}
        className={mergeClassName(field({ size }).helper, className)}
      />
    );
  },
);

FieldHelper.displayName = 'FieldHelper';

/** @public */
export const FieldError = forwardRef<HTMLSpanElement, ComponentPropsWithoutRef<'span'>>(
  ({ className, children, dangerouslySetInnerHTML, ...props }, ref) => {
    const ctx = useContext(FieldContext);
    if (!ctx) {
      throw new Error('useField must be used within Field');
    }
    const { size, errorId, registerDescribedBy } = ctx;
    useLayoutEffect(() => {
      registerDescribedBy('error', true);
      return () => registerDescribedBy('error', false);
    }, [registerDescribedBy]);
    return (
      <span
        ref={ref}
        id={errorId}
        role="alert"
        {...props}
        className={mergeClassName(field({ size }).error, className)}
      >
        {/* The shape marks the error without color (WCAG 1.4.1). Icon's smallest step is used at
            every size: the field recipe can't resize it, because Icon's size variant sits in a
            later cascade layer than slot recipes. */}
        <WarningIcon size="sm" />
        {/* One flex item for the message, so inline markup inside it keeps its spacing. Raw HTML
            goes here too: on the outer span it would replace the glyph, and React throws. */}
        <span dangerouslySetInnerHTML={dangerouslySetInnerHTML}>{children}</span>
      </span>
    );
  },
);

FieldError.displayName = 'FieldError';

// Internal: TextField, Select and Textarea share it; the package index doesn't export it.
export function FieldMessages({
  helperText,
  errorText,
}: {
  helperText?: ReactNode;
  errorText?: ReactNode;
}) {
  const { invalid } = useField();
  // false, true and '' render nothing (a `condition && 'message'` value), so they count as no
  // message; 0 still renders. One check maps both texts, so it's written once.
  const [hint, errorMessage] = [helperText, errorText].map((text) =>
    text == null || typeof text === 'boolean' || text === '' ? undefined : text,
  );
  return (
    <>
      {hint != null && (!invalid || errorMessage != null) ? (
        <FieldHelper>{hint}</FieldHelper>
      ) : null}
      {/* An invalid field without errorText shows helperText as the error, so fields written
          before errorText keep working. */}
      {invalid && (errorMessage ?? hint) != null ? (
        <FieldError>{errorMessage ?? hint}</FieldError>
      ) : null}
    </>
  );
}

/**
 * Native input props without `size`, which `FieldInput` takes from its parent `Field`.
 * @public
 */
// style-check keep: public API, exported from the package index
export type FieldInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'size'>;

/**
 * Native text input wired to the parent Field (id, aria, size, invalid).
 * @public
 */
export const FieldInput = forwardRef<HTMLInputElement, FieldInputProps>(
  ({ className, ...props }, ref) => {
    const { id, invalid, size, describedBy } = useField();
    return (
      <input
        ref={ref}
        id={id}
        aria-invalid={invalid || undefined}
        {...props}
        aria-describedby={mergeIDs(props['aria-describedby'], describedBy)}
        className={mergeClassName(textFieldRecipe({ size, invalid }), className)}
      />
    );
  },
);

FieldInput.displayName = 'FieldInput';

/**
 * @deprecated Use `FieldInput`. Removed in 1.0.
 * @public
 */
// style-check keep: public API alias, removed in MAV-288
export const FieldControl = forwardRef<HTMLInputElement, FieldInputProps>((props, ref) => {
  warnDeprecated(
    'FieldControl',
    '`FieldControl` is deprecated; use `FieldInput`. Removed in 1.0.',
  );
  return <FieldInput ref={ref} {...props} />;
});

FieldControl.displayName = 'FieldControl';

/** @public */
export const FieldSelect = forwardRef<HTMLSelectElement, Omit<ComponentPropsWithoutRef<'select'>, 'size'>>(
  ({ className, ...props }, ref) => {
    const { id, invalid, size, describedBy } = useField();
    return (
      <select
        ref={ref}
        id={id}
        aria-invalid={invalid || undefined}
        {...props}
        aria-describedby={mergeIDs(props['aria-describedby'], describedBy)}
        className={mergeClassName(selectRecipe({ size, invalid }), className)}
      />
    );
  },
);

FieldSelect.displayName = 'FieldSelect';

/** @public */
export const FieldTextarea = forwardRef<HTMLTextAreaElement, Omit<ComponentPropsWithoutRef<'textarea'>, 'size'>>(
  ({ className, ...props }, ref) => {
    const { id, invalid, size, describedBy } = useField();
    return (
      <textarea
        ref={ref}
        id={id}
        aria-invalid={invalid || undefined}
        {...props}
        aria-describedby={mergeIDs(props['aria-describedby'], describedBy)}
        className={mergeClassName(textareaRecipe({ size, invalid }), className)}
      />
    );
  },
);

FieldTextarea.displayName = 'FieldTextarea';
