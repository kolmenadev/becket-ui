'use client';

import { forwardRef, useEffect, useRef } from 'react';
import type { ComponentPropsWithRef, ComponentPropsWithoutRef, ElementType, ReactElement } from 'react';
import { button } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';
import type { Radius } from '../helpers/radius';

// style-check keep: public API, the prop type is named in the published .d.ts
/** @public */
export type ButtonVariant = 'outline' | 'primary' | 'secondary' | 'neutral' | 'danger';
// style-check keep: public API, the prop type is named in the published .d.ts
/** @public */
export type ButtonSize = 'sm' | 'md';

/** @public */
type ButtonOwnProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  radius?: Radius;
  gradient?: boolean;
  /** Stretch to the parent width. Default is `auto`, the width of the label. */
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
/**
 * Runs an action; to navigate, use Link in text or `Button as="a"` for a call to action.
 * @public
 */
export const Button = forwardRef<HTMLElement, ButtonOwnProps & { as?: ElementType; className?: string }>(
  (
    {
      variant,
      size = 'md',
      radius,
      gradient,
      fullWidth = false,
      as: ButtonComponent = 'button',
      className,
      ...props
    },
    ref,
  ) => {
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
            variant: variant ?? 'outline',
            size,
            radius: radius ?? 'md',
            gradient: gradient ?? false,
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
