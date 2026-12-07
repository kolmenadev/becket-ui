import { forwardRef, type ComponentPropsWithoutRef, type ElementType } from 'react';
import { badge } from '@becket-ui/tokens/recipes';

import { warnDeprecated } from '../helpers/deprecate';
import {
  resolveLabelColorVars,
  type LabelCustomColors,
  type LabelVariant,
  type LabelVisual,
} from '../helpers/labelColors';
import { mergeClassName } from '../helpers/mergeClassName';

// style-check keep: public API, the prop type is named in the published .d.ts
/** @public */
type BadgeRadius = 'none' | 'sm' | 'md' | 'lg' | 'xl' | 'full';

/** @public */
export type BadgeProps = ComponentPropsWithoutRef<'span'> & {
  size?: 'sm' | 'md' | 'lg';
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

/** @public */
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
          ...resolveLabelColorVars({
            variant: variant ?? visual ?? 'neutral',
            withGradient,
            customColors,
          }),
          ...style,
        }}
        className={mergeClassName(
          badge({
            size,
            variant: variant ?? visual ?? 'neutral',
            radius: radius ?? borderRadius ?? 'full',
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
