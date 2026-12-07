'use client';

import {
  createContext,
  forwardRef,
  useContext,
  type ComponentPropsWithoutRef,
  type ElementType,
  type ReactNode,
} from 'react';
import { card } from '@becket-ui/tokens/recipes';

import { warnDeprecated } from '../helpers/deprecate';
import { mergeClassName } from '../helpers/mergeClassName';

/** @public */
type CardVariant = 'outline' | 'subtle' | 'elevated';

const CardContext = createContext<{ size: 'sm' | 'md' | 'lg'; variant: CardVariant }>({
  size: 'md',
  variant: 'subtle',
});

/** @public */
export type CardProps = ComponentPropsWithoutRef<'div'> & {
  size?: 'sm' | 'md' | 'lg';
  variant?: CardVariant;
  /** @deprecated Use `variant`. Removed in 1.0. */
  // style-check keep: public API alias, removed in MAV-288
  visual?: CardVariant;
  /** Stretch to the parent width. Default wraps to content (`fit-content`). */
  fullWidth?: boolean;
  as?: ElementType;
};

/** @public */
export const Card = forwardRef<HTMLDivElement, CardProps>(
  (
    {
      size = 'md',
      variant,
      visual,
      fullWidth = false,
      as: Component = 'div',
      className,
      children,
      ...props
    },
    ref,
  ) => {
    if (visual !== undefined) {
      warnDeprecated(
        'Card.visual',
        '`Card` prop `visual` is deprecated; use `variant`. Removed in 1.0.',
      );
    }
    return (
      <CardContext.Provider value={{ size, variant: variant ?? visual ?? 'subtle' }}>
        <Component
          ref={ref}
          {...props}
          className={mergeClassName(
            card({ size, variant: variant ?? visual ?? 'subtle', fullWidth }).root,
            className,
          )}
        >
          {children}
        </Component>
      </CardContext.Provider>
    );
  },
);

Card.displayName = 'Card';

function useCardStyles() {
  const { size, variant } = useContext(CardContext);
  return card({ size, variant });
}

type CardSlotProps = ComponentPropsWithoutRef<'div'> & {
  as?: ElementType;
  children?: ReactNode;
};

/** @public */
export const CardHeader = forwardRef<HTMLDivElement, CardSlotProps>(
  ({ as: Component = 'div', className, ...props }, ref) => {
    return (
      <Component ref={ref} {...props} className={mergeClassName(useCardStyles().header, className)} />
    );
  },
);
CardHeader.displayName = 'CardHeader';

/** @public */
export const CardBody = forwardRef<HTMLDivElement, CardSlotProps>(
  ({ as: Component = 'div', className, ...props }, ref) => {
    return (
      <Component ref={ref} {...props} className={mergeClassName(useCardStyles().body, className)} />
    );
  },
);
CardBody.displayName = 'CardBody';

/** @public */
export const CardFooter = forwardRef<HTMLDivElement, CardSlotProps>(
  ({ as: Component = 'div', className, ...props }, ref) => {
    return (
      <Component ref={ref} {...props} className={mergeClassName(useCardStyles().footer, className)} />
    );
  },
);
CardFooter.displayName = 'CardFooter';

/** @public */
export const CardTitle = forwardRef<HTMLHeadingElement, ComponentPropsWithoutRef<'h3'> & { as?: ElementType }>(
  ({ as: Component = 'h3', className, ...props }, ref) => {
    return (
      <Component ref={ref} {...props} className={mergeClassName(useCardStyles().title, className)} />
    );
  },
);
CardTitle.displayName = 'CardTitle';

/** @public */
export const CardDescription = forwardRef<HTMLParagraphElement, ComponentPropsWithoutRef<'p'> & { as?: ElementType }>(
  ({ as: Component = 'p', className, ...props }, ref) => {
    return (
      <Component ref={ref} {...props} className={mergeClassName(useCardStyles().description, className)} />
    );
  },
);
CardDescription.displayName = 'CardDescription';
