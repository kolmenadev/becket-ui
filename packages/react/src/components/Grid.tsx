import { forwardRef, type ComponentPropsWithoutRef, type ElementType } from 'react';
import { css } from '@becket-ui/tokens/css';

import { normalizeGapValue, normalizeResponsiveValue, type GapValue, type ResponsiveValue } from '../helpers/responsive';

/** @public */
type Columns = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
/** @public */
type Span = Columns | 'full';

/** @public */
export type GridProps = ComponentPropsWithoutRef<'div'> & {
  /** Column count, 1–12, or per breakpoint: { base: 1, md: 12 }. */
  columns?: ResponsiveValue<Columns>;
  gap?: GapValue;
  as?: ElementType;
};

/** @public */
export type GridItemProps = ComponentPropsWithoutRef<'div'> & {
  /** Columns to span, 1–12 or "full", or per breakpoint: { base: 'full', md: 6 }. */
  colSpan?: ResponsiveValue<Span>;
  as?: ElementType;
};

const toTemplate = (count: Columns) => `repeat(${count}, minmax(0, 1fr))`;
const toSpan = (span: Span) => (span === 'full' ? '1 / -1' : `span ${span} / span ${span}`);

/**
 * 12-column layout grid. For equal tiles, SimpleGrid is simpler.
 * @public
 */
export const Grid = forwardRef<HTMLDivElement, GridProps>(
  ({ columns = 12, gap = 'md', as: Component = 'div', className, ...props }, ref) => (
    <Component
      ref={ref}
      {...props}
      className={[
        css({
          display: 'grid',
          // A value or a breakpoint object, mapped through toTemplate. The prebuilt CSS ships every 1–12 count at every
          // breakpoint (panda.config staticCss), so these classes exist in apps that don't run Panda.
          // as never: Panda's gridTemplateColumns type doesn't take the mapped shape; as unknown: normalizeResponsiveValue is typed for one value but passes a breakpoint object or array through.
          gridTemplateColumns: ((resolved: unknown) => {
            if (resolved == null) return undefined;
            if (Array.isArray(resolved))
              return resolved.map((item) => (item == null ? undefined : toTemplate(item)));
            if (typeof resolved === 'object')
              return Object.fromEntries(
                // as: narrowed to object above; the keys are breakpoint names and the values are column counts.
                Object.entries(resolved as Record<string, Columns>).map(([breakpoint, item]) => [
                  breakpoint,
                  toTemplate(item),
                ]),
              );
            // as: not null, array or object, so it is the single column count.
            return toTemplate(resolved as Columns);
          })(normalizeResponsiveValue(columns as never) as unknown) as never,
          // as never: normalizeGapValue returns a loose type that Panda's gap type doesn't accept.
          gap: normalizeGapValue(gap) as never,
        }),
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    />
  ),
);

Grid.displayName = 'Grid';

/** @public */
export const GridItem = forwardRef<HTMLDivElement, GridItemProps>(
  ({ colSpan, as: Component = 'div', className, ...props }, ref) => (
    <Component
      ref={ref}
      {...props}
      className={[
        css({
          minWidth: '0',
          ...(colSpan != null && {
            // The same mapping as Grid's columns, through toSpan; as never and as unknown for the same reasons.
            gridColumn: ((resolved: unknown) => {
              if (resolved == null) return undefined;
              if (Array.isArray(resolved))
                return resolved.map((item) => (item == null ? undefined : toSpan(item)));
              if (typeof resolved === 'object')
                return Object.fromEntries(
                  // as: narrowed to object above; the keys are breakpoint names and the values are spans.
                  Object.entries(resolved as Record<string, Span>).map(([breakpoint, item]) => [
                    breakpoint,
                    toSpan(item),
                  ]),
                );
              // as: not null, array or object, so it is the single span.
              return toSpan(resolved as Span);
            })(normalizeResponsiveValue(colSpan as never) as unknown) as never,
          }),
        }),
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    />
  ),
);

GridItem.displayName = 'GridItem';
