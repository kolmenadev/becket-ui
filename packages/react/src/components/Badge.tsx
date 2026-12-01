import { forwardRef, type ComponentPropsWithoutRef, type ElementType } from 'react';
import { badge } from '@becket-ui/tokens/recipes';

import { warnDeprecated } from '../helpers/deprecate';
import {
  resolveLabelColorVars,
  type LabelCustomColors,
  type LabelVariant,
  type LabelVisual,
} from '../helpers/labelColors';

type BadgeSize = 'sm' | 'md' | 'lg';
// style-check keep: public API, the prop type is named in the published .d.ts
type BadgeRadius = 'none' | 'sm' | 'md' | 'lg' | 'xl' | 'full';

export type BadgeProps = ComponentPropsWithoutRef<'span'> & {
  size?: BadgeSize;
  variant?: LabelVariant;
  /** @deprecated Use `variant`. Removed in 1.0. */
  // style-check keep: public API alias, removed in MAV-288
  visual?: LabelVariant;
  radius?: BadgeRadius;
  /** @deprecated Use `radius`. Removed in 1.0. */
  // style-check keep: public API alias, removed in MAV-288
  borderRadius?: BadgeRadius;
  withGradient?: boolean;
  customColors?: LabelCustomColors;
  as?: ElementType;
};

function mergeClassName(...classes: (string | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  (
    {
      size = 'md',
      variant,
      visual,
      radius,
      borderRadius,
      withGradient = false,
      customColors,
      as: Component = 'span',
      className,
      style,
      ...props
    },
    ref,
  ) => {
    if (visual !== undefined) {
      warnDeprecated(
        'Badge.visual',
        '`Badge` prop `visual` is deprecated; use `variant`. Removed in 1.0.',
      );
    }
    if (borderRadius !== undefined) {
      warnDeprecated(
        'Badge.borderRadius',
        '`Badge` prop `borderRadius` is deprecated; use `radius`. Removed in 1.0.',
      );
    }
    return (
      <Component
        ref={ref}
        {...props}
        style={{
          ...resolveLabelColorVars(variant ?? visual ?? 'neutral', withGradient, customColors),
          ...style,
        }}
        className={mergeClassName(
          badge({
            size,
            visual: variant ?? visual ?? 'neutral',
            borderRadius: radius ?? borderRadius ?? 'full',
            withGradient,
          }),
          className,
        )}
      />
    );
  },
);

Badge.displayName = 'Badge';

export type { LabelCustomColors, LabelVisual };
