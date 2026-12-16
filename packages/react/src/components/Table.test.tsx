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
