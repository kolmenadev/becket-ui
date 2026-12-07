'use client';

import { createContext, forwardRef, useContext, type ComponentPropsWithoutRef } from 'react';
import { table as tableRecipe } from '@becket-ui/tokens/recipes';

const TableContext = createContext<'sm' | 'md'>('md');

const TableHeaderContext = createContext(false);

function mergeClassName(...classes: (string | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

export type TableProps = ComponentPropsWithoutRef<'table'> & {
  size?: 'sm' | 'md';
};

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

export const TableCaption = forwardRef<HTMLTableCaptionElement, ComponentPropsWithoutRef<'caption'>>(
  ({ className, ...props }, ref) => {
    return <caption ref={ref} {...props} className={mergeClassName(tableRecipe({ size: useTableSize() }).caption, className)} />;
  },
);
TableCaption.displayName = 'TableCaption';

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

export const TableFooter = forwardRef<HTMLTableSectionElement, ComponentPropsWithoutRef<'tfoot'>>(
  ({ className, ...props }, ref) => {
    return <tfoot ref={ref} {...props} className={mergeClassName(tableRecipe({ size: useTableSize() }).tfoot, className)} />;
  },
);
TableFooter.displayName = 'TableFooter';

export const TableRow = forwardRef<HTMLTableRowElement, ComponentPropsWithoutRef<'tr'>>(
  ({ className, ...props }, ref) => {
    return <tr ref={ref} {...props} className={mergeClassName(tableRecipe({ size: useTableSize() }).tr, className)} />;
  },
);
TableRow.displayName = 'TableRow';

export const TableColumnHeader = forwardRef<HTMLTableCellElement, ComponentPropsWithoutRef<'th'>>(
  ({ className, ...props }, ref) => {
    // Inside thead a th labels its column; elsewhere (a row header) the consumer says scope="row".
    return <th ref={ref} scope={useContext(TableHeaderContext) ? 'col' : undefined} {...props} className={mergeClassName(tableRecipe({ size: useTableSize() }).th, className)} />;
  },
);
TableColumnHeader.displayName = 'TableColumnHeader';

export const TableCell = forwardRef<HTMLTableCellElement, ComponentPropsWithoutRef<'td'>>(
  ({ className, ...props }, ref) => {
    return <td ref={ref} {...props} className={mergeClassName(tableRecipe({ size: useTableSize() }).td, className)} />;
  },
);
TableCell.displayName = 'TableCell';

export const Thead = TableHeader;
export const Tbody = TableBody;
export const Tfoot = TableFooter;
export const Tr = TableRow;
export const Th = TableColumnHeader;
export const Td = TableCell;
