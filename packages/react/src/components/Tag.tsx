import { forwardRef, type ComponentPropsWithoutRef, type ElementType } from 'react';
import { tag } from '@becket-ui/tokens/recipes';

import { warnDeprecated } from '../helpers/deprecate';
import {
  resolveLabelColorVars,
  type LabelCustomColors,
  type LabelVariant,
  type LabelVisual,
} from '../helpers/labelColors';

type TagSize = 'sm' | 'md' | 'lg';
// style-check keep: public API, the prop type is named in the published .d.ts
type TagRadius = 'none' | 'sm' | 'md' | 'lg' | 'xl' | 'full';

export type TagProps = ComponentPropsWithoutRef<'span'> & {
  size?: TagSize;
  variant?: LabelVariant;
  /** @deprecated Use `variant`. Removed in 1.0. */
  // style-check keep: public API alias, removed in MAV-288
  visual?: LabelVariant;
  radius?: TagRadius;
  /** @deprecated Use `radius`. Removed in 1.0. */
  // style-check keep: public API alias, removed in MAV-288
  borderRadius?: TagRadius;
  withGradient?: boolean;
  customColors?: LabelCustomColors;
  as?: ElementType;
};

function mergeClassName(...classes: (string | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

export const Tag = forwardRef<HTMLSpanElement, TagProps>(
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
          ...resolveLabelColorVars(variant ?? visual ?? 'neutral', withGradient, customColors),
          ...style,
        }}
        className={mergeClassName(
          tag({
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

Tag.displayName = 'Tag';

export type { LabelCustomColors, LabelVisual };
