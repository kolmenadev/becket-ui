import { forwardRef, type ComponentPropsWithoutRef, type ElementType } from 'react';
import { badge } from '@becket-ui/tokens/recipes';

import {
  resolveLabelColorVars,
  type LabelCustomColors,
  type LabelVariant,
} from '../helpers/labelColors';
import { mergeClassName } from '../helpers/mergeClassName';
import type { Radius } from '../helpers/radius';

/** @public */
export type BadgeProps = ComponentPropsWithoutRef<'span'> & {
  size?: 'sm' | 'md' | 'lg';
  variant?: LabelVariant;
  radius?: Radius;
  gradient?: boolean;
  customColors?: LabelCustomColors;
  as?: ElementType;
};

/**
 * A short count or status in bold, next to a label; for a category or keyword, use Tag.
 * @public
 */
export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  (
    {
      size = 'md',
      variant,
      radius,
      gradient,
      customColors,
      as: Component = 'span',
      className,
      style,
      children,
      dangerouslySetInnerHTML,
      ...props
    },
    ref,
  ) => {
    return (
      <Component
        ref={ref}
        {...props}
        style={{
          ...resolveLabelColorVars({
            variant: variant ?? 'neutral',
            gradient: gradient ?? false,
            customColors,
          }),
          ...style,
        }}
        className={mergeClassName(
          badge({
            size,
            variant: variant ?? 'neutral',
            radius: radius ?? 'md',
            gradient: gradient ?? false,
          }),
          className,
        )}
      >
        {/* Raw HTML goes here too: on the outer element React throws, because this span is its child.
            No span without content: React also throws when `as` is an element like `input`. */}
        {children == null && !dangerouslySetInnerHTML ? null : (
          <span dangerouslySetInnerHTML={dangerouslySetInnerHTML}>{children}</span>
        )}
      </Component>
    );
  },
);

Badge.displayName = 'Badge';

export type { LabelCustomColors };
