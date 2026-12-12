import { forwardRef, type ComponentPropsWithoutRef, type ElementType } from 'react';
import { css } from '@becket-ui/tokens/css';
import { grid } from '@becket-ui/tokens/patterns';
import type { minChildWidthValues } from '@becket-ui/tokens/style-values';

import { normalizeGapValue, normalizeResponsiveValue, type GapValue, type ResponsiveValue } from '../helpers/responsive';

/** @public */
type GridOptions = NonNullable<Parameters<typeof grid>[0]>;

function columnCountToTemplate(count: number): string {
  return `repeat(${count}, minmax(0, 1fr))`;
}

/** @public */
export type SimpleGridProps = ComponentPropsWithoutRef<'div'> & {
  columns?: ResponsiveValue<number> | GridOptions['columns'];
  // index.css ships a track template for these widths only, at base (MAV-194).
  minChildWidth?: (typeof minChildWidthValues)[number];
  gap?: GapValue;
  rowGap?: GapValue;
  columnGap?: GapValue;
  as?: ElementType;
};

/**
 * Responsive CSS grid layout.
 * Pass `columns` (number or breakpoint object) or `minChildWidth` for auto-fit tracks. App-specific
 * presets belong in consumers.
 * @public
 */
export const SimpleGrid = forwardRef<HTMLDivElement, SimpleGridProps>(
  (
    {
      columns,
      minChildWidth,
      gap = 'md',
      rowGap,
      columnGap,
      as: Component = 'div',
      className,
      style,
      ...props
    },
    ref,
  ) => {
    // as: normalizeGapValue returns a loose type; the grid pattern wants its own union.
    const resolvedGap = normalizeGapValue(gap) as GridOptions['gap'];
    // as: the same loose return type, for the row gap.
    const resolvedRowGap = normalizeGapValue(rowGap) as GridOptions['rowGap'];
    // as: the same loose return type, for the column gap.
    const resolvedColumnGap = normalizeGapValue(columnGap) as GridOptions['columnGap'];

    return (
      <Component
        ref={ref}
        {...props}
        style={style}
        className={[
          css(
            columns != null
              ? {
                  display: 'grid',
                  // as: normalizeResponsiveValue returns a loose type; the branches below narrow it to a count, an array or a breakpoint object.
                  gridTemplateColumns: ((resolved: GridOptions['columns']) => {
                    if (typeof resolved === 'number') return columnCountToTemplate(resolved);
                    if (Array.isArray(resolved))
                      return resolved.map((value) => (value == null ? undefined : columnCountToTemplate(value)));
                    if (typeof resolved === 'object' && resolved !== null) {
                      return Object.fromEntries(
                        Object.entries(resolved).flatMap(([breakpoint, value]) =>
                          typeof value === 'number' ? [[breakpoint, columnCountToTemplate(value)]] : [],
                        ),
                      );
                    }
                    return undefined;
                  })(normalizeResponsiveValue(columns) as GridOptions['columns']),
                  gap: resolvedGap,
                  ...(resolvedRowGap != null && { rowGap: resolvedRowGap }),
                  ...(resolvedColumnGap != null && { columnGap: resolvedColumnGap }),
                }
              : grid.raw({
                  ...(minChildWidth != null && { minChildWidth }),
                  gap: resolvedGap,
                  ...(resolvedRowGap != null && { rowGap: resolvedRowGap }),
                  ...(resolvedColumnGap != null && { columnGap: resolvedColumnGap }),
                }),
            {
              width: '100%',
              justifyItems: 'stretch',
              alignItems: 'stretch',
              '& > *': {
                minWidth: '0',
                width: '100%',
                maxWidth: '100%',
              },
            },
          ),
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      />
    );
  },
);

SimpleGrid.displayName = 'SimpleGrid';
