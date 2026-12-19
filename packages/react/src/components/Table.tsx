'use client';

import { createContext, forwardRef, useContext, type ComponentPropsWithoutRef } from 'react';
import { table as tableRecipe } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';

const TableContext = createContext<'sm' | 'md'>('md');

const TableHeaderContext = createContext(false);

/** @public */
export type TableContainerProps = ComponentPropsWithoutRef<'div'> &
  ({ 'aria-label': string } | { 'aria-labelledby': string });

/**
 * A named, focusable region that scrolls a wide Table sideways so the page doesn't; wrap the Table in it.
 * @public
 */
export const TableContainer = forwardRef<HTMLDivElement, TableContainerProps>(({ className, ...props }, ref) => (
  // A region that scrolls has to take focus, or keyboard users can't scroll it (axe scrollable-region-focusable).
  // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
  <div ref={ref} role="region" tabIndex={0} {...props} className={mergeClassName(tableRecipe().container, className)} />
));
TableContainer.displayName = 'TableContainer';

/** @public */
export type TableProps = ComponentPropsWithoutRef<'table'> & {
  size?: 'sm' | 'md';
};

/**
 * Rows and columns of data in a native table with a caption and headers; for a single column of items, use List.
 * @public
 */
export const Table = forwardRef<HTMLTableElement, TableProps>(
  ({ size = 'md', className, ...props }, ref) => {
    return (
      <TableContext.Provider value={size}>
        <table ref={ref} {...props} className={mergeClassName(tableRecipe({ size }).root, className)} />
      </TableContext.Provider>
    );
  },
);

Table.displayName = 'Table';

function useTableSize() {
  return useContext(TableContext);
}

/** @public */
export const TableCaption = forwardRef<HTMLTableCaptionElement, ComponentPropsWithoutRef<'caption'>>(
  ({ className, ...props }, ref) => {
    return <caption ref={ref} {...props} className={mergeClassName(tableRecipe({ size: useTableSize() }).caption, className)} />;
  },
);
TableCaption.displayName = 'TableCaption';

/** @public */
export const TableHeader = forwardRef<HTMLTableSectionElement, ComponentPropsWithoutRef<'thead'>>(
  ({ className, ...props }, ref) => {
    return (
      <TableHeaderContext.Provider value>
        <thead ref={ref} {...props} className={mergeClassName(tableRecipe({ size: useTableSize() }).thead, className)} />
      </TableHeaderContext.Provider>
    );
  },
);
TableHeader.displayName = 'TableHeader';

/** @public */
export const TableBody = forwardRef<HTMLTableSectionElement, ComponentPropsWithoutRef<'tbody'>>(
  ({ className, ...props }, ref) => {
    return (
      <TableHeaderContext.Provider value={false}>
        <tbody ref={ref} {...props} className={mergeClassName(tableRecipe({ size: useTableSize() }).tbody, className)} />
      </TableHeaderContext.Provider>
    );
  },
);
TableBody.displayName = 'TableBody';

/** @public */
export const TableFooter = forwardRef<HTMLTableSectionElement, ComponentPropsWithoutRef<'tfoot'>>(
  ({ className, ...props }, ref) => {
    return <tfoot ref={ref} {...props} className={mergeClassName(tableRecipe({ size: useTableSize() }).tfoot, className)} />;
  },
);
TableFooter.displayName = 'TableFooter';

/** @public */
export const TableRow = forwardRef<HTMLTableRowElement, ComponentPropsWithoutRef<'tr'>>(
  ({ className, ...props }, ref) => {
    return <tr ref={ref} {...props} className={mergeClassName(tableRecipe({ size: useTableSize() }).tr, className)} />;
  },
);
TableRow.displayName = 'TableRow';

/** @public */
export const TableColumnHeader = forwardRef<
  HTMLTableCellElement,
  Omit<ComponentPropsWithoutRef<'th'>, 'align'> & {
    /** The edge the text lines up with, mirrored in RTL: `end` for numbers. Unset, a header starts and a cell inherits. */
    align?: 'start' | 'end';
  }
>(
  ({ align, className, ...props }, ref) => {
    // Inside thead a th labels its column; elsewhere (a row header) the consumer says scope="row".
    return <th ref={ref} scope={useContext(TableHeaderContext) ? 'col' : undefined} {...props} className={mergeClassName(tableRecipe({ align, size: useTableSize() }).th, className)} />;
  },
);
TableColumnHeader.displayName = 'TableColumnHeader';

/** @public */
export const TableCell = forwardRef<
  HTMLTableCellElement,
  Omit<ComponentPropsWithoutRef<'td'>, 'align'> & {
    /** The edge the text lines up with, mirrored in RTL: `end` for numbers. Unset, a header starts and a cell inherits. */
    align?: 'start' | 'end';
  }
>(
  ({ align, className, ...props }, ref) => {
    return <td ref={ref} {...props} className={mergeClassName(tableRecipe({ align, size: useTableSize() }).td, className)} />;
  },
);
TableCell.displayName = 'TableCell';

/** @public */
export const Thead = TableHeader;
/** @public */
export const Tbody = TableBody;
/** @public */
export const Tfoot = TableFooter;
/** @public */
export const Tr = TableRow;
/** @public */
export const Th = TableColumnHeader;
/** @public */
export const Td = TableCell;
