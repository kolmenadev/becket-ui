'use client';

import { forwardRef, useEffect, useRef } from 'react';
import type { ComponentPropsWithRef, ComponentPropsWithoutRef, ElementType, ReactElement } from 'react';
import { button } from '@becket-ui/tokens/recipes';

import { warnDeprecated } from '../helpers/deprecate';
import { mergeClassName } from '../helpers/mergeClassName';

// style-check keep: public API, the prop type is named in the published .d.ts
/** @public */
type ButtonVariant = 'outline' | 'primary' | 'secondary' | 'neutral';
// style-check keep: public API, the prop type is named in the published .d.ts
/** @public */
type ButtonSize = 'sm' | 'md';
// style-check keep: public API, the prop type is named in the published .d.ts
/** @public */
type ButtonRadius = 'none' | 'sm' | 'md' | 'lg' | 'xl' | 'full';

/** @public */
type ButtonOwnProps = {
  variant?: ButtonVariant;
  /** @deprecated Use `variant`. Removed in 1.0. */
  // style-check keep: public API alias, removed in MAV-288
  visual?: ButtonVariant;
  size?: ButtonSize;
  radius?: ButtonRadius;
  /** @deprecated Use `radius`. Removed in 1.0. */
  // style-check keep: public API alias, removed in MAV-288
  borderRadius?: ButtonRadius;
  gradient?: boolean;
  /** @deprecated Use `gradient`. Removed in 1.0. */
  // style-check keep: public API alias, removed in MAV-288
  withGradient?: boolean;
  /** Stretch to the parent width. Default is token `sizes.field` (12.5rem). */
  fullWidth?: boolean;
};

/**
 * Props follow the rendered element: `<Button as="a" href="/docs">` accepts anchor props,
 * and plain `<Button>` accepts button props only.
 * @public
 */
export type ButtonProps<T extends ElementType = 'button'> = ButtonOwnProps & {
  as?: T;
} & Omit<ComponentPropsWithoutRef<T>, keyof ButtonOwnProps | 'as'>;

// The component tsconfig does not load @types/node, and tsc fails on a bare process name.
declare const process: { env: { NODE_ENV?: string } };

// forwardRef can't express a generic component; the cast restores the per-element prop types.
/** @public */
export const Button = forwardRef<HTMLElement, ButtonOwnProps & { as?: ElementType; className?: string }>(
  (
    {
      variant,
      visual,
      size = 'md',
      radius,
      borderRadius,
      gradient,
      withGradient,
      fullWidth = false,
      as: ButtonComponent = 'button',
      className,
      ...props
    },
    ref,
  ) => {
    if (withGradient !== undefined) {
      warnDeprecated(
        'Button.withGradient',
        '`Button` prop `withGradient` is deprecated; use `gradient`. Removed in 1.0.',
      );
    }
    if (visual !== undefined) {
      warnDeprecated(
        'Button.visual',
        '`Button` prop `visual` is deprecated; use `variant`. Removed in 1.0.',
      );
    }
    if (borderRadius !== undefined) {
      warnDeprecated(
        'Button.borderRadius',
        '`Button` prop `borderRadius` is deprecated; use `radius`. Removed in 1.0.',
      );
    }
    // as: `href` isn't in the polymorphic props here, and an `href={undefined}` renders an anchor that isn't focusable.
    const isInoperable =
      typeof ButtonComponent === 'string' &&
      ButtonComponent !== 'button' &&
      !(ButtonComponent === 'a' && (props as { href?: string }).href !== undefined);
    // style-check keep: a dev-only console warning is a side effect outside React; in render it would repeat on every re-render.
    const hasWarnedRef = useRef(false);
    useEffect(() => {
      if (!isInoperable || hasWarnedRef.current) return;
      // Read inside try rather than behind typeof process: unbundled ESM in a browser has no process.
      try {
        if (process.env.NODE_ENV === 'production') return;
      } catch {
        return;
      }
      hasWarnedRef.current = true;
      console.warn(
        `Becket UI: Button rendered as <${String(ButtonComponent)}> is not keyboard-operable. Use \`button\`, or \`a\` with an \`href\`.`,
      );
    }, [isInoperable, ButtonComponent]);

    return (
      <ButtonComponent
        ref={ref}
        {...(ButtonComponent === 'button' ? { type: 'button' } : {})}
        {...props}
        className={mergeClassName(
          button({
            variant: variant ?? visual ?? 'outline',
            size,
            radius: radius ?? borderRadius ?? 'md',
            gradient: gradient ?? withGradient ?? false,
            fullWidth,
          }),
          className,
        )}
      />
    );
  },
) as (<T extends ElementType = 'button'>(
  props: ButtonProps<T> & { ref?: ComponentPropsWithRef<T>['ref'] },
) => ReactElement | null) & { displayName?: string };

Button.displayName = 'Button';
