import { forwardRef, type ElementType, type Ref } from 'react';
import { css, splitCssProps } from '@becket-ui/tokens';
import type { textColorValues, textFontSizeValues } from '@becket-ui/tokens/style-values';

/**
 * Style props are the ones index.css ships classes for; for anything else, use `className` or `style` with token variables.
 * @public
 */
export type TextProps<T extends ElementType = 'p' | 'span' | 'div' | 'strong' | 'em' | 'label'> =
  React.ComponentPropsWithoutRef<T> & {
    fontSize?: (typeof textFontSizeValues)[number];
    color?: (typeof textColorValues)[number];
    as?: T;
  };

/**
 * Body text in a `p` or `span`; for a section title, use Heading.
 * @public
 */
export const Text = forwardRef<HTMLElement, TextProps>(
  ({ as, children, className, ...rest }, ref) => {
    // A union of elements rejects one prop spread: each element's event handlers are invariant.
    const Component = (as ?? 'p') as ElementType;
    // Unsplit, style props would land on the element as unknown attributes. The type takes fontSize
    // and color only, but a JavaScript caller on Panda still gets its other style props and `css`.
    const [{ css: cssProp, ...styleProps }, domProps] = splitCssProps(rest);
    return (
      <Component
        // forwardRef types the ref as HTMLElement; `as` is polymorphic, so the element type is only known at runtime.
        ref={ref as Ref<never>}
        {...domProps}
        className={[css(styleProps, cssProp), className].filter(Boolean).join(' ') || undefined}
      >
        {children}
      </Component>
    );
  },
);

Text.displayName = 'Text';
