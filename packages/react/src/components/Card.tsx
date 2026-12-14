import { forwardRef, type ComponentPropsWithoutRef, type ElementType, type ReactNode } from 'react';
import { card } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';

/** @public */
export type CardVariant = 'outline' | 'subtle' | 'elevated';

/** @public */
export type CardProps = ComponentPropsWithoutRef<'div'> & {
  size?: 'sm' | 'md' | 'lg';
  variant?: CardVariant;
  /** Stretch to the parent width. Default wraps to content (`fit-content`). */
  fullWidth?: boolean;
  as?: ElementType;
};

/**
 * Groups related content on a surface with header, body and footer; for a plain padded block, use Box.
 * @public
 */
export const Card = forwardRef<HTMLDivElement, CardProps>(
  (
    {
      size = 'md',
      variant,
      fullWidth = false,
      as: Component = 'div',
      className,
      children,
      ...props
    },
    ref,
  ) => {
    // The size reaches the parts as CSS custom properties set on the root (card recipe), not
    // through context, so Card renders without client JS (MAV-82).
    return (
      <Component
        ref={ref}
        {...props}
        className={mergeClassName(
          card({ size, variant: variant ?? 'subtle', fullWidth }).root,
          className,
        )}
      >
        {children}
      </Component>
    );
  },
);

Card.displayName = 'Card';

type CardSlotProps = ComponentPropsWithoutRef<'div'> & {
  as?: ElementType;
  children?: ReactNode;
};

/** @public */
export const CardHeader = forwardRef<HTMLDivElement, CardSlotProps>(
  ({ as: Component = 'div', className, ...props }, ref) => {
    return (
      <Component ref={ref} {...props} className={mergeClassName(card().header, className)} />
    );
  },
);
CardHeader.displayName = 'CardHeader';

/** @public */
export const CardBody = forwardRef<HTMLDivElement, CardSlotProps>(
  ({ as: Component = 'div', className, ...props }, ref) => {
    return (
      <Component ref={ref} {...props} className={mergeClassName(card().body, className)} />
    );
  },
);
CardBody.displayName = 'CardBody';

/** @public */
export const CardFooter = forwardRef<HTMLDivElement, CardSlotProps>(
  ({ as: Component = 'div', className, ...props }, ref) => {
    return (
      <Component ref={ref} {...props} className={mergeClassName(card().footer, className)} />
    );
  },
);
CardFooter.displayName = 'CardFooter';

/** @public */
export const CardTitle = forwardRef<HTMLHeadingElement, ComponentPropsWithoutRef<'h3'> & { as?: ElementType }>(
  ({ as: Component = 'h3', className, ...props }, ref) => {
    return (
      <Component ref={ref} {...props} className={mergeClassName(card().title, className)} />
    );
  },
);
CardTitle.displayName = 'CardTitle';

/** @public */
export const CardDescription = forwardRef<HTMLParagraphElement, ComponentPropsWithoutRef<'p'> & { as?: ElementType }>(
  ({ as: Component = 'p', className, ...props }, ref) => {
    return (
      <Component ref={ref} {...props} className={mergeClassName(card().description, className)} />
    );
  },
);
CardDescription.displayName = 'CardDescription';
