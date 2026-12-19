import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { assertNoAxeViolations } from '@becket-ui/a11y';

import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableColumnHeader,
  TableContainer,
  TableHeader,
  TableRow,
} from './Table';

describe('Table', () => {
  it('scopes a header cell in the head to its column and leaves one in the body alone', async () => {
    const { container } = render(
      <Table>
        <TableCaption>Members</TableCaption>
        <TableHeader>
          <TableRow>
            <TableColumnHeader>Name</TableColumnHeader>
            <TableColumnHeader>Role</TableColumnHeader>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableColumnHeader scope="row">Ada</TableColumnHeader>
            <TableCell>Admin</TableCell>
          </TableRow>
          <TableRow>
            <TableColumnHeader>Grace</TableColumnHeader>
            <TableCell>Member</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    expect(screen.getByRole('columnheader', { name: 'Name' }).getAttribute('scope')).toBe('col');
    expect(screen.getByRole('rowheader', { name: 'Ada' }).getAttribute('scope')).toBe('row');
    expect(screen.getByText('Grace').hasAttribute('scope')).toBe(false);
    await assertNoAxeViolations(container);
  });

  it('keeps a scope the consumer sets in the head', () => {
    render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableColumnHeader scope="colgroup">Group</TableColumnHeader>
          </TableRow>
        </TableHeader>
      </Table>,
    );
    expect(screen.getByRole('columnheader', { name: 'Group' }).getAttribute('scope')).toBe('colgroup');
  });

  it('end-aligns a header and its cells without the deprecated align attribute', async () => {
    const { container } = render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableColumnHeader align="end">Amount</TableColumnHeader>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell align="end">4,200.00</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    for (const cell of [
      screen.getByRole('columnheader', { name: 'Amount' }),
      screen.getByRole('cell', { name: '4,200.00' }),
    ]) {
      expect(cell.hasAttribute('align')).toBe(false);
      expect(cell.className).toContain('--align_end');
    }
    await assertNoAxeViolations(container);
  });

  it('rejects the native align values, which do not mirror in RTL', () => {
    render(
      <Table>
        <TableBody>
          <TableRow>
            {/* The native value is physical, so the type drops it; this line must not compile. */}
            {/* @ts-expect-error */}
            <TableCell align="right">860.00</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    expect(screen.getByRole('cell', { name: '860.00' }).hasAttribute('align')).toBe(false);
  });

  it('makes TableContainer a focusable region with the name the caller gives it', async () => {
    const { container } = render(
      <TableContainer aria-label="Invoices">
        <Table>
          <TableBody>
            <TableRow>
              <TableCell>1042</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>,
    );
    expect(screen.getByRole('region', { name: 'Invoices' }).getAttribute('tabindex')).toBe('0');
    await assertNoAxeViolations(container);
  });

  it('asks for a name in its type', () => {
    // An unnamed region fails axe's region rule, so the type requires a name; this line must not compile.
    // @ts-expect-error
    render(<TableContainer />);
    expect(screen.getByRole('region')).toBeTruthy();
  });
});
