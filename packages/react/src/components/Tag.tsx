import { forwardRef, type ComponentPropsWithoutRef, type ElementType } from 'react';
import { tag } from '@becket-ui/tokens/recipes';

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
type TagRadius = 'none' | 'sm' | 'md' | 'lg' | 'xl' | 'full';

/** @public */
export type TagProps = ComponentPropsWithoutRef<'span'> & {
  size?: 'sm' | 'md' | 'lg';
  variant?: LabelVariant;
  /** @deprecated Use `variant`. Removed in 1.0. */
  // style-check keep: public API alias, removed in MAV-288
  visual?: LabelVariant;
  radius?: TagRadius;
  /** @deprecated Use `radius`. Removed in 1.0. */
  // style-check keep: public API alias, removed in MAV-288
  borderRadius?: TagRadius;
  gradient?: boolean;
  /** @deprecated Use `gradient`. Removed in 1.0. */
  // style-check keep: public API alias, removed in MAV-288
  withGradient?: boolean;
  customColors?: LabelCustomColors;
  as?: ElementType;
};

/** @public */
export const Tag = forwardRef<HTMLSpanElement, TagProps>(
  (
    {
      size = 'md',
      variant,
      visual,
      radius,
      borderRadius,
      gradient,
      withGradient,
      customColors,
      as: Component = 'span',
      className,
      style,
      ...props
    },
    ref,
  ) => {
    if (withGradient !== undefined) {
      warnDeprecated(
        'Tag.withGradient',
        '`Tag` prop `withGradient` is deprecated; use `gradient`. Removed in 1.0.',
      );
    }
    if (visual !== undefined) {
      warnDeprecated(
        'Tag.visual',
        '`Tag` prop `visual` is deprecated; use `variant`. Removed in 1.0.',
      );
    }
    if (borderRadius !== undefined) {
      warnDeprecated(
        'Tag.borderRadius',
        '`Tag` prop `borderRadius` is deprecated; use `radius`. Removed in 1.0.',
      );
    }
    return (
      <Component
        ref={ref}
        {...props}
        style={{
          ...resolveLabelColorVars({
            variant: variant ?? visual ?? 'neutral',
            gradient: gradient ?? withGradient ?? false,
            customColors,
          }),
          ...style,
        }}
        className={mergeClassName(
          tag({
            size,
            variant: variant ?? visual ?? 'neutral',
            radius: radius ?? borderRadius ?? 'full',
            gradient: gradient ?? withGradient ?? false,
          }),
          className,
        )}
      />
    );
  },
);

Tag.displayName = 'Tag';

export type { LabelCustomColors, LabelVisual };
