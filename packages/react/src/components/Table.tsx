'use client';

import { createContext, forwardRef, useContext, type ComponentPropsWithoutRef } from 'react';
import { table as tableRecipe } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';

const TableContext = createContext<'sm' | 'md'>('md');

const TableHeaderContext = createContext(false);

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
export const TableColumnHeader = forwardRef<HTMLTableCellElement, ComponentPropsWithoutRef<'th'>>(
  ({ className, ...props }, ref) => {
    // Inside thead a th labels its column; elsewhere (a row header) the consumer says scope="row".
    return <th ref={ref} scope={useContext(TableHeaderContext) ? 'col' : undefined} {...props} className={mergeClassName(tableRecipe({ size: useTableSize() }).th, className)} />;
  },
);
TableColumnHeader.displayName = 'TableColumnHeader';

/** @public */
export const TableCell = forwardRef<HTMLTableCellElement, ComponentPropsWithoutRef<'td'>>(
  ({ className, ...props }, ref) => {
    return <td ref={ref} {...props} className={mergeClassName(tableRecipe({ size: useTableSize() }).td, className)} />;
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
